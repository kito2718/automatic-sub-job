#!/usr/bin/env python3
"""Generate annotated Zenn/note article images for PJ-007 palette-previewer (6 layouts x 12 styles x 100 palettes).

Outputs under article_zenn/images/:
  - palette_previewer_guide.svg  (editable SVG wrapping base64 PNG + 3 red boxes & callouts)
  - palette_previewer_guide.png  (rendered PNG for Zenn / note)
  - style_palette_comparison.svg (editable 3-column layout x style x palette comparison SVG)
  - style_palette_comparison.png (rendered PNG showing hero + card placement clearly)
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
    rect_layout: dict[str, float],
) -> str:
    b64 = base64.b64encode(base_png_bytes).decode("ascii")
    pad = 4.0

    def box(r: dict[str, float]) -> tuple[float, float, float, float]:
        return max(2.0, r["x"] - pad), r["y"] - pad, r["width"] + pad * 2, r["height"] + pad * 2

    p_x, p_y, p_w, p_h = box(rect_palette)
    t_x, t_y, t_w, t_h = box(rect_taste)
    l_x, l_y, l_w, l_h = box(rect_layout)

    c_x = max(p_x + p_w, t_x + t_w, l_x + l_w) + 60.0
    c_w = 480.0
    c_h = 104.0

    # Vertical stack: bubble 1 beside lower palette list, bubble 2 beside taste, bubble 3 beside layout
    c1_y = max(100.0, p_y + p_h - c_h - 14.0)
    c2_y = max(c1_y + c_h + 18.0, t_y + t_h * 0.5 - c_h * 0.5)
    c3_y = max(c2_y + c_h + 18.0, l_y + l_h * 0.5 - c_h * 0.5)
    if c3_y + c_h > vh - 16.0:
        c3_y = vh - c_h - 16.0
    if c2_y + c_h + 14.0 > c3_y:
        c2_y = c3_y - c_h - 14.0
    if c1_y + c_h + 14.0 > c2_y:
        c1_y = c2_y - c_h - 14.0

    items = [
        (1, p_x + p_w, min(max(p_y + 24.0, c1_y + c_h * 0.5), p_y + p_h - 24.0), c1_y,
         "① 3. 配色パレット(100色)",
         "グループ絞り込み・検索からクリック1つで即時着せ替え",
         "全100色とも読みやすいWCAG AA基準(4.5:1以上)をクリア"),
        (2, t_x + t_w, t_y + t_h * 0.5, c2_y,
         "② 4. デザインスタイル(12種)",
         "角丸・影・書体・余白の「雰囲気」だけを色とは別に切替",
         "色×雰囲気の組合せでトーンを自在に調整できます"),
        (3, l_x + l_w, l_y + l_h * 0.5, c3_y,
         "③ 5. レイアウト配置(6種)",
         "ジグザグ段差・ベントー非対称・斜め帯など配置自体を切替",
         "100配色×12スタイル×6配置＝計7,200通りをその場で比較"),
    ]

    conns_svg = []
    bubbles_svg = []
    for num, sx, sy, by, title, body, sub in items:
        ey = by + c_h * 0.5
        mid_x = (sx + c_x) / 2
        conns_svg.append(
            f"""
  <polyline points="{sx:.1f},{sy:.1f} {mid_x:.1f},{sy:.1f} {mid_x:.1f},{ey:.1f} {c_x:.1f},{ey:.1f}"
            fill="none" stroke="#ffffff" stroke-width="7" stroke-linejoin="round"/>
  <polyline points="{sx:.1f},{sy:.1f} {mid_x:.1f},{sy:.1f} {mid_x:.1f},{ey:.1f} {c_x:.1f},{ey:.1f}"
            fill="none" stroke="#dc2626" stroke-width="3.5" stroke-linejoin="round" marker-start="url(#arrowRed)"/>
  <circle cx="{mid_x:.1f}" cy="{(sy + ey) / 2:.1f}" r="14" fill="#dc2626" stroke="#ffffff" stroke-width="2.5"/>
  <text x="{mid_x:.1f}" y="{(sy + ey) / 2 + 5.5:.1f}" text-anchor="middle" class="badge-num">{num}</text>"""
        )
        bubbles_svg.append(
            f"""
  <g filter="url(#calloutShadow)">
    <rect x="{c_x:.1f}" y="{by:.1f}" width="{c_w:.1f}" height="{c_h:.1f}" rx="12"
          fill="#ffffff" stroke="#dc2626" stroke-width="3"/>
    <rect x="{c_x:.1f}" y="{by:.1f}" width="10" height="{c_h:.1f}" rx="4" fill="#dc2626"/>
    <text x="{c_x + 24:.1f}" y="{by + 31:.1f}" class="callout-title">{title}</text>
    <text x="{c_x + 24:.1f}" y="{by + 59:.1f}" class="callout-body">{body}</text>
    <text x="{c_x + 24:.1f}" y="{by + 83:.1f}" class="callout-sub">{sub}</text>
  </g>"""
        )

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
        font-size: 15px;
        font-weight: 700;
        fill: #ffffff;
      }}
      .callout-title {{
        font-family: "Yu Gothic UI", "Meiryo", sans-serif;
        font-size: 17px;
        font-weight: 700;
        fill: #b91c1c;
      }}
      .callout-body {{
        font-family: "Yu Gothic UI", "Meiryo", sans-serif;
        font-size: 13.5px;
        font-weight: 600;
        fill: #1f2937;
      }}
      .callout-sub {{
        font-family: "Yu Gothic UI", "Meiryo", sans-serif;
        font-size: 12.5px;
        font-weight: 500;
        fill: #4b5563;
      }}
    </style>
  </defs>

  <image href="data:image/png;base64,{b64}" x="0" y="0" width="{vw}" height="{vh}" preserveAspectRatio="none"/>

  <!-- Red Box 1: 3. 配色パレット (100色) -->
  <rect x="{p_x:.1f}" y="{p_y:.1f}" width="{p_w:.1f}" height="{p_h:.1f}" rx="8"
        fill="#dc2626" fill-opacity="0.05" stroke="#dc2626" stroke-width="4"/>
  <!-- Red Box 2: 4. デザインスタイル (任意) -->
  <rect x="{t_x:.1f}" y="{t_y:.1f}" width="{t_w:.1f}" height="{t_h:.1f}" rx="8"
        fill="#dc2626" fill-opacity="0.05" stroke="#dc2626" stroke-width="4"/>
  <!-- Red Box 3: 5. レイアウト配置 (6種) -->
  <rect x="{l_x:.1f}" y="{l_y:.1f}" width="{l_w:.1f}" height="{l_h:.1f}" rx="8"
        fill="#dc2626" fill-opacity="0.05" stroke="#dc2626" stroke-width="4"/>

  {''.join(conns_svg)}
  {''.join(bubbles_svg)}
</svg>
"""


def _build_comparison_svg(items: list[tuple[str, str, bytes]]) -> str:
    w, h = 1440, 660
    card_w = 450
    card_h = 568
    gap = 20
    start_x = 25
    top_y = 66

    cards = []
    for i, (badge, sub, png_bytes) in enumerate(items):
        x = start_x + i * (card_w + gap)
        b64 = base64.b64encode(png_bytes).decode("ascii")
        cards.append(
            f"""
  <g filter="url(#cardShadow)">
    <rect x="{x}" y="{top_y}" width="{card_w}" height="{card_h}" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
    <rect x="{x}" y="{top_y}" width="{card_w}" height="54" rx="12" fill="#0f4c81"/>
    <rect x="{x}" y="{top_y + 34}" width="{card_w}" height="20" fill="#0f4c81"/>
    <text x="{x + 16}" y="{top_y + 24}" class="card-badge">{badge}</text>
    <text x="{x + 16}" y="{top_y + 44}" class="card-sub">{sub}</text>
    <image href="data:image/png;base64,{b64}" x="{x + 6}" y="{top_y + 60}" width="{card_w - 12}" height="{card_h - 66}" preserveAspectRatio="xMidYMin meet"/>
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
        font-size: 14.5px;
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
  <text x="25" y="38" class="cmp-title">同じHTMLのまま「配置×スタイル×配色」を切り替えた比較</text>
  <text x="1415" y="38" text-anchor="end" class="cmp-note">※デモLPの「特徴カード列」を実撮影(文章・画像はすべて同一)</text>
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
            vw, vh = 1440, 1260
            page = browser.new_page(viewport={"width": vw, "height": vh}, device_scale_factor=1)
            page.goto(f"http://127.0.0.1:{port}/index.html", wait_until="networkidle")
            page.click("#load-demo-btn")
            _wait_iframe_ready(page)

            # Expand viewport height if left control panel overflows so sections 1-6 are all visible
            needed_h = page.evaluate(
                """() => {
                    const hdr = document.querySelector('.app-header').getBoundingClientRect().height;
                    const panel = document.querySelector('.control-panel');
                    return Math.ceil(hdr + panel.scrollHeight + 16);
                }"""
            )
            if needed_h > vh:
                vh = min(max(needed_h, 1200), 1450)
                page.set_viewport_size({"width": vw, "height": vh})
                page.wait_for_timeout(300)

            rect_palette = page.evaluate(
                """() => {
                    const r = document.querySelector('section.palette-section').getBoundingClientRect();
                    return { x: r.x, y: r.y, width: r.width, height: r.height };
                }"""
            )
            rect_taste = page.evaluate(
                """() => {
                    const r = document.getElementById('taste-select').closest('section.panel-section').getBoundingClientRect();
                    return { x: r.x, y: r.y, width: r.width, height: r.height };
                }"""
            )
            rect_layout = page.evaluate(
                """() => {
                    const r = document.getElementById('layout-select').closest('section.panel-section').getBoundingClientRect();
                    return { x: r.x, y: r.y, width: r.width, height: r.height };
                }"""
            )
            print(f"VIEWPORT: {vw}x{vh}")
            print(f"PALETTE_RECT: {rect_palette}")
            print(f"TASTE_RECT:   {rect_taste}")
            print(f"LAYOUT_RECT:  {rect_layout}")

            base_png = page.screenshot(full_page=False)
            guide_svg_path = IMAGES_DIR / "palette_previewer_guide.svg"
            guide_png_path = IMAGES_DIR / "palette_previewer_guide.png"
            guide_svg_path.write_text(
                _build_guide_svg(base_png, vw, vh, rect_palette, rect_taste, rect_layout),
                encoding="utf-8",
            )
            _render_svg_to_png(browser, guide_svg_path, guide_png_path, vw, vh)
            print(f"SAVED: {guide_png_path} ({guide_png_path.stat().st_size} bytes)")

            # Capture bold layout differences cleanly by scrolling iframe directly to #concerns section
            # inside a taller iframe stage (1120px wide rendered hero+cards)
            cmp_page = browser.new_page(viewport={"width": 1440, "height": 1180}, device_scale_factor=1)
            cmp_page.goto(f"http://127.0.0.1:{port}/index.html", wait_until="networkidle")
            cmp_page.click("#load-demo-btn")
            _wait_iframe_ready(cmp_page)

            combos = [
                ("L01 標準 × T10 和モダン × P071", "均等3列カード・明朝体・生成り×抹茶", "standard", "wa-modern", "P071"),
                ("L02 ジグザグ × T08 ポップ × P051", "互い違い段差カード(①高→②低→③高)・ビビッド", "zigzag", "pop", "P051"),
                ("L05 ベントー × T01 ビジネス × P001", "1枚目縦2行強調＋大小非対称・ネイビー系", "bento-asymmetric", "business", "P001"),
            ]
            captured: list[tuple[str, str, bytes]] = []
            for label, sub, layout_slug, taste_slug, palette_id in combos:
                cmp_page.select_option("#layout-select", layout_slug)
                cmp_page.select_option("#taste-select", taste_slug)
                _select_palette(cmp_page, palette_id)
                # Scroll iframe directly to #concerns to showcase real section/div placement differences
                cmp_page.evaluate(
                    """() => {
                        const doc = document.getElementById('preview-frame').contentDocument;
                        const sec = doc.getElementById('concerns');
                        if (sec) sec.scrollIntoView({ behavior: 'instant', block: 'start' });
                    }"""
                )
                cmp_page.wait_for_timeout(350)
                # Use full-page-like tall clip of the iframe by setting explicit height inside stage
                shot = cmp_page.locator("#preview-frame").screenshot()
                captured.append((label, sub, shot))
                print(f"CAPTURED COMBO: {layout_slug} x {taste_slug} x {palette_id} ({len(shot)} bytes)")

            cmp_page.close()
            page.close()

            cmp_svg_path = IMAGES_DIR / "style_palette_comparison.svg"
            cmp_png_path = IMAGES_DIR / "style_palette_comparison.png"
            cmp_svg_path.write_text(_build_comparison_svg(captured), encoding="utf-8")
            _render_svg_to_png(browser, cmp_svg_path, cmp_png_path, 1440, 660)
            print(f"SAVED: {cmp_png_path} ({cmp_png_path.stat().st_size} bytes)")

            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)


if __name__ == "__main__":
    main()
