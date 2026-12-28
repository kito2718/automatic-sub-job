#!/usr/bin/env python3
"""PJ-007 Automated LP Screenshot & QA Verification Tool (PO-1 Option 1 Automation).

Starts a local HTTP server for --public-dir, captures full-page screenshots at:
  - preview_pc_1440.png     (1440 x 900)
  - preview_tablet_768.png  (768 x 1024)
  - preview_mobile_390.png  (390 x 844)
and verifies:
  - HTTP 200 status for all target pages
  - Zero horizontal overflow across viewports
  - All <img> loaded (naturalWidth > 0)
  - Zero console / page errors
  - Local relative href/src file existence
  - Required SEO tags (title, description, canonical, og:image, JSON-LD validity, favicon)
  - sitemap.xml & robots.txt presence
  - Bilingual hreflang reciprocation when en/index.html exists
  - Zero forbidden demo strings inside text files
  - Zero forbidden folders (.git, .wrangler, functions, node_modules) inside --public-dir

Usage:
  python tools/verify_and_capture_lp.py --public-dir demo/bilingual-lp/public --out-dir demo/bilingual-lp/qa_output
"""

from __future__ import annotations

import argparse
import functools
import http.server
import json
import re
import socketserver
import threading
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlsplit

from PIL import Image
from playwright.sync_api import sync_playwright

VIEWPORTS = [
    ("pc_1440", 1440, 900),
    ("tablet_768", 768, 1024),
    ("mobile_390", 390, 844),
]

DEFAULT_FORBIDDEN = ["こもれび整体", "Komorebi", "pj004-lp-trial", "茶寮 季の葉", "Saryo KINOHA"]
FORBIDDEN_DIRS = {".git", ".wrangler", "functions", "node_modules"}
TEXT_EXTS = {".html", ".htm", ".css", ".js", ".xml", ".txt", ".json", ".svg"}
PF_FORBIDDEN_PATTERNS = (
    (r"zenn\.dev", "zenn.dev"),
    (r"note\.com", "note.com"),
    (r"booth\.pm", "booth.pm"),
    (r"higash2026@gmail\.com", "higash2026@gmail.com"),
    (r"(?<!\*\.)pages\.dev", "non-wildcard pages.dev"),
)
TEST_FILE_PATTERNS = (
    re.compile(r"^test_.*\.py$", re.I),
    re.compile(r"\.test\.[a-z0-9]+$", re.I),
    re.compile(r"\.spec\.[a-z0-9]+$", re.I),
)
ASSET_EXTS = (
    ".css", ".js", ".mjs", ".svg", ".png", ".jpg", ".jpeg", ".gif", ".webp",
    ".avif", ".ico", ".woff", ".woff2", ".ttf", ".otf", ".xml", ".txt", ".json",
    ".pdf", ".zip", ".mp4", ".webm",
)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: Any) -> None:
        pass


class ThreadedServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


def start_local_server(public_dir: Path) -> tuple[ThreadedServer, str]:
    handler = functools.partial(QuietHandler, directory=str(public_dir))
    server = ThreadedServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{port}"


def detect_pages(public_dir: Path, explicit: str | None) -> list[str]:
    if explicit:
        return [p.strip() if p.strip().startswith("/") else "/" + p.strip() for p in explicit.split(",") if p.strip()]
    pages = ["/"]
    if (public_dir / "en" / "index.html").exists():
        pages.append("/en/")
    for extra in ("privacy.html", "tokushoho.html", "company.html"):
        if (public_dir / extra).exists():
            pages.append(f"/{extra}")
    return pages


def resolve_local_ref(public_dir: Path, page_url_path: str, ref: str) -> Path | None:
    parsed = urlsplit(ref)
    if parsed.scheme in ("http", "https", "mailto", "tel", "data", "javascript"):
        return None
    path_part = unquote(parsed.path)
    if not path_part:
        return None
    if path_part.startswith("/"):
        candidate = (public_dir / path_part.lstrip("/")).resolve()
    else:
        base_rel = page_url_path.lstrip("/")
        if page_url_path.endswith("/"):
            page_dir = (public_dir / base_rel).resolve()
        else:
            page_dir = (public_dir / base_rel).resolve().parent
        candidate = (page_dir / path_part).resolve()
    if candidate.is_dir():
        candidate = candidate / "index.html"
    return candidate


def check_forbidden_dirs(public_dir: Path) -> list[str]:
    issues: list[str] = []
    for p in public_dir.rglob("*"):
        if p.name in FORBIDDEN_DIRS and (p.is_dir() or p.name == "functions"):
            issues.append(f"Forbidden entry inside public-dir: {p.relative_to(public_dir).as_posix()}")
    return issues


def check_forbidden_files(public_dir: Path) -> list[str]:
    issues = check_forbidden_dirs(public_dir)
    for p in sorted(public_dir.rglob("*")):
        if not p.is_file():
            continue
        if any(pat.search(p.name) for pat in TEST_FILE_PATTERNS):
            issues.append(f"Test file inside public-dir: {p.relative_to(public_dir).as_posix()}")
    return issues


def check_static_page_limit(public_dir: Path, max_pages: int = 2) -> tuple[bool, list[str]]:
    extras = sorted(
        p.name
        for p in public_dir.iterdir()
        if p.is_file()
        and p.suffix.lower() == ".html"
        and p.name.lower() not in ("index.html", "404.html")
    )
    return len(extras) <= max_pages, extras


def check_utf8_no_bom(public_dir: Path) -> list[str]:
    issues: list[str] = []
    for p in sorted(public_dir.rglob("*")):
        if not p.is_file() or p.suffix.lower() not in TEXT_EXTS:
            continue
        raw = p.read_bytes()
        rel = p.relative_to(public_dir).as_posix()
        if raw.startswith(b"\xef\xbb\xbf"):
            issues.append(f"UTF-8 BOM detected: {rel}")
            continue
        try:
            raw.decode("utf-8")
        except UnicodeDecodeError as exc:
            issues.append(f"Invalid UTF-8 ({exc}): {rel}")
    return issues


def check_html_relative_links(public_dir: Path) -> list[str]:
    issues: list[str] = []
    href_re = re.compile(r'<a\b[^>]*\bhref\s*=\s*["\']([^"\']+)["\']', re.I)
    for html_file in sorted(public_dir.rglob("*.html")):
        text = html_file.read_text(encoding="utf-8", errors="ignore")
        rel_src = html_file.relative_to(public_dir).as_posix()
        for m in href_re.finditer(text):
            raw = m.group(1).strip()
            if not raw or raw.startswith(("#", "http://", "https://", "mailto:", "tel:", "javascript:", "data:")):
                continue
            path_part = unquote(urlsplit(raw).path)
            if not path_part or path_part in ("/", "./", "../", "/en/", "en/", "./en/"):
                continue
            lower = path_part.lower()
            if lower.endswith((".html", ".htm", "/index.html")) or lower.endswith(ASSET_EXTS):
                continue
            if lower.endswith("/"):
                continue
            issues.append(f"{rel_src}: non-.html link '{raw}'")
    return issues


def check_favicon_and_ogp(public_dir: Path) -> list[str]:
    issues: list[str] = []
    for name in ("favicon.svg", "favicon.ico", "apple-touch-icon.png"):
        if not (public_dir / name).exists():
            issues.append(f"Missing {name}")
    ogp_path = public_dir / "assets" / "ogp.png"
    if not ogp_path.exists():
        issues.append("Missing assets/ogp.png")
    else:
        with Image.open(ogp_path) as im:
            if im.size != (1200, 630):
                issues.append(f"assets/ogp.png size is {im.size}, expected (1200, 630)")
    return issues


def check_static_form_notice(public_dir: Path, readme_path: Path | None = None) -> list[str]:
    has_form = False
    has_endpoint_marker = False
    for html_file in sorted(public_dir.rglob("*.html")):
        text = html_file.read_text(encoding="utf-8", errors="ignore")
        if re.search(r"<form\b", text, re.I):
            has_form = True
            if "YOUR_FORM_ENDPOINT" in text or "フォーム送信先" in text:
                has_endpoint_marker = True
    if not has_form:
        return []
    if has_endpoint_marker:
        return []
    if readme_path and readme_path.exists():
        rtext = readme_path.read_text(encoding="utf-8", errors="ignore")
        if "YOUR_FORM_ENDPOINT" in rtext or "送信先" in rtext:
            return []
    return ["Static <form> found without YOUR_FORM_ENDPOINT or endpoint note"]


def check_readme_delivery(readme_path: Path | None, channel: str | None) -> list[str]:
    if not channel:
        return []
    if readme_path is None or not readme_path.exists():
        return [f"Missing README_DELIVERY.md for channel={channel}"]
    text = readme_path.read_text(encoding="utf-8", errors="ignore")
    issues: list[str] = []
    if channel == "pf":
        for pattern, desc in PF_FORBIDDEN_PATTERNS:
            if re.search(pattern, text):
                issues.append(f"Forbidden PF external token '{desc}' in README_DELIVERY.md")
    return issues


def check_bilingual_sitemap(public_dir: Path) -> list[str]:
    if not (public_dir / "en" / "index.html").exists():
        return []
    sitemap_path = public_dir / "sitemap.xml"
    if not sitemap_path.exists():
        return ["Missing sitemap.xml for bilingual site"]
    text = sitemap_path.read_text(encoding="utf-8", errors="ignore")
    issues: list[str] = []
    if "xhtml:link" not in text:
        issues.append("sitemap.xml missing xhtml:link")
    if 'hreflang="ja"' not in text:
        issues.append('sitemap.xml missing hreflang="ja"')
    if 'hreflang="en"' not in text:
        issues.append('sitemap.xml missing hreflang="en"')
    return issues


def check_zip_size(zip_path: Path | None) -> tuple[bool, str]:
    if zip_path is None:
        return True, "not specified"
    if not zip_path.exists():
        return False, f"ZIP not found: {zip_path}"
    size = zip_path.stat().st_size
    mb = size / (1024 * 1024)
    if mb > 100:
        return False, f"{mb:.2f} MB (exceeds 100 MB limit)"
    if mb > 10:
        return True, f"{mb:.2f} MB (WARN: exceeds 10 MB target, within 100 MB limit)"
    return True, f"{mb:.2f} MB (within 10 MB target)"


def check_forbidden_strings(public_dir: Path, forbidden: list[str]) -> list[str]:
    issues: list[str] = []
    for p in sorted(public_dir.rglob("*")):
        if not p.is_file() or p.suffix.lower() not in TEXT_EXTS:
            continue
        content = p.read_text(encoding="utf-8", errors="ignore")
        for token in forbidden:
            if token and token.lower() in content.lower():
                issues.append(f"Forbidden token '{token}' found in {p.relative_to(public_dir).as_posix()}")
    return issues


def main() -> int:
    parser = argparse.ArgumentParser(description="Capture full-page LP screenshots and run automated QA.")
    parser.add_argument("--case-dir", help=r"Case workspace directory (e.g. D:\temp\tanaka-lp)")
    parser.add_argument("--public-dir", help="Path to public/ folder (defaults to <case-dir>/public)")
    parser.add_argument("--out-dir", help="Output directory for screenshots and qa_report.json (defaults to <case-dir>/qa_output)")
    parser.add_argument("--channel", choices=("pf", "direct"), help="Validate README_DELIVERY.md for pf or direct channel")
    parser.add_argument("--readme", help="Explicit path to README_DELIVERY.md (defaults to <case-dir>/README_DELIVERY.md)")
    parser.add_argument("--max-static-pages", type=int, default=2, help="Max extra root HTML pages excluding index.html and 404.html")
    parser.add_argument("--zip-path", help="Optional delivery ZIP path for size validation (<=100MB)")
    parser.add_argument("--pages", help="Comma-separated page paths (default: auto-detect)")
    parser.add_argument("--forbidden", help="Comma-separated forbidden strings (default: PJ-004/PJ-007 demo terms)")
    parser.add_argument("--capture-all-pages", action="store_true", help="Capture screenshots for every page")
    args = parser.parse_args()

    case_dir = Path(args.case_dir).resolve() if args.case_dir else None
    public_raw = args.public_dir or (str(case_dir / "public") if case_dir else None)
    out_raw = args.out_dir or (str(case_dir / "qa_output") if case_dir else None)
    if not public_raw or not out_raw:
        parser.error("Specify either --case-dir or both --public-dir and --out-dir.")

    public_dir = Path(public_raw).resolve()
    out_dir = Path(out_raw).resolve()
    readme_path = Path(args.readme).resolve() if args.readme else (case_dir / "README_DELIVERY.md" if case_dir else None)
    zip_path = Path(args.zip_path).resolve() if args.zip_path else None
    out_dir.mkdir(parents=True, exist_ok=True)
    if not public_dir.exists():
        raise FileNotFoundError(f"public-dir does not exist: {public_dir}")

    pages = detect_pages(public_dir, args.pages)
    forbidden = (
        [s.strip() for s in args.forbidden.split(",") if s.strip()]
        if args.forbidden is not None
        else DEFAULT_FORBIDDEN
    )

    checks: list[dict[str, Any]] = []
    screenshots: list[str] = []

    def record(name: str, ok: bool, detail: str = "") -> None:
        checks.append({"name": name, "ok": ok, "detail": detail})
        status = "PASS" if ok else "FAIL"
        print(f"[{status}] {name}" + (f" -- {detail}" if detail else ""))

    # Static file checks
    dir_issues = check_forbidden_files(public_dir)
    record("no_forbidden_dirs_or_tests", len(dir_issues) == 0, "; ".join(dir_issues))

    token_issues = check_forbidden_strings(public_dir, forbidden)
    record("no_forbidden_demo_strings", len(token_issues) == 0, "; ".join(token_issues))

    static_ok, extra_pages = check_static_page_limit(public_dir, args.max_static_pages)
    record("static_page_limit", static_ok, f"count={len(extra_pages)}/{args.max_static_pages}, pages={extra_pages}")

    bom_issues = check_utf8_no_bom(public_dir)
    record("utf8_no_bom", len(bom_issues) == 0, "; ".join(bom_issues))

    rel_link_issues = check_html_relative_links(public_dir)
    record("html_relative_links", len(rel_link_issues) == 0, "; ".join(rel_link_issues))

    asset_issues = check_favicon_and_ogp(public_dir)
    record("favicons_and_ogp_1200x630", len(asset_issues) == 0, "; ".join(asset_issues))

    form_issues = check_static_form_notice(public_dir, readme_path)
    record("static_form_endpoint_notice", len(form_issues) == 0, "; ".join(form_issues))

    if args.channel:
        readme_issues = check_readme_delivery(readme_path, args.channel)
        record(f"readme_delivery_{args.channel}", len(readme_issues) == 0, "; ".join(readme_issues))

    if zip_path is not None:
        zip_ok, zip_detail = check_zip_size(zip_path)
        record("delivery_zip_size", zip_ok, zip_detail)

    record("sitemap_xml_exists", (public_dir / "sitemap.xml").exists(), "sitemap.xml")
    record("robots_txt_exists", (public_dir / "robots.txt").exists(), "robots.txt")

    bi_sitemap_issues = check_bilingual_sitemap(public_dir)
    if (public_dir / "en" / "index.html").exists():
        record("bilingual_sitemap_xhtml_link", len(bi_sitemap_issues) == 0, "; ".join(bi_sitemap_issues))

    server, base_url = start_local_server(public_dir)
    bilingual_info: dict[str, dict[str, Any]] = {}
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            for page_path in pages:
                page_url = f"{base_url}{page_path}"
                is_primary = page_path == "/"
                should_capture = is_primary or args.capture_all_pages
                for vp_name, width, height in VIEWPORTS:
                    if not should_capture and vp_name != "pc_1440":
                        continue
                    context = browser.new_context(viewport={"width": width, "height": height})
                    page = context.new_page()
                    console_errors: list[str] = []
                    page_errors: list[str] = []
                    page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
                    page.on("pageerror", lambda err: page_errors.append(str(err)))

                    resp = page.goto(page_url, wait_until="networkidle", timeout=30000)
                    status = resp.status if resp else 0
                    record(f"http_200:{page_path}:{vp_name}", status == 200, f"status={status}")

                    # Trigger lazy images & scroll reveal elements before measuring/capturing
                    page.evaluate(
                        """async () => {
                            const h = document.body.scrollHeight;
                            for (let y = 0; y <= h; y += 600) {
                                window.scrollTo({ top: y, behavior: 'instant' });
                                await new Promise(r => setTimeout(r, 80));
                            }
                            window.scrollTo({ top: 0, behavior: 'instant' });
                            document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-visible'));
                            if (document.fonts && document.fonts.ready) {
                                await document.fonts.ready;
                            }
                            await new Promise(r => setTimeout(r, 250));
                        }"""
                    )

                    metrics = page.evaluate(
                        """() => {
                            const scrollW = document.documentElement.scrollWidth;
                            const innerW = window.innerWidth;
                            const imgs = [...document.querySelectorAll('img')].map(img => ({
                                src: img.getAttribute('src') || '',
                                complete: img.complete,
                                naturalWidth: img.naturalWidth,
                                hasAlt: img.hasAttribute('alt'),
                            }));
                            const refs = [
                                ...[...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href') || ''),
                                ...[...document.querySelectorAll('link[href]')].map(l => l.getAttribute('href') || ''),
                                ...[...document.querySelectorAll('img[src]')].map(i => i.getAttribute('src') || ''),
                                ...[...document.querySelectorAll('script[src]')].map(s => s.getAttribute('src') || ''),
                            ];
                            const title = (document.title || '').trim();
                            const desc = (document.querySelector('meta[name="description"]')?.getAttribute('content') || '').trim();
                            const canonical = (document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '').trim();
                            const ogImage = (document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '').trim();
                            const hasFavicon = Boolean(document.querySelector('link[rel="icon"]'));
                            const ldJson = [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => s.textContent || '');
                            const lang = (document.documentElement.getAttribute('lang') || '').trim();
                            const hreflangs = [...document.querySelectorAll('link[rel="alternate"][hreflang]')].map(l => ({
                                lang: l.getAttribute('hreflang') || '',
                                href: l.getAttribute('href') || '',
                            }));
                            return { scrollW, innerW, imgs, refs, title, desc, canonical, ogImage, hasFavicon, ldJson, lang, hreflangs };
                        }"""
                    )

                    record(
                        f"no_overflow:{page_path}:{vp_name}",
                        metrics["scrollW"] <= metrics["innerW"] + 1,
                        f"scrollWidth={metrics['scrollW']}, innerWidth={metrics['innerW']}",
                    )
                    broken_imgs = [i["src"] for i in metrics["imgs"] if not i["complete"] or i["naturalWidth"] == 0]
                    record(f"images_loaded:{page_path}:{vp_name}", len(broken_imgs) == 0, f"broken={broken_imgs}" if broken_imgs else f"count={len(metrics['imgs'])}")
                    record(f"no_console_errors:{page_path}:{vp_name}", len(console_errors) == 0 and len(page_errors) == 0, "; ".join(console_errors + page_errors))

                    if vp_name == "pc_1440":
                        missing_alt = [i["src"] for i in metrics["imgs"] if not i["hasAlt"]]
                        record(f"images_have_alt:{page_path}", len(missing_alt) == 0, f"missing={missing_alt}" if missing_alt else f"count={len(metrics['imgs'])}")
                        missing_refs: list[str] = []
                        for ref in sorted(set(metrics["refs"])):
                            target = resolve_local_ref(public_dir, page_path, ref)
                            if target is not None and not target.exists():
                                missing_refs.append(ref)
                        record(f"local_links_exist:{page_path}", len(missing_refs) == 0, f"missing={missing_refs}" if missing_refs else "all ok")

                        seo_missing = []
                        if not metrics["title"]:
                            seo_missing.append("title")
                        if not metrics["desc"]:
                            seo_missing.append("meta description")
                        if not metrics["canonical"]:
                            seo_missing.append("canonical")
                        if not metrics["ogImage"]:
                            seo_missing.append("og:image")
                        if not metrics["hasFavicon"]:
                            seo_missing.append("favicon")
                        record(f"seo_tags:{page_path}", len(seo_missing) == 0, f"missing={seo_missing}" if seo_missing else "all ok")

                        if page_path in ("/", "/en/"):
                            ld_ok = len(metrics["ldJson"]) > 0
                            ld_err = ""
                            for raw_ld in metrics["ldJson"]:
                                try:
                                    json.loads(raw_ld)
                                except Exception as exc:
                                    ld_ok = False
                                    ld_err = str(exc)
                            record(f"json_ld_valid:{page_path}", ld_ok, ld_err or f"blocks={len(metrics['ldJson'])}")
                            bilingual_info[page_path] = {"lang": metrics["lang"], "hreflangs": metrics["hreflangs"]}

                    if should_capture:
                        safe_slug = "" if is_primary else re.sub(r"[^a-zA-Z0-9]+", "_", page_path.strip("/")).strip("_") + "_"
                        shot_name = f"preview_{safe_slug}{vp_name}.png"
                        shot_path = out_dir / shot_name
                        page.screenshot(path=str(shot_path), full_page=True)
                        screenshots.append(shot_name)

                    context.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()

    # Bilingual reciprocation check if en/index.html exists
    if (public_dir / "en" / "index.html").exists():
        ja_info = bilingual_info.get("/", {})
        en_info = bilingual_info.get("/en/", {})
        ja_langs = {h["lang"] for h in ja_info.get("hreflangs", [])}
        en_langs = {h["lang"] for h in en_info.get("hreflangs", [])}
        ok_bi = (
            ja_info.get("lang") == "ja"
            and en_info.get("lang") == "en"
            and {"ja", "en"}.issubset(ja_langs)
            and {"ja", "en"}.issubset(en_langs)
        )
        record("bilingual_hreflang_reciprocal", ok_bi, f"ja={ja_info.get('lang')}/{sorted(ja_langs)}, en={en_info.get('lang')}/{sorted(en_langs)}")

    passed = sum(1 for c in checks if c["ok"])
    failed = len(checks) - passed
    report = {
        "public_dir": str(public_dir),
        "pages": pages,
        "screenshots": screenshots,
        "summary": {"total": len(checks), "passed": passed, "failed": failed, "all_pass": failed == 0},
        "checks": checks,
    }
    report_path = out_dir / "qa_report.json"
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"\n=== QA Summary: {passed}/{len(checks)} PASS | Screenshots: {len(screenshots)} | Report: {report_path.name} ===")
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
