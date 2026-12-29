#!/usr/bin/env python3
"""Playwright E2E tests for PJ-007 Palette Previewer (palette-previewer/public/)."""

from __future__ import annotations

import functools
import http.server
import threading
import unittest
from pathlib import Path

from playwright.sync_api import sync_playwright

PROJECT_DIR = Path(__file__).resolve().parents[2]
PREVIEWER_PUBLIC = PROJECT_DIR / "palette-previewer" / "public"
DEMO_ZIP = PREVIEWER_PUBLIC / "demo_sample.zip"
QA_DIR = PROJECT_DIR / "palette-previewer" / "qa_output"


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:  # noqa: A002
        return


class TestPalettePreviewerE2E(unittest.TestCase):
    server: http.server.ThreadingHTTPServer
    server_thread: threading.Thread
    base_url: str

    @classmethod
    def setUpClass(cls) -> None:
        QA_DIR.mkdir(parents=True, exist_ok=True)
        handler = functools.partial(_QuietHandler, directory=str(PREVIEWER_PUBLIC))
        cls.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        port = cls.server.server_address[1]
        cls.base_url = f"http://127.0.0.1:{port}"
        cls.server_thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.server_thread.start()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.shutdown()
        cls.server.server_close()
        cls.server_thread.join(timeout=5)

    def test_previewer_end_to_end(self) -> None:
        console_errors: list[str] = []
        page_errors: list[str] = []

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={"width": 1440, "height": 900})
            page = context.new_page()

            page.on(
                "console",
                lambda msg: console_errors.append(msg.text) if msg.type == "error" else None,
            )
            page.on("pageerror", lambda err: page_errors.append(str(err)))

            resp = page.goto(f"{self.base_url}/index.html", wait_until="networkidle")
            self.assertIsNotNone(resp)
            self.assertEqual(resp.status, 200)

            # Check PC horizontal overflow
            pc_overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            self.assertFalse(pc_overflow, "PC (1440px) has horizontal overflow")

            # Upload demo_sample.zip via <input type="file">
            page.set_input_files("#zip-input", str(DEMO_ZIP))

            # Wait until iframe loads, Blob CSS stylesheet is active, and hero image is loaded
            page.wait_for_function(
                """() => {
                    const frame = document.getElementById('preview-frame');
                    if (!frame || !frame.contentDocument || !frame.contentDocument.body) return false;
                    const doc = frame.contentDocument;
                    const text = doc.body.innerText || '';
                    const img = doc.querySelector('img');
                    const blobCss = Array.from(doc.querySelectorAll('link[rel="stylesheet"]'))
                        .some((l) => l.href.startsWith('blob:') && Boolean(l.sheet));
                    return text.includes('茶寮 季の葉') && blobCss && img && img.complete && img.naturalWidth > 0;
                }""",
                timeout=15000,
            )

            # Wait for iframe fonts and repaint before capturing screenshots
            page.evaluate(
                """async () => {
                    const doc = document.getElementById('preview-frame').contentDocument;
                    if (doc.fonts && doc.fonts.ready) {
                        await doc.fonts.ready;
                    }
                    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
                }"""
            )
            page.wait_for_timeout(400)
            page.screenshot(path=str(QA_DIR / "previewer_initial_p071.png"), full_page=False)

            # Switch to P001 (#0F4C81)
            page.click('button.palette-item[data-palette-id="P001"]')
            primary_p001 = page.evaluate(
                """() => {
                    const frame = document.getElementById('preview-frame');
                    return getComputedStyle(frame.contentDocument.documentElement).getPropertyValue('--primary').trim().toLowerCase();
                }"""
            )
            self.assertEqual(primary_p001, "#0f4c81")
            page.evaluate(
                "() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))"
            )
            page.wait_for_timeout(200)
            page.screenshot(path=str(QA_DIR / "previewer_switched_p001.png"), full_page=False)

            # Switch to P051 (#C43B2B)
            page.click('button.palette-item[data-palette-id="P051"]')
            primary_p051 = page.evaluate(
                """() => {
                    const frame = document.getElementById('preview-frame');
                    return getComputedStyle(frame.contentDocument.documentElement).getPropertyValue('--primary').trim().toLowerCase();
                }"""
            )
            self.assertEqual(primary_p051, "#c43b2b")
            copy_text = page.input_value("#selection-output")
            self.assertIn("P051", copy_text)
            self.assertIn("希望配置:", copy_text)

            # Verify all 6 bold layouts switch cleanly with zero horizontal overflow, and zigzag actually staggers cards
            for slug in ("standard", "zigzag", "centered-hero", "editorial-split", "bento-asymmetric", "dynamic-pop"):
                page.select_option("#layout-select", slug)
                page.wait_for_timeout(150)
                active_layout = page.evaluate(
                    "() => document.getElementById('preview-frame').contentDocument.documentElement.getAttribute('data-layout')"
                )
                self.assertEqual(active_layout, slug)
                inner_overflow = page.evaluate(
                    """() => {
                        const doc = document.getElementById('preview-frame').contentDocument;
                        return doc.documentElement.scrollWidth > doc.defaultView.innerWidth;
                    }"""
                )
                self.assertFalse(inner_overflow, f"Layout {slug} caused horizontal overflow on PC iframe")
                if slug == "zigzag":
                    stagger_delta = page.evaluate(
                        """() => {
                            const cards = document.getElementById('preview-frame').contentDocument.querySelectorAll('#concerns .grid-3 > .card');
                            return cards[1].getBoundingClientRect().top - cards[0].getBoundingClientRect().top;
                        }"""
                    )
                    self.assertGreater(stagger_delta, 20, f"Expected zigzag stagger on card 2, got delta={stagger_delta}")
            self.assertIn("L06 ダイナミック・ポップ", page.input_value("#selection-output"))

            # Reset to zigzag & verify mobile (390px) iframe has zero horizontal overflow
            page.select_option("#layout-select", "dynamic-pop")
            page.click('button.vp-btn[data-width="390px"]')
            page.wait_for_timeout(200)
            mob_inner_overflow = page.evaluate(
                """() => {
                    const doc = document.getElementById('preview-frame').contentDocument;
                    return doc.documentElement.scrollWidth > doc.defaultView.innerWidth;
                }"""
            )
            self.assertFalse(mob_inner_overflow, "dynamic-pop caused horizontal overflow on mobile (390px) iframe")
            page.click('button.vp-btn[data-width="100%"]')

            # Switch page selector to en/index.html and verify P051 persists
            page.select_option("#page-select", "en/index.html")
            page.wait_for_function(
                """() => {
                    const frame = document.getElementById('preview-frame');
                    if (!frame || !frame.contentDocument || !frame.contentDocument.body) return false;
                    return (frame.contentDocument.body.innerText || '').includes('Saryo KINOHA');
                }""",
                timeout=15000,
            )
            primary_en = page.evaluate(
                """() => {
                    const frame = document.getElementById('preview-frame');
                    return getComputedStyle(frame.contentDocument.documentElement).getPropertyValue('--primary').trim().toLowerCase();
                }"""
            )
            self.assertEqual(primary_en, "#c43b2b")

            # Toggle mobile preview width (390px) and verify iframe width is 390px
            page.click('button.vp-btn[data-width="390px"]')
            page.wait_for_timeout(300)
            iframe_width = page.evaluate(
                """() => Math.round(document.getElementById('preview-frame').getBoundingClientRect().width)"""
            )
            self.assertEqual(iframe_width, 390, f"Expected iframe width 390, got {iframe_width}")

            # Check Mobile outer viewport (390x844) horizontal overflow
            mobile_page = browser.new_page(viewport={"width": 390, "height": 844})
            mobile_page.on("pageerror", lambda err: page_errors.append(str(err)))
            mobile_resp = mobile_page.goto(f"{self.base_url}/index.html", wait_until="networkidle")
            self.assertEqual(mobile_resp.status, 200)
            mobile_overflow = mobile_page.evaluate(
                "document.documentElement.scrollWidth > window.innerWidth"
            )
            self.assertFalse(mobile_overflow, "Mobile (390px) has horizontal overflow")

            browser.close()

        self.assertEqual(console_errors, [], f"Console errors: {console_errors}")
        self.assertEqual(page_errors, [], f"Page errors: {page_errors}")


if __name__ == "__main__":
    unittest.main()
