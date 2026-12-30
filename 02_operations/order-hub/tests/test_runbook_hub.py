#!/usr/bin/env python3
"""End-to-end, portability, and security tests for 02_operations/order-hub."""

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

HUB_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = HUB_DIR.parents[1]
SERVER_SCRIPT = HUB_DIR / "RunBookHub_server.py"
HUB_HTML = HUB_DIR / "RunBookHub.html"
HUB_BAT = HUB_DIR / "RunBookHub.bat"
WORKFLOWS_DIR = HUB_DIR / "workflows"
DEMO_PUBLIC = REPO_ROOT / "01_projects" / "PJ-007_lp-creation-service" / "demo" / "bilingual-lp" / "public"
ARTIFACT_SHOT = Path(
    r"C:\Users\jun\.gemini\antigravity\brain\9fa72b12-fd89-4f65-b688-1ff21096f76e\scratch\runbook_hub_preview.png"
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
        cwd=str(HUB_DIR),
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
                raise RuntimeError(f"RunBookHub_server.py exited early: {proc.returncode}")
            time.sleep(0.05)
            continue
        m = re.search(r"http://127\.0\.0\.1:\d+/", line)
        if m:
            url = m.group(0)
            break
    if not url:
        proc.kill()
        raise RuntimeError("Could not detect RunBookHub_server.py URL")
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
            txt = item.read_text(encoding="utf-8")
            txt = txt.replace("茶寮 季の葉", "田中整体院").replace("Saryo KINOHA", "Tanaka Clinic")
            out.write_text(txt, encoding="utf-8")
        else:
            shutil.copy2(item, out)


class TestRunBookHub(unittest.TestCase):
    def test_portability_workflows_and_bat(self) -> None:
        wf_files = sorted(WORKFLOWS_DIR.glob("*.json"))
        self.assertGreaterEqual(len(wf_files), 4)
        ids = set()
        for wf_path in wf_files:
            data = json.loads(wf_path.read_text(encoding="utf-8"))
            self.assertIn("id", data)
            self.assertIn("steps", data)
            ids.add(data["id"])
        self.assertTrue({"PJ-007", "PJ-004", "PJ-005", "GENERIC"}.issubset(ids))

        # No hardcoded machine/user paths in order-hub files (excluding this test)
        for p in HUB_DIR.rglob("*"):
            if not p.is_file() or p.suffix.lower() not in {".py", ".html", ".json", ".bat", ".md"}:
                continue
            if "tests" in p.parts:
                continue
            text = p.read_text(encoding="utf-8", errors="ignore")
            self.assertNotIn("BizOwn", text, f"Hardcoded local path found in {p}")

        # Pure ASCII + CRLF check on RunBookHub.bat
        raw_bat = HUB_BAT.read_bytes()
        self.assertTrue(all(b < 128 for b in raw_bat), "RunBookHub.bat must be pure ASCII")
        self.assertNotIn(b"\n", raw_bat.replace(b"\r\n", b""), "RunBookHub.bat must use CRLF")

        # Ensure deprecated archive name 配色見本.zip is fully unified to 配色見本HTML.zip
        pj007_dir = REPO_ROOT / "01_projects" / "PJ-007_lp-creation-service"
        for root in (HUB_DIR, pj007_dir):
            for p in root.rglob("*"):
                if not p.is_file() or p.suffix.lower() not in {".py", ".html", ".json", ".bat", ".md", ".css", ".js", ".svg"}:
                    continue
                if "tests" in p.parts:
                    continue
                self.assertNotIn(
                    "配色見本.zip",
                    p.read_text(encoding="utf-8", errors="ignore"),
                    f"Deprecated 配色見本.zip found in {p}",
                )

    def test_cross_project_e2e_pj007_pj004_handoff_and_cleanup(self) -> None:
        ARTIFACT_SHOT.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(prefix="rbhub_e2e_") as td:
            base_dir = Path(td).resolve()
            proc, url = _start_server(base_dir, idle_timeout=0.0)
            console_errors: list[str] = []
            page_errors: list[str] = []
            try:
                with sync_playwright() as p:
                    browser = p.chromium.launch(headless=True)
                    page = browser.new_page(viewport={"width": 1440, "height": 900})
                    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
                    page.on("pageerror", lambda e: page_errors.append(str(e)))

                    page.goto(url, wait_until="load")
                    page.wait_for_function(
                        "() => document.getElementById('server-status-pill').textContent.includes('ローカル実行モード')"
                    )
                    self.assertFalse(
                        page.evaluate("document.documentElement.scrollWidth > window.innerWidth"),
                        "PC (1440px) has horizontal overflow",
                    )

                    # 1. Create PJ-007 order via New Order modal (folder-first flow!)
                    page.click("#btn-new-order")
                    page.select_option("#new-workflow", "PJ-007")
                    page.fill("#new-case-slug", "20261228-田中整体")
                    page.select_option("#new-channel", "coconala")
                    page.select_option("#new-plan", "lp-bilingual")
                    page.fill("#new-site-name", "田中整体院")
                    page.click("#btn-create-order-submit")

                    folder_007 = "PJ-007_20261228-田中整体-lp"
                    page.wait_for_function(f"() => document.getElementById('active-folder-heading').textContent === '{folder_007}'")
                    ws_007 = base_dir / folder_007
                    self.assertTrue((ws_007 / "runbook_state.json").exists())
                    self.assertTrue((ws_007 / "site.json").exists())
                    self.assertTrue((ws_007 / "README_DELIVERY.md").exists())
                    self.assertFalse((ws_007 / "structure_memo.md").exists())

                    # Verify dynamic Coconala Step 1 wording, alert prompt, and PF compliance (zero external URLs!)
                    s1_text = page.inner_text("#active-step-1")
                    self.assertIn("初回の案内を送付してください", s1_text)
                    self.assertIn("ココナラの規約を守って", s1_text)
                    self.assertIn("ココナラの購入通知・トークルーム", s1_text)
                    for forbidden in ("pages.dev", "zenn.dev", "booth.pm", "higash2026@gmail.com"):
                        self.assertNotIn(forbidden, s1_text)

                    # Verify Step 4 dynamic contactPlace + honorific + FAIL guide + PF-compliant templates
                    s4_text = page.inner_text("#active-step-4")
                    self.assertIn("ココナラのトークルームで送付します", s4_text)
                    self.assertIn("エラー (FAIL) が出た時の対処手順", s4_text)
                    self.assertIn("3サイズ撮影 & 仮検証を実行", s4_text)
                    s4_msg = page.inner_text('#active-step-4 [data-msg-kind="preview"] pre')
                    s5_msg = page.inner_text('#active-step-5 [data-msg-kind="delivery"] pre')
                    self.assertIn("「田中整体院」様のLPの初稿が仕上がりましたので、", s4_msg)
                    self.assertIn("標準2回まで無料", s4_msg)
                    self.assertIn("仮案として補完した", s4_msg)
                    self.assertIn("完成データ一式 (ZIP)", s5_msg)
                    self.assertIn("「田中整体院」様の完成データ一式", s5_msg)
                    for forbidden in ("pages.dev", "zenn.dev", "booth.pm", "higash2026@gmail.com"):
                        self.assertNotIn(forbidden, s4_msg)
                        self.assertNotIn(forbidden, s5_msg)

                    # Verify Step 2 client answer inputs have full width (not 15px checkbox!) & persist across reload
                    cr_width = page.locator('[data-check-input="contactRoute"]').evaluate("el => el.getBoundingClientRect().width")
                    self.assertGreater(cr_width, 200, f"Expected full-width text input, got {cr_width}px")
                    page.fill('[data-check-input="contactRoute"]', "公式LINE https://lin.ee/example")
                    page.fill('[data-check-input="staticPagesInfo"]', "特商法表記・プライバシー")
                    page.wait_for_timeout(550)

                    # Verify Step 2 start-count template exists, uses real dates (no placeholders!), and updates live
                    s2_start_cc = page.inner_text('#active-step-2 [data-msg-kind="start-count"] pre')
                    self.assertIn("件名:", s2_start_cc)
                    self.assertNotIn("pages.dev", s2_start_cc)
                    self.assertNotIn("<本日の日付を記入>", s2_start_cc)
                    self.assertNotIn("<完了予定日を記入>", s2_start_cc)
                    self.assertRegex(s2_start_cc, r"納期カウント開始日: \d{4}年\d{1,2}月\d{1,2}日\(")
                    self.assertRegex(s2_start_cc, r"\(\d{4}年\d{1,2}月\d{1,2}日\(")
                    page.fill('[data-due-date="1"]', "2027-01-15")
                    page.dispatch_event('[data-due-date="1"]', "change")
                    self.assertIn("2027年1月15日(金)", page.inner_text('#active-step-2 [data-msg-kind="start-count"] pre'))
                    page.wait_for_timeout(550)

                    # Toggle S1 checkbox -> collapses & grays out, top Order List turns done & persists across reload
                    page.click('#active-step-1 input[data-step="1"]')
                    page.wait_for_function(
                        f"() => document.querySelector('tr[data-folder=\"{folder_007}\"] .cp-pill.is-done') !== null"
                    )
                    self.assertTrue(page.locator("#active-step-1").evaluate("el => el.classList.contains('is-done')"))
                    self.assertTrue(page.locator("#active-step-1").evaluate("el => el.classList.contains('is-collapsed')"))
                    page.reload(wait_until="load")
                    page.wait_for_selector(f'tr[data-folder="{folder_007}"] .cp-pill.is-done')
                    page.click(f'button[data-row-open="{folder_007}"]')
                    page.wait_for_function(f"() => document.getElementById('active-folder-heading').textContent === '{folder_007}'")
                    self.assertTrue(page.locator("#active-step-1").evaluate("el => el.classList.contains('is-collapsed')"))
                    self.assertEqual(page.input_value('[data-check-input="contactRoute"]'), "公式LINE https://lin.ee/example")
                    self.assertEqual(page.input_value('[data-check-input="staticPagesInfo"]'), "特商法表記・プライバシー")
                    self.assertEqual(page.input_value('[data-due-date="1"]'), "2027-01-15")
                    self.assertIn("2027年1月15日(金)", page.inner_text('#active-step-2 [data-msg-kind="start-count"] pre'))

                    # Briefly switch channel to BOOTH -> expand S1 -> verify exact はじめに.pdf box & start-count previewer URL
                    page.locator("#active-meta-card select").first.select_option("booth")
                    page.click('#active-step-1 button[data-step-toggle="1"]')
                    self.assertFalse(page.locator("#active-step-1").evaluate("el => el.classList.contains('is-collapsed')"))
                    s1_booth = page.inner_text("#active-step-1")
                    self.assertIn("現在は、新規登録が完了しフォルダが作成され、初回案内済みの状態です。", s1_booth)
                    self.assertIn("はじめに.pdfの内容と同じ", s1_booth)
                    self.assertIn("【ご注文情報】", s1_booth)
                    self.assertIn("BOOTH 注文番号", s1_booth)
                    s2_start_bt = page.inner_text('#active-step-2 [data-msg-kind="start-count"] pre')
                    self.assertIn("件名:", s2_start_bt)
                    self.assertIn("https://higash-lp-palette.pages.dev", s2_start_bt)
                    self.assertIn("zenn.dev/rg687076/articles/8f5eae87955745", page.inner_text('#active-step-5 [data-msg-kind="delivery"] pre'))

                    # Verify new BOOTH PJ-007 order auto-completes S1 on creation
                    st_bt, body_bt = _http_json(
                        "POST",
                        f"{url}api/orders/create",
                        {"baseDir": str(base_dir), "workflowId": "PJ-007", "caseSlug": "booth-auto-s1", "channel": "booth", "plan": "lp-only"},
                    )
                    self.assertEqual(st_bt, 201)
                    self.assertTrue(body_bt["order"]["steps"].get("1"))
                    self.assertEqual(body_bt["order"]["doneCount"], 1)
                    shutil.rmtree(base_dir / body_bt["order"]["folderName"])

                    page.locator("#active-meta-card select").first.select_option("coconala")

                    # Verify Step 2 design 3-axis inputs sync bidirectionally with top meta fields & site.json palette_id
                    page.select_option('[data-s2-design="layout"]', "L02 ジグザグ・リズム")
                    page.select_option('[data-s2-design="style"]', "T08 ポップ系")
                    page.fill('[data-s2-design="palette"]', "P051")
                    self.assertEqual(page.input_value('[data-extra-field="layout"]'), "L02 ジグザグ・リズム")
                    self.assertEqual(page.input_value('[data-extra-field="style"]'), "T08 ポップ系")
                    self.assertEqual(page.input_value('[data-extra-field="palette"]'), "P051")
                    self.assertEqual(page.input_value('[data-sj="palette_id"]'), "P051")
                    page.wait_for_timeout(600)
                    site_cfg_disk = json.loads((ws_007 / "site.json").read_text(encoding="utf-8"))
                    self.assertEqual(site_cfg_disk["palette_id"], "P051")

                    # Verify reverse sync: Step 3 site.json palette_id -> Step 2 palette & top meta & runbook_state.json
                    page.locator('#active-step-3 details.panel-details').nth(1).locator('summary').click()
                    page.fill('[data-sj="palette_id"]', "P071")
                    self.assertEqual(page.input_value('[data-s2-design="palette"]'), "P071")
                    self.assertEqual(page.input_value('[data-extra-field="palette"]'), "P071")
                    page.wait_for_timeout(600)
                    state_pal = json.loads((ws_007 / "runbook_state.json").read_text(encoding="utf-8"))
                    site_pal = json.loads((ws_007 / "site.json").read_text(encoding="utf-8"))
                    self.assertEqual(state_pal["vars"]["palette"], "P071")
                    self.assertEqual(site_pal["palette_id"], "P071")
                    # Save via site.json save button with P088 -> both stay synced
                    page.fill('[data-sj="palette_id"]', "P088")
                    page.click('[data-sj-save="1"]')
                    page.wait_for_function("() => document.getElementById('log-step-3').classList.contains('is-ok')")
                    self.assertEqual(page.input_value('[data-s2-design="palette"]'), "P088")
                    self.assertEqual(page.input_value('[data-extra-field="palette"]'), "P088")
                    state_pal2 = json.loads((ws_007 / "runbook_state.json").read_text(encoding="utf-8"))
                    site_pal2 = json.loads((ws_007 / "site.json").read_text(encoding="utf-8"))
                    self.assertEqual(state_pal2["vars"]["palette"], "P088")
                    self.assertEqual(site_pal2["palette_id"], "P088")

                    # Verify Step 3 button label, 3-bullet explanation, site.json placeholders, single check, strict UI order, empty readonly structureMemo, and dynamic AI prompt
                    s3_text = page.inner_text("#active-step-3")
                    self.assertIn("手動修正用(SEO・OGP・WebP一括修正)", page.inner_text('button[data-action-id="pj007_generate_seo"]'))
                    self.assertIn("src_photos/ に写真を追加・差し替えした", s3_text)
                    self.assertIn("site.json の site_name / tagline / badge / pills / palette_id を変えた", s3_text)
                    self.assertIn("base_url やページ構成・日英2言語設定を変えた", s3_text)
                    self.assertIn("例:", page.locator('[data-sj="badge"]').get_attribute("placeholder") or "")
                    self.assertIn("例:", page.locator('[data-sj="pills"]').get_attribute("placeholder") or "")
                    self.assertEqual(page.locator('#active-step-3 input[data-check]').count(), 1)
                    self.assertEqual(page.locator('#active-step-3 input[data-check="s3-1"]').count(), 1)
                    for removed_ck in ("s3-2", "s3-3", "s3-4"):
                        self.assertEqual(page.locator(f'#active-step-3 input[data-check="{removed_ck}"]').count(), 0)
                    s3_order_ok = page.evaluate("""() => {
                        const root = document.getElementById('active-step-3');
                        const sels = [
                            'button[data-action-id="copy_ai_prompt"]',
                            'textarea[data-structure-memo="1"]',
                            'button[data-action-id="open_public"]',
                            'input[data-check="s3-1"]',
                            'input[data-sj="site_name"]',
                            'button[data-action-id="pj007_generate_seo"]',
                            '.callout',
                        ];
                        const els = sels.map((s) => root.querySelector(s));
                        if (els.some((e) => !e)) return { ok: false, missing: sels.filter((_, i) => !els[i]) };
                        for (let i = 0; i < els.length - 1; i++) {
                            const pos = els[i].compareDocumentPosition(els[i + 1]);
                            if (!(pos & Node.DOCUMENT_POSITION_FOLLOWING)) {
                                return { ok: false, badPair: [sels[i], sels[i + 1]] };
                            }
                        }
                        return { ok: true };
                    }""")
                    self.assertTrue(s3_order_ok.get("ok"), f"Step 3 DOM order mismatch: {s3_order_ok}")
                    self.assertIsNotNone(page.locator('[data-structure-memo="1"]').get_attribute("readonly"))
                    self.assertEqual(page.input_value('[data-structure-memo="1"]'), "")
                    self.assertTrue(page.is_disabled('[data-sm-clear="1"]'))
                    self.assertTrue(page.is_disabled('[data-sm-restore="1"]'))
                    page.evaluate("() => { window.__copied = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__copied = t; } } }); }")
                    page.click('button[data-action-id="copy_ai_prompt"]')
                    prompt_empty = page.evaluate("() => window.__copied")
                    self.assertIn("レイアウト配置: L02 ジグザグ・リズム", prompt_empty)
                    self.assertIn("vars.structureMemo", prompt_empty)
                    self.assertIn("画像3層ルール", prompt_empty)
                    self.assertNotIn("【現在の1〜7構成の整理・想定内容", prompt_empty)

                    # Simulate AI writing vars.structureMemo directly to runbook_state.json
                    state_disk = json.loads((ws_007 / "runbook_state.json").read_text(encoding="utf-8"))
                    state_disk["vars"]["structureMemo"] = "## 1. FV\n- AI想定: 駅徒歩3分の整体院"
                    (ws_007 / "runbook_state.json").write_text(json.dumps(state_disk, ensure_ascii=False, indent=2), encoding="utf-8")
                    # Operator edits notes concurrently -> server merge guard must preserve AI's structureMemo!
                    page.fill("#active-notes", "同時編集テスト")
                    page.wait_for_timeout(600)
                    state_after = json.loads((ws_007 / "runbook_state.json").read_text(encoding="utf-8"))
                    self.assertEqual(state_after["notes"], "同時編集テスト")
                    self.assertIn("駅徒歩3分の整体院", state_after["vars"]["structureMemo"])
                    page.wait_for_function(
                        "() => document.querySelector('[data-structure-memo=\"1\"]').value.includes('駅徒歩3分の整体院')",
                        timeout=8000,
                    )
                    self.assertIn("自動反映", page.inner_text('[data-sm-status="1"]'))
                    self.assertFalse(page.is_disabled('[data-sm-clear="1"]'))
                    self.assertTrue(page.is_disabled('[data-sm-restore="1"]'))

                    # Now copy AI prompt again -> must include populated structureMemo!
                    page.click('button[data-action-id="copy_ai_prompt"]')
                    prompt_filled = page.evaluate("() => window.__copied")
                    self.assertIn("【現在の1〜7構成の整理・想定内容", prompt_filled)
                    self.assertIn("駅徒歩3分の整体院", prompt_filled)

                    # Verify 全削除 -> clears textarea & disk, enables 元に戻す, updates AI prompt back to empty mode
                    page.click('[data-sm-clear="1"]')
                    page.wait_for_function(
                        "() => document.querySelector('[data-structure-memo=\"1\"]').value === ''"
                    )
                    self.assertTrue(page.is_disabled('[data-sm-clear="1"]'))
                    self.assertFalse(page.is_disabled('[data-sm-restore="1"]'))
                    state_cleared = json.loads((ws_007 / "runbook_state.json").read_text(encoding="utf-8"))
                    self.assertEqual(state_cleared["vars"]["structureMemo"], "")
                    self.assertIn("駅徒歩3分の整体院", state_cleared["vars"]["structureMemoBackup"])
                    page.click('button[data-action-id="copy_ai_prompt"]')
                    prompt_cleared = page.evaluate("() => window.__copied")
                    self.assertNotIn("【現在の1〜7構成の整理・想定内容", prompt_cleared)

                    # Verify 元に戻す -> restores exact text & disk, disables 元に戻す, re-enables 全削除, re-embeds in AI prompt
                    page.click('[data-sm-restore="1"]')
                    page.wait_for_function(
                        "() => document.querySelector('[data-structure-memo=\"1\"]').value.includes('駅徒歩3分の整体院')"
                    )
                    self.assertFalse(page.is_disabled('[data-sm-clear="1"]'))
                    self.assertTrue(page.is_disabled('[data-sm-restore="1"]'))
                    state_restored = json.loads((ws_007 / "runbook_state.json").read_text(encoding="utf-8"))
                    self.assertIn("駅徒歩3分の整体院", state_restored["vars"]["structureMemo"])
                    self.assertEqual(state_restored["vars"]["structureMemoBackup"], "")
                    page.click('button[data-action-id="copy_ai_prompt"]')
                    prompt_restored = page.evaluate("() => window.__copied")
                    self.assertIn("【現在の1〜7構成の整理・想定内容", prompt_restored)
                    self.assertIn("駅徒歩3分の整体院", prompt_restored)

                    # Copy demo LP assets -> run PJ-007 SEO generation & 3-size screenshot preview
                    _copy_clean_demo_public(ws_007 / "public")
                    page.click('button[data-action-id="pj007_generate_seo"]')
                    page.wait_for_function("() => document.getElementById('log-step-3').classList.contains('is-ok')", timeout=30000)

                    page.click('button[data-action-id="pj007_verify_preview"]')
                    page.wait_for_function(
                        """() => {
                            const imgs = [...document.querySelectorAll('#gal-step-4 img')];
                            return imgs.length === 3 && imgs.every(img => img.complete && img.naturalWidth > 0);
                        }""",
                        timeout=60000,
                    )

                    page.click('button[data-action-id="pj007_make_delivery_zip"]')
                    page.wait_for_function("() => document.getElementById('log-step-5').textContent.includes('完成ZIP作成')", timeout=30000)
                    page.click('button[data-action-id="pj007_verify_delivery"]')
                    page.wait_for_function("() => document.getElementById('qa-step-5').textContent.includes('PASS:')", timeout=60000)

                    # 2. Create PJ-004 order via New Order modal
                    page.click("#btn-new-order")
                    page.select_option("#new-workflow", "PJ-004")
                    page.fill("#new-case-slug", "20261228-鈴木商店")
                    page.select_option("#new-channel", "lancers")
                    page.select_option("#new-plan", "deploy-only")
                    page.fill("#new-site-name", "鈴木商店")
                    page.click("#btn-create-order-submit")

                    folder_004 = "PJ-004_20261228-鈴木商店"
                    page.wait_for_function(f"() => document.getElementById('active-folder-heading').textContent === '{folder_004}'")
                    ws_004 = base_dir / folder_004
                    self.assertTrue((ws_004 / "functions" / "api" / "contact.js").exists())
                    self.assertTrue((ws_004 / "public" / "form.js").exists())

                    # Verify PJ-004 Lancers improvements (1-7): dynamic S1, S2 start-count, S3/S4 FAIL guides, S4 links, S5 delivery template, S6 wording, own price (-20,000)
                    s1_004 = page.inner_text("#active-step-1")
                    self.assertIn("仮払い完了", s1_004)
                    self.assertIn("メッセージボード", s1_004)
                    s2_004_msg = page.inner_text('#active-step-2 [data-msg-kind="start-count"] pre')
                    self.assertIn("ランニングコスト0円サイト構築", s2_004_msg)
                    self.assertRegex(s2_004_msg, r"納期カウント開始日: \d{4}年\d{1,2}月\d{1,2}日\(")
                    self.assertIn("エラー (FAIL) が出た時の対処手順", page.inner_text("#active-step-3"))
                    self.assertIn("エラー (FAIL) が出た時の対処手順", page.inner_text("#active-step-4"))
                    s4_hrefs = page.locator("#pj004-deploy-panel a[href]").evaluate_all("els => els.map(e => e.getAttribute('href'))")
                    self.assertIn("https://dash.cloudflare.com/", s4_hrefs)
                    self.assertIn("https://resend.com/overview", s4_hrefs)
                    self.assertIn("https://vault.bitwarden.com/", s4_hrefs)
                    page.fill('[data-extra-field="cfProjectName"]', "suzuki-shop-lp")
                    page.fill('[data-extra-field="notifyEmail"]', "info@suzuki.example")
                    s5_004_msg = page.inner_text('#active-step-5 [data-msg-kind="delivery"] pre')
                    self.assertIn("https://suzuki-shop-lp.pages.dev", s5_004_msg)
                    self.assertIn("info@suzuki.example", s5_004_msg)
                    self.assertIn("メンバーを削除してください", s5_004_msg)
                    self.assertIn("仮パスワードを必ず本パスワードへ変更", s5_004_msg)
                    self.assertIn("今まで作業していたフォルダを削除します", page.inner_text("#active-step-6"))
                    # Verify own-site pricing (-20,000円基準: 68,000円 / 98,000円)
                    pricing_text_004 = page.locator("#active-pricing-body").evaluate("el => el.textContent")
                    self.assertIn("68,000円", pricing_text_004)
                    self.assertIn("98,000円", pricing_text_004)
                    # Verify new BOOTH PJ-004 order auto-completes S1 and shows はじめに.pdf content
                    st_bt4, body_bt4 = _http_json(
                        "POST",
                        f"{url}api/orders/create",
                        {"baseDir": str(base_dir), "workflowId": "PJ-004", "caseSlug": "booth-auto-s1-004", "channel": "booth", "plan": "deploy-only"},
                    )
                    self.assertEqual(st_bt4, 201)
                    self.assertTrue(body_bt4["order"]["steps"].get("1"))
                    self.assertEqual(body_bt4["order"]["doneCount"], 1)
                    shutil.rmtree(base_dir / body_bt4["order"]["folderName"])
                    page.locator("#active-meta-card select").first.select_option("booth")
                    self.assertIn("はじめに.pdfの内容と同じ", page.inner_text("#active-step-1"))
                    page.locator("#active-meta-card select").first.select_option("lancers")
                    page.wait_for_timeout(450)

                    # Capture cross-project Order List + PJ-004 active view screenshot
                    page.evaluate("window.scrollTo(0, 0)")
                    page.screenshot(path=str(ARTIFACT_SHOT), full_page=True)

                    # Filter check
                    page.click('button[data-filter="PJ-004"]')
                    self.assertEqual(page.locator("tr.order-row").count(), 1)
                    page.click('button[data-filter="ALL"]')
                    self.assertEqual(page.locator("tr.order-row").count(), 2)

                    # Run PJ-004 preflight & make delivery ZIP
                    (ws_004 / "public" / "index.html").write_text(
                        '<html lang="ja"><body><div data-sitekey="test-key">ok</div></body></html>',
                        encoding="utf-8",
                    )
                    page.click('#active-step-3 button[data-action-id="pj004_preflight_check"]')
                    page.wait_for_function("() => document.getElementById('qa-step-3').textContent.includes('PASS: 5 / 5')")
                    page.click('button[data-action-id="pj004_make_delivery_zip"]')
                    page.wait_for_function("() => document.getElementById('log-step-5').textContent.includes('PJ-004 納品ZIP作成')")
                    self.assertTrue((base_dir / f"{folder_004}-delivery.zip").exists())

                    # 3. Test 1-click PJ-007 -> PJ-004 handoff
                    page.click(f'button[data-row-open="{folder_007}"]')
                    page.wait_for_function(f"() => document.getElementById('active-folder-heading').textContent === '{folder_007}'")
                    page.click('button[data-action-id="handoff_pj004"]')
                    handoff_folder = "PJ-004_20261228-田中整体"
                    page.wait_for_function(f"() => document.getElementById('active-folder-heading').textContent === '{handoff_folder}'")
                    ws_handoff = base_dir / handoff_folder
                    self.assertTrue((ws_handoff / "public" / "index.html").exists())
                    self.assertTrue((ws_handoff / "functions" / "api" / "contact.js").exists())
                    self.assertTrue((ws_handoff / "public" / "form.js").exists())

                    # Mobile overflow check (with 3 cross-project orders visible!)
                    mobile = browser.new_page(viewport={"width": 390, "height": 844})
                    mobile.on("pageerror", lambda e: page_errors.append(str(e)))
                    mobile.goto(url, wait_until="load")
                    mobile.wait_for_function("() => document.querySelectorAll('tr.order-row').length === 3")
                    self.assertFalse(
                        mobile.evaluate("document.documentElement.scrollWidth > window.innerWidth"),
                        "Mobile (390px) has horizontal overflow",
                    )
                    mobile.close()

                    # 4. Verify consolidated maintenance section & PC restore procedure section
                    self.assertFalse(page.is_hidden("#maint-section"))
                    self.assertFalse(page.evaluate("document.getElementById('maint-section').open"))
                    page.click("#maint-section summary")
                    self.assertTrue(page.evaluate("document.getElementById('maint-section').open"))
                    self.assertEqual(page.locator("#maint-section button[data-maint-task]").count(), 4)

                    self.assertFalse(page.is_hidden("#restore-section"))
                    self.assertFalse(page.evaluate("document.getElementById('restore-section').open"))
                    page.click("#restore-section summary")
                    restore_text = page.inner_text("#restore-section")
                    self.assertIn("https://github.com/kito2718/automatic-sub-job.git", restore_text)
                    self.assertIn("playwright install chromium", restore_text)

                    # 5. Cleanup modal records completed history CSV, removes order folder + ZIP, updates list
                    page.click(f'button[data-row-del="{folder_004}"]')
                    page.wait_for_selector("#cleanup-modal:not(.is-hidden)")
                    self.assertTrue(page.is_checked("#cleanup-record-history"))
                    page.fill("#cleanup-confirm-input", folder_004)
                    page.click("#cleanup-confirm-btn")
                    page.wait_for_function("() => document.querySelectorAll('tr.order-row').length === 2")
                    self.assertFalse(ws_004.exists())
                    self.assertFalse((base_dir / f"{folder_004}-delivery.zip").exists())

                    hist_csv = base_dir / "_order_history.csv"
                    self.assertTrue(hist_csv.exists(), "_order_history.csv must be created on cleanup")
                    raw_hist = hist_csv.read_bytes()
                    self.assertTrue(raw_hist.startswith(b"\xef\xbb\xbf"), "_order_history.csv must use UTF-8 BOM for Excel")
                    hist_text = raw_hist.decode("utf-8-sig")
                    self.assertIn(folder_004, hist_text)
                    self.assertIn("鈴木商店", hist_text)
                    self.assertIn("88,000円", hist_text)

                    page.wait_for_function("() => document.getElementById('history-count-pill').textContent === '1件'")
                    page.click("#history-section summary")
                    self.assertIn(folder_004, page.inner_text("#history-container"))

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
        with tempfile.TemporaryDirectory(prefix="rbhub_sec_") as td:
            base_dir = Path(td).resolve()
            proc, url = _start_server(base_dir, idle_timeout=2.0, reload_grace=1.0)
            try:
                st, _ = _http_json("POST", f"{url}api/heartbeat", {"clientId": "sec"})
                self.assertEqual(st, 200)

                # Path traversal blocked
                st_bad, _ = _http_json(
                    "POST",
                    f"{url}api/orders/create",
                    {"baseDir": str(base_dir), "workflowId": "PJ-007", "caseSlug": "../evil"},
                )
                self.assertEqual(st_bad, 400)

                # Unmanaged folder cannot be deleted
                unmanaged = base_dir / "personal-notes"
                unmanaged.mkdir()
                st_unm, _ = _http_json(
                    "POST",
                    f"{url}api/order/cleanup",
                    {"baseDir": str(base_dir), "folderName": "personal-notes", "confirmName": "personal-notes"},
                )
                self.assertEqual(st_unm, 400)
                self.assertTrue(unmanaged.exists())

                # Mismatched confirmName rejected
                st_cr, body_cr = _http_json(
                    "POST",
                    f"{url}api/orders/create",
                    {"baseDir": str(base_dir), "workflowId": "GENERIC", "customProjectId": "PJ-003", "caseSlug": "sample"},
                )
                self.assertEqual(st_cr, 201)
                fname = body_cr["order"]["folderName"]
                self.assertEqual(fname, "PJ-003_sample")
                st_mis, _ = _http_json(
                    "POST",
                    f"{url}api/order/cleanup",
                    {"baseDir": str(base_dir), "folderName": fname, "confirmName": "wrong"},
                )
                self.assertEqual(st_mis, 400)
                self.assertTrue((base_dir / fname).exists())

                # Unknown maintenance task rejected
                st_mt, _ = _http_json(
                    "POST",
                    f"{url}api/maintenance",
                    {"task": "rm_rf_everything"},
                )
                self.assertEqual(st_mt, 400)

                # Auto-shutdown on disconnect
                st_dc, _ = _http_json("POST", f"{url}api/disconnect", {"clientId": "sec"})
                self.assertEqual(st_dc, 200)
                rc = proc.wait(timeout=6.0)
                self.assertEqual(rc, 0)
            finally:
                if proc.poll() is None:
                    proc.kill()
                if proc.stdout is not None:
                    proc.stdout.close()


if __name__ == "__main__":
    unittest.main()
