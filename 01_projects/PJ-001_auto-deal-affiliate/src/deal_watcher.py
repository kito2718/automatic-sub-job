"""Rule-based deal watcher & affiliate post/HTML generator for PJ-001.

Uses Python standard library only. Supports `--mock` and `--dry-run` for
offline verification without API credentials.
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass
from datetime import datetime, timezone, timedelta
import html
import json
import os
from pathlib import Path
from typing import Any
import urllib.parse
import urllib.request

RAKUTEN_SEARCH_ENDPOINT = (
    "https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20220601"
)
JST = timezone(timedelta(hours=9))
BASE_DIR = Path(__file__).resolve().parent


@dataclass(frozen=True)
class FilterRules:
    """Criteria for selecting high-value deals without AI runtime."""

    min_price: int = 2000
    max_price: int = 30000
    min_review_count: int = 20
    min_review_average: float = 4.0
    min_point_rate: int = 5
    max_posts: int = 3


def load_dotenv(env_path: Path) -> None:
    """Load simple KEY=VALUE lines from .env if present."""
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def get_mock_items() -> list[dict[str, Any]]:
    """Return realistic sample items covering pass, filter-out, and duplicate cases."""
    return [
        {
            "itemCode": "shop-a:10001",
            "itemName": "【ポイント10倍】Anker Prime 67W GaN 急速充電器 USB-C 3ポート 小型折りたたみプラグ",
            "itemPrice": 6490,
            "pointRate": 10,
            "reviewCount": 342,
            "reviewAverage": 4.72,
            "affiliateUrl": "https://hb.afl.rakuten.co.jp/ichiba/mock-10001/",
            "itemUrl": "https://item.rakuten.co.jp/shop-a/10001/",
            "shopName": "ガジェット公式ストア",
        },
        {
            "itemCode": "shop-b:10002",
            "itemName": "ロジクール MX MASTER 3S ワイヤレスマウス 静音 高速スクロール",
            "itemPrice": 14960,
            "pointRate": 7,
            "reviewCount": 128,
            "reviewAverage": 4.65,
            "affiliateUrl": "https://hb.afl.rakuten.co.jp/ichiba/mock-10002/",
            "itemUrl": "https://item.rakuten.co.jp/shop-b/10002/",
            "shopName": "PC周辺機器ダイレクト",
        },
        {
            "itemCode": "shop-c:10003",
            "itemName": "格安USB-Cケーブル 1m (レビュー少なめ除外テスト)",
            "itemPrice": 580,
            "pointRate": 10,
            "reviewCount": 5,
            "reviewAverage": 4.2,
            "affiliateUrl": "https://hb.afl.rakuten.co.jp/ichiba/mock-10003/",
            "itemUrl": "https://item.rakuten.co.jp/shop-c/10003/",
            "shopName": "ノーブランドショップ",
        },
        {
            "itemCode": "shop-d:10004",
            "itemName": "高性能ドッキングステーション (ポイント1倍除外テスト)",
            "itemPrice": 24800,
            "pointRate": 1,
            "reviewCount": 89,
            "reviewAverage": 4.5,
            "affiliateUrl": "https://hb.afl.rakuten.co.jp/ichiba/mock-10004/",
            "itemUrl": "https://item.rakuten.co.jp/shop-d/10004/",
            "shopName": "テックマーケット",
        },
        {
            "itemCode": "shop-seen:99999",
            "itemName": "配信済み重複アイテム (seen除外テスト)",
            "itemPrice": 4980,
            "pointRate": 8,
            "reviewCount": 55,
            "reviewAverage": 4.4,
            "affiliateUrl": "https://hb.afl.rakuten.co.jp/ichiba/mock-99999/",
            "itemUrl": "https://item.rakuten.co.jp/shop-seen/99999/",
            "shopName": "リピートショップ",
        },
    ]


def fetch_rakuten_items(keyword: str, hits: int = 20) -> list[dict[str, Any]]:
    """Query Rakuten Ichiba Item Search API (new openapi.rakuten.co.jp endpoint)."""
    app_id = os.environ.get("RAKUTEN_APPLICATION_ID", "")
    access_key = os.environ.get("RAKUTEN_ACCESS_KEY", "")
    affiliate_id = os.environ.get("RAKUTEN_AFFILIATE_ID", "")
    referer = os.environ.get("RAKUTEN_REFERER", "")

    if not app_id or not access_key:
        raise RuntimeError(
            "RAKUTEN_APPLICATION_ID and RAKUTEN_ACCESS_KEY are required unless --mock is used."
        )

    params: dict[str, Any] = {
        "applicationId": app_id,
        "accessKey": access_key,
        "keyword": keyword,
        "hits": hits,
        "sort": "-reviewCount",
        "formatVersion": 2,
    }
    if affiliate_id:
        params["affiliateId"] = affiliate_id

    url = f"{RAKUTEN_SEARCH_ENDPOINT}?{urllib.parse.urlencode(params)}"
    headers = {"User-Agent": "PJ001-DealWatcher/0.1"}
    if referer:
        headers["Referer"] = referer
        parsed = urllib.parse.urlsplit(referer)
        if parsed.scheme and parsed.netloc:
            headers["Origin"] = f"{parsed.scheme}://{parsed.netloc}"

    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as resp:
        payload = json.loads(resp.read().decode("utf-8"))

    raw_items = payload.get("Items", [])
    normalized: list[dict[str, Any]] = []
    for entry in raw_items:
        item = entry.get("Item", entry) if isinstance(entry, dict) else {}
        if item:
            normalized.append(item)
    return normalized


def filter_deals(
    items: list[dict[str, Any]],
    rules: FilterRules,
    seen_codes: set[str],
) -> list[dict[str, Any]]:
    """Filter items by deterministic rules and exclude already-posted itemCodes."""
    selected: list[dict[str, Any]] = []
    for item in items:
        code = str(item.get("itemCode", ""))
        price = int(item.get("itemPrice", 0))
        review_count = int(item.get("reviewCount", 0))
        review_avg = float(item.get("reviewAverage", 0.0))
        point_rate = int(item.get("pointRate", 1))

        if not code or code in seen_codes:
            continue
        if not (rules.min_price <= price <= rules.max_price):
            continue
        if review_count < rules.min_review_count:
            continue
        if review_avg < rules.min_review_average:
            continue
        if point_rate < rules.min_point_rate:
            continue

        selected.append(item)
        if len(selected) >= rules.max_posts:
            break
    return selected


def format_sns_post(item: dict[str, Any], max_chars: int = 300) -> str:
    """Build a compliant #PR post under the 300-char Bluesky limit."""
    raw_name = str(item.get("itemName", "")).strip()
    price = int(item.get("itemPrice", 0))
    point_rate = int(item.get("pointRate", 1))
    review_avg = float(item.get("reviewAverage", 0.0))
    review_count = int(item.get("reviewCount", 0))
    url = str(item.get("affiliateUrl") or item.get("itemUrl") or "")

    footer = (
        f"\n価格: {price:,}円 / ポイント{point_rate}倍"
        f"\n評価: ★{review_avg:.2f} ({review_count}件)"
        f"\n#PR #楽天市場 #お得情報\n{url}"
    )
    prefix = "【注目お得情報】\n"
    budget = max_chars - len(prefix) - len(footer)
    title = raw_name if len(raw_name) <= budget else f"{raw_name[: max(budget - 1, 10)]}…"
    return f"{prefix}{title}{footer}"


def render_html(items: list[dict[str, Any]], keyword: str, updated_at: str) -> str:
    """Render a standalone static HTML summary page with PR disclosure."""
    cards_html = []
    for item in items:
        name = html.escape(str(item.get("itemName", "")))
        shop = html.escape(str(item.get("shopName", "")))
        price = int(item.get("itemPrice", 0))
        point_rate = int(item.get("pointRate", 1))
        review_avg = float(item.get("reviewAverage", 0.0))
        review_count = int(item.get("reviewCount", 0))
        url = html.escape(str(item.get("affiliateUrl") or item.get("itemUrl") or "#"))
        cards_html.append(
            f"""      <article class="card">
        <span class="badge">ポイント {point_rate}倍</span>
        <h2>{name}</h2>
        <p class="meta">ショップ: {shop} ／ ★{review_avg:.2f} ({review_count}件)</p>
        <p class="price">{price:,}円</p>
        <a class="cta" href="{url}" target="_blank" rel="noopener noreferrer sponsored">楽天で詳細を見る (PR)</a>
      </article>"""
        )

    cards_block = "\n".join(cards_html) if cards_html else "      <p>現在、条件に合致する新着商品はありません。</p>"
    return f"""<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>厳選お得ガジェット速報 ({html.escape(keyword)})</title>
  <style>
    body {{ font-family: system-ui, -apple-system, sans-serif; margin: 0; background: #f6f8fa; color: #1f2328; }}
    main {{ max-width: 860px; margin: 2rem auto; padding: 0 1rem; }}
    .notice {{ font-size: 0.85rem; color: #57606a; background: #fff; border: 1px solid #d0d7de; padding: 0.75rem 1rem; border-radius: 8px; }}
    .grid {{ display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); margin-top: 1.5rem; }}
    .card {{ background: #fff; border: 1px solid #d0d7de; border-radius: 10px; padding: 1rem; display: flex; flex-direction: column; gap: 0.5rem; }}
    .badge {{ align-self: flex-start; background: #bf0000; color: #fff; font-size: 0.75rem; font-weight: 700; padding: 0.2rem 0.5rem; border-radius: 999px; }}
    .card h2 {{ font-size: 1rem; margin: 0.25rem 0; line-height: 1.4; }}
    .meta {{ font-size: 0.85rem; color: #57606a; margin: 0; }}
    .price {{ font-size: 1.25rem; font-weight: 700; color: #bf0000; margin: 0.25rem 0; }}
    .cta {{ margin-top: auto; display: inline-block; text-align: center; background: #0969da; color: #fff; text-decoration: none; padding: 0.6rem 0.9rem; border-radius: 6px; font-weight: 600; }}
    .site-footer {{ margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #d0d7de; font-size: 0.8rem; color: #57606a; line-height: 1.6; }}
    .site-footer a {{ color: #0969da; text-decoration: none; }}
  </style>
</head>
<body>
  <main>
    <h1>厳選お得ガジェット速報</h1>
    <p class="notice">【PR・広告表記】本ページはアフィリエイトプログラムに参加しており、リンク経由の購入により紹介料を得る場合があります。<br>検索テーマ: {html.escape(keyword)} ／ 最終更新: {html.escape(updated_at)}</p>
    <section class="grid">
{cards_block}
    </section>
    <footer class="site-footer">
      <p>※掲載の価格・ポイント倍率・レビュー評価は取得時点の情報です。購入前に必ず楽天市場の販売ページで最新情報をご確認ください。</p>
      <p>商品データは楽天ウェブサービスを利用して取得しています。<a href="https://developers.rakuten.com/" target="_blank" rel="noopener noreferrer">Supported by Rakuten Developers</a></p>
    </footer>
  </main>
</body>
</html>
"""


def load_seen_codes(state_path: Path, is_mock: bool) -> set[str]:
    """Load seen item codes from JSON, seeding a duplicate test code in mock mode."""
    seen: set[str] = set()
    if state_path.exists():
        data = json.loads(state_path.read_text(encoding="utf-8"))
        if isinstance(data, list):
            seen.update(str(x) for x in data)
    if is_mock:
        seen.add("shop-seen:99999")
    return seen


def save_seen_codes(state_path: Path, seen_codes: set[str]) -> None:
    """Persist seen item codes to JSON."""
    state_path.parent.mkdir(parents=True, exist_ok=True)
    state_path.write_text(
        json.dumps(sorted(seen_codes), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="PJ-001 Rule-based Deal Watcher MVP")
    parser.add_argument("--keyword", default=None, help="Search keyword")
    parser.add_argument("--mock", action="store_true", help="Use offline mock items")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Do not update state/seen_items.json or send external SNS posts",
    )
    return parser.parse_args()


def main() -> int:
    load_dotenv(BASE_DIR / ".env")
    args = parse_args()
    keyword = args.keyword or os.environ.get("SEARCH_KEYWORD", "USB-C 充電器 GaN")

    state_path = BASE_DIR / "state" / "seen_items.json"
    output_dir = BASE_DIR / "output"
    output_dir.mkdir(parents=True, exist_ok=True)

    seen_codes = load_seen_codes(state_path, is_mock=args.mock)
    items = get_mock_items() if args.mock else fetch_rakuten_items(keyword)

    rules = FilterRules()
    deals = filter_deals(items, rules=rules, seen_codes=seen_codes)
    posts = [format_sns_post(item) for item in deals]

    posts_text = "\n\n---\n\n".join(posts)
    (output_dir / "posts.txt").write_text(posts_text, encoding="utf-8")

    now_str = datetime.now(JST).strftime("%Y-%m-%d %H:%M JST")
    html_doc = render_html(deals, keyword=keyword, updated_at=now_str)
    (output_dir / "index.html").write_text(html_doc, encoding="utf-8")

    if not args.dry_run and not args.mock:
        seen_codes.update(str(d["itemCode"]) for d in deals)
        save_seen_codes(state_path, seen_codes)

    print(f"[PJ-001] Mode={'MOCK' if args.mock else 'LIVE'} | Keyword='{keyword}'")
    print(f"[PJ-001] Fetched={len(items)} | Selected={len(deals)}")
    for idx, post in enumerate(posts, start=1):
        print(f"\n--- Post #{idx} ({len(post)} chars) ---\n{post}")
    print(f"\n[PJ-001] Generated: {output_dir / 'posts.txt'} & {output_dir / 'index.html'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
