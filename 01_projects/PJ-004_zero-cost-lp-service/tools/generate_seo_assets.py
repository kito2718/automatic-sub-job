"""
PJ-004 Reusable SEO / OGP / WebP / Favicon Asset Generator (V-03)

Generates for any static LP project:
  - assets/ogp.png          (1200x630 PNG)
  - assets/hero.webp        (1200x800 WebP, quality=82)
  - assets/feature-1.webp   (800x540 WebP, quality=82)
  - assets/feature-2.webp   (800x540 WebP, quality=82)
  - favicon.svg             (vector icon)
  - favicon.ico             (16x16, 32x32, 48x48 multi-size ICO)
  - apple-touch-icon.png    (180x180 PNG)
  - sitemap.xml
  - robots.txt

Usage:
  python tools/generate_seo_assets.py \
    --out-dir poc/trial-lp/public \
    --base-url https://pj004-lp-trial.pages.dev \
    --site-name "こもれび整体スタジオ" \
    --tagline "姿勢から整える完全予約制コンディショニング"
"""

from __future__ import annotations

import argparse
import datetime as dt
import os
from pathlib import Path
from typing import Sequence

from PIL import Image, ImageDraw, ImageFont

FONT_CANDIDATES_BOLD = [
    r"C:\Windows\Fonts\YuGothB.ttc",
    r"C:\Windows\Fonts\meiryob.ttc",
    r"C:\Windows\Fonts\BIZ-UDGothicB.ttc",
    r"C:\Windows\Fonts\YuGothM.ttc",
    r"C:\Windows\Fonts\meiryo.ttc",
    r"C:\Windows\Fonts\msgothic.ttc",
]

FONT_CANDIDATES_REGULAR = [
    r"C:\Windows\Fonts\YuGothM.ttc",
    r"C:\Windows\Fonts\YuGothR.ttc",
    r"C:\Windows\Fonts\meiryo.ttc",
    r"C:\Windows\Fonts\BIZ-UDGothicR.ttc",
    r"C:\Windows\Fonts\msgothic.ttc",
]


def load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    candidates = FONT_CANDIDATES_BOLD if bold else FONT_CANDIDATES_REGULAR
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size=size)
    raise RuntimeError(
        "No Japanese TrueType/TTC font found under C:\\Windows\\Fonts. "
        "Install Yu Gothic / Meiryo / MS Gothic or add font path."
    )


def make_gradient(width: int, height: int, c1: tuple[int, int, int], c2: tuple[int, int, int]) -> Image.Image:
    base = Image.new("RGB", (width, height), c1)
    draw = ImageDraw.Draw(base)
    for y in range(height):
        t = y / max(height - 1, 1)
        r = int(c1[0] + (c2[0] - c1[0]) * t)
        g = int(c1[1] + (c2[1] - c1[1]) * t)
        b = int(c1[2] + (c2[2] - c1[2]) * t)
        draw.line([(0, y), (width, y)], fill=(r, g, b))
    return base


def draw_rounded_rect(
    draw: ImageDraw.ImageDraw,
    xy: tuple[int, int, int, int],
    radius: int,
    fill: tuple[int, int, int, int],
    outline: tuple[int, int, int, int] | None = None,
    width: int = 1,
) -> None:
    draw.rounded_rectangle(xy, radius=radius, fill=fill, outline=outline, width=width)


def generate_ogp(out_path: Path, site_name: str, tagline: str, base_url: str) -> None:
    w, h = 1200, 630
    img = make_gradient(w, h, (238, 246, 243), (217, 237, 232)).convert("RGBA")
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)

    # Decorative botanical/calm circles
    od.ellipse((860, -120, 1340, 360), fill=(21, 115, 98, 28))
    od.ellipse((940, 320, 1320, 700), fill=(24, 90, 108, 24))
    od.ellipse((-90, 420, 260, 770), fill=(47, 133, 90, 20))

    # Main white card
    draw_rounded_rect(
        od,
        (68, 68, 1132, 562),
        radius=28,
        fill=(255, 255, 255, 238),
        outline=(196, 221, 214, 255),
        width=2,
    )
    # Left accent bar
    draw_rounded_rect(od, (68, 68, 86, 562), radius=9, fill=(21, 115, 98, 255))

    # Badge
    draw_rounded_rect(od, (132, 130, 456, 178), radius=24, fill=(224, 242, 237, 255))
    img = Image.alpha_composite(img, overlay)
    draw = ImageDraw.Draw(img)

    font_badge = load_font(22, bold=True)
    font_title = load_font(58, bold=True)
    font_sub = load_font(29, bold=False)
    font_meta = load_font(21, bold=False)

    draw.text((156, 141), "完全予約制・姿勢改善", font=font_badge, fill=(15, 95, 81))
    draw.text((132, 228), site_name, font=font_title, fill=(22, 42, 48))
    draw.text((134, 326), tagline, font=font_sub, fill=(68, 92, 96))

    # Feature pills
    pills = ["初回60分カウンセリング", "国家資格者対応", "スマホで簡単予約"]
    px = 132
    py = 420
    pill_font = load_font(20, bold=True)
    for label in pills:
        bbox = draw.textbbox((0, 0), label, font=pill_font)
        pw = (bbox[2] - bbox[0]) + 42
        draw.rounded_rectangle((px, py, px + pw, py + 46), radius=23, fill=(241, 247, 245), outline=(183, 212, 204), width=1)
        draw.text((px + 21, py + 11), label, font=pill_font, fill=(21, 95, 81))
        px += pw + 16

    domain_label = base_url.replace("https://", "").replace("http://", "").rstrip("/")
    draw.text((134, 504), domain_label, font=font_meta, fill=(98, 118, 122))

    # Right emblem mark
    draw.ellipse((916, 206, 1072, 362), fill=(21, 115, 98))
    draw.ellipse((942, 232, 1046, 336), outline=(255, 255, 255), width=4)
    draw.arc((958, 250, 1030, 322), start=200, end=20, fill=(214, 242, 235), width=5)
    draw.ellipse((984, 274, 1004, 294), fill=(255, 255, 255))

    img.convert("RGB").save(out_path, format="PNG", optimize=True)


def generate_hero_webp(out_path: Path, site_name: str) -> None:
    w, h = 1200, 800
    img = make_gradient(w, h, (232, 245, 240), (199, 229, 221)).convert("RGBA")
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)

    # Abstract serene room / sunlit arch composition
    od.ellipse((70, 60, 790, 780), fill=(255, 255, 255, 115))
    od.rounded_rectangle((170, 140, 1030, 660), radius=36, fill=(255, 255, 255, 225), outline=(188, 219, 210, 255), width=2)
    od.rounded_rectangle((220, 195, 590, 605), radius=26, fill=(21, 115, 98, 240))
    # Sunlit arch lines inside left visual card
    od.arc((275, 255, 535, 595), start=180, end=360, fill=(214, 242, 235, 220), width=8)
    od.ellipse((345, 315, 465, 435), fill=(255, 255, 255, 48))
    od.line((305, 515, 505, 515), fill=(214, 242, 235, 190), width=6)
    od.line((335, 545, 475, 545), fill=(214, 242, 235, 140), width=4)

    # Right UI summary cards
    cards = [
        (635, 210, 980, 322, "01", "姿勢バランス診断"),
        (635, 344, 980, 456, "02", "オーダーメイド施術"),
        (635, 478, 980, 590, "03", "セルフケア指導"),
    ]
    img = Image.alpha_composite(img, overlay)
    draw = ImageDraw.Draw(img)

    f_small = load_font(20, bold=True)
    f_card_num = load_font(22, bold=True)
    f_card_title = load_font(25, bold=True)
    f_left = load_font(28, bold=True)

    draw.text((262, 462), "Komorebi Studio", font=f_left, fill=(255, 255, 255))
    draw.text((262, 218), "静かな空間で整える", font=f_small, fill=(214, 242, 235))

    for x1, y1, x2, y2, num, title in cards:
        draw.rounded_rectangle((x1, y1, x2, y2), radius=18, fill=(244, 249, 247), outline=(196, 222, 214), width=2)
        draw.rounded_rectangle((x1 + 20, y1 + 28, x1 + 76, y1 + 84), radius=14, fill=(21, 115, 98))
        draw.text((x1 + 34, y1 + 42), num, font=f_card_num, fill=(255, 255, 255))
        draw.text((x1 + 96, y1 + 40), title, font=f_card_title, fill=(25, 45, 50))

    draw.text((178, 690), f"{site_name}  |  完全予約制コンディショニング", font=f_small, fill=(45, 80, 76))
    img.convert("RGB").save(out_path, format="WEBP", quality=82, method=6)


def generate_feature_webp(
    out_path: Path,
    c1: tuple[int, int, int],
    c2: tuple[int, int, int],
    tag: str,
    title: str,
    subtitle: str,
    accent: tuple[int, int, int],
) -> None:
    w, h = 800, 540
    img = make_gradient(w, h, c1, c2).convert("RGBA")
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.ellipse((540, -60, 880, 280), fill=(*accent, 36))
    od.rounded_rectangle((56, 56, 744, 484), radius=24, fill=(255, 255, 255, 232), outline=(210, 224, 220, 255), width=2)
    od.rounded_rectangle((96, 110, 256, 152), radius=21, fill=(*accent, 30))
    od.ellipse((556, 204, 692, 340), fill=(*accent, 230))
    od.ellipse((582, 230, 666, 314), outline=(255, 255, 255, 230), width=4)
    img = Image.alpha_composite(img, overlay)
    draw = ImageDraw.Draw(img)

    draw.text((120, 119), tag, font=load_font(20, bold=True), fill=accent)
    draw.multiline_text((96, 186), title, font=load_font(38, bold=True), fill=(24, 42, 46), spacing=10)
    draw.text((98, 304), subtitle, font=load_font(22, bold=False), fill=(80, 98, 102))
    chip_font = load_font(18, bold=True)
    chip_text = "カウンセリング込み・都度払い可"
    cbbox = draw.textbbox((0, 0), chip_text, font=chip_font)
    chip_w = (cbbox[2] - cbbox[0]) + 48
    draw.rounded_rectangle((96, 364, 96 + chip_w, 416), radius=12, fill=(241, 247, 245))
    draw.text((120, 378), chip_text, font=chip_font, fill=accent)

    img.convert("RGB").save(out_path, format="WEBP", quality=82, method=6)


def generate_favicons(out_dir: Path) -> None:
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="16" fill="#157362"/>
  <circle cx="32" cy="32" r="19" fill="none" stroke="#ffffff" stroke-width="4"/>
  <path d="M21 36c3-8 19-8 22 0" fill="none" stroke="#d6f2eb" stroke-width="4" stroke-linecap="round"/>
  <circle cx="32" cy="24" r="4" fill="#ffffff"/>
</svg>
"""
    (out_dir / "favicon.svg").write_text(svg, encoding="utf-8")

    # Raster icon at 512px then downscale cleanly
    s = 512
    icon = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(icon)
    d.rounded_rectangle((0, 0, s - 1, s - 1), radius=128, fill=(21, 115, 98, 255))
    d.ellipse((104, 104, 408, 408), outline=(255, 255, 255, 255), width=32)
    d.arc((164, 210, 348, 380), start=195, end=345, fill=(214, 242, 235, 255), width=32)
    d.ellipse((224, 160, 288, 224), fill=(255, 255, 255, 255))

    apple = icon.resize((180, 180), Image.Resampling.LANCZOS)
    apple.save(out_dir / "apple-touch-icon.png", format="PNG", optimize=True)

    icon.save(
        out_dir / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48)],
    )


def generate_sitemap_and_robots(out_dir: Path, base_url: str, pages: Sequence[str]) -> None:
    clean_base = base_url.rstrip("/")
    today = dt.date.today().isoformat()
    url_entries = []
    for rel, prio in [(pages[0], "1.0")] + [(p, "0.4") for p in pages[1:]]:
        loc = f"{clean_base}{rel}"
        url_entries.append(
            f"  <url>\n"
            f"    <loc>{loc}</loc>\n"
            f"    <lastmod>{today}</lastmod>\n"
            f"    <priority>{prio}</priority>\n"
            f"  </url>"
        )
    sitemap = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(url_entries)
        + "\n</urlset>\n"
    )
    (out_dir / "sitemap.xml").write_text(sitemap, encoding="utf-8")

    robots = f"User-agent: *\nAllow: /\n\nSitemap: {clean_base}/sitemap.xml\n"
    (out_dir / "robots.txt").write_text(robots, encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate SEO/OGP/WebP/favicon assets for a static LP.")
    parser.add_argument("--out-dir", required=True, help="Output public directory (e.g. poc/trial-lp/public)")
    parser.add_argument("--base-url", required=True, help="Canonical site URL (e.g. https://example.pages.dev)")
    parser.add_argument("--site-name", required=True, help="Site or brand display name")
    parser.add_argument("--tagline", required=True, help="Short tagline for OGP image")
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    assets_dir = out_dir / "assets"
    assets_dir.mkdir(parents=True, exist_ok=True)

    generate_ogp(assets_dir / "ogp.png", args.site_name, args.tagline, args.base_url)
    generate_hero_webp(assets_dir / "hero.webp", args.site_name)
    generate_feature_webp(
        assets_dir / "feature-1.webp",
        (238, 246, 243),
        (214, 236, 229),
        "POINT 01",
        "国家資格者による\n丁寧な姿勢分析",
        "写真・可動域チェックで原因を見える化",
        (21, 115, 98),
    )
    generate_feature_webp(
        assets_dir / "feature-2.webp",
        (239, 244, 250),
        (219, 231, 245),
        "POINT 02",
        "完全予約制の\n静かな個室空間",
        "お着替え無料・駅徒歩4分で通いやすい",
        (36, 89, 130),
    )
    generate_favicons(out_dir)
    generate_sitemap_and_robots(out_dir, args.base_url, ["/", "/privacy", "/tokushoho"])

    report_files = [
        assets_dir / "ogp.png",
        assets_dir / "hero.webp",
        assets_dir / "feature-1.webp",
        assets_dir / "feature-2.webp",
        out_dir / "favicon.svg",
        out_dir / "favicon.ico",
        out_dir / "apple-touch-icon.png",
        out_dir / "sitemap.xml",
        out_dir / "robots.txt",
    ]
    print("=== Generated SEO / Media Assets ===")
    for p in report_files:
        size = p.stat().st_size
        print(f"  {p.relative_to(out_dir).as_posix():24s} {size:8d} bytes ({size/1024:.1f} KB)")


if __name__ == "__main__":
    main()
