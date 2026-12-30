#!/usr/bin/env python3
"""Automated compliance and asset validation tests for PJ-007 listing_kit."""

from __future__ import annotations

import re
import unittest
from pathlib import Path

from PIL import Image

PROJECT_DIR = Path(__file__).resolve().parents[2]
PJ004_DIR = PROJECT_DIR.parent / "PJ-004_zero-cost-lp-service"
KIT_DIR = PROJECT_DIR / "listing_kit"

FORBIDDEN_EXTERNAL_PATTERNS = (
    (r"zenn\.dev", "zenn.dev"),
    (r"booth\.pm", "booth.pm"),
    (r"higash2026@gmail\.com", "higash2026@gmail.com"),
    (r"(?<!\*\.)pages\.dev", "non-wildcard pages.dev"),
)


def _assert_no_forbidden(testcase: unittest.TestCase, block: str, label: str) -> None:
    for pattern, desc in FORBIDDEN_EXTERNAL_PATTERNS:
        testcase.assertIsNone(
            re.search(pattern, block),
            f"Forbidden token {desc!r} found in {label}",
        )


def _extract_code_block_after(text: str, heading_pattern: str) -> str:
    match = re.search(heading_pattern + r".*?```text\r?\n(.*?)\r?\n```", text, flags=re.S)
    if not match:
        raise AssertionError(f"Could not find text code block after pattern: {heading_pattern}")
    return match.group(1)


class TestPJ007ListingKit(unittest.TestCase):
    def test_coconala_limits_and_compliance(self) -> None:
        text = (KIT_DIR / "01_COCONALA_LISTING.md").read_text(encoding="utf-8")
        title = _extract_code_block_after(text, r"サービスタイトル")
        subtitle = _extract_code_block_after(text, r"サブタイトル \(")
        opt_name = _extract_code_block_after(text, r"有料オプション名")
        body = _extract_code_block_after(text, r"## 3\. サービス内容")
        req = _extract_code_block_after(text, r"## 4\. 購入にあたってのお願い")
        estimate = _extract_code_block_after(text, r"## 7\. 見積りにあたってのお願い")
        talk_buyer = _extract_code_block_after(text, r"購入者側")
        talk_seller = _extract_code_block_after(text, r"出品者側")
        post_msg = _extract_code_block_after(text, r"## 9\. 購入後初回メッセージ")

        def _crlf_len(s: str) -> int:
            return len(s.replace("\r\n", "\n").replace("\n", "\r\n"))

        self.assertLessEqual(len(title), 23, f"Title too long ({len(title)}): {title}")
        self.assertLessEqual(len(subtitle), 30, f"Subtitle too long ({len(subtitle)}): {subtitle}")
        self.assertLessEqual(len(opt_name), 50, f"Option name too long ({len(opt_name)}): {opt_name}")
        self.assertLessEqual(_crlf_len(body), 1500, f"Body too long CRLF={_crlf_len(body)} LF={len(body)}")
        self.assertLessEqual(_crlf_len(req), 1000, f"Req too long CRLF={_crlf_len(req)} LF={len(req)}")
        self.assertLessEqual(_crlf_len(estimate), 200, f"Estimate too long CRLF={_crlf_len(estimate)}")
        self.assertLessEqual(_crlf_len(talk_buyer), 300, f"Talk buyer too long CRLF={_crlf_len(talk_buyer)}")
        self.assertLessEqual(_crlf_len(talk_seller), 300, f"Talk seller too long CRLF={_crlf_len(talk_seller)}")
        self.assertLessEqual(_crlf_len(post_msg), 300, f"Post msg too long CRLF={_crlf_len(post_msg)}")

        for block in (title, subtitle, opt_name, body, req, estimate, talk_buyer, talk_seller, post_msg):
            _assert_no_forbidden(self, block, "Coconala copy")

        # Also verify PJ-004 Coconala body stayed within 1,500 chars after cross-link edit
        pj004_text = (PJ004_DIR / "listing_kit" / "01_COCONALA_LISTING.md").read_text(
            encoding="utf-8"
        )
        pj004_body = _extract_code_block_after(pj004_text, r"## 3\. サービス内容")
        self.assertLessEqual(len(pj004_body), 1500, f"PJ-004 Coconala body too long ({len(pj004_body)})")
        _assert_no_forbidden(self, pj004_body, "PJ-004 Coconala body")

    def test_lancers_plan_lengths_and_compliance(self) -> None:
        text = (KIT_DIR / "02_LANCERS_PACKAGE.md").read_text(encoding="utf-8")
        # Extract backtick plan descriptions inside Section 4 table
        sec4 = re.search(r"## 4\. 3プラン設定(.*?)## 5\.", text, flags=re.S)
        self.assertIsNotNone(sec4)
        descs = re.findall(r"\|\s*\*\*(?:ベーシック|スタンダード|プレミアム)\*\*\s*\|\s*(?:-\s*)?`([^`]+)`", sec4.group(1))
        self.assertEqual(len(descs), 3, f"Expected 3 plan descriptions, found {len(descs)}")
        for desc in descs:
            self.assertLessEqual(len(desc), 80, f"Lancers plan desc too long ({len(desc)}): {desc}")

        title = _extract_code_block_after(text, r"パッケージタイトル")
        subtitle = _extract_code_block_after(text, r"サブタイトル")
        body = _extract_code_block_after(text, r"## 5\. パッケージ説明文")
        order_note = _extract_code_block_after(text, r"## 6\. 注文時のお願い")
        quote = _extract_code_block_after(text, r"## 7\. 見積もり・カスタマイズ相談")
        sales_msg = _extract_code_block_after(text, r"## 9\. 営業自動メッセージ")

        def _crlf_len(s: str) -> int:
            return len(s.replace("\r\n", "\n").replace("\n", "\r\n"))

        self.assertLessEqual(len(title), 35, f"Lancers title too long ({len(title)}): {title}")
        self.assertLessEqual(len(subtitle), 40, f"Lancers subtitle too long ({len(subtitle)}): {subtitle}")
        self.assertLessEqual(_crlf_len(body), 2000, f"Lancers body too long CRLF={_crlf_len(body)} LF={len(body)}")
        self.assertLessEqual(_crlf_len(order_note), 1000, f"Lancers order note too long CRLF={_crlf_len(order_note)} LF={len(order_note)}")
        self.assertLessEqual(_crlf_len(sales_msg), 500, f"Lancers sales msg too long CRLF={_crlf_len(sales_msg)} LF={len(sales_msg)}")

        for block in (title, subtitle, body, order_note, quote, sales_msg, *descs):
            _assert_no_forbidden(self, block, "Lancers public copy")

        # PJ-004 Lancers cross-link compliance
        pj004_text = (PJ004_DIR / "listing_kit" / "02_LANCERS_PACKAGE.md").read_text(encoding="utf-8")
        pj004_body = _extract_code_block_after(pj004_text, r"## 5\. パッケージ説明文")
        _assert_no_forbidden(self, pj004_body, "PJ-004 Lancers body")

    def test_thumbnails_exact_dimensions(self) -> None:
        expected = {
            "thumb_coconala.png": (1220, 1016),
            "thumb_lancers.png": (1220, 1016),
            "thumb_booth.png": (1200, 1200),
        }
        img_dir = KIT_DIR / "images"
        for filename, size in expected.items():
            path = img_dir / filename
            self.assertTrue(path.exists(), f"Missing thumbnail: {path}")
            self.assertGreater(path.stat().st_size, 10000, f"Thumbnail unexpectedly small: {path}")
            with Image.open(path) as im:
                self.assertEqual(im.size, size, f"{filename} size mismatch: {im.size} != {size}")

    def test_booth_pdf_exists_and_has_expected_uris(self) -> None:
        pdf_path = KIT_DIR / "booth_download" / "はじめに.pdf"
        self.assertTrue(pdf_path.exists(), f"Missing BOOTH PDF: {pdf_path}")
        data = pdf_path.read_bytes()
        self.assertGreater(len(data), 50000, "BOOTH PDF unexpectedly small")
        uris = set(m.decode("latin-1", errors="replace") for m in re.findall(rb"/URI\s*\(([^)]+)\)", data))
        for expected_uri in (
            "mailto:higash2026@gmail.com",
            "https://zenn.dev/rg687076/articles/8f5eae87955745",
            "https://kito2718.booth.pm/items/9513779",
        ):
            self.assertIn(expected_uri, uris, f"Missing expected URI in PDF: {expected_uri}")

    def test_no_internal_jargon_in_customer_facing_kit(self) -> None:
        jargon_re = re.compile(r"\b(?:CV|FV|CTA)\b")
        targets = [
            KIT_DIR / "01_COCONALA_LISTING.md",
            KIT_DIR / "02_LANCERS_PACKAGE.md",
            KIT_DIR / "03_BOOTH_LISTING.md",
            KIT_DIR / "booth_download" / "はじめに.html",
            KIT_DIR / "generate_listing_thumbnails.py",
        ]
        for path in targets:
            text = path.read_text(encoding="utf-8")
            match = jargon_re.search(text)
            self.assertIsNone(
                match,
                f"Internal jargon {match.group(0) if match else ''} found in {path.name}",
            )

        # Ensure updated 6-layout specification is reflected and WCAG jargon removed from listings/thumbnails
        for path in (
            KIT_DIR / "01_COCONALA_LISTING.md",
            KIT_DIR / "02_LANCERS_PACKAGE.md",
            KIT_DIR / "03_BOOTH_LISTING.md",
            KIT_DIR / "generate_listing_thumbnails.py",
        ):
            text = path.read_text(encoding="utf-8")
            self.assertIn("6配置", text, f"Missing '6配置' in {path.name}")
            self.assertNotIn("WCAG", text, f"Technical jargon 'WCAG' should be phrased plainly in {path.name}")

    def test_rights_disclaimer_present(self) -> None:
        targets = [
            PROJECT_DIR / "CLIENT_HEARING_SHEET.md",
            KIT_DIR / "01_COCONALA_LISTING.md",
            KIT_DIR / "02_LANCERS_PACKAGE.md",
            KIT_DIR / "03_BOOTH_LISTING.md",
            KIT_DIR / "booth_download" / "はじめに.html",
        ]
        for path in targets:
            text = path.read_text(encoding="utf-8")
            self.assertIn("著作権・肖像権", text, f"Missing rights disclaimer in {path.name}")

    def test_pbi004_zenn_and_note_articles_and_eyecatch(self) -> None:
        eyecatch = PROJECT_DIR / "article_zenn" / "images" / "eyecatch.png"
        self.assertTrue(eyecatch.exists(), f"Missing eyecatch image: {eyecatch}")
        with Image.open(eyecatch) as im:
            self.assertEqual(im.format, "PNG", f"Expected PNG eyecatch, got {im.format}")
            self.assertEqual(im.size, (1200, 630), f"Eyecatch size mismatch: {im.size}")

        zenn_md = (PROJECT_DIR / "article_zenn" / "lp-production-pipeline.md").read_text(encoding="utf-8")
        self.assertTrue(zenn_md.startswith("---\n"), "Zenn article must start with Front Matter")
        for required in (
            "series:",
            "tags:",
            "![アイキャッチ画像](./images/eyecatch.png)",
            "./images/palette_previewer_guide.png",
            "./images/style_palette_comparison.png",
            "ジグザグ",
            "L02",
            "## Abstract",
            "## 概要",
            "```mermaid",
            "## まとめ",
        ):
            self.assertIn(required, zenn_md, f"Missing {required!r} in Zenn article")
        self.assertTrue(zenn_md.rstrip().endswith("お役に立てれば。"), "Zenn article must close with お役に立てれば。")
        self.assertNotIn("（", zenn_md, "Full-width （ forbidden in Zenn article")
        self.assertNotIn("）", zenn_md, "Full-width ） forbidden in Zenn article")

        for img_name in ("palette_previewer_guide.svg", "palette_previewer_guide.png", "style_palette_comparison.png"):
            img_path = PROJECT_DIR / "article_zenn" / "images" / img_name
            self.assertTrue(img_path.exists(), f"Missing article image: {img_path}")
            if img_path.suffix == ".png":
                with Image.open(img_path) as im:
                    self.assertEqual(im.format, "PNG", f"Expected PNG for {img_name}, got {im.format}")
                    self.assertGreater(im.width, 800, f"Unexpectedly narrow image: {img_name}")

        note_md = (PROJECT_DIR / "article_note" / "lp-creation-essay.md").read_text(encoding="utf-8")
        for required in (
            "https://higash-lp-palette.pages.dev",
            "https://zenn.dev/rg687076/articles/8f5eae87955745",
            "../article_zenn/images/palette_previewer_guide.png",
            "OGP画像とは",
            "完全対応にはできませんでした",
        ):
            self.assertIn(required, note_md, f"Missing {required!r} in note article")
        self.assertNotIn("（", note_md, "Full-width （ forbidden in note article")
        self.assertNotIn("）", note_md, "Full-width ） forbidden in note article")

        for pj004_article in (
            PJ004_DIR / "article_zenn" / "zero-cost-lp-guide.md",
            PJ004_DIR / "article_note" / "zero-cost-lp-essay.md",
        ):
            txt = pj004_article.read_text(encoding="utf-8")
            self.assertIn("58,000円", txt, f"Missing 58,000円 in {pj004_article.name}")
            self.assertIn("https://higash-lp-palette.pages.dev", txt, f"Missing previewer URL in {pj004_article.name}")


if __name__ == "__main__":
    unittest.main()
