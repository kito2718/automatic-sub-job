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
sys.path.insert(0, str(TOOLS_DIR))
import generate_palettes  # noqa: E402
import init_case_workspace  # noqa: E402
import verify_and_capture_lp  # noqa: E402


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

    def test_layouts_has_6_entries_and_css(self) -> None:
        layouts = json.loads((DESIGN_DIR / "layouts.json").read_text(encoding="utf-8"))
        self.assertEqual(len(layouts), 6)
        slugs = [l["slug"] for l in layouts]
        self.assertEqual(
            slugs,
            ["standard", "zigzag", "centered-hero", "editorial-split", "bento-asymmetric", "dynamic-pop"],
        )
        css_text = (DESIGN_DIR / "layouts.css").read_text(encoding="utf-8")
        for slug in slugs:
            self.assertIn(f'data-layout="{slug}"', css_text)
        previewer_data = (PJ_DIR / "palette-previewer" / "public" / "catalog_data.js").read_text(encoding="utf-8")
        self.assertIn('"layouts":', previewer_data)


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


class TestPJ007WorkspaceAndQaChecks(unittest.TestCase):
    def test_init_workspace_pf_and_direct(self) -> None:
        with tempfile.TemporaryDirectory(prefix="pj007_ws_pf_") as td:
            ws = Path(td)
            init_case_workspace.init_workspace(ws, "pf", "テスト医院", "https://clinic.example.jp", "P001", False)
            for rel in ("public", "public/assets", "src_photos", "qa_output", "site.json", "README_DELIVERY.md"):
                self.assertTrue((ws / rel).exists(), f"Missing {rel}")
            cfg = json.loads((ws / "site.json").read_text(encoding="utf-8"))
            self.assertEqual(cfg["url_style"], "html")
            self.assertEqual(cfg["site_name"], "テスト医院")
            pf_readme = ws / "README_DELIVERY.md"
            self.assertEqual(verify_and_capture_lp.check_readme_delivery(pf_readme, "pf"), [])
            pf_text = pf_readme.read_text(encoding="utf-8")
            for forbidden in ("zenn.dev", "booth.pm", "higash2026@gmail.com"):
                self.assertNotIn(forbidden, pf_text)

        with tempfile.TemporaryDirectory(prefix="pj007_ws_dir_") as td:
            ws = Path(td)
            init_case_workspace.init_workspace(ws, "direct", "直販テスト", "https://direct.example.jp", "P071", True)
            dir_text = (ws / "README_DELIVERY.md").read_text(encoding="utf-8")
            self.assertIn("https://zenn.dev/rg687076/articles/8f5eae87955745", dir_text)
            self.assertIn("https://kito2718.booth.pm/items/9513779", dir_text)
            self.assertTrue(json.loads((ws / "site.json").read_text(encoding="utf-8"))["bilingual"]["enabled"])

    def test_init_workspace_single_arg_fullwidth_japanese(self) -> None:
        with tempfile.TemporaryDirectory(prefix="pj007_ws_jp_") as td:
            ws = Path(td) / "20261228-田中整体-lp"
            res = subprocess.run(
                [sys.executable, str(TOOLS_DIR / "init_case_workspace.py"), str(ws)],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(res.returncode, 0, msg=res.stderr + res.stdout)
            for rel in ("public", "public/assets", "src_photos", "qa_output", "site.json", "README_DELIVERY.md"):
                self.assertTrue((ws / rel).exists(), f"Missing {rel}")
            readme = ws / "README_DELIVERY.md"
            self.assertEqual(verify_and_capture_lp.check_readme_delivery(readme, "pf"), [])
            text = readme.read_text(encoding="utf-8")
            for forbidden in ("zenn.dev", "booth.pm", "higash2026@gmail.com"):
                self.assertNotIn(forbidden, text)

    def test_static_page_limit(self) -> None:
        with tempfile.TemporaryDirectory(prefix="pj007_pages_") as td:
            pub = Path(td)
            (pub / "index.html").write_text("<html></html>", encoding="utf-8")
            (pub / "404.html").write_text("<html></html>", encoding="utf-8")
            (pub / "privacy.html").write_text("<html></html>", encoding="utf-8")
            (pub / "tokushoho.html").write_text("<html></html>", encoding="utf-8")
            ok, extras = verify_and_capture_lp.check_static_page_limit(pub, max_pages=2)
            self.assertTrue(ok)
            self.assertEqual(extras, ["privacy.html", "tokushoho.html"])

            (pub / "company.html").write_text("<html></html>", encoding="utf-8")
            ok2, extras2 = verify_and_capture_lp.check_static_page_limit(pub, max_pages=2)
            self.assertFalse(ok2)
            self.assertEqual(len(extras2), 3)

    def test_utf8_no_bom(self) -> None:
        with tempfile.TemporaryDirectory(prefix="pj007_bom_") as td:
            pub = Path(td)
            (pub / "clean.html").write_text("ok", encoding="utf-8")
            self.assertEqual(verify_and_capture_lp.check_utf8_no_bom(pub), [])
            (pub / "bom.html").write_bytes(b"\xef\xbb\xbf<html></html>")
            issues = verify_and_capture_lp.check_utf8_no_bom(pub)
            self.assertEqual(len(issues), 1)
            self.assertIn("bom.html", issues[0])

    def test_readme_delivery_pf_guard(self) -> None:
        with tempfile.TemporaryDirectory(prefix="pj007_readme_") as td:
            readme = Path(td) / "README_DELIVERY.md"
            readme.write_text("参考: https://zenn.dev/rg687076/articles/8f5eae87955745", encoding="utf-8")
            issues = verify_and_capture_lp.check_readme_delivery(readme, "pf")
            self.assertTrue(any("zenn.dev" in i for i in issues))
            self.assertEqual(verify_and_capture_lp.check_readme_delivery(readme, "direct"), [])


if __name__ == "__main__":
    unittest.main()
