#!/usr/bin/env python3
"""PJ-007 Case Workspace Initializer.

Creates a clean, local-only workspace outside Git (e.g., D:\\temp\\<case>-lp\\) with:
  - public/assets/
  - src_photos/
  - qa_output/
  - site.json           (template for tools/generate_seo_assets.py)
  - README_DELIVERY.md  (defaults to single all-channel safe template with zero external URLs)

Usage:
  python tools/init_case_workspace.py "D:\\temp\\20261228-田中整体-lp"
  python tools/init_case_workspace.py "D:\\temp\\20261228-cc-01-lp" --site-name "田中整体院" --bilingual
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

PF_README_TEMPLATE = """# 納品説明書 (HTMLデータ一式)

このたびはご依頼いただきありがとうございました。
本ZIP内の `public/` フォルダには、ビルド作業不要でそのまま公開できる静的HTML / CSS / JS / 画像一式が入っています。

## 1. フォルダ構成
```text
public/
├── index.html          (トップLP / 日英2言語時は en/index.html も同梱)
├── styles.css
├── privacy.html        (ご希望時)
├── tokushoho.html      (ご希望時)
├── 404.html            (ご希望時)
├── favicon.svg / favicon.ico / apple-touch-icon.png
├── sitemap.xml / robots.txt
└── assets/             (ogp.png / 最適化済み画像)
```

## 2. サーバーへの公開手順
1. ご利用中のレンタルサーバーや自社サーバーの公開ディレクトリ (`public_html/` など) へ、`public/` フォルダの**中身**をそのままアップロードしてください。
2. 全ページを `.html` 付き・相対パスで作成しているため、一般的なレンタルサーバー・自社サーバー・静的ホスティングのいずれでもそのまま動作します。

## 3. 静的フォームを含む場合のご注意
- 本データにサーバー側のメール送信プログラムは含まれておりません。
- お問い合わせフォームの見た目 (`<form action="YOUR_FORM_ENDPOINT">`) が入っている場合は、ご利用環境のフォーム送信先URLへ差し替えてください。

## 4. ご支給素材・権利について
- ご支給いただいた原稿・写真・ロゴ等の著作権・肖像権については、お客様側での権利確認を前提としております。

## 5. 公開・問い合わせフォーム構築もまとめてご希望の場合
- サーバー設置・SSL化・スパム対策・問い合わせフォーム開通まで一式で代行する別メニューも同一サイト内にてご用意しております。お気軽にご相談ください。
"""

DIRECT_README_TEMPLATE = """# 納品説明書 (HTMLデータ一式)

このたびはご依頼いただきありがとうございました (`higash ai` / 窓口: higash2026@gmail.com)。
本ZIP内の `public/` フォルダには、ビルド作業不要でそのまま公開できる静的HTML / CSS / JS / 画像一式が入っています。

## 1. フォルダ構成
```text
public/
├── index.html          (トップLP / 日英2言語時は en/index.html も同梱)
├── styles.css
├── privacy.html        (ご希望時)
├── tokushoho.html      (ご希望時)
├── 404.html            (ご希望時)
├── favicon.svg / favicon.ico / apple-touch-icon.png
├── sitemap.xml / robots.txt
└── assets/             (ogp.png / 最適化済み画像)
```

## 2. サーバーへの公開手順 (3つの方法)
1. **既存レンタルサーバー / 自社サーバーへ設置**: 公開ディレクトリ (`public_html/` など) へ `public/` フォルダの**中身**をそのままアップロードしてください。
2. **ご自身でランニングコスト0円公開する (Zenn解説記事)**:
   https://zenn.dev/rg687076/articles/8f5eae87955745
3. **公開・問い合わせフォーム開通まで丸投げする (BOOTH / PJ-004)**:
   https://kito2718.booth.pm/items/9513779

## 3. 静的フォームを含む場合のご注意
- 本データにサーバー側のメール送信プログラムは含まれておりません。
- お問い合わせフォームの見た目 (`<form action="YOUR_FORM_ENDPOINT">`) が入っている場合は、ご利用環境のフォーム送信先URLへ差し替えてください。

## 4. ご支給素材・権利について
- ご支給いただいた原稿・写真・ロゴ等の著作権・肖像権については、お客様側での権利確認を前提としております。
"""


def build_site_config(
    site_name: str,
    base_url: str,
    palette_id: str,
    bilingual: bool,
) -> dict:
    cfg: dict = {
        "out_dir": "public",
        "photo_src_dir": "src_photos",
        "base_url": base_url,
        "site_name": site_name,
        "tagline": "例: 駅徒歩3分・落ち着いた空間のオーダーメイド整体",
        "badge": "例: 完全予約制・初回相談受付中",
        "pills": ["例: 駅徒歩3分", "夜20時まで", "手ぶらOK"],
        "palette_id": palette_id,
        "url_style": "html",
        "static_pages": ["privacy", "tokushoho"],
        "bilingual": {
            "enabled": bilingual,
            "ja_path": "/",
            "en_path": "/en/",
        },
    }
    return cfg


def init_workspace(
    target_dir: Path,
    channel: str,
    site_name: str,
    base_url: str,
    palette_id: str,
    bilingual: bool,
    force: bool = False,
) -> dict[str, list[str]]:
    target_dir = target_dir.resolve()
    created: list[str] = []
    skipped: list[str] = []

    for rel in ("public", "public/assets", "src_photos", "qa_output"):
        d = target_dir / rel
        if not d.exists():
            d.mkdir(parents=True, exist_ok=True)
            created.append(rel + "/")

    site_json_path = target_dir / "site.json"
    if site_json_path.exists() and not force:
        skipped.append("site.json (already exists)")
    else:
        cfg = build_site_config(site_name, base_url, palette_id, bilingual)
        site_json_path.write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        created.append("site.json")

    readme_path = target_dir / "README_DELIVERY.md"
    if readme_path.exists() and not force:
        skipped.append("README_DELIVERY.md (already exists)")
    else:
        template = PF_README_TEMPLATE if channel == "pf" else DIRECT_README_TEMPLATE
        readme_path.write_text(template, encoding="utf-8")
        created.append(f"README_DELIVERY.md ({channel})")

    return {"target_dir": [str(target_dir)], "created": created, "skipped": skipped}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Initialize a local PJ-007 case workspace.")
    parser.add_argument("target_dir", help=r"Target workspace path (e.g. D:\temp\tanaka-lp)")
    parser.add_argument(
        "channel_pos",
        nargs="?",
        choices=("pf", "direct"),
        help="Delivery channel: pf (Coconala/Lancers) or direct (BOOTH/own site)",
    )
    parser.add_argument(
        "--channel",
        dest="channel_opt",
        choices=("pf", "direct"),
        help="Delivery channel override (pf or direct)",
    )
    parser.add_argument("--site-name", default="サンプルサイト名", help="Client site name")
    parser.add_argument("--base-url", default="https://example.com", help="Planned site URL")
    parser.add_argument("--palette-id", default="P001", help="Selected palette ID (e.g. P071)")
    parser.add_argument("--bilingual", action="store_true", help="Enable JP/EN bilingual settings")
    parser.add_argument("--force", action="store_true", help="Overwrite existing site.json / README_DELIVERY.md")
    args = parser.parse_args(argv)

    channel = args.channel_opt or args.channel_pos or "pf"
    result = init_workspace(
        target_dir=Path(args.target_dir),
        channel=channel,
        site_name=args.site_name,
        base_url=args.base_url,
        palette_id=args.palette_id,
        bilingual=args.bilingual,
        force=args.force,
    )

    print(f"Workspace ready: {result['target_dir'][0]} (channel={channel})")
    for item in result["created"]:
        print(f"  [CREATE] {item}")
    for item in result["skipped"]:
        print(f"  [SKIP]   {item}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
