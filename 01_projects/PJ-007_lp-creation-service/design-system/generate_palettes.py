#!/usr/bin/env python3
"""Generate and verify 100 WCAG AA color palettes (P001-P100) for PJ-007.

Outputs:
  - design-system/palettes.json
  - design-system/catalog_data.js (offline-safe data bundle for catalog.html)

Usage:
  python design-system/generate_palettes.py --write --verify
  python design-system/generate_palettes.py --verify
  python design-system/generate_palettes.py --export-css P071
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent
TASTES_PATH = HERE / "tastes.json"
PALETTES_PATH = HERE / "palettes.json"
CATALOG_JS_PATH = HERE / "catalog_data.js"

# Tuple fields: (name_ja, name_en, bg, bg_muted, surface, text, text_muted, primary, primary_hover, on_primary, accent, border)
GROUP_SPECS: list[tuple[str, list[str], list[tuple[str, ...]]]] = [
    (
        "business-blue",
        ["business", "minimal", "modern"],
        [
            ("トラストネイビー", "Trust Navy", "#FFFFFF", "#F4F6FA", "#FFFFFF", "#0F172A", "#475569", "#0F4C81", "#0B3960", "#FFFFFF", "#0369A1", "#CBD5E1"),
            ("コーポレートブルー", "Corporate Blue", "#FFFFFF", "#F1F5FD", "#FFFFFF", "#101828", "#475467", "#1D4ED8", "#1E40AF", "#FFFFFF", "#0284C7", "#D0DDF5"),
            ("ロイヤルインディゴ", "Royal Indigo", "#FFFFFF", "#F3F4FC", "#FFFFFF", "#111827", "#4B5563", "#3730A3", "#312E81", "#FFFFFF", "#2563EB", "#D4D7EF"),
            ("スチールブルー", "Steel Blue", "#FCFDFF", "#F0F4F8", "#FFFFFF", "#102A43", "#486581", "#245580", "#1A3E5E", "#FFFFFF", "#0E7490", "#CBD6E2"),
            ("ミッドナイトブルー", "Midnight Blue", "#FFFFFF", "#F3F5F8", "#FFFFFF", "#0B1526", "#42526B", "#16325C", "#0F2342", "#FFFFFF", "#1D6F9A", "#C9D3E0"),
            ("オーシャンティール", "Ocean Teal", "#FFFFFF", "#F0F7F9", "#FFFFFF", "#0F2933", "#3F5E6B", "#0F6274", "#0B4A58", "#FFFFFF", "#0369A1", "#C6DCE2"),
            ("スレートネイビー", "Slate Navy", "#FFFFFF", "#F4F5F7", "#FFFFFF", "#1A2230", "#4A5568", "#2B4466", "#1F324D", "#FFFFFF", "#3B6FA0", "#CED6E0"),
            ("コバルトクリア", "Cobalt Clear", "#FFFFFF", "#F1F6FE", "#FFFFFF", "#0E1B33", "#465875", "#1E4BB8", "#173A91", "#FFFFFF", "#0284C7", "#CBD9F2"),
            ("ブルーグレー", "Blue Gray", "#FBFCFE", "#F1F4F7", "#FFFFFF", "#1B2631", "#4D5E6E", "#2E5470", "#223F54", "#FFFFFF", "#2B7A78", "#CFD9E1"),
            ("エンタープライズシアン", "Enterprise Cyan", "#FFFFFF", "#EFF8FB", "#FFFFFF", "#0C2229", "#3B5963", "#0E5A70", "#0A4354", "#FFFFFF", "#1D4ED8", "#C4DCE4"),
        ],
    ),
    (
        "natural-green",
        ["natural", "casual", "wa-modern"],
        [
            ("フォレストグリーン", "Forest Green", "#FCFDFB", "#F2F6F2", "#FFFFFF", "#1A2B22", "#475E51", "#1F5E43", "#164632", "#FFFFFF", "#6B5B3E", "#CEDCD2"),
            ("セージボタニカル", "Sage Botanical", "#FDFCFA", "#F3F6F1", "#FFFFFF", "#232F26", "#4D5D50", "#3A5F49", "#2C4938", "#FFFFFF", "#8A6D46", "#D2DCD1"),
            ("モスウッド", "Moss Wood", "#FCFCF9", "#F3F4EC", "#FFFFFF", "#25291E", "#525847", "#445B32", "#334425", "#FFFFFF", "#7A5438", "#D4D9C7"),
            ("オリーブリーフ", "Olive Leaf", "#FDFCF8", "#F4F5EC", "#FFFFFF", "#26281C", "#545743", "#4C5E26", "#39471C", "#FFFFFF", "#8C5E3C", "#D6DAC5"),
            ("ユーカリミスト", "Eucalyptus Mist", "#FBFCFC", "#EFF5F3", "#FFFFFF", "#182A2A", "#465D5C", "#246159", "#1A4A43", "#FFFFFF", "#4F6F52", "#CADBD8"),
            ("ハーブガーデン", "Herb Garden", "#FCFDFB", "#F1F7F3", "#FFFFFF", "#1B2C24", "#475D53", "#276348", "#1C4B36", "#FFFFFF", "#7D5A36", "#CCE0D5"),
            ("グリーンティー", "Green Tea", "#FCFDF9", "#F2F5EC", "#FFFFFF", "#1F2A1C", "#4B5947", "#355E34", "#274726", "#FFFFFF", "#82613A", "#CEDAC8"),
            ("パインフォレスト", "Pine Forest", "#FAFCFB", "#EEF4F2", "#FFFFFF", "#162624", "#435956", "#1D564E", "#143F39", "#FFFFFF", "#6A5D47", "#C6D8D4"),
            ("ローレルセージ", "Laurel Sage", "#FDFDFB", "#F2F5F0", "#FFFFFF", "#212B23", "#4B5A4E", "#335C44", "#254533", "#FFFFFF", "#73583B", "#CDD8CB"),
            ("シダグリーン", "Fern Green", "#FCFDFB", "#F0F6F1", "#FFFFFF", "#1A2B1F", "#465C4D", "#255F3C", "#1B472D", "#FFFFFF", "#6D5B34", "#CBE0CF"),
        ],
    ),
    (
        "minimal-mono",
        ["minimal", "stylish", "business"],
        [
            ("ピュアモノクロ", "Pure Monochrome", "#FFFFFF", "#F5F5F5", "#FFFFFF", "#111111", "#525252", "#171717", "#333333", "#FFFFFF", "#404040", "#E2E2E2"),
            ("チャコールスレート", "Charcoal Slate", "#FAFAFA", "#F1F3F5", "#FFFFFF", "#181C20", "#4F565E", "#2C353D", "#1E252B", "#FFFFFF", "#495057", "#D9DFE4"),
            ("ウォームストーン", "Warm Stone", "#FDFCFB", "#F4F2EF", "#FFFFFF", "#1F1D1A", "#57524B", "#3A352F", "#282420", "#FFFFFF", "#6B6257", "#DED9D1"),
            ("アッシュグレー", "Ash Gray", "#FCFCFC", "#F2F3F4", "#FFFFFF", "#1B1E23", "#525861", "#373E47", "#262B32", "#FFFFFF", "#545D68", "#DCDFE4"),
            ("インク＆ペーパー", "Ink & Paper", "#FEFEFC", "#F4F4F0", "#FFFFFF", "#141413", "#52524E", "#222220", "#383835", "#FFFFFF", "#5E5A4F", "#DFDFD7"),
            ("クールニュートラル", "Cool Neutral", "#FCFDFF", "#F2F4F7", "#FFFFFF", "#101828", "#4B5565", "#27303F", "#1A202B", "#FFFFFF", "#4B5565", "#DCE1E8"),
            ("グラファイト", "Graphite", "#FFFFFF", "#F3F4F6", "#FFFFFF", "#111827", "#4B5563", "#374151", "#1F2937", "#FFFFFF", "#4B5563", "#D7DCE2"),
            ("アーバンセメント", "Urban Cement", "#FBFBFB", "#EFEFF0", "#FFFFFF", "#1C1D1F", "#515358", "#2F3237", "#202226", "#FFFFFF", "#555B63", "#D8DADE"),
            ("アルバスター", "Alabaster", "#FEFDFB", "#F5F3EE", "#FFFFFF", "#23211E", "#5A554E", "#3F3B36", "#2B2824", "#FFFFFF", "#685E53", "#E0DBD2"),
            ("カーボンミニマル", "Carbon Minimal", "#FFFFFF", "#F4F4F5", "#FFFFFF", "#09090B", "#52525B", "#18181B", "#27272A", "#FFFFFF", "#3F3F46", "#E4E4E7"),
        ],
    ),
    (
        "warm-earth",
        ["natural", "casual", "retro", "elegant"],
        [
            ("サンド＆テラコッタ", "Sand & Terracotta", "#FFFDF9", "#F7F1E8", "#FFFFFF", "#2D2118", "#5E4B3C", "#9A4A2E", "#7C3B24", "#FFFFFF", "#5B6E4A", "#E5D6C5"),
            ("オートミールブラウン", "Oatmeal Brown", "#FEFCF8", "#F4EFE6", "#FFFFFF", "#2C241D", "#5E5044", "#6B4E37", "#523B29", "#FFFFFF", "#4E6655", "#E0D4C4"),
            ("キャメルリネン", "Camel Linen", "#FFFCF7", "#F6EFE4", "#FFFFFF", "#2E2318", "#5F4F3F", "#7D522B", "#624020", "#FFFFFF", "#3E6259", "#E2D5C1"),
            ("クレイウォーム", "Clay Warm", "#FFFBF8", "#F6ECE6", "#FFFFFF", "#2E1F1A", "#614A42", "#914232", "#733326", "#FFFFFF", "#566347", "#E4D1C8"),
            ("シナモンモカ", "Cinnamon Mocha", "#FEFAF6", "#F3EBE3", "#FFFFFF", "#2A1F18", "#5C4B3F", "#734229", "#58321F", "#FFFFFF", "#4D635B", "#DECFC1"),
            ("アーモンドベージュ", "Almond Beige", "#FFFCF9", "#F5EEE7", "#FFFFFF", "#2B221B", "#5E5045", "#6E4C36", "#543928", "#FFFFFF", "#6A5A3E", "#E0D3C6"),
            ("シエナオーカー", "Sienna Ochre", "#FFFCF6", "#F6EFE0", "#FFFFFF", "#2B2214", "#5C4E38", "#8A541C", "#6D4115", "#FFFFFF", "#465D4E", "#E3D4B8"),
            ("エスプレッソクリーム", "Espresso Cream", "#FDFBF7", "#F1ECE4", "#FFFFFF", "#231A14", "#57483E", "#593A28", "#422A1D", "#FFFFFF", "#7D5A36", "#DBD0C3"),
            ("キャラメルラテ", "Caramel Latte", "#FFFDFA", "#F5EFE6", "#FFFFFF", "#2B2118", "#5B4C3F", "#7E4F27", "#613C1D", "#FFFFFF", "#4B6456", "#E1D5C5"),
            ("コルクナチュラル", "Cork Natural", "#FEFBF7", "#F3EDE4", "#FFFFFF", "#29211A", "#5A4D41", "#6D4D34", "#533A26", "#FFFFFF", "#4D5F42", "#DDD1C2"),
        ],
    ),
    (
        "elegant-luxe",
        ["elegant", "stylish", "wa-modern"],
        [
            ("シャンパンゴールド", "Champagne Gold", "#FFFEFA", "#F6F2E9", "#FFFFFF", "#251F19", "#5C5145", "#70572C", "#564221", "#FFFFFF", "#4C3B4B", "#E2D9C8"),
            ("バーガンディノワール", "Burgundy Noir", "#FFFCFC", "#F6EFEF", "#FFFFFF", "#24161A", "#5E484F", "#6E2334", "#541A27", "#FFFFFF", "#7A5B32", "#E2D1D5"),
            ("ディーププラム", "Deep Plum", "#FDFBFF", "#F4EFF6", "#FFFFFF", "#241929", "#594A61", "#582C66", "#42204D", "#FFFFFF", "#7B5B35", "#DECFE4"),
            ("クラシックローズ", "Classic Rose", "#FFFCFC", "#F7F0F1", "#FFFFFF", "#2A1B1E", "#624D51", "#853449", "#692839", "#FFFFFF", "#6A563B", "#E5D3D6"),
            ("ベルベットネイビー", "Velvet Navy", "#FCFDFE", "#F1F3F7", "#FFFFFF", "#151A28", "#4A5268", "#202D54", "#151F3B", "#FFFFFF", "#7D5D2E", "#CED5E3"),
            ("エメラルドリュクス", "Emerald Luxe", "#FBFEFC", "#EEF5F2", "#FFFFFF", "#142420", "#435A54", "#125243", "#0C3C31", "#FFFFFF", "#7C5F2C", "#C9DDD6"),
            ("トープグレージュ", "Taupe Greige", "#FEFCFA", "#F4F0EC", "#FFFFFF", "#272220", "#59504C", "#5E4B45", "#463833", "#FFFFFF", "#73583B", "#DFD7D1"),
            ("マホガニーブロンズ", "Mahogany Bronze", "#FEFCFA", "#F5EEEA", "#FFFFFF", "#281C18", "#5B4A43", "#6B3829", "#51291E", "#FFFFFF", "#785A30", "#E0CFC7"),
            ("アメジストシルキー", "Amethyst Silky", "#FDFCFF", "#F3EFF8", "#FFFFFF", "#221A2B", "#564963", "#503475", "#3C2658", "#FFFFFF", "#775B3A", "#DCD2E7"),
            ("カカオブロンズ", "Cacao Bronze", "#FDFBF9", "#F3EEE9", "#FFFFFF", "#241D19", "#584C45", "#563D32", "#3F2D25", "#FFFFFF", "#7A5D31", "#DCD2CA"),
        ],
    ),
    (
        "pop-vivid",
        ["pop", "casual", "creative"],
        [
            ("コーラルポップ", "Coral Pop", "#FFFFFF", "#FFF4F2", "#FFFFFF", "#1E1B1A", "#574D4A", "#C43B2B", "#9E2E21", "#FFFFFF", "#0E7490", "#F3D3CE"),
            ("シトラスブルー", "Citrus Blue", "#FFFFFF", "#F0F8FF", "#FFFFFF", "#102030", "#45586C", "#0B66C3", "#084E96", "#FFFFFF", "#C2410C", "#C9E0F5"),
            ("サンバーストオレンジ", "Sunburst Orange", "#FFFFFF", "#FFF6EE", "#FFFFFF", "#26180F", "#5E4A3D", "#B8470B", "#923708", "#FFFFFF", "#1D4ED8", "#F2D7C0"),
            ("ターコイズポップ", "Turquoise Pop", "#FFFFFF", "#EFFAF9", "#FFFFFF", "#0F2625", "#3F5C5B", "#0B6B68", "#085250", "#FFFFFF", "#C2410C", "#C2E3E1"),
            ("ベリーマゼンタ", "Berry Magenta", "#FFFFFF", "#FDF1F7", "#FFFFFF", "#291420", "#5F4353", "#A61E64", "#84164E", "#FFFFFF", "#0F766E", "#F0CADE"),
            ("エレクトリックライム", "Deep Lime", "#FFFFFF", "#F4F9EE", "#FFFFFF", "#192612", "#48593F", "#386A14", "#294F0E", "#FFFFFF", "#6D28D9", "#D1E2C2"),
            ("アクアブライト", "Aqua Bright", "#FFFFFF", "#EFF9FC", "#FFFFFF", "#0F232B", "#405862", "#086A87", "#065067", "#FFFFFF", "#BE123C", "#C2E0E9"),
            ("アンバーゴールド", "Amber Gold", "#FFFFFF", "#FEF8EE", "#FFFFFF", "#261D0D", "#5B4E37", "#9A5B06", "#784604", "#FFFFFF", "#1E40AF", "#EED9B5"),
            ("ルビービビッド", "Ruby Vivid", "#FFFFFF", "#FFF2F3", "#FFFFFF", "#291518", "#5E4549", "#B81D38", "#91162B", "#FFFFFF", "#0F766E", "#F0CCD2"),
            ("グレープソーダ", "Grape Soda", "#FFFFFF", "#F5F2FE", "#FFFFFF", "#1D162E", "#4E4566", "#5E2BC4", "#472096", "#FFFFFF", "#C2410C", "#D8CEEE"),
        ],
    ),
    (
        "cute-pastel",
        ["cute", "casual", "natural"],
        [
            ("ブロッサムピンク", "Blossom Pink", "#FFFDFE", "#FDF2F6", "#FFFFFF", "#332028", "#6B4E5A", "#A83B67", "#882E52", "#FFFFFF", "#2E7D78", "#F1D4DF"),
            ("ミントクリーム", "Mint Cream", "#FCFFFE", "#EFF9F6", "#FFFFFF", "#1C2E29", "#4B635D", "#1E6E5E", "#165448", "#FFFFFF", "#B04A6E", "#CBE6DF"),
            ("ラベンダーミルク", "Lavender Milk", "#FEFDFF", "#F5F1FC", "#FFFFFF", "#272034", "#594E6B", "#6A42A6", "#523282", "#FFFFFF", "#A8446E", "#DFD4F0"),
            ("ピーチソルベ", "Peach Sorbet", "#FFFDFB", "#FDF3EC", "#FFFFFF", "#33221A", "#684F43", "#AD4624", "#8A361B", "#FFFFFF", "#347269", "#F0D7C8"),
            ("ベビーブルー", "Baby Blue", "#FCFEFF", "#F0F6FC", "#FFFFFF", "#1B2836", "#4A5C6E", "#255E9E", "#1B487B", "#FFFFFF", "#AD4A70", "#CEDFF0"),
            ("ストロベリーミルク", "Strawberry Milk", "#FFFDFE", "#FDEFF3", "#FFFFFF", "#331E24", "#6B4B55", "#B03457", "#8C2744", "#FFFFFF", "#35756B", "#F2CCD8"),
            ("バターイエロー", "Butter Yellow", "#FFFEFA", "#FBF6E6", "#FFFFFF", "#2E2716", "#60563B", "#85620A", "#664B07", "#FFFFFF", "#8C4263", "#EAE0BE"),
            ("ピスタチオソフト", "Pistachio Soft", "#FCFEFA", "#F3F8EC", "#FFFFFF", "#222C1B", "#4F5E45", "#436B28", "#32511E", "#FFFFFF", "#A44962", "#D5E2C4"),
            ("ライラックキャンディ", "Lilac Candy", "#FFFDFE", "#F7F1FA", "#FFFFFF", "#2B1E31", "#5E4C66", "#7E3A94", "#622C74", "#FFFFFF", "#2D747A", "#E3D2EB"),
            ("アプリコットバニラ", "Apricot Vanilla", "#FFFEFC", "#FBF3EA", "#FFFFFF", "#302318", "#635040", "#9E4C1E", "#7C3B17", "#FFFFFF", "#3B6E68", "#ECD8C3"),
        ],
    ),
    (
        "wa-modern",
        ["wa-modern", "elegant", "natural"],
        [
            ("生成り×抹茶", "Kinari & Matcha", "#FBF8F1", "#F1ECE0", "#FFFFFF", "#23251E", "#525648", "#33573A", "#25402A", "#FFFFFF", "#A33E2C", "#DDD5C4"),
            ("藍染め×白練", "Ai Indigo & Silk", "#FAFBFD", "#EEF1F6", "#FFFFFF", "#18202C", "#485466", "#1D3C6A", "#152B4D", "#FFFFFF", "#A44232", "#CFD6E2"),
            ("墨×朱", "Sumi & Vermilion", "#FCFBF8", "#F2EFE8", "#FFFFFF", "#1C1B19", "#524F49", "#9B2C22", "#782119", "#FFFFFF", "#2C3539", "#DFD9CE"),
            ("藤鼠×白磁", "Wisteria & Porcelain", "#FCFBFD", "#F2EFF5", "#FFFFFF", "#231F2B", "#544E61", "#53416E", "#3E3053", "#FFFFFF", "#8C4A3B", "#DBD4E2"),
            ("千歳緑×金茶", "Deep Pine & Gold Tea", "#FBFBF7", "#F0EFE5", "#FFFFFF", "#1E2620", "#4B574E", "#264B38", "#1B3729", "#FFFFFF", "#8A6228", "#D5D4C3"),
            ("鶯×生成り", "Uguisu & Cream", "#FCFAF3", "#F2EEE0", "#FFFFFF", "#24241B", "#535443", "#4F5A29", "#3B441E", "#FFFFFF", "#9B4030", "#DCD6C0"),
            ("鉄御納戸×胡粉", "Iron Teal & Gofun", "#FAFCFC", "#EDF3F3", "#FFFFFF", "#192527", "#485A5C", "#21515A", "#173B42", "#FFFFFF", "#9A4A36", "#CCD8D9"),
            ("濃紫×象牙", "Koki Murasaki & Ivory", "#FCFAF7", "#F2EDF2", "#FFFFFF", "#241D26", "#554B58", "#4F2C5C", "#3A2044", "#FFFFFF", "#8C632E", "#DDD3DE"),
            ("茜×白茶", "Madder & Shiracha", "#FCF9F5", "#F3EDE6", "#FFFFFF", "#2A1F1A", "#5B4B44", "#8C332B", "#6D2620", "#FFFFFF", "#3D5A47", "#E0D3C8"),
            ("紺碧×雲母", "Azure Ink & Mica", "#FAFCFD", "#EEF3F7", "#FFFFFF", "#18222B", "#475766", "#1E4B6E", "#153752", "#FFFFFF", "#964632", "#CFD9E3"),
        ],
    ),
    (
        "retro-vintage",
        ["retro", "casual", "warm-earth"],
        [
            ("喫茶コーヒー", "Coffee House", "#FCF8F1", "#F2E9DB", "#FFFFFF", "#291E16", "#5C4A3B", "#633D22", "#4A2D18", "#FFFFFF", "#3A5A40", "#DECDB7"),
            ("オリーブヴィンテージ", "Vintage Olive", "#FBF9F2", "#EFECE0", "#FFFFFF", "#25241A", "#575443", "#4F5526", "#3A3F1C", "#FFFFFF", "#8E442D", "#D8D3BD"),
            ("マスタードプレス", "Mustard Press", "#FDF9EF", "#F4ECD8", "#FFFFFF", "#282114", "#5C503A", "#855910", "#65430B", "#FFFFFF", "#2D4E5E", "#E0D3B4"),
            ("ブリックダイナー", "Brick Diner", "#FCF8F5", "#F3E9E2", "#FFFFFF", "#2A1D18", "#5E4A43", "#8A3524", "#6B281B", "#FFFFFF", "#2E5459", "#E0CEC2"),
            ("デニムクラフト", "Denim Craft", "#FAFBFD", "#EDF0F5", "#FFFFFF", "#1A222E", "#4A5668", "#2B4C73", "#1F3856", "#FFFFFF", "#94492A", "#CDD6E2"),
            ("セージタイプライター", "Typewriter Sage", "#FAF9F3", "#EDEFE4", "#FFFFFF", "#22251E", "#51564A", "#3D5748", "#2C4035", "#FFFFFF", "#8F4A2F", "#D2D7C6"),
            ("フォレストビンテージ", "Forest Vintage", "#FBF9F4", "#EFECE2", "#FFFFFF", "#1E241E", "#4D574C", "#2A5038", "#1E3B29", "#FFFFFF", "#8C5429", "#D3D1C1"),
            ("プラムペーパー", "Plum Paper", "#FCF8F7", "#F2E9EA", "#FFFFFF", "#281D21", "#5C4B51", "#662D43", "#4C2031", "#FFFFFF", "#435C4F", "#DFCFD2"),
            ("ニュースプリント", "Newsprint", "#FBF9F4", "#EFEDE4", "#FFFFFF", "#1F1E1B", "#525049", "#3B3932", "#282621", "#FFFFFF", "#873E26", "#D9D5C9"),
            ("レトロティール", "Retro Teal", "#FAFBF9", "#ECF2F0", "#FFFFFF", "#1A2524", "#4A5A58", "#1F5759", "#153F41", "#FFFFFF", "#9A4728", "#C8D9D5"),
        ],
    ),
    (
        "creative-bold",
        ["creative", "modern", "pop", "stylish"],
        [
            ("インディゴパルス", "Indigo Pulse", "#FFFFFF", "#F3F2FF", "#FFFFFF", "#16132B", "#4B466B", "#4338CA", "#3730A3", "#FFFFFF", "#BE123C", "#D5D2F5"),
            ("バイオレットエッジ", "Violet Edge", "#FFFFFF", "#F6F2FF", "#FFFFFF", "#1B122B", "#504469", "#6D28D9", "#5B21B6", "#FFFFFF", "#0E7490", "#DDD2F7"),
            ("シアンインディゴ", "Cyan Indigo", "#FFFFFF", "#EFF7FD", "#FFFFFF", "#0F1E2E", "#44576B", "#0369A1", "#075985", "#FFFFFF", "#6D28D9", "#C5DDF2"),
            ("ネオンディープピンク", "Deep Pink Studio", "#FFFFFF", "#FEF1F7", "#FFFFFF", "#26121E", "#5C4252", "#BE185D", "#9D174D", "#FFFFFF", "#4338CA", "#F2CADE"),
            ("エメラルドスタジオ", "Emerald Studio", "#FFFFFF", "#EFFAF5", "#FFFFFF", "#0E241C", "#3F5C52", "#047857", "#065F46", "#FFFFFF", "#5B21B6", "#C2E5D6"),
            ("クリムゾンアート", "Crimson Art", "#FFFFFF", "#FFF1F2", "#FFFFFF", "#261215", "#5C4246", "#BE123C", "#9F1239", "#FFFFFF", "#1D4ED8", "#F2C8CE"),
            ("ディープティールアート", "Deep Teal Art", "#FFFFFF", "#EEF9FA", "#FFFFFF", "#0E2326", "#3E595E", "#0E6B74", "#0A5158", "#FFFFFF", "#B45309", "#C0DFE3"),
            ("コバルトバイオレット", "Cobalt Violet", "#FFFFFF", "#F2F4FF", "#FFFFFF", "#141830", "#474D6E", "#3730A3", "#312E81", "#FFFFFF", "#047857", "#CFD5F2"),
            ("バーントアンバー", "Burnt Amber", "#FFFFFF", "#FDF5EE", "#FFFFFF", "#261810", "#5C493E", "#9A3412", "#7C2D12", "#FFFFFF", "#1E40AF", "#EED3BF"),
            ("ミッドナイトシアン", "Midnight Cyan", "#FFFFFF", "#F0F6F9", "#FFFFFF", "#0F1D28", "#415463", "#0E5673", "#0A3F54", "#FFFFFF", "#A21CAF", "#C7DAE5"),
        ],
    ),
]


def hex_to_rgb(value: str) -> tuple[int, int, int]:
    clean = value.lstrip("#")
    if len(clean) != 6:
        raise ValueError(f"Invalid hex color: {value}")
    return int(clean[0:2], 16), int(clean[2:4], 16), int(clean[4:6], 16)


def relative_luminance(hex_color: str) -> float:
    r, g, b = hex_to_rgb(hex_color)
    channels = []
    for c in (r, g, b):
        s = c / 255.0
        channels.append(s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4)
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]


def contrast_ratio(c1: str, c2: str) -> float:
    l1 = relative_luminance(c1)
    l2 = relative_luminance(c2)
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


def build_palettes() -> list[dict[str, Any]]:
    palettes: list[dict[str, Any]] = []
    idx = 1
    for group, rec_tastes, items in GROUP_SPECS:
        for row in items:
            (
                name_ja,
                name_en,
                bg,
                bg_muted,
                surface,
                text,
                text_muted,
                primary,
                primary_hover,
                on_primary,
                accent,
                border,
            ) = row
            palettes.append(
                {
                    "id": f"P{idx:03d}",
                    "name_ja": name_ja,
                    "name_en": name_en,
                    "group": group,
                    "recommended_tastes": rec_tastes,
                    "bg": bg,
                    "bg_muted": bg_muted,
                    "surface": surface,
                    "text": text,
                    "text_muted": text_muted,
                    "primary": primary,
                    "primary_hover": primary_hover,
                    "on_primary": on_primary,
                    "accent": accent,
                    "border": border,
                }
            )
            idx += 1
    return palettes


def verify_palettes(palettes: list[dict[str, Any]], threshold: float = 4.5) -> tuple[bool, list[str]]:
    errors: list[str] = []
    seen_ids: set[str] = set()
    pairs = [
        ("text", "bg"),
        ("text", "bg_muted"),
        ("text", "surface"),
        ("text_muted", "bg"),
        ("text_muted", "surface"),
        ("on_primary", "primary"),
        ("on_primary", "primary_hover"),
    ]
    for p in palettes:
        pid = p["id"]
        if pid in seen_ids:
            errors.append(f"{pid}: duplicate ID")
        seen_ids.add(pid)
        for fg, bg in pairs:
            ratio = contrast_ratio(p[fg], p[bg])
            if ratio < threshold:
                errors.append(f"{pid} ({p['name_ja']}): {fg} ({p[fg]}) vs {bg} ({p[bg]}) = {ratio:.2f} < {threshold}")
    if len(palettes) != 100:
        errors.append(f"Expected 100 palettes, got {len(palettes)}")
    return len(errors) == 0, errors


def palette_to_css(palette: dict[str, Any]) -> str:
    return "\n".join(
        [
            f"/* Palette {palette['id']}: {palette['name_ja']} ({palette['name_en']}) */",
            ":root {",
            f"  --bg: {palette['bg']};",
            f"  --bg-muted: {palette['bg_muted']};",
            f"  --surface: {palette['surface']};",
            f"  --text: {palette['text']};",
            f"  --text-muted: {palette['text_muted']};",
            f"  --primary: {palette['primary']};",
            f"  --primary-hover: {palette['primary_hover']};",
            f"  --on-primary: {palette['on_primary']};",
            f"  --accent: {palette['accent']};",
            f"  --border: {palette['border']};",
            "}",
        ]
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate and verify PJ-007 100 color palettes.")
    parser.add_argument("--write", action="store_true", help="Write palettes.json and catalog_data.js")
    parser.add_argument("--verify", action="store_true", help="Verify WCAG AA >= 4.5:1 contrast across all 100 palettes")
    parser.add_argument("--export-css", metavar="PALETTE_ID", help="Print :root CSS variables for one palette ID (e.g. P071)")
    args = parser.parse_args()

    palettes = build_palettes()

    if args.export_css:
        target = next((p for p in palettes if p["id"].upper() == args.export_css.upper()), None)
        if not target:
            print(f"Palette ID not found: {args.export_css}", file=sys.stderr)
            return 1
        print(palette_to_css(target))
        return 0

    if args.write:
        PALETTES_PATH.write_text(json.dumps(palettes, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        tastes = json.loads(TASTES_PATH.read_text(encoding="utf-8")) if TASTES_PATH.exists() else []
        bundle = "window.PJ007_CATALOG = " + json.dumps({"tastes": tastes, "palettes": palettes}, ensure_ascii=False, indent=2) + ";\n"
        CATALOG_JS_PATH.write_text(bundle, encoding="utf-8")
        print(f"Wrote {PALETTES_PATH.name} ({len(palettes)} palettes) and {CATALOG_JS_PATH.name}")

    if args.verify or not args.write:
        source = json.loads(PALETTES_PATH.read_text(encoding="utf-8")) if PALETTES_PATH.exists() and not args.write else palettes
        ok, errors = verify_palettes(source)
        if not ok:
            print(f"FAIL: {len(errors)} contrast/validation issues:")
            for err in errors:
                print(f"  - {err}")
            return 1
        min_ratio = min(
            contrast_ratio(p[fg], p[bg])
            for p in source
            for fg, bg in [
                ("text", "bg"),
                ("text", "bg_muted"),
                ("text", "surface"),
                ("text_muted", "bg"),
                ("text_muted", "surface"),
                ("on_primary", "primary"),
                ("on_primary", "primary_hover"),
            ]
        )
        print(f"PASS: {len(source)}/100 palettes verified (7 pairs each, min WCAG AA ratio = {min_ratio:.2f}:1)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
