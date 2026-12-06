"""Generate unified kito2718 Lab thumbnail images (1220x1016 PNG) for Coconala listings."""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

WIDTH = 1220
HEIGHT = 1016
SAFE_LEFT = 148
SAFE_RIGHT = WIDTH - 148
SAFE_WIDTH = SAFE_RIGHT - SAFE_LEFT

FONT_BOLD_PATH = r"C:\Windows\Fonts\meiryob.ttc"
FONT_REG_PATH = r"C:\Windows\Fonts\meiryo.ttc"


def load_font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size=size)


def draw_rounded_box(
    draw: ImageDraw.ImageDraw,
    xy: tuple[int, int, int, int],
    radius: int,
    fill: tuple[int, int, int, int] | str,
    outline: tuple[int, int, int, int] | str | None = None,
    width: int = 2,
) -> None:
    draw.rounded_rectangle(xy, radius=radius, fill=fill, outline=outline, width=width)


def build_base_canvas(accent_rgb: tuple[int, int, int], secondary_rgb: tuple[int, int, int]) -> Image.Image:
    img = Image.new("RGBA", (WIDTH, HEIGHT), (15, 23, 42, 255))
    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    odraw = ImageDraw.Draw(overlay)

    # Subtle background grid
    for x in range(0, WIDTH, 48):
        odraw.line([(x, 0), (x, HEIGHT)], fill=(148, 163, 184, 18), width=1)
    for y in range(0, HEIGHT, 48):
        odraw.line([(0, y), (WIDTH, y)], fill=(148, 163, 184, 18), width=1)

    # Soft corner ambient glows
    odraw.ellipse((WIDTH - 520, -180, WIDTH + 180, 520), fill=(*accent_rgb, 36))
    odraw.ellipse((-220, HEIGHT - 460, 440, HEIGHT + 200), fill=(*secondary_rgb, 28))

    # Central card container inside safe zone
    draw_rounded_box(
        odraw,
        (118, 56, WIDTH - 118, HEIGHT - 56),
        radius=28,
        fill=(15, 23, 42, 225),
        outline=(*accent_rgb, 140),
        width=3,
    )
    # Top accent bar inside card
    draw_rounded_box(odraw, (118, 56, WIDTH - 118, 72), radius=8, fill=(*accent_rgb, 255))

    return Image.alpha_composite(img, overlay)


def draw_tag_row(
    draw: ImageDraw.ImageDraw,
    tags: list[str],
    y: int,
    font: ImageFont.FreeTypeFont,
    accent_rgb: tuple[int, int, int],
) -> None:
    x = SAFE_LEFT
    pad_x = 22
    pad_y = 12
    gap = 16
    for tag in tags:
        bbox = draw.textbbox((0, 0), tag, font=font)
        tw = bbox[2] - bbox[0]
        th = bbox[3] - bbox[1]
        bw = tw + pad_x * 2
        bh = th + pad_y * 2 + 4
        draw_rounded_box(
            draw,
            (x, y, x + bw, y + bh),
            radius=14,
            fill=(30, 41, 59, 255),
            outline=(*accent_rgb, 180),
            width=2,
        )
        draw.text((x + pad_x, y + pad_y - 2), tag, font=font, fill=(226, 232, 240, 255))
        x += bw + gap


def render_thumbnail(spec: dict, output_path: Path) -> None:
    accent = spec["accent_rgb"]
    secondary = spec["secondary_rgb"]
    img = build_base_canvas(accent, secondary)
    draw = ImageDraw.Draw(img)

    f_brand = load_font(FONT_BOLD_PATH, 26)
    f_badge = load_font(FONT_BOLD_PATH, 26)
    f_title = load_font(FONT_BOLD_PATH, 58)
    f_sub = load_font(FONT_BOLD_PATH, 36)
    f_bullet = load_font(FONT_REG_PATH, 30)
    f_price = load_font(FONT_BOLD_PATH, 42)
    f_price_sub = load_font(FONT_BOLD_PATH, 26)
    f_tag = load_font(FONT_BOLD_PATH, 24)

    # Top brand header (measured dynamically for balanced padding)
    brand_text = "kito2718 Lab  |  自動化ツール開発"
    bb = draw.textbbox((0, 0), brand_text, font=f_brand)
    bw = (bb[2] - bb[0]) + 52
    draw_rounded_box(
        draw,
        (SAFE_LEFT, 108, SAFE_LEFT + bw, 162),
        radius=27,
        fill=(30, 41, 59, 255),
        outline=(*accent, 210),
        width=2,
    )
    draw.text((SAFE_LEFT + 26, 117), brand_text, font=f_brand, fill=(248, 250, 252, 255))

    # Top-right status pill
    pill_text = spec["top_pill"]
    pb = draw.textbbox((0, 0), pill_text, font=f_badge)
    pw = (pb[2] - pb[0]) + 44
    draw_rounded_box(
        draw,
        (SAFE_RIGHT - pw, 108, SAFE_RIGHT, 162),
        radius=27,
        fill=(*accent, 255),
    )
    draw.text((SAFE_RIGHT - pw + 22, 117), pill_text, font=f_badge, fill=(15, 23, 42, 255))

    # Main headline (2 lines)
    y = 210
    for line in spec["title_lines"]:
        draw.text((SAFE_LEFT, y), line, font=f_title, fill=(248, 250, 252, 255))
        y += 82

    # Subtitle banner
    y += 16
    draw_rounded_box(
        draw,
        (SAFE_LEFT, y, SAFE_RIGHT, y + 68),
        radius=16,
        fill=(30, 41, 59, 255),
        outline=(*secondary, 180),
        width=2,
    )
    draw.text((SAFE_LEFT + 24, y + 12), spec["subtitle"], font=f_sub, fill=(*secondary, 255))

    # Bullet list
    y += 106
    for bullet in spec["bullets"]:
        draw.ellipse((SAFE_LEFT + 4, y + 14, SAFE_LEFT + 22, y + 32), fill=(*accent, 255))
        draw.text((SAFE_LEFT + 38, y), bullet, font=f_bullet, fill=(226, 232, 240, 255))
        y += 58

    # Price CTA box (dark tinted card with high-contrast accent price text)
    y += 22
    cta_fill = (
        max(15, accent[0] // 6 + 14),
        max(23, accent[1] // 6 + 18),
        max(36, accent[2] // 6 + 26),
        255,
    )
    draw_rounded_box(
        draw,
        (SAFE_LEFT, y, SAFE_RIGHT, y + 104),
        radius=20,
        fill=cta_fill,
        outline=(*accent, 255),
        width=3,
    )
    draw.text((SAFE_LEFT + 30, y + 20), spec["price_main"], font=f_price, fill=(*accent, 255))
    sub_b = draw.textbbox((0, 0), spec["price_sub"], font=f_price_sub)
    sw = sub_b[2] - sub_b[0]
    draw.text((SAFE_RIGHT - sw - 30, y + 34), spec["price_sub"], font=f_price_sub, fill=(248, 250, 252, 255))

    # Bottom tech tags
    draw_tag_row(draw, spec["tags"], y=854, font=f_tag, accent_rgb=accent)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    img.convert("RGB").save(output_path, format="PNG")


def main() -> None:
    out_dir = Path(__file__).resolve().parent / "images"
    specs = [
        {
            "filename": "thumb_01_gas_automation.png",
            "accent_rgb": (16, 185, 129),      # Emerald
            "secondary_rgb": (56, 189, 248),   # Cyan
            "top_pill": "無料お見積り相談",
            "title_lines": [
                "GAS・スプレッドシート",
                "業務自動化ツール作成",
            ],
            "subtitle": "コピペ転記・通知・PDF請求書を自動化",
            "bullets": [
                "フォーム / Gmail → シート自動転記＆集計",
                "Slack / Discord / LINE への自動通知連携",
                "パスワード預かり不要・初心者向け手順書つき",
            ],
            "price_main": "3,000円〜",
            "price_sub": "小規模お試し枠 / サーバー代 0円",
            "tags": ["Google Apps Script", "スプレッドシート", "PDF自動生成", "通知連携"],
        },
        {
            "filename": "thumb_02_mt4_mt5_ai.png",
            "accent_rgb": (56, 189, 248),      # Technical Blue
            "secondary_rgb": (245, 158, 11),   # Amber Gold
            "top_pill": "仕様書から開発代行",
            "title_lines": [
                "MT4・MT5 EA／インジ",
                "新規作成・改修・AI連携",
            ],
            "subtitle": "ChatGPT / Gemini API 連携・MT5移植対応",
            "bullets": [
                "ご指定ルールに基づく EA・サインツール作成",
                "既存コード(mq4/mq5)改修・AI判定フィルタ追加",
                "APIキーはご自身で安全設定・導入手順書つき",
            ],
            "price_main": "5,000円〜",
            "price_sub": "改修・シンプル作成 / 投資助言なし",
            "tags": ["MQL4 / MQL5", "OpenAI / Gemini API", "MT5移植", "既存EA改修"],
        },
    ]

    for spec in specs:
        out_path = out_dir / spec["filename"]
        render_thumbnail(spec, out_path)
        print(f"Generated: {out_path}")


if __name__ == "__main__":
    main()
