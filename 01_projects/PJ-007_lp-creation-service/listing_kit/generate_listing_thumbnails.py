#!/usr/bin/env python3
"""
PJ-007 Listing Thumbnail Generator (SVG master + synchronized PNG)
Trust Navy / Royal Blue gradient to distinguish PJ-007 from PJ-004's emerald theme.

Generates:
  - listing_kit/images/thumb_coconala.svg / .png (1220x1016 / 60,000円)
  - listing_kit/images/thumb_lancers.svg  / .png (1220x1016 / 3 plans: 58,000 / 118,000 / 138,000円)
  - listing_kit/images/thumb_booth.svg    / .png (1200x1200 / 58,000円)
"""

from __future__ import annotations

import subprocess
import tempfile
from html import escape
from pathlib import Path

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


def build_single_plan_svg(w: int, h: int, price: str, footer_note: str, brand: str = "higash ai") -> str:
    tall = h >= 1100
    mx = 54
    my = 54
    card_w_outer = w - mx * 2
    card_h_outer = h - my * 2
    cx = w / 2

    pill_y = my + (104 if tall else 68)
    pill_h = 56
    pill_w = 560
    pill_x = cx - pill_w / 2
    pill_text_y = pill_y + 38

    headline_y = pill_y + pill_h + (142 if tall else 112)
    sub_headline_y = headline_y + (102 if tall else 90)
    subline_y = sub_headline_y + (74 if tall else 62)

    gap = 28
    pad = 48
    left_w = (card_w_outer - pad * 2 - gap) * 0.44
    right_w = (card_w_outer - pad * 2 - gap) * 0.56
    box_h = 304 if tall else 262
    box_y = subline_y + (94 if tall else 62)
    left_x = mx + pad
    right_x = left_x + left_w + gap
    left_cx = left_x + left_w / 2
    right_cx = right_x + right_w / 2

    foot_line_y = h - my - 92
    foot_text_y = foot_line_y + 48

    clip_id = f"clip_{w}x{h}"
    grad_id = f"grad_{w}x{h}"
    shadow_id = f"sh_{w}x{h}"

    return f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-label="スマホ対応LP制作 HTML一式ZIP納品">
  <defs>
    <linearGradient id="{grad_id}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b2545" />
      <stop offset="100%" stop-color="#14508c" />
    </linearGradient>
    <clipPath id="{clip_id}">
      <rect x="{mx}" y="{my}" width="{card_w_outer}" height="{card_h_outer}" rx="34" ry="34" />
    </clipPath>
    <filter id="{shadow_id}" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#07182e" flood-opacity="0.28" />
    </filter>
  </defs>

  <rect x="0" y="0" width="{w}" height="{h}" fill="url(#{grad_id})" />
  <circle cx="{w - 80}" cy="100" r="260" fill="#ffffff" fill-opacity="0.06" />
  <circle cx="80" cy="{h - 70}" r="240" fill="#60a5fa" fill-opacity="0.10" />

  <rect x="{mx}" y="{my}" width="{card_w_outer}" height="{card_h_outer}" rx="34" ry="34" fill="#ffffff" fill-opacity="0.98" filter="url(#{shadow_id})" />

  <g clip-path="url(#{clip_id})">
    <rect x="{mx}" y="{my}" width="{card_w_outer}" height="18" fill="#1d63b8" />
  </g>

  <rect x="{pill_x:.1f}" y="{pill_y}" width="{pill_w}" height="{pill_h}" rx="28" ry="28" fill="#e6f0fb" />
  <text x="{cx:.1f}" y="{pill_text_y}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="25" font-weight="700" fill="#0f4c81">全サーバー対応・ビルド不要・静的HTML納品</text>

  <text x="{cx:.1f}" y="{headline_y}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="78" font-weight="800" fill="#0f4c81" letter-spacing="-1">スマホ対応LP制作</text>
  <text x="{cx:.1f}" y="{sub_headline_y}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="52" font-weight="800" fill="#13233b">HTML一式ZIP納品</text>
  <text x="{cx:.1f}" y="{subline_y}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="28" font-weight="700" fill="#465c78">6配置 × 12スタイル × 100配色から番号で選べる</text>

  <!-- Left Price Card -->
  <rect x="{left_x:.1f}" y="{box_y}" width="{left_w:.1f}" height="{box_h}" rx="22" ry="22" fill="#0f4c81" />
  <text x="{left_cx:.1f}" y="{box_y + (76 if tall else 64)}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="26" font-weight="700" fill="#d9ebff">LP制作のみ (税込)</text>
  <text x="{left_cx:.1f}" y="{box_y + (176 if tall else 154)}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="68" font-weight="800" fill="#ffffff">{escape(price)}</text>
  <rect x="{left_cx - 125:.1f}" y="{box_y + box_h - (78 if tall else 68)}" width="250" height="42" rx="21" ry="21" fill="#ffffff" fill-opacity="0.16" />
  <text x="{left_cx:.1f}" y="{box_y + box_h - (49 if tall else 39)}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="21" font-weight="700" fill="#ffffff">修正2回まで標準対応</text>

  <!-- Right Deliverables Card -->
  <rect x="{right_x:.1f}" y="{box_y}" width="{right_w:.1f}" height="{box_h}" rx="22" ry="22" fill="#f3f7fc" stroke="#b9d0ea" stroke-width="3" />
  <text x="{right_x + 32:.1f}" y="{box_y + (56 if tall else 48)}" font-family="{FONT_FAMILY}" font-size="24" font-weight="800" fill="#0f4c81">標準で含まれる内容</text>
  <g font-family="{FONT_FAMILY}" font-size="{22 if tall else 21}" font-weight="700" fill="#1b304c">
    <text x="{right_x + 32:.1f}" y="{box_y + (108 if tall else 92)}">✓ 6配置 × 12スタイル × 100配色 (7,200通り)</text>
    <text x="{right_x + 32:.1f}" y="{box_y + (154 if tall else 132)}">✓ 支給原稿のレイアウト整理・見出し調整</text>
    <text x="{right_x + 32:.1f}" y="{box_y + (200 if tall else 172)}">✓ 定型ページ最大2P・SEO / OGP</text>
    <text x="{right_x + 32:.1f}" y="{box_y + (246 if tall else 212)}">✓ 3サイズ全画面スクショ事前確認</text>
  </g>
  <text x="{right_cx:.1f}" y="{box_y + box_h - (22 if tall else 18)}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="18" font-weight="600" fill="#526987">※原稿・画像支給 / サーバー設置は含みません</text>

  <line x1="{mx + 48}" y1="{foot_line_y}" x2="{w - mx - 48}" y2="{foot_line_y}" stroke="#d4e0ed" stroke-width="2" />
  <text x="{cx:.1f}" y="{foot_text_y}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="23" font-weight="700" fill="#4b6280">{escape(footer_note)} ｜ {escape(brand)}</text>
</svg>
"""


def build_lancers_3plan_svg(w: int = 1220, h: int = 1016, brand: str = "higash ai") -> str:
    mx = 54
    my = 54
    card_w_outer = w - mx * 2
    card_h_outer = h - my * 2
    cx = w / 2

    pill_y = my + 60
    pill_h = 54
    pill_w = 660
    pill_x = cx - pill_w / 2

    headline_y = pill_y + pill_h + 106
    sub_headline_y = headline_y + 78
    subline_y = sub_headline_y + 58

    pad = 40
    gap = 20
    col_w = (card_w_outer - pad * 2 - gap * 2) / 3
    box_y = subline_y + 62
    box_h = 330

    x1 = mx + pad
    x2 = x1 + col_w + gap
    x3 = x2 + col_w + gap

    c1 = x1 + col_w / 2
    c2 = x2 + col_w / 2
    c3 = x3 + col_w / 2

    foot_line_y = h - my - 88
    foot_text_y = foot_line_y + 46

    return f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-label="スマホ対応LP制作 3プラン">
  <defs>
    <linearGradient id="grad_lancers" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b2545" />
      <stop offset="100%" stop-color="#14508c" />
    </linearGradient>
    <clipPath id="clip_lancers">
      <rect x="{mx}" y="{my}" width="{card_w_outer}" height="{card_h_outer}" rx="34" ry="34" />
    </clipPath>
    <filter id="sh_lancers" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#07182e" flood-opacity="0.28" />
    </filter>
  </defs>

  <rect x="0" y="0" width="{w}" height="{h}" fill="url(#grad_lancers)" />
  <circle cx="{w - 80}" cy="100" r="250" fill="#ffffff" fill-opacity="0.06" />
  <circle cx="80" cy="{h - 70}" r="230" fill="#60a5fa" fill-opacity="0.10" />

  <rect x="{mx}" y="{my}" width="{card_w_outer}" height="{card_h_outer}" rx="34" ry="34" fill="#ffffff" fill-opacity="0.98" filter="url(#sh_lancers)" />
  <g clip-path="url(#clip_lancers)">
    <rect x="{mx}" y="{my}" width="{card_w_outer}" height="18" fill="#1d63b8" />
  </g>

  <rect x="{pill_x:.1f}" y="{pill_y}" width="{pill_w}" height="{pill_h}" rx="27" ry="27" fill="#e6f0fb" />
  <text x="{cx:.1f}" y="{pill_y + 36}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="24" font-weight="700" fill="#0f4c81">6配置 × 12スタイル × 100配色 ｜ SEO / OGP込</text>

  <text x="{cx:.1f}" y="{headline_y}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="72" font-weight="800" fill="#0f4c81" letter-spacing="-1">スマホ対応LP制作</text>
  <text x="{cx:.1f}" y="{sub_headline_y}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="40" font-weight="800" fill="#13233b">HTML納品 ／ 0円公開丸投げ ／ 日英2言語</text>
  <text x="{cx:.1f}" y="{subline_y}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="26" font-weight="700" fill="#465c78">目的に合わせて選べる3プラン (修正2回まで・税込)</text>

  <!-- Card 1: Basic -->
  <rect x="{x1:.1f}" y="{box_y}" width="{col_w:.1f}" height="{box_h}" rx="20" ry="20" fill="#f3f7fc" stroke="#b9d0ea" stroke-width="3" />
  <text x="{c1:.1f}" y="{box_y + 52}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="24" font-weight="800" fill="#0f4c81">ベーシック</text>
  <text x="{c1:.1f}" y="{box_y + 84}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="19" font-weight="700" fill="#4b6280">LP制作のみ (HTML納品)</text>
  <text x="{c1:.1f}" y="{box_y + 162}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="46" font-weight="800" fill="#13233b">58,000円</text>
  <line x1="{x1 + 26:.1f}" y1="{box_y + 194}" x2="{x1 + col_w - 26:.1f}" y2="{box_y + 194}" stroke="#cbd9e8" stroke-width="2" />
  <text x="{c1:.1f}" y="{box_y + 230}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="18" font-weight="700" fill="#2c4463">全サーバー対応ZIP</text>
  <text x="{c1:.1f}" y="{box_y + 262}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="18" font-weight="700" fill="#2c4463">定型2P・SEO / OGP</text>
  <text x="{c1:.1f}" y="{box_y + 298}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="17" font-weight="600" fill="#5b7290">納期目安: 7日</text>

  <!-- Card 2: Standard (Featured) -->
  <rect x="{x2:.1f}" y="{box_y - 16}" width="{col_w:.1f}" height="{box_h + 16}" rx="20" ry="20" fill="#0f4c81" />
  <rect x="{c2 - 76:.1f}" y="{box_y - 32}" width="152" height="36" rx="18" ry="18" fill="#1d63b8" stroke="#ffffff" stroke-width="3" />
  <text x="{c2:.1f}" y="{box_y - 7}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="18" font-weight="800" fill="#ffffff">おすすめ</text>
  <text x="{c2:.1f}" y="{box_y + 52}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="25" font-weight="800" fill="#ffffff">スタンダード</text>
  <text x="{c2:.1f}" y="{box_y + 84}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="19" font-weight="700" fill="#d9ebff">LP + 0円公開丸投げ</text>
  <text x="{c2:.1f}" y="{box_y + 162}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="46" font-weight="800" fill="#ffffff">118,000円</text>
  <line x1="{x2 + 26:.1f}" y1="{box_y + 194}" x2="{x2 + col_w - 26:.1f}" y2="{box_y + 194}" stroke="#4e83b5" stroke-width="2" />
  <text x="{c2:.1f}" y="{box_y + 230}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="18" font-weight="700" fill="#eef6ff">維持費0円公開・SSL</text>
  <text x="{c2:.1f}" y="{box_y + 262}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="18" font-weight="700" fill="#eef6ff">フォーム＋スパム対策</text>
  <text x="{c2:.1f}" y="{box_y + 298}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="17" font-weight="600" fill="#cde3fb">納期目安: 14日</text>

  <!-- Card 3: Premium -->
  <rect x="{x3:.1f}" y="{box_y}" width="{col_w:.1f}" height="{box_h}" rx="20" ry="20" fill="#f3f7fc" stroke="#1b5fa0" stroke-width="3" />
  <text x="{c3:.1f}" y="{box_y + 52}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="24" font-weight="800" fill="#0f4c81">プレミアム</text>
  <text x="{c3:.1f}" y="{box_y + 84}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="19" font-weight="700" fill="#4b6280">丸投げ + 日英2言語</text>
  <text x="{c3:.1f}" y="{box_y + 162}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="46" font-weight="800" fill="#13233b">138,000円</text>
  <line x1="{x3 + 26:.1f}" y1="{box_y + 194}" x2="{x3 + col_w - 26:.1f}" y2="{box_y + 194}" stroke="#cbd9e8" stroke-width="2" />
  <text x="{c3:.1f}" y="{box_y + 230}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="18" font-weight="700" fill="#2c4463">英語ページ追加</text>
  <text x="{c3:.1f}" y="{box_y + 262}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="18" font-weight="700" fill="#2c4463">hreflang / 日英切替UI</text>
  <text x="{c3:.1f}" y="{box_y + 298}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="17" font-weight="600" fill="#5b7290">納期目安: 18日</text>

  <line x1="{mx + 48}" y1="{foot_line_y}" x2="{w - mx - 48}" y2="{foot_line_y}" stroke="#d4e0ed" stroke-width="2" />
  <text x="{cx:.1f}" y="{foot_text_y}" text-anchor="middle" font-family="{FONT_FAMILY}" font-size="22" font-weight="700" fill="#4b6280">3サイズ全画面スクショ確認付 ・ 原稿支給 ｜ {escape(brand)}</text>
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
  img {{ display: block; width: {w}px; height: {h}px; border: 0; }}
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

    jobs = [
        (
            "thumb_coconala",
            1220,
            1016,
            build_single_plan_svg(1220, 1016, "60,000円", "HTML / CSS / JS ・ 商用利用OK"),
        ),
        (
            "thumb_lancers",
            1220,
            1016,
            build_lancers_3plan_svg(1220, 1016),
        ),
        (
            "thumb_booth",
            1200,
            1200,
            build_single_plan_svg(1200, 1200, "58,000円", "HTML / CSS / JS ・ 商用利用OK"),
        ),
    ]

    for stem, w, h, svg_text in jobs:
        svg_path = out_dir / f"{stem}.svg"
        png_path = out_dir / f"{stem}.png"
        svg_path.write_text(svg_text, encoding="utf-8")
        print(f"Saved SVG: {svg_path.name} ({w}x{h}, {svg_path.stat().st_size:,} bytes)")
        render_svg_to_png(browser, svg_path, png_path, w, h)


if __name__ == "__main__":
    main()
