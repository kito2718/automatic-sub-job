#!/usr/bin/env python3
"""Playwright E2E test for PJ-007 interactive LP_PRODUCTION_RUNBOOK.html."""

from __future__ import annotations

import unittest
from pathlib import Path

from playwright.sync_api import sync_playwright

PROJECT_DIR = Path(__file__).resolve().parents[2]
RUNBOOK_HTML = PROJECT_DIR / "LP_PRODUCTION_RUNBOOK.html"
ARTIFACT_SHOT = Path(
    r"C:\Users\jun\.gemini\antigravity\brain\9fa72b12-fd89-4f65-b688-1ff21096f76e\scratch\runbook_html_preview.png"
)


class TestRunbookHtmlE2E(unittest.TestCase):
    def test_interactive_runbook_html(self) -> None:
        self.assertTrue(RUNBOOK_HTML.exists(), f"Missing {RUNBOOK_HTML}")
        ARTIFACT_SHOT.parent.mkdir(parents=True, exist_ok=True)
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

            # Reset localStorage for clean state
            page.click("#reset-btn")

            # PC overflow check
            pc_overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            self.assertFalse(pc_overflow, "PC (1440px) has horizontal overflow")

            # Fill case variables for Coconala bilingual (with full-width Japanese case name)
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
            # Coconala compliance guard: no external previewer URL in 1st-contact text
            self.assertNotIn("higash-lp-palette.pages.dev", msg_first)
            self.assertIn("配色見本.zip", msg_first)
            # PJ-004 handoff banner hidden for LP-only bilingual
            self.assertTrue(page.is_hidden("#pj004-handoff"))

            # Screenshot for visual inspection
            page.screenshot(path=str(ARTIFACT_SHOT), full_page=False)

            # Switch to BOOTH -> init stays channel-free, previewer URL included in 1st-contact text
            page.select_option("#var-channel", "booth")
            cmd_init_b = page.inner_text("#cmd-init")
            msg_first_b = page.inner_text("#msg-first")
            self.assertIn(r'init_case_workspace.bat "D:\temp\20261228-田中整体-lp"', cmd_init_b)
            self.assertNotIn(" direct", cmd_init_b)
            self.assertIn("https://higash-lp-palette.pages.dev", msg_first_b)

            # Switch to Lancers Standard -> PJ-004 handoff banner visible
            page.select_option("#var-channel", "lancers")
            page.select_option("#var-plan", "lancers-standard")
            self.assertFalse(page.is_hidden("#pj004-handoff"))

            # Mobile overflow check
            mobile_page = browser.new_page(viewport={"width": 390, "height": 844})
            mobile_page.on("pageerror", lambda e: page_errors.append(str(e)))
            mobile_page.goto(RUNBOOK_HTML.resolve().as_uri(), wait_until="load")
            mobile_overflow = mobile_page.evaluate(
                "document.documentElement.scrollWidth > window.innerWidth"
            )
            self.assertFalse(mobile_overflow, "Mobile (390px) has horizontal overflow")

            browser.close()

        self.assertEqual(console_errors, [], f"Console errors: {console_errors}")
        self.assertEqual(page_errors, [], f"Page errors: {page_errors}")


if __name__ == "__main__":
    unittest.main()
