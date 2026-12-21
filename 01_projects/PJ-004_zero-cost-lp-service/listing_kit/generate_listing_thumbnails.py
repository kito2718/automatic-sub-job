"""
PJ-004 Listing Thumbnail Generator (PBI-004)
Generates:
  - listing_kit/images/thumb_coconala_lancers.png (1220x1016)
  - listing_kit/images/thumb_booth.png            (1200x1200)
"""

from __future__ import annotations

import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FONT_BOLD = [
    r"C:\Windows\Fonts\YuGothB.ttc",
    r"C:\Windows\Fonts\meiryob.ttc",
    r"C:\Windows\Fonts\BIZ-UDGothicB.ttc",
    r"C:\Windows\Fonts\msgothic.ttc",
]

FONT_REG = [
    r"C:\Windows\Fonts\YuGothM.ttc",
    r"C:\Windows\Fonts\meiryo.ttc",
    r"C:\Windows\Fonts\msgothic.ttc",
]


def load_font(size: int, bold: bool = True) -> ImageFont.FreeTypeFont:
    for p in (FONT_BOLD if bold else FONT_REG):
        if os.path.exists(p):
            return ImageFont.truetype(p, size=size)
    raise RuntimeError("No Japanese font found in C:\\Windows\\Fonts.")


def make_gradient(w: int, h: int, c1: tuple[int, int, int], c2: tuple[int, int, int]) -> Image.Image:
    base = Image.new("RGB", (w, h), c1)
    d = ImageDraw.Draw(base)
    for y in range(h):
        t = y / max(h - 1, 1)
        color = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))
        d.line([(0, y), (w, y)], fill=color)
    return base


def draw_centered_text(draw: ImageDraw.ImageDraw, cx: int, y: int, text: str, font: ImageFont.FreeTypeFont, fill: tuple[int, int, int]) -> None:
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    draw.text((cx - tw // 2, y), text, font=font, fill=fill)


def draw_pill(draw: ImageDraw.ImageDraw, cx: int, y: int, text: str, font: ImageFont.FreeTypeFont, bg: tuple[int, int, int], fg: tuple[int, int, int], border: tuple[int, int, int] | None = None, pad_x: int = 28, pad_y: int = 12) -> int:
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    x1 = cx - tw // 2 - pad_x
    x2 = cx + tw // 2 + pad_x
    y2 = y + th + pad_y * 2
    draw.rounded_rectangle((x1, y, x2, y2), radius=(y2 - y) // 2, fill=bg, outline=border, width=2 if border else 0)
    draw.text((x1 + pad_x, y + pad_y - bbox[1]), text, font=font, fill=fg)
    return y2


def render_thumbnail(out_path: Path, w: int, h: int, badge_note: str) -> None:
    img = make_gradient(w, h, (11, 56, 74), (17, 108, 95)).convert("RGBA")
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)

    # Soft decorative rings
    od.ellipse((w - 340, -140, w + 160, 360), fill=(255, 255, 255, 18))
    od.ellipse((-160, h - 320, 320, h + 160), fill=(110, 231, 183, 20))

    # Inner clean card
    mx = 54
    my = 54
    od.rounded_rectangle((mx, my, w - mx, h - my), radius=34, fill=(255, 255, 255, 246))
    # Top accent band inside card
    od.rounded_rectangle((mx, my, w - mx, my + 18), radius=9, fill=(20, 155, 130, 255))

    img = Image.alpha_composite(img, overlay)
    d = ImageDraw.Draw(img)
    cx = w // 2

    y = my + (98 if h >= 1100 else 62)
    # Top pill badge
    y = draw_pill(
        d,
        cx,
        y,
        badge_note,
        load_font(28, bold=True),
        bg=(224, 245, 239),
        fg=(13, 107, 89),
        pad_x=34,
        pad_y=12,
    )

    # Main headline
    y += 58 if h >= 1100 else 46
    draw_centered_text(d, cx, y, "サーバー維持費", load_font(48, bold=True), (36, 58, 66))
    y += 66
    draw_centered_text(d, cx, y, "月額 0円", load_font(124, bold=True), (13, 115, 97))
    y += 146
    draw_centered_text(d, cx, y, "LP・Webサイト構築", load_font(62, bold=True), (20, 42, 48))

    # Subline
    y += 98 if h >= 1100 else 90
    draw_centered_text(d, cx, y, "HTML持込OK ／ ゼロから制作の丸投げ可", load_font(34, bold=True), (71, 95, 102))

    # 2 Plan cards side by side
    y += 108 if h >= 1100 else 78
    gap = 28
    card_w = (w - mx * 2 - 96 - gap) // 2
    card_h = 224 if h >= 1100 else 192
    left_x = mx + 48
    right_x = left_x + card_w + gap

    # Card 1 (Main)
    d.rounded_rectangle((left_x, y, left_x + card_w, y + card_h), radius=22, fill=(241, 248, 246), outline=(149, 207, 193), width=3)
    draw_centered_text(d, left_x + card_w // 2, y + 28, "HTML持込・設置代行", load_font(28, bold=True), (17, 94, 80))
    draw_centered_text(d, left_x + card_w // 2, y + (84 if h >= 1100 else 74), "68,000円", load_font(54, bold=True), (15, 68, 82))
    draw_centered_text(d, left_x + card_w // 2, y + card_h - 46, "フォーム + スパム対策付", load_font(22, bold=False), (76, 98, 104))

    # Card 2 (Option)
    d.rounded_rectangle((right_x, y, right_x + card_w, y + card_h), radius=22, fill=(17, 94, 80))
    draw_centered_text(d, right_x + card_w // 2, y + 28, "ゼロからLP制作丸投げ", load_font(28, bold=True), (214, 245, 236))
    draw_centered_text(d, right_x + card_w // 2, y + (84 if h >= 1100 else 74), "98,000円", load_font(54, bold=True), (255, 255, 255))
    draw_centered_text(d, right_x + card_w // 2, y + card_h - 46, "SEO / OGP / 定型2P込", load_font(22, bold=False), (214, 245, 236))

    # Bottom footer strip
    y_foot = h - my - 98
    d.line([(mx + 48, y_foot), (w - mx - 48, y_foot)], fill=(214, 228, 224), width=2)
    draw_centered_text(
        d,
        cx,
        y_foot + 26,
        "Cloudflare Pages + Turnstile + Resend ｜ kito2718 Lab",
        load_font(24, bold=True),
        (82, 102, 108),
    )

    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.convert("RGB").save(out_path, format="PNG", optimize=True)
    print(f"Saved: {out_path} ({w}x{h}, {out_path.stat().st_size} bytes)")


def main() -> None:
    out_dir = Path(__file__).resolve().parent / "images"
    render_thumbnail(out_dir / "thumb_coconala_lancers.png", 1220, 1016, "WordPress保守不要・商用利用OK")
    render_thumbnail(out_dir / "thumb_booth.png", 1200, 1200, "WordPress保守不要・商用利用OK")


if __name__ == "__main__":
    main()
