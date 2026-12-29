#!/usr/bin/env python3
"""Generate annotated Zenn article images for PJ-007 palette-previewer.

Outputs under article_zenn/images/:
  - palette_previewer_guide.svg  (editable SVG wrapping base64 PNG + red boxes & callouts)
  - palette_previewer_guide.png  (rendered PNG for Zenn)
  - style_palette_comparison.png (3-column style x palette comparison on the same HTML)
"""

from __future__ import annotations

import base64
import functools
import http.server
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ARTICLE_DIR = Path(__file__).resolve().parent
PROJECT_DIR = ARTICLE_DIR.parent
PREVIEWER_PUBLIC = PROJECT_DIR / "palette-previewer" / "public"
IMAGES_DIR = ARTICLE_DIR / "images"


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:  # noqa: A002
        return


def _wait_iframe_ready(page) -> None:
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
        timeout=20000,
    )
    page.evaluate(
        """async () => {
            const doc = document.getElementById('preview-frame').contentDocument;
            if (doc.fonts && doc.fonts.ready) {
                await doc.fonts.ready;
            }
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        }"""
    )
    page.wait_for_timeout(450)


def _select_palette(page, palette_id: str) -> None:
    page.evaluate(
        """(pid) => {
            const search = document.getElementById('palette-search');
            search.value = '';
            search.dispatchEvent(new Event('input', { bubbles: true }));
            const grp = document.getElementById('group-filter');
            grp.value = 'all';
            grp.dispatchEvent(new Event('change', { bubbles: true }));
            const item = Array.from(document.querySelectorAll('#palette-list [role="option"]'))
                .find((el) => (el.textContent || '').includes(pid));
            if (item) item.click();
        }""",
        palette_id,
    )
    page.wait_for_timeout(350)


def _render_svg_to_png(browser, svg_path: Path, png_path: Path, width: int, height: int) -> None:
    svg_text = svg_path.read_text(encoding="utf-8")
    page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
    html = (
        "<!DOCTYPE html><html lang='ja'><head><meta charset='UTF-8'>"
        "<style>html,body{margin:0;padding:0;overflow:hidden;background:#ffffff;}"
        "svg{display:block;}</style></head>"
        f"<body>{svg_text}</body></html>"
    )
    page.set_content(html, wait_until="load")
    page.wait_for_timeout(200)
    page.screenshot(path=str(png_path), full_page=False)
    page.close()


def _build_guide_svg(
    base_png_bytes: bytes,
    vw: int,
    vh: int,
    rect_palette: dict[str, float],
    rect_taste: dict[str, float],
) -> str:
    b64 = base64.b64encode(base_png_bytes).decode("ascii")

    # Slight padding around each target section box
    pad = 4.0
    p_x = max(2.0, rect_palette["x"] - pad)
    p_y = rect_palette["y"] - pad
    p_w = rect_palette["width"] + pad * 2
    p_h = rect_palette["height"] + pad * 2

    t_x = max(2.0, rect_taste["x"] - pad)
    t_y = rect_taste["y"] - pad
    t_w = rect_taste["width"] + pad * 2
    t_h = rect_taste["height"] + pad * 2

    # Position callout bubbles to the right of the red boxes, non-overlapping
    c_x = max(p_x + p_w, t_x + t_w) + 56.0
    c_w = 468.0
    c1_h = 112.0
    c2_h = 112.0

    # Place bubble 1 cleanly in the calm lower-hero area / beside palette list without obscuring heading text
    c1_y = min(max(p_y + p_h - c1_h - 14.0, 90.0), t_y - c1_h - 24.0)
    c2_y = max(c1_y + c1_h + 24.0, t_y + t_h * 0.50 - c2_h / 2)
    if c2_y + c2_h > vh - 20.0:
        c2_y = vh - c2_h - 20.0
    if c1_y + c1_h + 18.0 > c2_y:
        c1_y = max(80.0, c2_y - c1_h - 18.0)

    # Connector line start/end coordinates
    p_conn_x = p_x + p_w
    p_conn_y = min(max(p_y + 24.0, c1_y + c1_h * 0.5), p_y + p_h - 24.0)
    t_conn_x = t_x + t_w
    t_conn_y = t_y + t_h * 0.5

    p_mid_x = (p_conn_x + c_x) / 2
    t_mid_x = (t_conn_x + c_x) / 2

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{vw}" height="{vh}" viewBox="0 0 {vw} {vh}">
  <defs>
    <filter id="calloutShadow" x="-10%" y="-10%" width="125%" height="130%">
      <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#0f172a" flood-opacity="0.22"/>
    </filter>
    <marker id="arrowRed" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 10 1 L 0 5 L 10 9 z" fill="#dc2626"/>
    </marker>
    <style>
      .badge-num {{
        font-family: "Yu Gothic UI", "Meiryo", sans-serif;
        font-size: 16px;
        font-weight: 700;
        fill: #ffffff;
      }}
      .callout-title {{
        font-family: "Yu Gothic UI", "Meiryo", sans-serif;
        font-size: 18px;
        font-weight: 700;
        fill: #b91c1c;
      }}
      .callout-body {{
        font-family: "Yu Gothic UI", "Meiryo", sans-serif;
        font-size: 14px;
        font-weight: 500;
        fill: #1f2937;
      }}
      .callout-sub {{
        font-family: "Yu Gothic UI", "Meiryo", sans-serif;
        font-size: 13px;
        font-weight: 500;
        fill: #4b5563;
      }}
    </style>
  </defs>

  <!-- Base screenshot embedded as PNG -->
  <image href="data:image/png;base64,{b64}" x="0" y="0" width="{vw}" height="{vh}" preserveAspectRatio="none"/>

  <!-- Subtle dark vignette mask ONLY NOT covering left controls? Keep original crisp -->

  <!-- Red Box 1: 3. 配色パレット (100色) -->
  <rect x="{p_x:.1f}" y="{p_y:.1f}" width="{p_w:.1f}" height="{p_h:.1f}" rx="8"
        fill="#dc2626" fill-opacity="0.06" stroke="#dc2626" stroke-width="4"/>

  <!-- Red Box 2: 4. デザインスタイル (任意) -->
  <rect x="{t_x:.1f}" y="{t_y:.1f}" width="{t_w:.1f}" height="{t_h:.1f}" rx="8"
        fill="#dc2626" fill-opacity="0.06" stroke="#dc2626" stroke-width="4"/>

  <!-- Number Badges placed cleanly on connector gap (zero overlap with section headings!) -->
  <circle cx="{p_mid_x:.1f}" cy="{p_conn_y:.1f}" r="15" fill="#dc2626" stroke="#ffffff" stroke-width="2.5"/>
  <text x="{p_mid_x:.1f}" y="{p_conn_y + 6:.1f}" text-anchor="middle" class="badge-num">1</text>

  <circle cx="{t_mid_x:.1f}" cy="{t_conn_y:.1f}" r="15" fill="#dc2626" stroke="#ffffff" stroke-width="2.5"/>
  <text x="{t_mid_x:.1f}" y="{t_conn_y + 6:.1f}" text-anchor="middle" class="badge-num">2</text>

  <!-- Connectors -->
  <polyline points="{p_conn_x:.1f},{p_conn_y:.1f} {p_mid_x:.1f},{p_conn_y:.1f} {p_mid_x:.1f},{c1_y + c1_h * 0.5:.1f} {c_x:.1f},{c1_y + c1_h * 0.5:.1f}"
            fill="none" stroke="#ffffff" stroke-width="7" stroke-linejoin="round"/>
  <polyline points="{p_conn_x:.1f},{p_conn_y:.1f} {p_mid_x:.1f},{p_conn_y:.1f} {p_mid_x:.1f},{c1_y + c1_h * 0.5:.1f} {c_x:.1f},{c1_y + c1_h * 0.5:.1f}"
            fill="none" stroke="#dc2626" stroke-width="3.5" stroke-linejoin="round" marker-start="url(#arrowRed)"/>

  <polyline points="{t_conn_x:.1f},{t_conn_y:.1f} {t_mid_x:.1f},{t_conn_y:.1f} {t_mid_x:.1f},{c2_y + c2_h * 0.5:.1f} {c_x:.1f},{c2_y + c2_h * 0.5:.1f}"
            fill="none" stroke="#ffffff" stroke-width="7" stroke-linejoin="round"/>
  <polyline points="{t_conn_x:.1f},{t_conn_y:.1f} {t_mid_x:.1f},{t_conn_y:.1f} {t_mid_x:.1f},{c2_y + c2_h * 0.5:.1f} {c_x:.1f},{c2_y + c2_h * 0.5:.1f}"
            fill="none" stroke="#dc2626" stroke-width="3.5" stroke-linejoin="round" marker-start="url(#arrowRed)"/>

  <!-- Callout Bubble 1 -->
  <g filter="url(#calloutShadow)">
    <rect x="{c_x:.1f}" y="{c1_y:.1f}" width="{c_w:.1f}" height="{c1_h:.1f}" rx="12"
          fill="#ffffff" stroke="#dc2626" stroke-width="3"/>
    <rect x="{c_x:.1f}" y="{c1_y:.1f}" width="10" height="{c1_h:.1f}" rx="4" fill="#dc2626"/>
    <text x="{c_x + 24:.1f}" y="{c1_y + 34:.1f}" class="callout-title">① 3. 配色パレット(100色)</text>
    <text x="{c_x + 24:.1f}" y="{c1_y + 64:.1f}" class="callout-body">グループ絞り込みや検索からクリック1つで即時着せ替え</text>
    <text x="{c_x + 24:.1f}" y="{c1_y + 89:.1f}" class="callout-sub">全100色とも読みやすいWCAG AA基準(4.5:1以上)をクリア</text>
  </g>

  <!-- Callout Bubble 2 -->
  <g filter="url(#calloutShadow)">
    <rect x="{c_x:.1f}" y="{c2_y:.1f}" width="{c_w:.1f}" height="{c2_h:.1f}" rx="12"
          fill="#ffffff" stroke="#dc2626" stroke-width="3"/>
    <rect x="{c_x:.1f}" y="{c2_y:.1f}" width="10" height="{c2_h:.1f}" rx="4" fill="#dc2626"/>
    <text x="{c_x + 24:.1f}" y="{c2_y + 34:.1f}" class="callout-title">② 4. デザインスタイル(12種)</text>
    <text x="{c_x + 24:.1f}" y="{c2_y + 64:.1f}" class="callout-body">角丸・影・書体・余白の「雰囲気」だけを色とは別に切替</text>
    <text x="{c_x + 24:.1f}" y="{c2_y + 89:.1f}" class="callout-sub">色×雰囲気の1,200通りを破綻なくその場で比較できます</text>
  </g>
</svg>
"""


def _build_comparison_svg(items: list[tuple[str, str, bytes]]) -> str:
    w, h = 1440, 440
    card_w = 450
    card_h = 352
    gap = 20
    start_x = 25
    top_y = 64

    cards = []
    for i, (badge, sub, png_bytes) in enumerate(items):
        x = start_x + i * (card_w + gap)
        b64 = base64.b64encode(png_bytes).decode("ascii")
        cards.append(
            f"""
  <g filter="url(#cardShadow)">
    <rect x="{x}" y="{top_y}" width="{card_w}" height="{card_h}" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
    <rect x="{x}" y="{top_y}" width="{card_w}" height="52" rx="12" fill="#0f4c81"/>
    <rect x="{x}" y="{top_y + 32}" width="{card_w}" height="20" fill="#0f4c81"/>
    <text x="{x + 16}" y="{top_y + 24}" class="card-badge">{badge}</text>
    <text x="{x + 16}" y="{top_y + 43}" class="card-sub">{sub}</text>
    <image href="data:image/png;base64,{b64}" x="{x + 6}" y="{top_y + 58}" width="{card_w - 12}" height="{card_h - 64}" preserveAspectRatio="xMidYMin meet"/>
  </g>"""
        )

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">
  <defs>
    <filter id="cardShadow" x="-6%" y="-6%" width="112%" height="118%">
      <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#0f172a" flood-opacity="0.12"/>
    </filter>
    <style>
      .cmp-title {{
        font-family: "Yu Gothic UI", "Meiryo", sans-serif;
        font-size: 22px;
        font-weight: 700;
        fill: #0f172a;
      }}
      .cmp-note {{
        font-family: "Yu Gothic UI", "Meiryo", sans-serif;
        font-size: 13px;
        fill: #475569;
      }}
      .card-badge {{
        font-family: "Yu Gothic UI", "Meiryo", sans-serif;
        font-size: 15px;
        font-weight: 700;
        fill: #ffffff;
      }}
      .card-sub {{
        font-family: "Yu Gothic UI", "Meiryo", sans-serif;
        font-size: 12px;
        fill: #dbeafe;
      }}
    </style>
  </defs>
  <rect x="0" y="0" width="{w}" height="{h}" fill="#f1f5f9"/>
  <text x="26" y="38" class="cmp-title">同じHTMLのまま「デザインスタイル×配色」だけを切り替えた比較</text>
  <text x="1414" y="38" text-anchor="end" class="cmp-note">※配色確認用サイトのデモLPで実撮影(文章・画像はすべて同一)</text>
  {''.join(cards)}
</svg>
"""


def main() -> None:
    IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    handler = functools.partial(_QuietHandler, directory=str(PREVIEWER_PUBLIC))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            vw, vh = 1440, 1080
            page = browser.new_page(viewport={"width": vw, "height": vh}, device_scale_factor=1)
            page.goto(f"http://127.0.0.1:{port}/index.html", wait_until="networkidle")
            page.click("#load-demo-btn")
            _wait_iframe_ready(page)

            # Expand viewport height if control panel overflows so sections 1-5 are all visible without scrolling
            needed_h = page.evaluate(
                """() => {
                    const hdr = document.querySelector('.app-header').getBoundingClientRect().height;
                    const panel = document.querySelector('.control-panel');
                    return Math.ceil(hdr + panel.scrollHeight + 16);
                }"""
            )
            if needed_h > vh:
                vh = min(max(needed_h, 1080), 1300)
                page.set_viewport_size({"width": vw, "height": vh})
                page.wait_for_timeout(300)

            # Measure exact positions of section 3 and section 4
            rect_palette = page.evaluate(
                """() => {
                    const r = document.querySelector('section.palette-section').getBoundingClientRect();
                    return { x: r.x, y: r.y, width: r.width, height: r.height };
                }"""
            )
            rect_taste = page.evaluate(
                """() => {
                    const el = document.getElementById('taste-select').closest('section.panel-section');
                    const r = el.getBoundingClientRect();
                    return { x: r.x, y: r.y, width: r.width, height: r.height };
                }"""
            )
            print(f"VIEWPORT: {vw}x{vh}")
            print(f"PALETTE_RECT: {rect_palette}")
            print(f"TASTE_RECT:   {rect_taste}")

            base_png = page.screenshot(full_page=False)
            guide_svg_path = IMAGES_DIR / "palette_previewer_guide.svg"
            guide_png_path = IMAGES_DIR / "palette_previewer_guide.png"
            guide_svg_path.write_text(
                _build_guide_svg(base_png, vw, vh, rect_palette, rect_taste),
                encoding="utf-8",
            )
            _render_svg_to_png(browser, guide_svg_path, guide_png_path, vw, vh)
            print(f"SAVED: {guide_svg_path} ({guide_svg_path.stat().st_size} bytes)")
            print(f"SAVED: {guide_png_path} ({guide_png_path.stat().st_size} bytes)")

            # Capture 3 style x palette combinations on the exact same demo HTML (full-width unclipped!)
            cmp_page = browser.new_page(viewport={"width": 1440, "height": 760}, device_scale_factor=1)
            cmp_page.goto(f"http://127.0.0.1:{port}/index.html", wait_until="networkidle")
            cmp_page.click("#load-demo-btn")
            _wait_iframe_ready(cmp_page)

            combos = [
                ("T10 和モダン系 × P071", "明朝体＋細罫・生成り×抹茶", "wa-modern", "P071"),
                ("T01 ビジネス系 × P001", "シャープ角丸・信頼のネイビー系", "business", "P001"),
                ("T08 ポップ系 × P051", "太枠・丸ボタン・ビビッド系", "pop", "P051"),
            ]
            captured: list[tuple[str, str, bytes]] = []
            for label, sub, taste_slug, palette_id in combos:
                cmp_page.select_option("#taste-select", taste_slug)
                _select_palette(cmp_page, palette_id)
                cmp_page.wait_for_timeout(350)
                frame_shot = cmp_page.locator("#preview-frame").screenshot()
                captured.append((label, sub, frame_shot))
                print(f"CAPTURED COMBO: {taste_slug} x {palette_id} ({len(frame_shot)} bytes)")

            cmp_page.close()
            page.close()

            cmp_svg = _build_comparison_svg(captured)
            cmp_svg_path = IMAGES_DIR / "style_palette_comparison.svg"
            cmp_png_path = IMAGES_DIR / "style_palette_comparison.png"
            cmp_svg_path.write_text(cmp_svg, encoding="utf-8")
            _render_svg_to_png(browser, cmp_svg_path, cmp_png_path, 1440, 440)
            print(f"SAVED: {cmp_svg_path} ({cmp_svg_path.stat().st_size} bytes)")
            print(f"SAVED: {cmp_png_path} ({cmp_png_path.stat().st_size} bytes)")

            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)


if __name__ == "__main__":
    main()
