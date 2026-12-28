#!/usr/bin/env python3
"""PJ-007 RunBook Local Cockpit Server.

Zero-dependency (Python stdlib only) HTTP server strictly bound to 127.0.0.1.
Powers RunBook.html with 1-click Step 1-6 workspace actions, multi-case state
persistence under <baseDir>/_pj007_cases.json, inline screenshot previews,
and automatic shutdown when the browser tab closes.

Usage:
  python tools/RunBook_server.py
  python tools/RunBook_server.py --port 0 --no-browser --default-base-dir D:\\temp
"""

from __future__ import annotations

import argparse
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

TOOLS_DIR = Path(__file__).resolve().parent
PROJECT_DIR = TOOLS_DIR.parent
RUNBOOK_HTML = PROJECT_DIR / "RunBook.html"
CASES_INDEX_NAME = "_pj007_cases.json"
CASE_STATE_NAME = "runbook_state.json"
APP_ID = "pj007-runbook"

SCREENSHOT_WHITELIST = (
    "preview_pc_1440.png",
    "preview_tablet_768.png",
    "preview_mobile_390.png",
)

INVALID_SLUG_CHARS = set('\\/:*?"<>|')

MAINTENANCE_TASKS: dict[str, list[str]] = {
    "thumbnails": [sys.executable, str(PROJECT_DIR / "listing_kit" / "generate_listing_thumbnails.py")],
    "pdfs": [sys.executable, str(PROJECT_DIR / "listing_kit" / "build_pdfs.py")],
    "build_previewer": [sys.executable, str(PROJECT_DIR / "palette-previewer" / "build_previewer_assets.py")],
    "unittest": [sys.executable, "-m", "unittest", "discover", "-s", str(TOOLS_DIR / "tests"), "-v"],
}

if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))
import init_case_workspace  # noqa: E402


class BadRequestError(ValueError):
    """Raised when an API request fails validation or security checks."""


def utc_now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()


def validate_case_slug(raw: str) -> str:
    slug = (raw or "").strip()
    if not slug or slug == "<案件名>":
        raise BadRequestError("案件名を入力してください (例: 20261228-田中整体)")
    if slug in (".", "..") or ".." in slug:
        raise BadRequestError("案件名に '..' は使用できません")
    if any(ch in INVALID_SLUG_CHARS or ord(ch) < 32 for ch in slug):
        raise BadRequestError('案件名に使用できない文字 (\\ / : * ? " < > |) が含まれています')
    if slug.endswith(".") or slug.endswith(" "):
        raise BadRequestError("案件名の末尾にドットや空白は使用できません")
    return slug


def resolve_base_dir(raw: str | None, default_base_dir: Path) -> Path:
    text = (raw or "").strip()
    target = Path(text) if text else default_base_dir
    if not target.is_absolute():
        raise BadRequestError("親作業フォルダは絶対パスで指定してください (例: D:\\temp)")
    resolved = target.resolve()
    if len(resolved.parts) < 2:
        raise BadRequestError("ドライブ直下は親作業フォルダとして指定できません")
    return resolved


def resolve_case_paths(
    base_dir_raw: str | None,
    case_slug_raw: str,
    default_base_dir: Path,
) -> tuple[str, Path, Path, Path, Path]:
    slug = validate_case_slug(case_slug_raw)
    base_dir = resolve_base_dir(base_dir_raw, default_base_dir)
    work_dir = (base_dir / f"{slug}-lp").resolve()
    if work_dir.parent != base_dir or not work_dir.name.endswith("-lp") or len(work_dir.parts) < 3:
        raise BadRequestError("不正な作業フォルダパスが検出されました")
    preview_zip = (base_dir / f"{slug}-lp-preview.zip").resolve()
    delivery_zip = (base_dir / f"{slug}-lp-delivery.zip").resolve()
    if preview_zip.parent != base_dir or delivery_zip.parent != base_dir:
        raise BadRequestError("不正なZIPパスが検出されました")
    return slug, base_dir, work_dir, preview_zip, delivery_zip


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


def list_screenshots(work_dir: Path) -> list[dict[str, Any]]:
    qa_dir = work_dir / "qa_output"
    items: list[dict[str, Any]] = []
    for name in SCREENSHOT_WHITELIST:
        p = qa_dir / name
        if p.exists() and p.is_file():
            st = p.stat()
            items.append({"name": name, "sizeBytes": st.st_size, "mtime": int(st.st_mtime * 1000)})
    return items


def build_disk_status(work_dir: Path, preview_zip: Path, delivery_zip: Path) -> dict[str, Any]:
    site_json_path = work_dir / "site.json"
    qa_report_path = work_dir / "qa_output" / "qa_report.json"
    readme_path = work_dir / "README_DELIVERY.md"
    public_index = work_dir / "public" / "index.html"
    return {
        "workDir": str(work_dir),
        "workspaceExists": work_dir.exists(),
        "siteJsonExists": site_json_path.exists(),
        "siteJson": read_json_file(site_json_path, None) if site_json_path.exists() else None,
        "readmeExists": readme_path.exists(),
        "publicIndexExists": public_index.exists(),
        "previewZipPath": str(preview_zip),
        "previewZipExists": preview_zip.exists(),
        "previewZipSizeBytes": preview_zip.stat().st_size if preview_zip.exists() else 0,
        "deliveryZipPath": str(delivery_zip),
        "deliveryZipExists": delivery_zip.exists(),
        "deliveryZipSizeBytes": delivery_zip.stat().st_size if delivery_zip.exists() else 0,
        "screenshots": list_screenshots(work_dir),
        "qaReport": read_json_file(qa_report_path, None) if qa_report_path.exists() else None,
    }


def run_tool_command(cmd: list[str], timeout: int = 180) -> dict[str, Any]:
    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    env["PYTHONIOENCODING"] = "utf-8"
    try:
        proc = subprocess.run(
            cmd,
            cwd=str(PROJECT_DIR),
            env=env,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=timeout,
            check=False,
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


def create_delivery_zip(work_dir: Path, zip_path: Path) -> dict[str, Any]:
    public_dir = work_dir / "public"
    readme_path = work_dir / "README_DELIVERY.md"
    if not public_dir.exists():
        raise BadRequestError(f"public フォルダが見つかりません: {public_dir}")
    if not readme_path.exists():
        raise BadRequestError(f"README_DELIVERY.md が見つかりません: {readme_path}")

    zip_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_zip = zip_path.with_suffix(".zip.tmp")
    count = 0
    try:
        with zipfile.ZipFile(tmp_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
            zf.write(readme_path, arcname="README_DELIVERY.md")
            count += 1
            for item in sorted(public_dir.rglob("*")):
                if item.is_file():
                    rel = item.relative_to(work_dir).as_posix()
                    zf.write(item, arcname=rel)
                    count += 1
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


class RunBookState:
    def __init__(
        self,
        default_base_dir: Path,
        no_browser: bool,
        idle_timeout: float,
        reload_grace: float,
    ) -> None:
        self.default_base_dir = default_base_dir.resolve()
        self.no_browser = no_browser
        self.idle_timeout = idle_timeout
        self.reload_grace = reload_grace
        self.lock = threading.Lock()
        self.cases_lock = threading.Lock()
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

    def load_cases_index(self, base_dir: Path) -> dict[str, dict[str, Any]]:
        raw = read_json_file(base_dir / CASES_INDEX_NAME, {})
        if not isinstance(raw, dict):
            return {}
        return raw

    def save_cases_index(self, base_dir: Path, data: dict[str, dict[str, Any]]) -> None:
        write_json_file(base_dir / CASES_INDEX_NAME, data)


class RunBookHTTPServer(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def __init__(self, server_address: tuple[str, int], handler_cls: type[http.server.BaseHTTPRequestHandler], app_state: RunBookState) -> None:
        super().__init__(server_address, handler_cls)
        self.app_state = app_state
        app_state.port = self.server_address[1]


class RunBookHandler(http.server.BaseHTTPRequestHandler):
    server: RunBookHTTPServer

    def log_message(self, format: str, *args: Any) -> None:
        # Keep console quiet unless error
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
        length_raw = self.headers.get("Content-Length", "0")
        try:
            length = int(length_raw)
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
        if self.server.app_state.no_browser:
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
        state = self.server.app_state

        try:
            if path in ("/", "/RunBook.html"):
                if not RUNBOOK_HTML.exists():
                    self._send_json({"ok": False, "error": "RunBook.html not found"}, 404)
                    return
                self._send_bytes(RUNBOOK_HTML.read_bytes(), "text/html; charset=utf-8")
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
                        "projectDir": str(PROJECT_DIR),
                    }
                )
                return

            if path == "/api/cases":
                base_dir = resolve_base_dir((qs.get("baseDir") or [None])[0], state.default_base_dir)
                with state.cases_lock:
                    index = state.load_cases_index(base_dir)
                cases: list[dict[str, Any]] = []
                for slug, entry in index.items():
                    if not isinstance(entry, dict):
                        continue
                    try:
                        _, _, work_dir, preview_zip, delivery_zip = resolve_case_paths(str(base_dir), slug, state.default_base_dir)
                        disk = {
                            "workspaceExists": work_dir.exists(),
                            "previewZipExists": preview_zip.exists(),
                            "deliveryZipExists": delivery_zip.exists(),
                            "screenshotCount": len(list_screenshots(work_dir)),
                        }
                    except BadRequestError:
                        continue
                    cases.append({**entry, "caseSlug": slug, "disk": disk})
                cases.sort(key=lambda c: str(c.get("updatedAt", "")), reverse=True)
                self._send_json({"ok": True, "baseDir": str(base_dir), "cases": cases})
                return

            if path == "/api/case":
                base_dir_raw = (qs.get("baseDir") or [None])[0]
                slug_raw = (qs.get("caseSlug") or [""])[0]
                slug, base_dir, work_dir, preview_zip, delivery_zip = resolve_case_paths(
                    base_dir_raw, slug_raw, state.default_base_dir
                )
                with state.cases_lock:
                    index = state.load_cases_index(base_dir)
                saved = index.get(slug)
                ws_state = read_json_file(work_dir / CASE_STATE_NAME, None)
                merged = saved
                if isinstance(ws_state, dict):
                    if not isinstance(merged, dict) or str(ws_state.get("updatedAt", "")) >= str(merged.get("updatedAt", "")):
                        merged = ws_state
                self._send_json(
                    {
                        "ok": True,
                        "caseSlug": slug,
                        "baseDir": str(base_dir),
                        "state": merged,
                        "disk": build_disk_status(work_dir, preview_zip, delivery_zip),
                    }
                )
                return

            if path == "/api/site-json":
                base_dir_raw = (qs.get("baseDir") or [None])[0]
                slug_raw = (qs.get("caseSlug") or [""])[0]
                slug, base_dir, work_dir, _, _ = resolve_case_paths(base_dir_raw, slug_raw, state.default_base_dir)
                site_path = work_dir / "site.json"
                if not site_path.exists():
                    self._send_json({"ok": False, "error": "site.json がまだ作成されていません"}, 404)
                    return
                self._send_json({"ok": True, "caseSlug": slug, "baseDir": str(base_dir), "siteJson": read_json_file(site_path, {})})
                return

            if path == "/api/screenshot":
                base_dir_raw = (qs.get("baseDir") or [None])[0]
                slug_raw = (qs.get("caseSlug") or [""])[0]
                name = (qs.get("name") or [""])[0]
                if name not in SCREENSHOT_WHITELIST:
                    raise BadRequestError("許可されていないスクリーンショット名です")
                _, _, work_dir, _, _ = resolve_case_paths(base_dir_raw, slug_raw, state.default_base_dir)
                img_path = (work_dir / "qa_output" / name).resolve()
                if img_path.parent != (work_dir / "qa_output").resolve() or not img_path.exists():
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
        state = self.server.app_state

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

            if path == "/api/case/save":
                raw_vars = body.get("vars") if isinstance(body.get("vars"), dict) else {}
                slug_raw = str(body.get("caseSlug") or raw_vars.get("caseSlug") or "")
                base_dir_raw = str(body.get("baseDir") or raw_vars.get("baseDir") or "")
                slug, base_dir, work_dir, preview_zip, delivery_zip = resolve_case_paths(
                    base_dir_raw, slug_raw, state.default_base_dir
                )
                steps = body.get("steps") if isinstance(body.get("steps"), dict) else {}
                checks = body.get("checks") if isinstance(body.get("checks"), dict) else {}
                notes = str(body.get("notes") or "")
                done_count = sum(1 for k, v in steps.items() if str(k) in {"1", "2", "3", "4", "5", "6"} and bool(v))
                record = {
                    "caseSlug": slug,
                    "baseDir": str(base_dir),
                    "vars": {**raw_vars, "caseSlug": slug, "baseDir": str(base_dir)},
                    "steps": steps,
                    "checks": checks,
                    "notes": notes,
                    "doneCount": done_count,
                    "updatedAt": utc_now_iso(),
                }
                with state.cases_lock:
                    index = state.load_cases_index(base_dir)
                    index[slug] = record
                    state.save_cases_index(base_dir, index)
                if work_dir.exists():
                    write_json_file(work_dir / CASE_STATE_NAME, record)
                self._send_json(
                    {
                        "ok": True,
                        "record": record,
                        "disk": build_disk_status(work_dir, preview_zip, delivery_zip),
                    }
                )
                return

            if path == "/api/case/delete-record":
                slug = validate_case_slug(str(body.get("caseSlug") or ""))
                base_dir = resolve_base_dir(str(body.get("baseDir") or ""), state.default_base_dir)
                with state.cases_lock:
                    index = state.load_cases_index(base_dir)
                    removed = index.pop(slug, None) is not None
                    if removed:
                        state.save_cases_index(base_dir, index)
                self._send_json({"ok": True, "removed": removed})
                return

            if path == "/api/init-workspace":
                slug, base_dir, work_dir, preview_zip, delivery_zip = resolve_case_paths(
                    body.get("baseDir"), str(body.get("caseSlug") or ""), state.default_base_dir
                )
                site_name = str(body.get("siteName") or "").strip() or "サンプルサイト名"
                base_url = str(body.get("baseUrl") or "").strip() or "https://example.com"
                palette_id = str(body.get("paletteId") or "").strip().upper() or "P001"
                bilingual = bool(body.get("bilingual"))
                force = bool(body.get("force"))
                result = init_case_workspace.init_workspace(
                    target_dir=work_dir,
                    channel="pf",
                    site_name=site_name,
                    base_url=base_url,
                    palette_id=palette_id,
                    bilingual=bilingual,
                    force=force,
                )
                saved_state = body.get("state")
                if isinstance(saved_state, dict):
                    raw_vars = saved_state.get("vars") if isinstance(saved_state.get("vars"), dict) else {}
                    steps = saved_state.get("steps") if isinstance(saved_state.get("steps"), dict) else {}
                    checks = saved_state.get("checks") if isinstance(saved_state.get("checks"), dict) else {}
                    notes = str(saved_state.get("notes") or "")
                    done_count = sum(1 for k, v in steps.items() if str(k) in {"1", "2", "3", "4", "5", "6"} and bool(v))
                    rec = {
                        "caseSlug": slug,
                        "baseDir": str(base_dir),
                        "vars": {**raw_vars, "caseSlug": slug, "baseDir": str(base_dir)},
                        "steps": steps,
                        "checks": checks,
                        "notes": notes,
                        "doneCount": done_count,
                        "updatedAt": utc_now_iso(),
                    }
                    with state.cases_lock:
                        index = state.load_cases_index(base_dir)
                        index[slug] = rec
                        state.save_cases_index(base_dir, index)
                    write_json_file(work_dir / CASE_STATE_NAME, rec)

                opened_info: dict[str, Any] = {"opened": False, "dryRun": state.no_browser}
                if body.get("openFolder"):
                    opened_info = self._open_local_path(work_dir, select=False)
                self._send_json(
                    {
                        "ok": True,
                        "caseSlug": slug,
                        "workDir": str(work_dir),
                        "created": result["created"],
                        "skipped": result["skipped"],
                        "open": opened_info,
                        "disk": build_disk_status(work_dir, preview_zip, delivery_zip),
                    }
                )
                return

            if path == "/api/open-path":
                _, _, work_dir, preview_zip, delivery_zip = resolve_case_paths(
                    body.get("baseDir"), str(body.get("caseSlug") or ""), state.default_base_dir
                )
                target_key = str(body.get("target") or "workdir")
                target_map: dict[str, tuple[Path, bool]] = {
                    "workdir": (work_dir, False),
                    "src_photos": (work_dir / "src_photos", False),
                    "public": (work_dir / "public", False),
                    "qa_output": (work_dir / "qa_output", False),
                    "site_json": (work_dir / "site.json", False),
                    "preview_zip_select": (preview_zip, True),
                    "delivery_zip_select": (delivery_zip, True),
                }
                if target_key not in target_map:
                    raise BadRequestError(f"不正なオープン対象です: {target_key}")
                target_path, use_select = target_map[target_key]
                info = self._open_local_path(target_path, select=use_select)
                self._send_json({"ok": True, **info})
                return

            if path == "/api/site-json":
                _, _, work_dir, preview_zip, delivery_zip = resolve_case_paths(
                    body.get("baseDir"), str(body.get("caseSlug") or ""), state.default_base_dir
                )
                site_cfg = body.get("siteJson")
                if not isinstance(site_cfg, dict):
                    raise BadRequestError("siteJson はJSONオブジェクトである必要があります")
                if not work_dir.exists():
                    raise BadRequestError("先に Step 1 で管理フォルダを作成してください")
                site_path = work_dir / "site.json"
                write_json_file(site_path, site_cfg)
                self._send_json(
                    {
                        "ok": True,
                        "path": str(site_path),
                        "siteJson": site_cfg,
                        "disk": build_disk_status(work_dir, preview_zip, delivery_zip),
                    }
                )
                return

            if path == "/api/generate-seo":
                _, _, work_dir, preview_zip, delivery_zip = resolve_case_paths(
                    body.get("baseDir"), str(body.get("caseSlug") or ""), state.default_base_dir
                )
                site_path = work_dir / "site.json"
                if not site_path.exists():
                    raise BadRequestError("先に Step 1 で管理フォルダを作成して site.json を用意してください")
                cmd = [sys.executable, str(TOOLS_DIR / "generate_seo_assets.py"), "--config", str(site_path)]
                res = run_tool_command(cmd)
                self._send_json(
                    {
                        **res,
                        "command": " ".join(cmd),
                        "disk": build_disk_status(work_dir, preview_zip, delivery_zip),
                    }
                )
                return

            if path in ("/api/verify-preview", "/api/verify-delivery"):
                _, _, work_dir, preview_zip, delivery_zip = resolve_case_paths(
                    body.get("baseDir"), str(body.get("caseSlug") or ""), state.default_base_dir
                )
                public_dir = work_dir / "public"
                if not public_dir.exists():
                    raise BadRequestError("public フォルダが見つかりません")
                cmd = [
                    sys.executable,
                    str(TOOLS_DIR / "verify_and_capture_lp.py"),
                    "--public-dir",
                    str(public_dir),
                    "--out-dir",
                    str(work_dir / "qa_output"),
                    "--readme",
                    str(work_dir / "README_DELIVERY.md"),
                    "--channel",
                    "pf",
                ]
                if path == "/api/verify-delivery":
                    cmd.extend(["--zip-path", str(delivery_zip)])
                res = run_tool_command(cmd, timeout=240)
                qa_report = read_json_file(work_dir / "qa_output" / "qa_report.json", None)
                self._send_json(
                    {
                        **res,
                        "qaReport": qa_report,
                        "screenshots": list_screenshots(work_dir),
                        "disk": build_disk_status(work_dir, preview_zip, delivery_zip),
                    }
                )
                return

            if path == "/api/make-zip":
                _, _, work_dir, preview_zip, delivery_zip = resolve_case_paths(
                    body.get("baseDir"), str(body.get("caseSlug") or ""), state.default_base_dir
                )
                kind = str(body.get("kind") or "delivery")
                if kind not in ("preview", "delivery"):
                    raise BadRequestError("kind は 'preview' または 'delivery' を指定してください")
                target_zip = preview_zip if kind == "preview" else delivery_zip
                zip_info = create_delivery_zip(work_dir, target_zip)
                self._send_json(
                    {
                        **zip_info,
                        "kind": kind,
                        "disk": build_disk_status(work_dir, preview_zip, delivery_zip),
                    }
                )
                return

            if path == "/api/cleanup":
                slug, base_dir, work_dir, preview_zip, delivery_zip = resolve_case_paths(
                    body.get("baseDir"), str(body.get("caseSlug") or ""), state.default_base_dir
                )
                confirm_slug = str(body.get("confirmSlug") or "").strip()
                if confirm_slug != slug:
                    raise BadRequestError("確認用の案件名が一致しないため、削除を中止しました")
                delete_zips = bool(body.get("deleteZips", True))
                remove_record = bool(body.get("removeRecord", True))

                deleted: list[str] = []
                if work_dir.exists():
                    shutil.rmtree(work_dir)
                    deleted.append(str(work_dir))
                if delete_zips:
                    for z in (preview_zip, delivery_zip):
                        if z.exists():
                            z.unlink()
                            deleted.append(str(z))
                if remove_record:
                    with state.cases_lock:
                        index = state.load_cases_index(base_dir)
                        if index.pop(slug, None) is not None:
                            state.save_cases_index(base_dir, index)
                            deleted.append(f"record:{slug}")

                self._send_json(
                    {
                        "ok": True,
                        "deleted": deleted,
                        "disk": build_disk_status(work_dir, preview_zip, delivery_zip),
                    }
                )
                return

            if path == "/api/maintenance":
                task = str(body.get("task") or "")
                cmd = MAINTENANCE_TASKS.get(task)
                if not cmd:
                    raise BadRequestError(f"許可されていないメンテナンスタスクです: {task}")
                res = run_tool_command(cmd, timeout=300)
                self._send_json({**res, "task": task})
                return

            self._send_json({"ok": False, "error": f"Unknown endpoint: {path}"}, 404)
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
    parser = argparse.ArgumentParser(description="Start the local PJ-007 RunBook server.")
    parser.add_argument("--port", type=int, default=18707, help="Port on 127.0.0.1 (0 for random free port)")
    parser.add_argument("--no-browser", action="store_true", help="Do not open browser or Explorer windows")
    parser.add_argument("--idle-timeout", type=float, default=12.0, help="Client heartbeat expiry in seconds (0 disables auto-stop)")
    parser.add_argument("--reload-grace", type=float, default=6.0, help="Seconds to wait after last disconnect before auto-stop")
    parser.add_argument("--default-base-dir", default=r"D:\temp", help="Default parent workspace directory")
    args = parser.parse_args(argv)

    if args.port != 0 and not args.no_browser and check_existing_server(args.port):
        url = f"http://127.0.0.1:{args.port}/"
        print(f"RunBook server already running at {url}. Opening browser...")
        webbrowser.open(url)
        return 0

    app_state = RunBookState(
        default_base_dir=Path(args.default_base_dir),
        no_browser=args.no_browser,
        idle_timeout=args.idle_timeout,
        reload_grace=args.reload_grace,
    )
    server = RunBookHTTPServer(("127.0.0.1", args.port), RunBookHandler, app_state)
    url = f"http://127.0.0.1:{app_state.port}/"

    def watchdog() -> None:
        while True:
            time.sleep(0.5)
            if app_state.should_shutdown():
                print("All browser tabs closed. Stopping RunBook server...")
                server.shutdown()
                return

    watcher = threading.Thread(target=watchdog, daemon=True)
    watcher.start()

    print(f"PJ-007 RunBook server listening at {url}", flush=True)
    if not args.no_browser:
        print("Close the browser tab (or click 'サーバー終了') to stop this server.", flush=True)
        threading.Timer(0.25, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping RunBook server...")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
