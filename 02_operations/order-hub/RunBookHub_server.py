#!/usr/bin/env python3
"""higash ai Cross-Project Order & RunBook Hub Server.

100% portable, zero-dependency (Python stdlib only) local HTTP server strictly
bound to 127.0.0.1. Discovers managed order folders directly under <baseDir>,
supports plugin workflows defined in ./workflows/*.json (PJ-007, PJ-004,
PJ-005, GENERIC, and any future project), and shuts down automatically when
the browser tab closes.

Usage:
  python 02_operations/order-hub/RunBookHub_server.py
  python 02_operations/order-hub/RunBookHub_server.py --port 0 --no-browser --default-base-dir D:\\temp
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import http.server
import json
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
import zipfile
from pathlib import Path
from typing import Any

HUB_DIR = Path(__file__).resolve().parent
REPO_ROOT = HUB_DIR.parents[1]
WORKFLOWS_DIR = HUB_DIR / "workflows"
HUB_HTML = HUB_DIR / "RunBookHub.html"
PJ007_DIR = REPO_ROOT / "01_projects" / "PJ-007_lp-creation-service"
PJ004_DIR = REPO_ROOT / "01_projects" / "PJ-004_zero-cost-lp-service"
PJ007_TOOLS_DIR = PJ007_DIR / "tools"
PJ004_POC_DIR = PJ004_DIR / "poc"

APP_ID = "higash-runbook-hub"
CASE_STATE_NAME = "runbook_state.json"
HISTORY_CSV_NAME = "_order_history.csv"
HISTORY_CSV_COLUMNS = [
    "completed_at",
    "created_at",
    "project_id",
    "folder_name",
    "site_name",
    "channel",
    "plan",
    "price",
    "take_home",
    "notes",
]

SCREENSHOT_WHITELIST = (
    "preview_pc_1440.png",
    "preview_tablet_768.png",
    "preview_mobile_390.png",
)

MAINTENANCE_TASKS: dict[str, tuple[list[str], Path]] = {
    "pj007_thumbnails": ([sys.executable, str(PJ007_DIR / "listing_kit" / "generate_listing_thumbnails.py")], PJ007_DIR),
    "pj007_pdfs": ([sys.executable, str(PJ007_DIR / "listing_kit" / "build_pdfs.py")], PJ007_DIR),
    "pj007_build_previewer": ([sys.executable, str(PJ007_DIR / "palette-previewer" / "build_previewer_assets.py")], PJ007_DIR),
    "pj007_unittest": ([sys.executable, "-m", "unittest", "discover", "-s", str(PJ007_TOOLS_DIR / "tests"), "-v"], PJ007_DIR),
}

INVALID_NAME_CHARS = set('\\/:*?"<>|')
PROJECT_ID_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{0,23}$")


class BadRequestError(ValueError):
    """Raised on validation or security guard rejection."""


class ConflictError(ValueError):
    """Raised when attempting to create an order folder that already exists."""


def utc_now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()


def detect_default_base_dir() -> Path:
    if os.name == "nt" and Path("D:\\").exists():
        return Path(r"D:\temp")
    return Path.home() / "RunBookCases"


def load_workflows() -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    if WORKFLOWS_DIR.exists():
        for p in sorted(WORKFLOWS_DIR.glob("*.json")):
            data = json.loads(p.read_text(encoding="utf-8"))
            if isinstance(data, dict) and data.get("id"):
                items.append(data)
    items.sort(key=lambda w: (int(w.get("order", 99)), str(w.get("id", ""))))
    return items


def workflow_map() -> dict[str, dict[str, Any]]:
    return {str(w["id"]): w for w in load_workflows()}


def validate_segment(raw: str, label: str = "案件名") -> str:
    val = (raw or "").strip()
    if not val or val == "<案件名>":
        raise BadRequestError(f"{label}を入力してください")
    if val in (".", "..") or ".." in val:
        raise BadRequestError(f"{label}に '..' は使用できません")
    if any(ch in INVALID_NAME_CHARS or ord(ch) < 32 for ch in val):
        raise BadRequestError(f'{label}に使用できない文字 (\\ / : * ? " < > |) が含まれています')
    if val.endswith(".") or val.endswith(" "):
        raise BadRequestError(f"{label}の末尾にドットや空白は使用できません")
    return val


def validate_project_id(raw: str) -> str:
    val = (raw or "").strip()
    if not PROJECT_ID_RE.match(val):
        raise BadRequestError("プロジェクトIDは半角英数字・ハイフン・アンダースコアで入力してください (例: PJ-003)")
    return val


def resolve_base_dir(raw: str | None, default_base_dir: Path) -> Path:
    text = (raw or "").strip()
    target = Path(text) if text else default_base_dir
    if not target.is_absolute():
        raise BadRequestError("親作業フォルダは絶対パスで指定してください (例: D:\\temp)")
    resolved = target.resolve()
    if len(resolved.parts) < 2:
        raise BadRequestError("ドライブ直下は親作業フォルダとして指定できません")
    return resolved


def resolve_order_dir(base_dir_raw: str | None, folder_name_raw: str, default_base_dir: Path) -> tuple[Path, str, Path]:
    base_dir = resolve_base_dir(base_dir_raw, default_base_dir)
    folder_name = validate_segment(folder_name_raw, "フォルダ名")
    order_dir = (base_dir / folder_name).resolve()
    if order_dir.parent != base_dir or len(order_dir.parts) < 3:
        raise BadRequestError("不正な案件フォルダパスが検出されました")
    return base_dir, folder_name, order_dir


def companion_zips(base_dir: Path, folder_name: str) -> tuple[Path, Path]:
    preview_zip = (base_dir / f"{folder_name}-preview.zip").resolve()
    delivery_zip = (base_dir / f"{folder_name}-delivery.zip").resolve()
    return preview_zip, delivery_zip


def read_json_file(path: Path, default: Any) -> Any:
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def write_json_file(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def is_legacy_pj007_folder(folder: Path) -> bool:
    return (
        folder.is_dir()
        and folder.name.endswith("-lp")
        and (folder / "site.json").exists()
        and (folder / "README_DELIVERY.md").exists()
    )


def is_managed_order_folder(folder: Path) -> bool:
    return folder.is_dir() and ((folder / CASE_STATE_NAME).exists() or is_legacy_pj007_folder(folder))


def list_screenshots(order_dir: Path) -> list[dict[str, Any]]:
    qa_dir = order_dir / "qa_output"
    items: list[dict[str, Any]] = []
    for name in SCREENSHOT_WHITELIST:
        p = qa_dir / name
        if p.exists() and p.is_file():
            st = p.stat()
            items.append({"name": name, "sizeBytes": st.st_size, "mtime": int(st.st_mtime * 1000)})
    return items


def read_order_state(order_dir: Path, wfs: dict[str, dict[str, Any]]) -> dict[str, Any] | None:
    state_path = order_dir / CASE_STATE_NAME
    if state_path.exists():
        raw = read_json_file(state_path, None)
        if isinstance(raw, dict):
            wf_id = str(raw.get("workflowId") or raw.get("projectId") or "PJ-007")
            if wf_id not in wfs:
                wf_id = "GENERIC"
            wf = wfs[wf_id]
            vars_dict = raw.get("vars") if isinstance(raw.get("vars"), dict) else {}
            steps = raw.get("steps") if isinstance(raw.get("steps"), dict) else {}
            step_keys = [str(s["key"]) for s in wf.get("steps", [])]
            done_count = sum(1 for k in step_keys if bool(steps.get(k)))
            return {
                "folderName": order_dir.name,
                "workflowId": wf_id,
                "projectId": str(raw.get("projectId") or wf_id),
                "caseSlug": str(raw.get("caseSlug") or vars_dict.get("caseSlug") or order_dir.name),
                "channel": str(raw.get("channel") or vars_dict.get("channel") or "coconala"),
                "plan": str(raw.get("plan") or vars_dict.get("plan") or (wf["plans"][0]["id"] if wf.get("plans") else "standard")),
                "siteName": str(raw.get("siteName") or vars_dict.get("siteName") or ""),
                "vars": vars_dict,
                "steps": steps,
                "checks": raw.get("checks") if isinstance(raw.get("checks"), dict) else {},
                "notes": str(raw.get("notes") or ""),
                "totalSteps": len(step_keys),
                "doneCount": done_count,
                "updatedAt": str(raw.get("updatedAt") or ""),
                "createdAt": str(raw.get("createdAt") or ""),
                "source": "state",
            }
    if is_legacy_pj007_folder(order_dir) and "PJ-007" in wfs:
        cfg = read_json_file(order_dir / "site.json", {})
        wf = wfs["PJ-007"]
        bilingual = bool(isinstance(cfg, dict) and isinstance(cfg.get("bilingual"), dict) and cfg["bilingual"].get("enabled"))
        mtime_iso = dt.datetime.fromtimestamp(order_dir.stat().st_mtime, tz=dt.timezone.utc).replace(microsecond=0).isoformat()
        return {
            "folderName": order_dir.name,
            "workflowId": "PJ-007",
            "projectId": "PJ-007",
            "caseSlug": order_dir.name[:-3] if order_dir.name.endswith("-lp") else order_dir.name,
            "channel": "coconala",
            "plan": "lp-bilingual" if bilingual else "lp-only",
            "siteName": str(cfg.get("site_name") or "") if isinstance(cfg, dict) else "",
            "vars": {
                "palette": str(cfg.get("palette_id") or "") if isinstance(cfg, dict) else "",
                "baseUrl": str(cfg.get("base_url") or "") if isinstance(cfg, dict) else "",
            },
            "steps": {},
            "checks": {},
            "notes": "",
            "totalSteps": len(wf.get("steps", [])),
            "doneCount": 0,
            "updatedAt": mtime_iso,
            "createdAt": mtime_iso,
            "source": "legacy-pj007",
        }
    return None


def build_disk_status(base_dir: Path, folder_name: str, order_dir: Path) -> dict[str, Any]:
    preview_zip, delivery_zip = companion_zips(base_dir, folder_name)
    site_json_path = order_dir / "site.json"
    qa_report_path = order_dir / "qa_output" / "qa_report.json"
    return {
        "orderDir": str(order_dir),
        "workspaceExists": order_dir.exists(),
        "siteJsonExists": site_json_path.exists(),
        "siteJson": read_json_file(site_json_path, None) if site_json_path.exists() else None,
        "readmeExists": (order_dir / "README_DELIVERY.md").exists(),
        "publicIndexExists": (order_dir / "public" / "index.html").exists(),
        "hasContactJs": (order_dir / "functions" / "api" / "contact.js").exists(),
        "hasFormJs": (order_dir / "public" / "form.js").exists(),
        "previewZipPath": str(preview_zip),
        "previewZipExists": preview_zip.exists(),
        "previewZipSizeBytes": preview_zip.stat().st_size if preview_zip.exists() else 0,
        "deliveryZipPath": str(delivery_zip),
        "deliveryZipExists": delivery_zip.exists(),
        "deliveryZipSizeBytes": delivery_zip.stat().st_size if delivery_zip.exists() else 0,
        "screenshots": list_screenshots(order_dir),
        "qaReport": read_json_file(qa_report_path, None) if qa_report_path.exists() else None,
    }


def run_tool_command(cmd: list[str], cwd: Path, timeout: int = 240) -> dict[str, Any]:
    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    env["PYTHONIOENCODING"] = "utf-8"
    try:
        proc = subprocess.run(
            cmd,
            cwd=str(cwd),
            env=env,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=timeout,
            check=False,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
    except subprocess.TimeoutExpired as exc:
        partial = (exc.stdout or "") + "\n" + (exc.stderr or "")
        return {
            "ok": False,
            "returncode": -1,
            "output": (partial.strip() + f"\n[TIMEOUT] {timeout}秒を超過しました").strip(),
        }
    parts = [p for p in (proc.stdout, proc.stderr) if p and p.strip()]
    return {
        "ok": proc.returncode == 0,
        "returncode": proc.returncode,
        "output": "\n".join(parts).strip(),
    }


def pack_zip(order_dir: Path, zip_path: Path, targets: list[str]) -> dict[str, Any]:
    zip_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_zip = zip_path.with_suffix(".zip.tmp")
    count = 0
    try:
        with zipfile.ZipFile(tmp_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
            for rel_name in targets:
                src = order_dir / rel_name
                if not src.exists():
                    continue
                if src.is_file():
                    zf.write(src, arcname=src.relative_to(order_dir).as_posix())
                    count += 1
                elif src.is_dir():
                    for item in sorted(src.rglob("*")):
                        if item.is_file():
                            zf.write(item, arcname=item.relative_to(order_dir).as_posix())
                            count += 1
        if count == 0:
            raise BadRequestError("ZIPに含める対象ファイルが見つかりませんでした")
        tmp_zip.replace(zip_path)
    finally:
        if tmp_zip.exists():
            tmp_zip.unlink(missing_ok=True)
    size_bytes = zip_path.stat().st_size
    return {
        "ok": True,
        "zipPath": str(zip_path),
        "sizeBytes": size_bytes,
        "sizeMb": round(size_bytes / (1024 * 1024), 2),
        "fileCount": count,
    }


def copy_pj004_poc_files(order_dir: Path) -> dict[str, Any]:
    public_dir = order_dir / "public"
    func_api_dir = order_dir / "functions" / "api"
    public_dir.mkdir(parents=True, exist_ok=True)
    func_api_dir.mkdir(parents=True, exist_ok=True)
    copied: list[str] = []
    missing: list[str] = []
    pairs = [
        (PJ004_POC_DIR / "functions" / "api" / "contact.js", func_api_dir / "contact.js"),
        (PJ004_POC_DIR / "public" / "form.js", public_dir / "form.js"),
    ]
    for src, dst in pairs:
        if src.exists():
            shutil.copy2(src, dst)
            copied.append(dst.relative_to(order_dir).as_posix())
        else:
            missing.append(str(src))
    return {"copied": copied, "missing": missing}


def run_pj004_preflight(order_dir: Path) -> dict[str, Any]:
    checks: list[dict[str, Any]] = []

    def add(name: str, ok: bool, detail: str) -> None:
        checks.append({"name": name, "ok": ok, "detail": detail})

    idx = order_dir / "public" / "index.html"
    form_js = order_dir / "public" / "form.js"
    contact_js = order_dir / "functions" / "api" / "contact.js"
    add("public/index.html", idx.exists(), "存在確認OK" if idx.exists() else "public/index.html を配置してください")
    add("public/form.js", form_js.exists(), "存在確認OK" if form_js.exists() else "PoC同期ボタンで配置してください")
    add("functions/api/contact.js", contact_js.exists(), "存在確認OK" if contact_js.exists() else "PoC同期ボタンで配置してください")

    if idx.exists():
        html = idx.read_text(encoding="utf-8", errors="ignore")
        has_placeholder = ("YOUR_SITEKEY" in html) or ("YOUR_FORM_ENDPOINT" in html)
        add(
            "no_placeholder_tokens",
            not has_placeholder,
            "プレースホルダー残存なし" if not has_placeholder else "YOUR_SITEKEY または YOUR_FORM_ENDPOINT が残っています",
        )
        has_turnstile = "data-sitekey" in html
        add(
            "turnstile_sitekey_attr",
            has_turnstile,
            "data-sitekey を検出" if has_turnstile else "Turnstile Site Key (data-sitekey) が未設定です",
        )

    passed = sum(1 for c in checks if c["ok"])
    failed = len(checks) - passed
    lines = [f"[{'PASS' if c['ok'] else 'FAIL'}] {c['name']} -- {c['detail']}" for c in checks]
    return {
        "ok": failed == 0,
        "output": "\n".join(lines) + f"\n=== PJ-004 Preflight: {passed}/{len(checks)} PASS ===",
        "qaReport": {
            "summary": {"total": len(checks), "passed": passed, "failed": failed, "all_pass": failed == 0},
            "checks": checks,
        },
    }


def init_pj007_workspace(order_dir: Path, site_name: str, base_url: str, palette_id: str, bilingual: bool) -> dict[str, list[str]]:
    if str(PJ007_TOOLS_DIR) not in sys.path:
        sys.path.insert(0, str(PJ007_TOOLS_DIR))
    import init_case_workspace  # noqa: E402

    return init_case_workspace.init_workspace(
        target_dir=order_dir,
        channel="pf",
        site_name=site_name or "サンプルサイト名",
        base_url=base_url or "https://example.com",
        palette_id=(palette_id or "P001").upper(),
        bilingual=bilingual,
        force=False,
    )


def init_generic_workspace(order_dir: Path, project_id: str, case_slug: str, site_name: str) -> list[str]:
    created: list[str] = []
    for sub in ("materials", "deliverables"):
        d = order_dir / sub
        if not d.exists():
            d.mkdir(parents=True, exist_ok=True)
            created.append(sub + "/")
    memo = order_dir / "README_MEMO.md"
    if not memo.exists():
        memo.write_text(
            f"# {project_id}: {case_slug}\n\n- 依頼様 / 案件名: {site_name or case_slug}\n- 作成日時: {utc_now_iso()}\n",
            encoding="utf-8",
        )
        created.append("README_MEMO.md")
    return created


def append_order_history(base_dir: Path, rec: dict[str, Any], wfs: dict[str, dict[str, Any]]) -> Path:
    wf_id = str(rec.get("workflowId") or rec.get("projectId") or "GENERIC")
    wf = wfs.get(wf_id) or wfs.get("GENERIC") or {}
    ch_id = str(rec.get("channel") or "")
    pl_id = str(rec.get("plan") or "")
    ch_obj = next((c for c in wf.get("channels", []) if c.get("id") == ch_id), {})
    pl_obj = next((p for p in wf.get("plans", []) if p.get("id") == pl_id), {})
    p_info = (pl_obj.get("prices") or {}).get(ch_id) or {}
    row = {
        "completed_at": utc_now_iso(),
        "created_at": str(rec.get("createdAt") or ""),
        "project_id": str(rec.get("projectId") or wf_id),
        "folder_name": str(rec.get("folderName") or ""),
        "site_name": str(rec.get("siteName") or ""),
        "channel": str(ch_obj.get("label") or ch_id),
        "plan": str(pl_obj.get("label") or pl_id),
        "price": str(p_info.get("price") or (rec.get("vars") or {}).get("customPrice") or "-"),
        "take_home": str(p_info.get("take") or "-"),
        "notes": str(rec.get("notes") or "").replace("\r\n", " / ").replace("\n", " / ").strip(),
    }
    base_dir.mkdir(parents=True, exist_ok=True)
    csv_path = base_dir / HISTORY_CSV_NAME
    exists = csv_path.exists() and csv_path.stat().st_size > 0
    with csv_path.open("a", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=HISTORY_CSV_COLUMNS)
        if not exists:
            writer.writeheader()
        writer.writerow(row)
    return csv_path


def read_order_history(base_dir: Path) -> list[dict[str, str]]:
    csv_path = base_dir / HISTORY_CSV_NAME
    if not csv_path.exists():
        return []
    with csv_path.open("r", encoding="utf-8-sig", newline="") as f:
        rows = [dict(r) for r in csv.DictReader(f)]
    rows.reverse()
    return rows


class HubState:
    def __init__(
        self,
        default_base_dir: Path,
        explicit_base_dir: bool,
        no_browser: bool,
        idle_timeout: float,
        reload_grace: float,
    ) -> None:
        self.default_base_dir = default_base_dir.resolve()
        self.explicit_base_dir = explicit_base_dir
        self.no_browser = no_browser
        self.idle_timeout = idle_timeout
        self.reload_grace = reload_grace
        self.lock = threading.Lock()
        self.active_clients: dict[str, float] = {}
        self.ever_connected = False
        self.start_time = time.monotonic()
        self.last_active_time = self.start_time
        self.manual_shutdown = False
        self.port = 0

    def record_heartbeat(self, client_id: str) -> None:
        now = time.monotonic()
        with self.lock:
            self.active_clients[client_id or "default"] = now
            self.ever_connected = True
            self.last_active_time = now

    def record_disconnect(self, client_id: str) -> None:
        now = time.monotonic()
        with self.lock:
            self.active_clients.pop(client_id or "default", None)
            self.last_active_time = now

    def request_shutdown(self) -> None:
        with self.lock:
            self.manual_shutdown = True

    def should_shutdown(self) -> bool:
        now = time.monotonic()
        with self.lock:
            if self.manual_shutdown:
                return True
            if self.idle_timeout <= 0:
                return False
            stale = [cid for cid, ts in self.active_clients.items() if now - ts > self.idle_timeout]
            for cid in stale:
                self.active_clients.pop(cid, None)
            if self.ever_connected:
                if not self.active_clients and (now - self.last_active_time >= self.reload_grace):
                    return True
            else:
                if now - self.start_time >= max(30.0, self.idle_timeout * 3.0):
                    return True
            return False


class HubHTTPServer(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def __init__(self, server_address: tuple[str, int], handler_cls: type[http.server.BaseHTTPRequestHandler], hub_state: HubState) -> None:
        super().__init__(server_address, handler_cls)
        self.hub_state = hub_state
        hub_state.port = self.server_address[1]


class HubHandler(http.server.BaseHTTPRequestHandler):
    server: HubHTTPServer

    def log_message(self, format: str, *args: Any) -> None:
        pass

    def _send_json(self, payload: Any, status: int = 200) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _send_bytes(self, data: bytes, content_type: str, status: int = 200) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def _read_json_body(self) -> dict[str, Any]:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            raise BadRequestError("Invalid Content-Length header")
        if length <= 0:
            return {}
        if length > 2 * 1024 * 1024:
            raise BadRequestError("Request payload too large")
        raw = self.rfile.read(length).decode("utf-8", errors="replace")
        try:
            data = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise BadRequestError(f"Invalid JSON payload: {exc}")
        if not isinstance(data, dict):
            raise BadRequestError("JSON payload must be an object")
        return data

    def _open_local_path(self, target: Path, select: bool = False) -> dict[str, Any]:
        if not target.exists():
            raise BadRequestError(f"対象が見つかりません: {target}")
        if self.server.hub_state.no_browser:
            return {"opened": False, "dryRun": True, "path": str(target)}
        if os.name == "nt":
            if select:
                subprocess.Popen(["explorer.exe", f"/select,{target}"])
            else:
                os.startfile(str(target))  # type: ignore[attr-defined]
        else:
            webbrowser.open(target.as_uri())
        return {"opened": True, "dryRun": False, "path": str(target)}

    def do_GET(self) -> None:
        parsed = urllib.parse.urlsplit(self.path)
        path = parsed.path
        qs = urllib.parse.parse_qs(parsed.query)
        state = self.server.hub_state

        try:
            if path in ("/", "/RunBookHub.html"):
                if not HUB_HTML.exists():
                    self._send_json({"ok": False, "error": "RunBookHub.html not found"}, 404)
                    return
                self._send_bytes(HUB_HTML.read_bytes(), "text/html; charset=utf-8")
                return

            if path == "/favicon.ico":
                self._send_bytes(b"", "image/x-icon", 204)
                return

            if path == "/api/health":
                self._send_json(
                    {
                        "ok": True,
                        "app": APP_ID,
                        "port": state.port,
                        "defaultBaseDir": str(state.default_base_dir),
                        "explicitBaseDir": state.explicit_base_dir,
                        "repoRoot": str(REPO_ROOT),
                    }
                )
                return

            if path == "/api/history":
                base_dir = resolve_base_dir((qs.get("baseDir") or [None])[0], state.default_base_dir)
                rows = read_order_history(base_dir)
                self._send_json(
                    {
                        "ok": True,
                        "baseDir": str(base_dir),
                        "historyPath": str(base_dir / HISTORY_CSV_NAME),
                        "rows": rows,
                    }
                )
                return

            if path == "/api/workflows":
                self._send_json({"ok": True, "workflows": load_workflows()})
                return

            if path == "/api/orders":
                base_dir = resolve_base_dir((qs.get("baseDir") or [None])[0], state.default_base_dir)
                wfs = workflow_map()
                orders: list[dict[str, Any]] = []
                if base_dir.exists():
                    for child in base_dir.iterdir():
                        if not child.is_dir():
                            continue
                        rec = read_order_state(child, wfs)
                        if rec is None:
                            continue
                        rec["disk"] = {
                            "workspaceExists": True,
                            "deliveryZipExists": companion_zips(base_dir, child.name)[1].exists(),
                            "screenshotCount": len(list_screenshots(child)),
                        }
                        orders.append(rec)
                orders.sort(key=lambda r: str(r.get("updatedAt", "")), reverse=True)
                self._send_json({"ok": True, "baseDir": str(base_dir), "orders": orders})
                return

            if path == "/api/order":
                base_dir, folder_name, order_dir = resolve_order_dir(
                    (qs.get("baseDir") or [None])[0],
                    (qs.get("folderName") or [""])[0],
                    state.default_base_dir,
                )
                if not order_dir.exists():
                    self._send_json({"ok": False, "error": "案件フォルダが見つかりません"}, 404)
                    return
                wfs = workflow_map()
                rec = read_order_state(order_dir, wfs)
                self._send_json(
                    {
                        "ok": True,
                        "baseDir": str(base_dir),
                        "folderName": folder_name,
                        "order": rec,
                        "disk": build_disk_status(base_dir, folder_name, order_dir),
                    }
                )
                return

            if path == "/api/order/site-json":
                _, _, order_dir = resolve_order_dir(
                    (qs.get("baseDir") or [None])[0],
                    (qs.get("folderName") or [""])[0],
                    state.default_base_dir,
                )
                sp = order_dir / "site.json"
                if not sp.exists():
                    self._send_json({"ok": False, "error": "site.json が見つかりません"}, 404)
                    return
                self._send_json({"ok": True, "siteJson": read_json_file(sp, {})})
                return

            if path == "/api/order/screenshot":
                name = (qs.get("name") or [""])[0]
                if name not in SCREENSHOT_WHITELIST:
                    raise BadRequestError("許可されていないスクリーンショット名です")
                _, _, order_dir = resolve_order_dir(
                    (qs.get("baseDir") or [None])[0],
                    (qs.get("folderName") or [""])[0],
                    state.default_base_dir,
                )
                img_path = (order_dir / "qa_output" / name).resolve()
                if img_path.parent != (order_dir / "qa_output").resolve() or not img_path.exists():
                    self._send_json({"ok": False, "error": "スクリーンショットが見つかりません"}, 404)
                    return
                self._send_bytes(img_path.read_bytes(), "image/png")
                return

            self._send_json({"ok": False, "error": f"Unknown endpoint: {path}"}, 404)
        except BadRequestError as exc:
            self._send_json({"ok": False, "error": str(exc)}, 400)
        except Exception as exc:
            self._send_json({"ok": False, "error": str(exc)}, 500)

    def do_POST(self) -> None:
        parsed = urllib.parse.urlsplit(self.path)
        path = parsed.path
        state = self.server.hub_state

        try:
            body = self._read_json_body()

            if path == "/api/heartbeat":
                state.record_heartbeat(str(body.get("clientId", "default")))
                self._send_json({"ok": True})
                return

            if path == "/api/disconnect":
                state.record_disconnect(str(body.get("clientId", "default")))
                self._send_json({"ok": True})
                return

            if path == "/api/shutdown":
                state.request_shutdown()
                self._send_json({"ok": True, "message": "Shutting down"})
                threading.Timer(0.15, self.server.shutdown).start()
                return

            if path == "/api/orders/create":
                wfs = workflow_map()
                wf_id = str(body.get("workflowId") or "").strip()
                if wf_id not in wfs:
                    raise BadRequestError(f"未対応のワークフローです: {wf_id}")
                wf = wfs[wf_id]
                project_id = validate_project_id(str(body.get("customProjectId") or wf_id)) if wf.get("allowCustomProjectId") else wf_id
                case_slug = validate_segment(str(body.get("caseSlug") or ""), "案件名")
                base_dir = resolve_base_dir(body.get("baseDir"), state.default_base_dir)
                suffix = str(wf.get("folderSuffix") or "")
                folder_name = validate_segment(f"{project_id}_{case_slug}{suffix}", "フォルダ名")
                order_dir = (base_dir / folder_name).resolve()
                if order_dir.parent != base_dir or len(order_dir.parts) < 3:
                    raise BadRequestError("不正な案件フォルダパスです")
                if order_dir.exists():
                    raise ConflictError(f"同じフォルダ名が既に存在します: {folder_name}")

                channel = str(body.get("channel") or (wf["channels"][0]["id"] if wf.get("channels") else "coconala"))
                plan = str(body.get("plan") or (wf["plans"][0]["id"] if wf.get("plans") else "standard"))
                site_name = str(body.get("siteName") or "").strip()
                extra_vars = body.get("vars") if isinstance(body.get("vars"), dict) else {}

                plan_obj = next((p for p in wf.get("plans", []) if p["id"] == plan), {})
                bilingual = bool(plan_obj.get("bilingual"))

                order_dir.mkdir(parents=True, exist_ok=False)
                created_items: list[str] = []
                if wf_id == "PJ-007":
                    res = init_pj007_workspace(
                        order_dir=order_dir,
                        site_name=site_name,
                        base_url=str(extra_vars.get("baseUrl") or ""),
                        palette_id=str(extra_vars.get("palette") or "P001"),
                        bilingual=bilingual,
                    )
                    created_items = res["created"]
                elif wf_id == "PJ-004":
                    (order_dir / "materials").mkdir(parents=True, exist_ok=True)
                    created_items.append("materials/")
                    poc_res = copy_pj004_poc_files(order_dir)
                    created_items.extend(poc_res["copied"])
                else:
                    created_items = init_generic_workspace(order_dir, project_id, case_slug, site_name)

                now = utc_now_iso()
                auto_map = wf.get("autoCompleteStepsByChannel") if isinstance(wf.get("autoCompleteStepsByChannel"), dict) else {}
                auto_keys = auto_map.get(channel) if isinstance(auto_map.get(channel), list) else []
                init_steps = {str(k): True for k in auto_keys}
                step_keys = [str(s["key"]) for s in wf.get("steps", [])]
                init_done = sum(1 for k in step_keys if bool(init_steps.get(k)))
                rec = {
                    "folderName": folder_name,
                    "workflowId": wf_id,
                    "projectId": project_id,
                    "caseSlug": case_slug,
                    "channel": channel,
                    "plan": plan,
                    "siteName": site_name,
                    "vars": extra_vars,
                    "steps": init_steps,
                    "checks": {},
                    "notes": str(body.get("notes") or ""),
                    "totalSteps": len(step_keys),
                    "doneCount": init_done,
                    "createdAt": now,
                    "updatedAt": now,
                }
                write_json_file(order_dir / CASE_STATE_NAME, rec)

                open_info: dict[str, Any] = {"opened": False, "dryRun": state.no_browser}
                if body.get("openFolder"):
                    open_info = self._open_local_path(order_dir, select=False)

                self._send_json(
                    {
                        "ok": True,
                        "order": rec,
                        "created": created_items,
                        "open": open_info,
                        "disk": build_disk_status(base_dir, folder_name, order_dir),
                    },
                    201,
                )
                return

            if path == "/api/order/save":
                base_dir, folder_name, order_dir = resolve_order_dir(
                    body.get("baseDir"), str(body.get("folderName") or ""), state.default_base_dir
                )
                if not order_dir.exists():
                    raise BadRequestError("案件フォルダが存在しません")
                wfs = workflow_map()
                existing = read_order_state(order_dir, wfs) or {}
                wf_id = str(body.get("workflowId") or existing.get("workflowId") or "PJ-007")
                if wf_id not in wfs:
                    wf_id = "GENERIC"
                wf = wfs[wf_id]
                steps = body.get("steps") if isinstance(body.get("steps"), dict) else existing.get("steps", {})
                step_keys = [str(s["key"]) for s in wf.get("steps", [])]
                existing_vars = existing.get("vars") if isinstance(existing.get("vars"), dict) else {}
                incoming_vars = body.get("vars") if isinstance(body.get("vars"), dict) else existing_vars
                merged_vars = dict(incoming_vars)
                # Preserve AI-owned read-only structureMemo and its undo backup on disk so browser saves never clobber them
                for ai_key in ("structureMemo", "structureMemoBackup"):
                    if ai_key in existing_vars:
                        merged_vars[ai_key] = existing_vars[ai_key]
                rec = {
                    "folderName": folder_name,
                    "workflowId": wf_id,
                    "projectId": str(body.get("projectId") or existing.get("projectId") or wf_id),
                    "caseSlug": str(body.get("caseSlug") or existing.get("caseSlug") or folder_name),
                    "channel": str(body.get("channel") or existing.get("channel") or "coconala"),
                    "plan": str(body.get("plan") or existing.get("plan") or "standard"),
                    "siteName": str(body.get("siteName") if body.get("siteName") is not None else existing.get("siteName", "")),
                    "vars": merged_vars,
                    "steps": steps,
                    "checks": body.get("checks") if isinstance(body.get("checks"), dict) else existing.get("checks", {}),
                    "notes": str(body.get("notes") if body.get("notes") is not None else existing.get("notes", "")),
                    "totalSteps": len(step_keys),
                    "doneCount": sum(1 for k in step_keys if bool(steps.get(k))),
                    "createdAt": str(existing.get("createdAt") or utc_now_iso()),
                    "updatedAt": utc_now_iso(),
                }
                write_json_file(order_dir / CASE_STATE_NAME, rec)
                # Auto-sync Step 2 palette (P001-P100) into site.json palette_id for PJ-007
                if wf_id == "PJ-007":
                    site_json_path = order_dir / "site.json"
                    raw_pal = str(merged_vars.get("palette") or "").strip().upper()
                    pal_match = re.fullmatch(r"P(\d{3})", raw_pal)
                    if site_json_path.exists() and pal_match and 1 <= int(pal_match.group(1)) <= 100:
                        site_cfg = read_json_file(site_json_path, None)
                        if isinstance(site_cfg, dict) and str(site_cfg.get("palette_id") or "").upper() != raw_pal:
                            site_cfg["palette_id"] = raw_pal
                            write_json_file(site_json_path, site_cfg)
                self._send_json({"ok": True, "order": rec, "disk": build_disk_status(base_dir, folder_name, order_dir)})
                return

            if path == "/api/order/structure-memo-action":
                base_dir, folder_name, order_dir = resolve_order_dir(
                    body.get("baseDir"), str(body.get("folderName") or ""), state.default_base_dir
                )
                if not order_dir.exists():
                    raise BadRequestError("案件フォルダが存在しません")
                action = str(body.get("action") or "").strip()
                if action not in ("clear", "restore"):
                    raise BadRequestError(f"不正な操作です: {action}")
                wfs = workflow_map()
                existing = read_order_state(order_dir, wfs) or {}
                existing_vars = dict(existing.get("vars")) if isinstance(existing.get("vars"), dict) else {}
                cur_memo = str(existing_vars.get("structureMemo") or "")
                bak_memo = str(existing_vars.get("structureMemoBackup") or "")
                if action == "clear":
                    if cur_memo.strip():
                        existing_vars["structureMemoBackup"] = cur_memo
                    existing_vars["structureMemo"] = ""
                else:
                    if not bak_memo.strip():
                        raise BadRequestError("戻せる履歴がありません")
                    existing_vars["structureMemo"] = bak_memo
                    existing_vars["structureMemoBackup"] = ""
                existing["vars"] = existing_vars
                existing["updatedAt"] = utc_now_iso()
                write_json_file(order_dir / CASE_STATE_NAME, existing)
                self._send_json({"ok": True, "order": existing, "disk": build_disk_status(base_dir, folder_name, order_dir)})
                return

            if path == "/api/order/open-path":
                base_dir, folder_name, order_dir = resolve_order_dir(
                    body.get("baseDir"), str(body.get("folderName") or ""), state.default_base_dir
                )
                preview_zip, delivery_zip = companion_zips(base_dir, folder_name)
                target_map: dict[str, tuple[Path, bool]] = {
                    "workdir": (order_dir, False),
                    "src_photos": (order_dir / "src_photos", False),
                    "public": (order_dir / "public", False),
                    "qa_output": (order_dir / "qa_output", False),
                    "site_json": (order_dir / "site.json", False),
                    "materials": (order_dir / "materials", False),
                    "deliverables": (order_dir / "deliverables", False),
                    "preview_zip_select": (preview_zip, True),
                    "delivery_zip_select": (delivery_zip, True),
                }
                key = str(body.get("target") or "workdir")
                if key not in target_map:
                    raise BadRequestError(f"不正なオープン対象です: {key}")
                t_path, use_select = target_map[key]
                info = self._open_local_path(t_path, select=use_select)
                self._send_json({"ok": True, **info})
                return

            if path == "/api/order/site-json":
                base_dir, folder_name, order_dir = resolve_order_dir(
                    body.get("baseDir"), str(body.get("folderName") or ""), state.default_base_dir
                )
                site_cfg = body.get("siteJson")
                if not isinstance(site_cfg, dict):
                    raise BadRequestError("siteJson はオブジェクト形式である必要があります")
                if not order_dir.exists():
                    raise BadRequestError("案件フォルダが見つかりません")
                sp = order_dir / "site.json"
                write_json_file(sp, site_cfg)
                # Auto-sync palette_id (P001-P100) back into runbook_state.json vars.palette
                raw_pal = str(site_cfg.get("palette_id") or "").strip().upper()
                pal_match = re.fullmatch(r"P(\d{3})", raw_pal)
                state_path = order_dir / CASE_STATE_NAME
                if pal_match and 1 <= int(pal_match.group(1)) <= 100 and state_path.exists():
                    wfs = workflow_map()
                    existing = read_order_state(order_dir, wfs)
                    if isinstance(existing, dict):
                        existing_vars = dict(existing.get("vars")) if isinstance(existing.get("vars"), dict) else {}
                        if str(existing_vars.get("palette") or "").strip().upper() != raw_pal:
                            existing_vars["palette"] = raw_pal
                            existing["vars"] = existing_vars
                            existing["updatedAt"] = utc_now_iso()
                            write_json_file(state_path, existing)
                self._send_json({"ok": True, "path": str(sp), "disk": build_disk_status(base_dir, folder_name, order_dir)})
                return

            if path == "/api/order/action":
                base_dir, folder_name, order_dir = resolve_order_dir(
                    body.get("baseDir"), str(body.get("folderName") or ""), state.default_base_dir
                )
                if not order_dir.exists():
                    raise BadRequestError("案件フォルダが見つかりません")
                action_id = str(body.get("actionId") or "")
                preview_zip, delivery_zip = companion_zips(base_dir, folder_name)

                if action_id == "pj007_generate_seo":
                    sp = order_dir / "site.json"
                    if not sp.exists():
                        raise BadRequestError("site.json が見つかりません")
                    cmd = [sys.executable, str(PJ007_TOOLS_DIR / "generate_seo_assets.py"), "--config", str(sp)]
                    res = run_tool_command(cmd, cwd=PJ007_DIR)
                    self._send_json({**res, "disk": build_disk_status(base_dir, folder_name, order_dir)})
                    return

                if action_id in ("pj007_verify_preview", "pj007_verify_delivery"):
                    pub = order_dir / "public"
                    if not pub.exists():
                        raise BadRequestError("public フォルダが見つかりません")
                    cmd = [
                        sys.executable,
                        str(PJ007_TOOLS_DIR / "verify_and_capture_lp.py"),
                        "--public-dir",
                        str(pub),
                        "--out-dir",
                        str(order_dir / "qa_output"),
                        "--readme",
                        str(order_dir / "README_DELIVERY.md"),
                        "--channel",
                        "pf",
                    ]
                    if action_id == "pj007_verify_delivery":
                        cmd.extend(["--zip-path", str(delivery_zip)])
                    res = run_tool_command(cmd, cwd=PJ007_DIR, timeout=240)
                    self._send_json({**res, "disk": build_disk_status(base_dir, folder_name, order_dir)})
                    return

                if action_id == "pj007_make_preview_zip":
                    z = pack_zip(order_dir, preview_zip, ["README_DELIVERY.md", "public"])
                    self._send_json({**z, "output": f"[OK] 確認用ZIP作成: {z['zipPath']} ({z['sizeMb']} MB / {z['fileCount']} ファイル)", "disk": build_disk_status(base_dir, folder_name, order_dir)})
                    return

                if action_id == "pj007_make_delivery_zip":
                    z = pack_zip(order_dir, delivery_zip, ["README_DELIVERY.md", "public"])
                    self._send_json({**z, "output": f"[OK] 完成ZIP作成: {z['zipPath']} ({z['sizeMb']} MB / {z['fileCount']} ファイル)", "disk": build_disk_status(base_dir, folder_name, order_dir)})
                    return

                if action_id == "pj004_sync_poc":
                    poc_res = copy_pj004_poc_files(order_dir)
                    ok = len(poc_res["missing"]) == 0
                    lines = [f"  + コピー: {c}" for c in poc_res["copied"]] + [f"  ! 不足: {m}" for m in poc_res["missing"]]
                    self._send_json({"ok": ok, "output": ("[OK] PoC ファイルを同期しました\n" if ok else "[FAIL] 一部ファイルが不足\n") + "\n".join(lines), "disk": build_disk_status(base_dir, folder_name, order_dir)})
                    return

                if action_id == "pj004_preflight_check":
                    pre = run_pj004_preflight(order_dir)
                    self._send_json({**pre, "disk": build_disk_status(base_dir, folder_name, order_dir)})
                    return

                if action_id == "pj004_make_delivery_zip":
                    z = pack_zip(order_dir, delivery_zip, ["public", "functions"])
                    self._send_json({**z, "output": f"[OK] PJ-004 納品ZIP作成: {z['zipPath']} ({z['sizeMb']} MB / {z['fileCount']} ファイル)", "disk": build_disk_status(base_dir, folder_name, order_dir)})
                    return

                if action_id == "generic_make_zip":
                    targets = ["deliverables"] if (order_dir / "deliverables").exists() else ["public"]
                    z = pack_zip(order_dir, delivery_zip, targets)
                    self._send_json({**z, "output": f"[OK] 納品ZIP作成: {z['zipPath']} ({z['sizeMb']} MB / {z['fileCount']} ファイル)", "disk": build_disk_status(base_dir, folder_name, order_dir)})
                    return

                if action_id == "handoff_pj004":
                    wfs = workflow_map()
                    src_state = read_order_state(order_dir, wfs) or {}
                    case_slug = str(src_state.get("caseSlug") or folder_name)
                    new_folder = validate_segment(f"PJ-004_{case_slug}", "引き継ぎフォルダ名")
                    new_dir = (base_dir / new_folder).resolve()
                    if new_dir.parent != base_dir or new_dir.exists():
                        raise ConflictError(f"引き継ぎ先フォルダが既に存在します: {new_folder}")
                    new_dir.mkdir(parents=True, exist_ok=False)
                    (new_dir / "materials").mkdir(parents=True, exist_ok=True)
                    src_public = order_dir / "public"
                    if src_public.exists():
                        shutil.copytree(src_public, new_dir / "public")
                    else:
                        (new_dir / "public").mkdir(parents=True, exist_ok=True)
                    copy_pj004_poc_files(new_dir)
                    now = utc_now_iso()
                    pj004_wf = wfs["PJ-004"]
                    new_rec = {
                        "folderName": new_folder,
                        "workflowId": "PJ-004",
                        "projectId": "PJ-004",
                        "caseSlug": case_slug,
                        "channel": str(src_state.get("channel") or "lancers"),
                        "plan": "full-package",
                        "siteName": str(src_state.get("siteName") or ""),
                        "vars": {
                            "cfProjectName": "",
                            "cfAccountId": "",
                            "customDomain": "",
                            "notifyEmail": "",
                        },
                        "steps": {},
                        "checks": {},
                        "notes": f"PJ-007 ({folder_name}) から引き継ぎ作成。\n" + str(src_state.get("notes") or ""),
                        "totalSteps": len(pj004_wf.get("steps", [])),
                        "doneCount": 0,
                        "createdAt": now,
                        "updatedAt": now,
                    }
                    write_json_file(new_dir / CASE_STATE_NAME, new_rec)
                    self._send_json(
                        {
                            "ok": True,
                            "output": f"[OK] PJ-004 公開案件へ引き継ぎ作成しました: {new_folder}",
                            "newOrder": new_rec,
                            "disk": build_disk_status(base_dir, new_folder, new_dir),
                        },
                        201,
                    )
                    return

                raise BadRequestError(f"未対応のアクションです: {action_id}")

            if path == "/api/order/cleanup":
                base_dir, folder_name, order_dir = resolve_order_dir(
                    body.get("baseDir"), str(body.get("folderName") or ""), state.default_base_dir
                )
                confirm_name = str(body.get("confirmName") or "").strip()
                if confirm_name != folder_name:
                    raise BadRequestError("確認用フォルダ名が一致しないため削除を中止しました")
                if not order_dir.exists():
                    raise BadRequestError("案件フォルダが見つかりません")
                if not is_managed_order_folder(order_dir):
                    raise BadRequestError("管理対象外フォルダ (runbook_state.json なし) は安全のため削除できません")

                history_recorded = False
                if bool(body.get("recordHistory", True)):
                    wfs = workflow_map()
                    rec = read_order_state(order_dir, wfs)
                    if rec is not None:
                        append_order_history(base_dir, rec, wfs)
                        history_recorded = True

                deleted: list[str] = []
                shutil.rmtree(order_dir)
                deleted.append(str(order_dir))
                if bool(body.get("deleteZips", True)):
                    for z in companion_zips(base_dir, folder_name):
                        if z.exists():
                            z.unlink()
                            deleted.append(str(z))
                self._send_json({"ok": True, "deleted": deleted, "historyRecorded": history_recorded})
                return

            if path == "/api/open-history":
                base_dir = resolve_base_dir(body.get("baseDir"), state.default_base_dir)
                csv_path = base_dir / HISTORY_CSV_NAME
                if not csv_path.exists():
                    raise BadRequestError("まだ完了履歴 (_order_history.csv) が作成されていません")
                info = self._open_local_path(csv_path, select=False)
                self._send_json({"ok": True, **info})
                return

            if path == "/api/maintenance":
                task = str(body.get("task") or "")
                entry = MAINTENANCE_TASKS.get(task)
                if not entry:
                    raise BadRequestError(f"許可されていないメンテナンスタスクです: {task}")
                cmd, cwd = entry
                res = run_tool_command(cmd, cwd=cwd, timeout=300)
                self._send_json({**res, "task": task})
                return

            self._send_json({"ok": False, "error": f"Unknown endpoint: {path}"}, 404)
        except ConflictError as exc:
            self._send_json({"ok": False, "error": str(exc)}, 409)
        except BadRequestError as exc:
            self._send_json({"ok": False, "error": str(exc)}, 400)
        except Exception as exc:
            self._send_json({"ok": False, "error": str(exc)}, 500)


def check_existing_server(port: int) -> bool:
    url = f"http://127.0.0.1:{port}/api/health"
    try:
        with urllib.request.urlopen(url, timeout=0.5) as resp:
            if resp.status == 200:
                data = json.loads(resp.read().decode("utf-8"))
                return data.get("app") == APP_ID
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError):
        return False
    return False


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Start the higash ai cross-project RunBook Hub server.")
    parser.add_argument("--port", type=int, default=18700, help="Port on 127.0.0.1 (0 for random free port)")
    parser.add_argument("--no-browser", action="store_true", help="Do not open browser or Explorer windows")
    parser.add_argument("--idle-timeout", type=float, default=12.0, help="Client heartbeat expiry in seconds (0 disables auto-stop)")
    parser.add_argument("--reload-grace", type=float, default=6.0, help="Seconds to wait after last disconnect before auto-stop")
    parser.add_argument("--default-base-dir", default=None, help="Default parent folder for client cases")
    parser.add_argument("--console", action="store_true", help="Keep console window attached (used by .bat launcher)")
    args = parser.parse_args(argv)

    explicit_base_dir = args.default_base_dir is not None
    base_dir = Path(args.default_base_dir) if explicit_base_dir else detect_default_base_dir()

    if args.port != 0 and not args.no_browser and check_existing_server(args.port):
        url = f"http://127.0.0.1:{args.port}/"
        print(f"RunBook Hub already running at {url}. Opening browser...")
        webbrowser.open(url)
        return 0

    hub_state = HubState(
        default_base_dir=base_dir,
        explicit_base_dir=explicit_base_dir,
        no_browser=args.no_browser,
        idle_timeout=args.idle_timeout,
        reload_grace=args.reload_grace,
    )
    server = HubHTTPServer(("127.0.0.1", args.port), HubHandler, hub_state)
    url = f"http://127.0.0.1:{hub_state.port}/"

    def watchdog() -> None:
        while True:
            time.sleep(0.5)
            if hub_state.should_shutdown():
                print("All browser tabs closed. Stopping RunBook Hub...")
                server.shutdown()
                return

    threading.Thread(target=watchdog, daemon=True).start()
    print(f"higash ai RunBook Hub listening at {url}", flush=True)
    if not args.no_browser:
        print("Close the browser tab (or click 'サーバー終了') to stop this server.", flush=True)
        threading.Timer(0.25, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping RunBook Hub...")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
