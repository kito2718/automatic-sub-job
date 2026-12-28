#!/usr/bin/env python3
"""Playwright E2E and API security tests for PJ-007 RunBook.html & RunBook_server.py."""

from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
import tempfile
import time
import unittest
import urllib.error
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

PROJECT_DIR = Path(__file__).resolve().parents[2]
RUNBOOK_HTML = PROJECT_DIR / "RunBook.html"
SERVER_SCRIPT = PROJECT_DIR / "tools" / "RunBook_server.py"
DEMO_PUBLIC = PROJECT_DIR / "demo" / "bilingual-lp" / "public"
ARTIFACT_SHOT = Path(
    r"C:\Users\jun\.gemini\antigravity\brain\9fa72b12-fd89-4f65-b688-1ff21096f76e\scratch\runbook_cockpit_preview.png"
)


def _start_server(base_dir: Path, idle_timeout: float = 0.0, reload_grace: float = 1.0) -> tuple[subprocess.Popen[str], str]:
    proc = subprocess.Popen(
        [
            sys.executable,
            str(SERVER_SCRIPT),
            "--port",
            "0",
            "--no-browser",
            "--idle-timeout",
            str(idle_timeout),
            "--reload-grace",
            str(reload_grace),
            "--default-base-dir",
            str(base_dir),
        ],
        cwd=str(PROJECT_DIR),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    assert proc.stdout is not None
    deadline = time.time() + 10.0
    url = ""
    while time.time() < deadline:
        line = proc.stdout.readline()
        if not line:
            if proc.poll() is not None:
                raise RuntimeError(f"RunBook_server.py exited early with code {proc.returncode}")
            time.sleep(0.05)
            continue
        m = re.search(r"http://127\.0\.0\.1:\d+/", line)
        if m:
            url = m.group(0)
            break
    if not url:
        proc.kill()
        raise RuntimeError("Could not detect RunBook_server.py URL")
    return proc, url


def _http_json(method: str, url: str, payload: dict | None = None) -> tuple[int, dict]:
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers = {"Content-Type": "application/json"} if payload is not None else {}
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        try:
            body = err.read().decode("utf-8", errors="replace")
            return err.code, json.loads(body) if body.startswith("{") else {"raw": body}
        finally:
            err.close()


def _copy_clean_demo_public(dst_public: Path) -> None:
    dst_public.mkdir(parents=True, exist_ok=True)
    for item in DEMO_PUBLIC.rglob("*"):
        if not item.is_file():
            continue
        rel = item.relative_to(DEMO_PUBLIC)
        out = dst_public / rel
        out.parent.mkdir(parents=True, exist_ok=True)
        if item.suffix.lower() in {".html", ".css", ".js", ".xml", ".txt", ".json", ".svg"}:
            text = item.read_text(encoding="utf-8")
            text = text.replace("茶寮 季の葉", "田中整体院").replace("Saryo KINOHA", "Tanaka Clinic")
            # Keep URL style clean and HTML-suffixed
            out.write_text(text, encoding="utf-8")
        else:
            shutil.copy2(item, out)


class TestRunBookStandaloneAndCockpit(unittest.TestCase):
    def test_file_standalone_mode(self) -> None:
        self.assertTrue(RUNBOOK_HTML.exists(), f"Missing {RUNBOOK_HTML}")
        console_errors: list[str] = []
        page_errors: list[str] = []

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page(viewport={"width": 1440, "height": 900})
            page.on(
                "console",
                lambda m: console_errors.append(m.text) if m.type == "error" else None,
            )
            page.on("pageerror", lambda e: page_errors.append(str(e)))

            page.goto(RUNBOOK_HTML.resolve().as_uri(), wait_until="load")
            page.click("#reset-btn")

            # Standalone mode badge shown, server-only controls hidden
            self.assertIn("閲覧・コピー専用モード", page.inner_text("#server-status-pill"))
            self.assertTrue(page.is_hidden("#case-bar"))
            self.assertTrue(page.is_hidden("#btn-init-workspace"))

            # PC overflow check
            self.assertFalse(
                page.evaluate("document.documentElement.scrollWidth > window.innerWidth"),
                "PC (1440px) standalone has horizontal overflow",
            )

            # Fill case variables for Coconala bilingual (full-width Japanese case name)
            page.fill("#var-case-slug", "20261228-田中整体")
            page.select_option("#var-channel", "coconala")
            page.select_option("#var-plan", "lp-bilingual")
            page.fill("#var-palette", "P071")

            cmd_init = page.inner_text("#cmd-init")
            cmd_verify = page.inner_text("#cmd-final-verify")
            msg_first = page.inner_text("#msg-first")

            self.assertIn(r'init_case_workspace.bat "D:\temp\20261228-田中整体-lp"', cmd_init)
            self.assertNotIn(" pf", cmd_init)
            self.assertNotIn(" direct", cmd_init)
            self.assertIn("--palette-id P071", cmd_init)
            self.assertIn("--bilingual", cmd_init)
            self.assertIn(r'verify_delivery.bat "D:\temp\20261228-田中整体-lp" --zip-path', cmd_verify)
            self.assertIn("20261228-田中整体-lp-delivery.zip", cmd_verify)
            self.assertNotIn("higash-lp-palette.pages.dev", msg_first)
            self.assertIn("配色見本.zip", msg_first)
            self.assertTrue(page.is_hidden("#pj004-handoff"))

            # Switch to BOOTH -> previewer URL included in 1st-contact text
            page.select_option("#var-channel", "booth")
            self.assertIn("https://higash-lp-palette.pages.dev", page.inner_text("#msg-first"))

            # Switch to Lancers Standard -> PJ-004 handoff banner visible
            page.select_option("#var-channel", "lancers")
            page.select_option("#var-plan", "lancers-standard")
            self.assertFalse(page.is_hidden("#pj004-handoff"))

            # Mobile overflow check
            mobile_page = browser.new_page(viewport={"width": 390, "height": 844})
            mobile_page.on("pageerror", lambda e: page_errors.append(str(e)))
            mobile_page.goto(RUNBOOK_HTML.resolve().as_uri(), wait_until="load")
            self.assertFalse(
                mobile_page.evaluate("document.documentElement.scrollWidth > window.innerWidth"),
                "Mobile (390px) standalone has horizontal overflow",
            )
            browser.close()

        self.assertEqual(console_errors, [], f"Console errors: {console_errors}")
        self.assertEqual(page_errors, [], f"Page errors: {page_errors}")

    def test_cockpit_server_full_step1_to_step6_e2e(self) -> None:
        ARTIFACT_SHOT.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix="pj007_runbook_e2e_") as td:
            base_dir = Path(td).resolve()
            proc, url = _start_server(base_dir, idle_timeout=0.0)
            console_errors: list[str] = []
            page_errors: list[str] = []
            try:
                with sync_playwright() as p:
                    browser = p.chromium.launch(headless=True)
                    page = browser.new_page(viewport={"width": 1440, "height": 900})
                    page.on(
                        "console",
                        lambda m: console_errors.append(m.text) if m.type == "error" else None,
                    )
                    page.on("pageerror", lambda e: page_errors.append(str(e)))

                    page.goto(url, wait_until="load")
                    page.wait_for_function(
                        "() => document.getElementById('server-status-pill').textContent.includes('ローカル実行モード')"
                    )
                    self.assertFalse(page.is_hidden("#case-bar"))
                    self.assertFalse(
                        page.evaluate("document.documentElement.scrollWidth > window.innerWidth"),
                        "PC (1440px) cockpit has horizontal overflow",
                    )

                    # Case 1: 田中整体 (bilingual so demo en/index.html matches)
                    slug1 = "20261228-田中整体"
                    page.fill("#var-case-slug", slug1)
                    page.fill("#var-site-name", "田中整体院")
                    page.select_option("#var-channel", "coconala")
                    page.select_option("#var-plan", "lp-bilingual")
                    page.select_option("#var-style", "T10 和モダン系")
                    page.fill("#var-palette", "P071")
                    page.fill("#var-notes", "12/28 受注メモテスト")
                    page.click("#btn-save-case")
                    page.wait_for_function("() => document.getElementById('case-select').options.length >= 2")

                    # Step 1: Create workspace
                    page.click("#btn-init-workspace")
                    page.wait_for_function("() => document.getElementById('log-step1').textContent.includes('[OK]')")
                    ws1 = base_dir / f"{slug1}-lp"
                    self.assertTrue((ws1 / "site.json").exists())
                    self.assertTrue((ws1 / "README_DELIVERY.md").exists())
                    self.assertTrue((ws1 / "public" / "assets").exists())

                    # Case 2: 山田カフェ -> switch back to Case 1 after reload
                    slug2 = "20261228-山田カフェ"
                    page.click("#btn-new-case")
                    page.fill("#var-case-slug", slug2)
                    page.fill("#var-site-name", "山田カフェ")
                    page.select_option("#var-channel", "booth")
                    page.fill("#var-notes", "BOOTH案件メモ")
                    page.click("#btn-save-case")
                    page.wait_for_function("() => document.getElementById('case-select').options.length >= 3")

                    page.reload(wait_until="load")
                    page.wait_for_function("() => document.getElementById('case-select').options.length >= 3")
                    cases_index = json.loads((base_dir / "_pj007_cases.json").read_text(encoding="utf-8"))
                    self.assertIn(slug1, cases_index)
                    self.assertIn(slug2, cases_index)

                    # Switch back to Case 1
                    page.select_option("#case-select", slug1)
                    page.wait_for_function("() => document.getElementById('var-site-name').value === '田中整体院'")
                    self.assertEqual(page.input_value("#var-notes"), "12/28 受注メモテスト")

                    # Copy clean demo LP files into ws1/public before running SEO + QA
                    _copy_clean_demo_public(ws1 / "public")

                    # Step 3: Run SEO/OGP/WebP generation
                    page.click("#btn-generate-seo")
                    page.wait_for_function(
                        "() => document.getElementById('log-step3').classList.contains('is-ok')",
                        timeout=30000,
                    )
                    for fname in ("assets/ogp.png", "favicon.ico", "sitemap.xml", "robots.txt"):
                        self.assertTrue((ws1 / "public" / fname).exists(), f"Missing {fname}")

                    # Step 4: Capture 3-size screenshots & preview QA
                    page.click("#btn-verify-preview")
                    page.wait_for_function(
                        """() => {
                            const imgs = [...document.querySelectorAll('#preview-gallery img')];
                            return imgs.length === 3 && imgs.every(img => img.complete && img.naturalWidth > 0);
                        }""",
                        timeout=60000,
                    )

                    # Step 5: Build delivery ZIP & run final verification
                    page.click("#btn-make-delivery-zip")
                    page.wait_for_function(
                        "() => document.getElementById('log-step5').textContent.includes('完成ZIPを作成しました')",
                        timeout=30000,
                    )
                    delivery_zip = base_dir / f"{slug1}-lp-delivery.zip"
                    self.assertTrue(delivery_zip.exists())

                    page.click("#btn-verify-delivery")
                    page.wait_for_function(
                        "() => document.getElementById('qa-result-final').textContent.includes('PASS:')",
                        timeout=60000,
                    )
                    self.assertIn("PASS:", page.inner_text("#qa-result-final"))

                    # Visual snapshot around Step 4/5 cockpit area + top view
                    page.evaluate("window.scrollTo(0, 0)")
                    page.screenshot(path=str(ARTIFACT_SHOT), full_page=True)

                    # Mobile overflow check in server mode (with screenshots & QA visible!)
                    mobile = browser.new_page(viewport={"width": 390, "height": 844})
                    mobile.on("pageerror", lambda e: page_errors.append(str(e)))
                    mobile.goto(url, wait_until="load")
                    mobile.wait_for_function(
                        "() => document.getElementById('server-status-pill').textContent.includes('ローカル実行モード')"
                    )
                    mobile.select_option("#case-select", slug1)
                    mobile.wait_for_function("() => document.querySelectorAll('#preview-gallery img').length === 3")
                    self.assertFalse(
                        mobile.evaluate("document.documentElement.scrollWidth > window.innerWidth"),
                        "Mobile (390px) cockpit has horizontal overflow",
                    )
                    mobile.close()

                    # Step 6: Cleanup via confirmation modal
                    page.click("#btn-cleanup")
                    page.wait_for_selector("#cleanup-modal:not(.is-hidden)")
                    page.fill("#cleanup-confirm-input", slug1)
                    page.click("#cleanup-confirm-btn")
                    page.wait_for_function(
                        "() => document.getElementById('log-step6').textContent.includes('後片付けが完了しました')"
                    )
                    self.assertFalse(ws1.exists(), "Workspace should be deleted after cleanup")
                    self.assertFalse(delivery_zip.exists(), "Delivery ZIP should be deleted after cleanup")

                    browser.close()
            finally:
                try:
                    _http_json("POST", f"{url}api/shutdown", {})
                except Exception:
                    pass
                try:
                    proc.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    proc.kill()
                if proc.stdout is not None:
                    proc.stdout.close()

        self.assertEqual(console_errors, [], f"Console errors: {console_errors}")
        self.assertEqual(page_errors, [], f"Page errors: {page_errors}")

    def test_security_guards_and_auto_shutdown(self) -> None:
        with tempfile.TemporaryDirectory(prefix="pj007_runbook_sec_") as td:
            base_dir = Path(td).resolve()
            proc, url = _start_server(base_dir, idle_timeout=2.0, reload_grace=1.0)
            try:
                # Keep alive with heartbeat
                st, _ = _http_json("POST", f"{url}api/heartbeat", {"clientId": "sec_test"})
                self.assertEqual(st, 200)

                # Path traversal blocked
                st_bad, body_bad = _http_json(
                    "POST",
                    f"{url}api/init-workspace",
                    {"baseDir": str(base_dir), "caseSlug": "../evil"},
                )
                self.assertEqual(st_bad, 400)
                self.assertFalse(body_bad.get("ok", True))

                # Create valid workspace then reject cleanup with mismatched confirmSlug
                slug = "guard-test"
                st_ok, _ = _http_json(
                    "POST",
                    f"{url}api/init-workspace",
                    {"baseDir": str(base_dir), "caseSlug": slug},
                )
                self.assertEqual(st_ok, 200)
                ws = base_dir / f"{slug}-lp"
                self.assertTrue(ws.exists())

                st_cl, _ = _http_json(
                    "POST",
                    f"{url}api/cleanup",
                    {"baseDir": str(base_dir), "caseSlug": slug, "confirmSlug": "wrong-slug"},
                )
                self.assertEqual(st_cl, 400)
                self.assertTrue(ws.exists(), "Workspace must survive mismatched confirmSlug")

                # Disconnect should trigger auto-shutdown after reload_grace
                st_dc, _ = _http_json("POST", f"{url}api/disconnect", {"clientId": "sec_test"})
                self.assertEqual(st_dc, 200)
                rc = proc.wait(timeout=6.0)
                self.assertEqual(rc, 0, "Server should auto-exit cleanly after last client disconnects")
            finally:
                if proc.poll() is None:
                    proc.kill()
                if proc.stdout is not None:
                    proc.stdout.close()


if __name__ == "__main__":
    unittest.main()
