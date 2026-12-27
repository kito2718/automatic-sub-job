#!/usr/bin/env python3
"""PJ-007 Generic SEO / OGP / Favicon / Photo WebP Optimizer.

Zero hardcoded demo store text or colors. Driven by site.json (--config) and/or CLI args.

Generates under --out-dir:
  - assets/ogp.png          (1200x630 PNG)
  - assets/<photo>.webp     (optional, from --photo-src-dir, EXIF-rotated & max width 1600px)
  - favicon.svg             (vector monogram icon)
  - favicon.ico             (16/32/48 multi-size ICO)
  - apple-touch-icon.png    (180x180 PNG)
  - sitemap.xml             (url_style: html | clean, optional hreflang for bilingual)
  - robots.txt

Usage:
  python tools/generate_seo_assets.py --config demo/bilingual-lp/site.json
  python tools/generate_seo_assets.py --out-dir public --base-url https://example.com \
    --site-name "My Brand" --tagline "Tagline" --palette-id P071 --url-style html
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
from pathlib import Path
from typing import Any, Sequence
from xml.sax.saxutils import escape as xml_escape

from PIL import Image, ImageDraw, ImageFont, ImageOps

PROJECT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_PALETTES_FILE = PROJECT_DIR / "design-system" / "palettes.json"

FONT_CANDIDATES_BOLD = [
    r"C:\Windows\Fonts\YuGothB.ttc",
    r"C:\Windows\Fonts\meiryob.ttc",
    r"C:\Windows\Fonts\BIZ-UDGothicB.ttc",
    r"C:\Windows\Fonts\YuGothM.ttc",
    r"C:\Windows\Fonts\meiryo.ttc",
    r"C:\Windows\Fonts\msgothic.ttc",
]

FONT_CANDIDATES_SERIF_BOLD = [
    r"C:\Windows\Fonts\yuminb.ttf",
    r"C:\Windows\Fonts\yumindb.ttf",
    r"C:\Windows\Fonts\msmincho.ttc",
] + FONT_CANDIDATES_BOLD

FONT_CANDIDATES_REGULAR = [
    r"C:\Windows\Fonts\YuGothM.ttc",
    r"C:\Windows\Fonts\YuGothR.ttc",
    r"C:\Windows\Fonts\meiryo.ttc",
    r"C:\Windows\Fonts\BIZ-UDGothicR.ttc",
    r"C:\Windows\Fonts\msgothic.ttc",
]


def hex_to_rgb(value: str) -> tuple[int, int, int]:
    clean = value.strip().lstrip("#")
    if len(clean) == 3:
        clean = "".join(c * 2 for c in clean)
    if len(clean) != 6:
        raise ValueError(f"Invalid hex color: {value}")
    return int(clean[0:2], 16), int(clean[2:4], 16), int(clean[4:6], 16)


def mix_rgb(c1: tuple[int, int, int], c2: tuple[int, int, int], ratio: float) -> tuple[int, int, int]:
    return (
        int(c1[0] + (c2[0] - c1[0]) * ratio),
        int(c1[1] + (c2[1] - c1[1]) * ratio),
        int(c1[2] + (c2[2] - c1[2]) * ratio),
    )


def load_font(size: int, bold: bool = False, serif: bool = False) -> ImageFont.FreeTypeFont:
    if serif and bold:
        candidates = FONT_CANDIDATES_SERIF_BOLD
    elif bold:
        candidates = FONT_CANDIDATES_BOLD
    else:
        candidates = FONT_CANDIDATES_REGULAR
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size=size)
    raise RuntimeError("No Japanese TrueType/TTC font found under C:\\Windows\\Fonts.")


def wrap_text(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, max_width: int, max_lines: int = 2) -> list[str]:
    if not text:
        return []
    lines: list[str] = []
    current = ""
    for ch in text:
        if ch == "\n":
            lines.append(current)
            current = ""
            if len(lines) >= max_lines:
                break
            continue
        candidate = current + ch
        bbox = draw.textbbox((0, 0), candidate, font=font)
        if bbox[2] - bbox[0] <= max_width or not current:
            current = candidate
        else:
            lines.append(current)
            current = ch
            if len(lines) >= max_lines:
                current = ""
                break
    if current and len(lines) < max_lines:
        lines.append(current)
    return lines


def load_palette(palette_id: str | None, palettes_file: Path) -> dict[str, str]:
    defaults = {
        "bg": "#FFFFFF",
        "bg_muted": "#F4F6FA",
        "surface": "#FFFFFF",
        "text": "#0F172A",
        "text_muted": "#475569",
        "primary": "#0F4C81",
        "on_primary": "#FFFFFF",
        "accent": "#0369A1",
        "border": "#CBD5E1",
    }
    if not palette_id:
        return defaults
    if not palettes_file.exists():
        raise FileNotFoundError(f"Palettes file not found: {palettes_file}")
    items = json.loads(palettes_file.read_text(encoding="utf-8"))
    found = next((p for p in items if str(p.get("id", "")).upper() == palette_id.upper()), None)
    if not found:
        raise ValueError(f"Palette ID not found: {palette_id}")
    return {k: str(found.get(k, defaults[k])) for k in defaults}


def optimize_photos(photo_src_dir: Path, out_assets_dir: Path, max_width: int = 1600, quality: int = 82) -> list[Path]:
    outputs: list[Path] = []
    if not photo_src_dir.exists():
        raise FileNotFoundError(f"Photo source directory not found: {photo_src_dir}")
    exts = {".jpg", ".jpeg", ".png", ".webp"}
    for src in sorted(photo_src_dir.iterdir()):
        if not src.is_file() or src.suffix.lower() not in exts:
            continue
        with Image.open(src) as raw:
            img = ImageOps.exif_transpose(raw).convert("RGB")
            if img.width > max_width:
                new_h = max(1, int(round(img.height * (max_width / img.width))))
                img = img.resize((max_width, new_h), Image.Resampling.LANCZOS)
            dest = out_assets_dir / f"{src.stem}.webp"
            img.save(dest, format="WEBP", quality=quality, method=6)
            outputs.append(dest)
    return outputs


def generate_ogp(
    out_path: Path,
    site_name: str,
    tagline: str,
    base_url: str,
    badge: str,
    pills: Sequence[str],
    colors: dict[str, str],
    monogram: str,
    serif: bool = False,
    bg_image: Path | None = None,
) -> None:
    w, h = 1200, 630
    bg_rgb = hex_to_rgb(colors["bg_muted"])
    primary_rgb = hex_to_rgb(colors["primary"])
    accent_rgb = hex_to_rgb(colors["accent"])
    text_rgb = hex_to_rgb(colors["text"])
    muted_rgb = hex_to_rgb(colors["text_muted"])
    border_rgb = hex_to_rgb(colors["border"])
    on_primary_rgb = hex_to_rgb(colors["on_primary"])

    # Soft vertical gradient base
    img = Image.new("RGB", (w, h), bg_rgb)
    gdraw = ImageDraw.Draw(img)
    bottom_rgb = mix_rgb(bg_rgb, primary_rgb, 0.14)
    for y in range(h):
        t = y / max(h - 1, 1)
        gdraw.line([(0, y), (w, y)], fill=mix_rgb(bg_rgb, bottom_rgb, t))
    img = img.convert("RGBA")

    if bg_image and bg_image.exists():
        with Image.open(bg_image) as raw_bg:
            photo = ImageOps.fit(ImageOps.exif_transpose(raw_bg).convert("RGB"), (w, h), Image.Resampling.LANCZOS)
            photo_rgba = photo.convert("RGBA")
            img = Image.blend(img, photo_rgba, alpha=0.35)

    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.ellipse((880, -140, 1360, 340), fill=(*primary_rgb, 34))
    od.ellipse((-110, 410, 270, 790), fill=(*accent_rgb, 26))

    # Main content card
    od.rounded_rectangle(
        (68, 66, 1132, 564),
        radius=22,
        fill=(255, 255, 255, 238),
        outline=(*border_rgb, 255),
        width=2,
    )
    od.rounded_rectangle((68, 66, 86, 564), radius=8, fill=(*primary_rgb, 255))

    img = Image.alpha_composite(img, overlay)
    draw = ImageDraw.Draw(img)

    # Right monogram emblem
    draw.ellipse((918, 206, 1072, 360), fill=(*primary_rgb, 255))
    draw.ellipse((942, 230, 1048, 336), outline=(*on_primary_rgb, 235), width=3)
    mono_font = load_font(54, bold=True, serif=serif)
    mb = draw.textbbox((0, 0), monogram, font=mono_font)
    mw, mh = mb[2] - mb[0], mb[3] - mb[1]
    draw.text((995 - mw / 2, 283 - mh / 2 - mb[1]), monogram, font=mono_font, fill=(*on_primary_rgb, 255))

    max_text_w = 735
    cursor_y = 122

    if badge:
        font_badge = load_font(21, bold=True)
        bb = draw.textbbox((0, 0), badge, font=font_badge)
        bw = min(max_text_w, (bb[2] - bb[0]) + 40)
        draw.rounded_rectangle(
            (130, cursor_y, 130 + bw, cursor_y + 44),
            radius=22,
            fill=(*mix_rgb((255, 255, 255), primary_rgb, 0.12), 255),
            outline=(*border_rgb, 255),
            width=1,
        )
        draw.text((150, cursor_y + 10), badge, font=font_badge, fill=primary_rgb)
        cursor_y += 74
    else:
        cursor_y += 18

    font_title = load_font(54, bold=True, serif=serif)
    title_lines = wrap_text(draw, site_name, font_title, max_text_w, max_lines=2)
    for line in title_lines:
        draw.text((130, cursor_y), line, font=font_title, fill=text_rgb)
        cursor_y += 68

    cursor_y += 8
    font_sub = load_font(27, bold=False)
    sub_lines = wrap_text(draw, tagline, font_sub, max_text_w, max_lines=2)
    for line in sub_lines:
        draw.text((132, cursor_y), line, font=font_sub, fill=muted_rgb)
        cursor_y += 40

    if pills:
        pill_font = load_font(19, bold=True)
        px = 132
        py = max(cursor_y + 18, 418)
        for label in pills[:4]:
            label = label.strip()
            if not label:
                continue
            pb = draw.textbbox((0, 0), label, font=pill_font)
            pw = (pb[2] - pb[0]) + 34
            if px + pw > 132 + max_text_w:
                break
            draw.rounded_rectangle(
                (px, py, px + pw, py + 42),
                radius=21,
                fill=(*bg_rgb, 255),
                outline=(*border_rgb, 255),
                width=1,
            )
            draw.text((px + 17, py + 10), label, font=pill_font, fill=primary_rgb)
            px += pw + 12

    domain_label = base_url.replace("https://", "").replace("http://", "").rstrip("/")
    font_meta = load_font(20, bold=False)
    draw.text((132, 502), domain_label, font=font_meta, fill=muted_rgb)

    img.convert("RGB").save(out_path, format="PNG", optimize=True)


def generate_favicons(out_dir: Path, colors: dict[str, str], monogram: str, serif: bool = False) -> None:
    primary = colors["primary"]
    on_primary = colors["on_primary"]
    svg_label = xml_escape(monogram[:2])
    font_family = "Georgia, serif" if serif else "sans-serif"
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">\n'
        f'  <rect width="64" height="64" rx="14" fill="{primary}"/>\n'
        f'  <circle cx="32" cy="32" r="21" fill="none" stroke="{on_primary}" stroke-opacity="0.7" stroke-width="2.5"/>\n'
        f'  <text x="32" y="40" text-anchor="middle" font-family="{font_family}" font-size="24" font-weight="700" fill="{on_primary}">{svg_label}</text>\n'
        "</svg>\n"
    )
    (out_dir / "favicon.svg").write_text(svg, encoding="utf-8")

    s = 512
    p_rgb = hex_to_rgb(primary)
    op_rgb = hex_to_rgb(on_primary)
    icon = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(icon)
    d.rounded_rectangle((0, 0, s - 1, s - 1), radius=112, fill=(*p_rgb, 255))
    d.ellipse((80, 80, s - 80, s - 80), outline=(*op_rgb, 210), width=22)
    font = load_font(200, bold=True, serif=serif)
    tb = d.textbbox((0, 0), monogram[:2], font=font)
    tw, th = tb[2] - tb[0], tb[3] - tb[1]
    d.text((s / 2 - tw / 2, s / 2 - th / 2 - tb[1]), monogram[:2], font=font, fill=(*op_rgb, 255))

    apple = icon.resize((180, 180), Image.Resampling.LANCZOS)
    apple.save(out_dir / "apple-touch-icon.png", format="PNG", optimize=True)
    icon.save(out_dir / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])


def normalize_pages(pages: Sequence[str] | None, url_style: str) -> list[str]:
    if pages:
        result = []
        for p in pages:
            p = p.strip()
            if not p:
                continue
            if not p.startswith("/"):
                p = "/" + p
            result.append(p)
        return result
    if url_style == "clean":
        return ["/", "/privacy", "/tokushoho"]
    return ["/", "/privacy.html", "/tokushoho.html"]


def generate_sitemap_and_robots(
    out_dir: Path,
    base_url: str,
    pages: Sequence[str],
    bilingual: dict[str, Any] | None = None,
) -> None:
    clean_base = base_url.rstrip("/")
    today = dt.date.today().isoformat()
    alt_map: dict[str, dict[str, str]] = {}
    has_hreflang = False

    if bilingual and bilingual.get("enabled"):
        ja_path = str(bilingual.get("ja_path", "/"))
        en_path = str(bilingual.get("en_path", "/en/"))
        ja_url = f"{clean_base}{ja_path}"
        en_url = f"{clean_base}{en_path}"
        pair = {"ja": ja_url, "en": en_url, "x-default": ja_url}
        alt_map[ja_path] = pair
        alt_map[en_path] = pair
        has_hreflang = True
        if en_path not in pages:
            pages = [pages[0], en_path] + list(pages[1:])

    entries: list[str] = []
    for idx, rel in enumerate(pages):
        prio = "1.0" if rel == "/" else ("0.9" if rel == (bilingual or {}).get("en_path") else "0.4")
        loc = xml_escape(f"{clean_base}{rel}")
        lines = ["  <url>", f"    <loc>{loc}</loc>"]
        if rel in alt_map:
            for lang, href in alt_map[rel].items():
                lines.append(f'    <xhtml:link rel="alternate" hreflang="{lang}" href="{xml_escape(href)}"/>')
        lines.append(f"    <lastmod>{today}</lastmod>")
        lines.append(f"    <priority>{prio}</priority>")
        lines.append("  </url>")
        entries.append("\n".join(lines))

    ns = ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' if has_hreflang else ""
    sitemap = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"{ns}>\n'
        + "\n".join(entries)
        + "\n</urlset>\n"
    )
    (out_dir / "sitemap.xml").write_text(sitemap, encoding="utf-8")
    robots = f"User-agent: *\nAllow: /\n\nSitemap: {clean_base}/sitemap.xml\n"
    (out_dir / "robots.txt").write_text(robots, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate generic SEO/OGP/favicon/WebP assets for any PJ-007 LP.")
    parser.add_argument("--config", help="Path to site.json config file")
    parser.add_argument("--out-dir", help="Output public directory")
    parser.add_argument("--base-url", help="Canonical site URL (e.g. https://example.com)")
    parser.add_argument("--site-name", help="Brand / site display name")
    parser.add_argument("--tagline", help="Short tagline for OGP image")
    parser.add_argument("--badge", help="Short eyebrow badge text for OGP image")
    parser.add_argument("--pills", help="Comma-separated pill labels for OGP image")
    parser.add_argument("--monogram", help="1-2 char monogram for favicon & OGP emblem")
    parser.add_argument("--palette-id", help="Palette ID from palettes.json (e.g. P071)")
    parser.add_argument("--palettes-file", help="Path to palettes.json")
    parser.add_argument("--primary-color", help="Override primary hex color")
    parser.add_argument("--bg-color", help="Override bg_muted hex color")
    parser.add_argument("--accent-color", help="Override accent hex color")
    parser.add_argument("--text-color", help="Override text hex color")
    parser.add_argument("--serif", action="store_true", help="Use serif Japanese font for OGP/favicon")
    parser.add_argument("--url-style", choices=["html", "clean"], help="URL extension style for sitemap.xml")
    parser.add_argument("--pages", help="Comma-separated page paths (e.g. /,/privacy.html,/tokushoho.html)")
    parser.add_argument("--photo-src-dir", help="Source directory of client photos to convert to WebP")
    parser.add_argument("--ogp-bg-image", help="Optional background photo blended softly behind OGP card")
    args = parser.parse_args()

    cfg: dict[str, Any] = {}
    cfg_base = Path.cwd()
    if args.config:
        cfg_path = Path(args.config).resolve()
        cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
        cfg_base = cfg_path.parent

    def resolve_path(val: str | None) -> Path | None:
        if not val:
            return None
        p = Path(val)
        return p if p.is_absolute() else (cfg_base / p).resolve()

    out_dir_raw = args.out_dir or cfg.get("out_dir")
    base_url = args.base_url or cfg.get("base_url")
    site_name = args.site_name or cfg.get("site_name")
    tagline = args.tagline if args.tagline is not None else cfg.get("tagline", "")
    if not out_dir_raw or not base_url or not site_name:
        parser.error("--out-dir, --base-url, and --site-name are required (via CLI or --config).")

    out_dir = Path(out_dir_raw) if Path(out_dir_raw).is_absolute() else (cfg_base / out_dir_raw).resolve()
    assets_dir = out_dir / "assets"
    assets_dir.mkdir(parents=True, exist_ok=True)

    palettes_file = Path(args.palettes_file).resolve() if args.palettes_file else DEFAULT_PALETTES_FILE
    palette_id = args.palette_id or cfg.get("palette_id")
    colors = load_palette(palette_id, palettes_file)
    if args.primary_color:
        colors["primary"] = args.primary_color
    if args.bg_color:
        colors["bg_muted"] = args.bg_color
    if args.accent_color:
        colors["accent"] = args.accent_color
    if args.text_color:
        colors["text"] = args.text_color

    badge = args.badge if args.badge is not None else str(cfg.get("badge", ""))
    if args.pills is not None:
        pills = [s.strip() for s in args.pills.split(",") if s.strip()]
    else:
        pills = [str(s).strip() for s in cfg.get("pills", []) if str(s).strip()]

    monogram = (args.monogram or cfg.get("monogram") or site_name[:1]).strip()[:2]
    serif = bool(args.serif or cfg.get("serif", False))
    url_style = args.url_style or cfg.get("url_style", "html")

    if args.pages:
        raw_pages = [p.strip() for p in args.pages.split(",") if p.strip()]
    else:
        raw_pages = cfg.get("pages")
    pages = normalize_pages(raw_pages, url_style)

    photo_src_dir = resolve_path(args.photo_src_dir or cfg.get("photo_src_dir"))
    generated_photos: list[Path] = []
    if photo_src_dir:
        generated_photos = optimize_photos(photo_src_dir, assets_dir)

    ogp_bg_path = resolve_path(args.ogp_bg_image or cfg.get("ogp_bg_image"))
    generate_ogp(
        assets_dir / "ogp.png",
        site_name=site_name,
        tagline=tagline,
        base_url=base_url,
        badge=badge,
        pills=pills,
        colors=colors,
        monogram=monogram,
        serif=serif,
        bg_image=ogp_bg_path,
    )
    generate_favicons(out_dir, colors=colors, monogram=monogram, serif=serif)
    generate_sitemap_and_robots(out_dir, base_url=base_url, pages=pages, bilingual=cfg.get("bilingual"))

    report = generated_photos + [
        assets_dir / "ogp.png",
        out_dir / "favicon.svg",
        out_dir / "favicon.ico",
        out_dir / "apple-touch-icon.png",
        out_dir / "sitemap.xml",
        out_dir / "robots.txt",
    ]
    print("=== Generated Generic SEO / Media Assets ===")
    for p in report:
        size = p.stat().st_size
        print(f"  {p.relative_to(out_dir).as_posix():28s} {size:8d} bytes ({size / 1024:.1f} KB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
