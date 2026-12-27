#!/usr/bin/env python3
"""Unit tests for PJ-007 design-system, SEO generator, and demo QA artifacts."""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from xml.etree import ElementTree as ET

from PIL import Image

PJ_DIR = Path(__file__).resolve().parents[2]
DESIGN_DIR = PJ_DIR / "design-system"
TOOLS_DIR = PJ_DIR / "tools"
DEMO_QA_REPORT = PJ_DIR / "demo" / "bilingual-lp" / "qa_output" / "qa_report.json"

sys.path.insert(0, str(DESIGN_DIR))
import generate_palettes  # noqa: E402


class TestPJ007DesignSystem(unittest.TestCase):
    def test_tastes_has_12_entries_with_required_keys(self) -> None:
        tastes = json.loads((DESIGN_DIR / "tastes.json").read_text(encoding="utf-8"))
        self.assertEqual(len(tastes), 12)
        required = {
            "id",
            "slug",
            "name_ja",
            "description",
            "google_fonts_url",
            "font_heading",
            "font_body",
            "radius_card",
            "radius_btn",
            "shadow_card",
            "border_width",
            "heading_weight",
            "letter_spacing_heading",
            "recommended_palette_groups",
            "recommended_industries",
        }
        slugs = set()
        for t in tastes:
            self.assertTrue(required.issubset(t.keys()), f"Missing keys in {t.get('id')}")
            self.assertNotIn(t["slug"], slugs)
            slugs.add(t["slug"])

    def test_palettes_has_100_entries_and_passes_wcag_aa(self) -> None:
        palettes = json.loads((DESIGN_DIR / "palettes.json").read_text(encoding="utf-8"))
        self.assertEqual(len(palettes), 100)
        ok, errors = generate_palettes.verify_palettes(palettes, threshold=4.5)
        self.assertTrue(ok, f"WCAG AA failures: {errors}")

    def test_catalog_data_js_exists(self) -> None:
        catalog_js = DESIGN_DIR / "catalog_data.js"
        self.assertTrue(catalog_js.exists())
        text = catalog_js.read_text(encoding="utf-8")
        self.assertTrue(text.startswith("window.PJ007_CATALOG = "))


class TestPJ007SeoGenerator(unittest.TestCase):
    def _run_gen(self, cfg: dict) -> Path:
        tmp = Path(tempfile.mkdtemp(prefix="pj007_seo_test_"))
        cfg_file = tmp / "site.json"
        cfg_file.write_text(json.dumps(cfg, ensure_ascii=False), encoding="utf-8")
        res = subprocess.run(
            [sys.executable, str(TOOLS_DIR / "generate_seo_assets.py"), "--config", str(cfg_file)],
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(res.returncode, 0, msg=res.stderr + res.stdout)
        return tmp / cfg["out_dir"]

    def test_html_style_bilingual_and_photo_conversion(self) -> None:
        tmp_src = Path(tempfile.mkdtemp(prefix="pj007_photo_src_"))
        sample = Image.new("RGB", (2000, 1000), (40, 100, 70))
        sample.save(tmp_src / "sample.png", format="PNG")

        out_dir = self._run_gen(
            {
                "out_dir": "public",
                "base_url": "https://test-client.example.jp",
                "site_name": "テスト商事",
                "tagline": "検証用タグライン",
                "badge": "テスト",
                "pills": ["特徴A", "特徴B"],
                "palette_id": "P001",
                "url_style": "html",
                "bilingual": {"enabled": True, "ja_path": "/", "en_path": "/en/"},
                "photo_src_dir": str(tmp_src),
            }
        )
        with Image.open(out_dir / "assets" / "ogp.png") as ogp:
            self.assertEqual(ogp.size, (1200, 630))
        with Image.open(out_dir / "assets" / "sample.webp") as webp:
            self.assertEqual(webp.size, (1600, 800))
        for fname in ("favicon.svg", "favicon.ico", "apple-touch-icon.png", "robots.txt", "sitemap.xml"):
            self.assertTrue((out_dir / fname).exists(), f"Missing {fname}")

        sitemap_text = (out_dir / "sitemap.xml").read_text(encoding="utf-8")
        self.assertIn("/privacy.html", sitemap_text)
        self.assertIn('hreflang="en"', sitemap_text)
        self.assertNotIn("こもれび整体", sitemap_text)
        ET.fromstring(sitemap_text)

    def test_clean_url_style(self) -> None:
        out_dir = self._run_gen(
            {
                "out_dir": "public",
                "base_url": "https://cf-client.pages.dev",
                "site_name": "Clean URL Test",
                "tagline": "Cloudflare Pages",
                "palette_id": "P071",
                "url_style": "clean",
            }
        )
        sitemap_text = (out_dir / "sitemap.xml").read_text(encoding="utf-8")
        self.assertIn("/privacy</loc>", sitemap_text)
        self.assertNotIn("/privacy.html", sitemap_text)
        ET.fromstring(sitemap_text)


class TestPJ007DemoQaReport(unittest.TestCase):
    def test_demo_qa_all_pass(self) -> None:
        self.assertTrue(DEMO_QA_REPORT.exists(), "Run verify_and_capture_lp.py first")
        report = json.loads(DEMO_QA_REPORT.read_text(encoding="utf-8"))
        self.assertTrue(report["summary"]["all_pass"], f"QA failures: {[c for c in report['checks'] if not c['ok']]}")
        self.assertEqual(len(report["screenshots"]), 3)


if __name__ == "__main__":
    unittest.main()
