#!/usr/bin/env python3
"""
PJ-004 Listing Thumbnail Generator (SVG master + synchronized PNG)
Generates:
  - listing_kit/images/thumb_coconala.svg / .png (1220x1016 / 90,000円・120,000円)
  - listing_kit/images/thumb_lancers.svg  / .png (1220x1016 / 88,000円・118,000円)
  - listing_kit/images/thumb_booth.svg    / .png (1200x1200 / 88,000円・118,000円)
"""

from __future__ import annotations

from html import escape
from pathlib import Path
import os
import subprocess
import tempfile

from PIL import Image

BROWSER_CANDIDATES = [
    Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"),
    Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
]

FONT_FAMILY = "'Yu Gothic', 'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif"


def find_browser() -> Path:
    for p in BROWSER_CANDIDATES:
        if p.exists():
            return p
    raise FileNotFoundError("Chrome or Edge executable not found.")


def build_svg(w: int, h: int, badge_note: str, main_price: str, full_price: str, brand: str = "higash ai") -> str:
    tall = h >= 1100
    mx = 54
    my = 54
    card_w_outer = w - mx * 2
    card_h_outer = h - my * 2
    cx = w / 2

    pill_y = my + (108 if tall else 72)
    pill_h = 58
    pill_w = 540
    pill_x = cx - pill_w / 2
    pill_text_y = pill_y + 39

    headline_y = pill_y + pill_h + (148 if tall else 118)
    sub_headline_y = headline_y + (108 if tall else 96)
    subline_y = sub_headline_y + (76 if tall else 64)

    gap = 28
    plan_pad = 48
    plan_w = (card_w_outer - plan_pad * 2 - gap) / 2
    plan_h = 264 if tall else 224
    plan_y = subline_y + (96 if tall else 68)
    left_x = mx + plan_pad
    right_x = left_x + plan_w + gap
    left_cx = left_x + plan_w / 2
    right_cx = right_x + plan_w / 2

    plan_title_dy = 64 if tall else 56
    plan_price_dy = 158 if tall else 136
    plan_note_dy = plan_h - (42 if tall else 34)

    foot_line_y = h - my - 96
    foot_text_y = foot_line_y + 48

    clip_id = f"cardClip_{w}x{h}"
    grad_id = f"bgGrad_{w}x{h}"
    shadow_id = f"cardShadow_{w}x{h}"

    return f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-label="ランニングコスト0円 LP・Webサイト構築">
  <defs>
    <linearGradient id="{grad_id}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0b384a" />
      <stop offset="100%" stop-color="#116c5f" />
    </linearGradient>
    <clipPath id="{clip_id}">
      <rect x="{mx}" y="{my}" width="{card_w_outer}" height="{card_h_outer}" rx="34" ry="34" />
    </clipPath>
    <filter id="{shadow_id}" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#04222c" flood-opacity="0.22" />
    </filter>
  </defs>

  <!-- Background gradient -->
  <rect x="0" y="0" width="{w}" height="{h}" fill="url(#{grad_id})" />

  <!-- Decorative translucent circles -->
  <circle cx="{w - 90}" cy="110" r="250" fill="#ffffff" fill-opacity="0.07" />
  <circle cx="80" cy="{h - 80}" r="240" fill="#6ee7b7" fill-opacity="0.08" />

  <!-- Main inner white card -->
  <rect x="{mx}" y="{my}" width="{card_w_outer}" height="{card_h_outer}" rx="34" ry="34" fill="#ffffff" fill-opacity="0.97" filter="url(#{shadow_id})" />

  <!-- Top emerald accent bar clipped to rounded card -->
  <g clip-path="url(#{clip_id})">
    <rect x="{mx}" y="{my}" width="{card_w_outer}" height="18" fill="#149b82" />
  </g>

  <!-- Top pill badge -->
  <rect x="{pill_x:.1f}" y="{pill_y}" width="{pill_w}" height="{pill_h}" rx="28" ry="28" fill="#e0f5ef" />
  <text x="{cx:.1f}" y="{pill_text_y}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="27" font-weight="700" fill="#0d6b59">{escape(badge_note)}</text>

  <!-- Main headline -->
  <text x="{cx:.1f}" y="{headline_y}" text-anchor="middle" font-family="{FONT_FAMILY}" font-weight="800" fill="#0d7361" letter-spacing="-1">
    <tspan font-size="66">ランニングコスト</tspan><tspan font-size="112" dx="8">0円</tspan>
  </text>
  <text x="{cx:.1f}" y="{sub_headline_y}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="60" font-weight="800" fill="#142a30">LP・Webサイト構築</text>
  <text x="{cx:.1f}" y="{subline_y}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="33" font-weight="700" fill="#475f66">HTML持込OK ／ ゼロから制作の丸投げ可</text>

  <!-- Left Plan Card (Main) -->
  <rect x="{left_x:.1f}" y="{plan_y}" width="{plan_w:.1f}" height="{plan_h}" rx="22" ry="22" fill="#f1f8f6" stroke="#95cfc1" stroke-width="3" />
  <text x="{left_cx:.1f}" y="{plan_y + plan_title_dy}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="28" font-weight="700" fill="#115e50">HTML持込・設置代行</text>
  <text x="{left_cx:.1f}" y="{plan_y + plan_price_dy}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="56" font-weight="800" fill="#0f4452">{escape(main_price)}</text>
  <text x="{left_cx:.1f}" y="{plan_y + plan_note_dy}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="22" font-weight="500" fill="#4c6268">フォーム + スパム対策付</text>

  <!-- Right Plan Card (Option) -->
  <rect x="{right_x:.1f}" y="{plan_y}" width="{plan_w:.1f}" height="{plan_h}" rx="22" ry="22" fill="#115e50" />
  <text x="{right_cx:.1f}" y="{plan_y + plan_title_dy}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="27" font-weight="700" fill="#d6f5ec">ページ制作込み丸投げプラン</text>
  <text x="{right_cx:.1f}" y="{plan_y + plan_price_dy}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="56" font-weight="800" fill="#ffffff">{escape(full_price)}</text>
  <text x="{right_cx:.1f}" y="{plan_y + plan_note_dy}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="22" font-weight="500" fill="#d6f5ec">SEO / OGP / 定型2P込</text>

  <!-- Bottom footer -->
  <line x1="{mx + 48}" y1="{foot_line_y}" x2="{w - mx - 48}" y2="{foot_line_y}" stroke="#d6e4e0" stroke-width="2" />
  <text x="{cx:.1f}" y="{foot_text_y}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="24" font-weight="700" fill="#52666c">Cloudflare Pages + Turnstile + Resend ｜ {escape(brand)}</text>
</svg>
"""


def render_svg_to_png(browser: Path, svg_path: Path, png_path: Path, w: int, h: int) -> None:
    svg_uri = svg_path.resolve().as_uri()
    wrapper_html = f"""<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<style>
  html, body {{ margin: 0; padding: 0; width: {w}px; height: {h}px; overflow: hidden; background: transparent; }}
  object, img {{ display: block; width: {w}px; height: {h}px; border: 0; }}
</style>
</head>
<body>
  <img src="{svg_uri}" width="{w}" height="{h}" alt="">
</body>
</html>
"""
    with tempfile.TemporaryDirectory() as tmpdir:
        html_file = Path(tmpdir) / "wrap.html"
        tmp_png = Path(tmpdir) / "out.png"
        html_file.write_text(wrapper_html, encoding="utf-8")

        cmd = [
            str(browser),
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            "--force-device-scale-factor=1",
            f"--window-size={w},{h}",
            "--virtual-time-budget=3000",
            f"--screenshot={tmp_png}",
            html_file.resolve().as_uri(),
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, check=False)
        if res.returncode != 0 or not tmp_png.exists() or tmp_png.stat().st_size == 0:
            raise RuntimeError(f"Headless screenshot failed for {svg_path.name}: {res.stderr}")

        # Verify exact pixel dimensions (and crop if browser adds chrome frame height)
        with Image.open(tmp_png) as im:
            im = im.convert("RGB")
            if im.size != (w, h):
                print(f"WARN: {png_path.name} captured as {im.size}, cropping/resizing to ({w}, {h})")
                im = im.crop((0, 0, min(w, im.width), min(h, im.height)))
                if im.size != (w, h):
                    im = im.resize((w, h), Image.Resampling.LANCZOS)
            im.save(png_path, format="PNG", optimize=True)

    print(f"Saved PNG: {png_path.name} ({w}x{h}, {png_path.stat().st_size:,} bytes)")


def main() -> None:
    out_dir = Path(__file__).resolve().parent / "images"
    out_dir.mkdir(parents=True, exist_ok=True)
    browser = find_browser()
    print(f"Using browser: {browser}")

    targets = [
        ("thumb_coconala", 1220, 1016, "WordPress保守不要・商用利用OK", "90,000円", "120,000円", "higash ai"),
        ("thumb_lancers", 1220, 1016, "WordPress保守不要・商用利用OK", "88,000円", "118,000円", "higash ai"),
        ("thumb_booth", 1200, 1200, "WordPress保守不要・商用利用OK", "88,000円", "118,000円", "higash ai"),
    ]
    for stem, w, h, badge, main_price, full_price, brand in targets:
        svg_path = out_dir / f"{stem}.svg"
        png_path = out_dir / f"{stem}.png"
        svg_path.write_text(build_svg(w, h, badge, main_price, full_price, brand), encoding="utf-8")
        print(f"Saved SVG: {svg_path.name} ({w}x{h}, {svg_path.stat().st_size:,} bytes)")
        render_svg_to_png(browser, svg_path, png_path, w, h)


if __name__ == "__main__":
    main()
