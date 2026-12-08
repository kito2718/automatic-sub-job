# Get the Gap (PJ-006 案1) デプロイ & PJ-004/005 フィードバック手順書

この手順書では、`src/` 配下の **Get the Gap (暗号資産取引所リアルタイム価格差モニター)** を Cloudflare Pages へ公開し、同時に `PJ-004` の実環境動作確認 (お問い合わせフォーム＋Turnstile＋Resend＋メンバー代理公開) まで完了させる手順をまとめています。

---

## 1. ディレクトリ構成の注意 (重要)

Cloudflare Pages Functions は **`public` の親フォルダ (ここでは `src/`) にある `functions/` を参照**します。
そのため、コマンド実行は必ず **`src/` フォルダをカレント** にして実行します。

```text
01_projects/PJ-006_api-price-news-site/src/
├── core/priceSpreadEngine.js      ← 純粋コア (PJ-007 Botでも再利用)
├── functions/api/prices.js        ← GET /api/prices
├── functions/api/contact.js       ← POST /api/contact (PJ-004検証兼用)
├── public/                        ← 静的サイト公開フォルダ
└── tests/test_price_engine.mjs    ← Node単体テスト
```

---

## 2. 事前チェック (ローカル自動テスト)

```powershell
node --test "01_projects/PJ-006_api-price-news-site/src/tests/test_price_engine.mjs"
```

---

## 3. Cloudflare Pages へのデプロイ手順 (`wrangler` CLI)

1. ターミナルで `src/` フォルダに移動します:
   ```powershell
   cd "01_projects/PJ-006_api-price-news-site/src"
   ```
2. Cloudflare へログインします (初回のみ / **開発者役 `higash2026@gmail.com` のブラウザが開きます**):
   ```powershell
   npx wrangler login
   ```
3. まずは初回デプロイして公開URL (`https://get-the-gap.pages.dev` 等) を発行します:
   ```powershell
   npx wrangler pages deploy public --project-name=get-the-gap
   ```
   *(※ 複数アカウントに所属している場合、どちらのアカウントにデプロイするか選択肢が出たら、お客さん役または本番運用したいアカウントを選びます)*

---

## 4. Turnstile & お問い合わせ通知 (Resend) の接続 (`PJ-004` 検証兼用)

1. Cloudflare ダッシュボードの **Turnstile** → **Add widget** で公開ホスト名 (`get-the-gap.pages.dev`) を登録し、`Site Key` と `Secret Key` を発行します。
2. `src/public/index.html` の `REPLACE_WITH_TURNSTILE_SITE_KEY` を実際の `Site Key` に差し替えます。
3. [Resend](https://resend.com/) で無料アカウントを作成し、APIキー (`re_...`) を発行します。
4. Cloudflare Pages の `get-the-gap` プロジェクト → **Settings** → **Environment variables** (Production) に以下を登録します:
   - `RESEND_API_KEY` (Secret): Resend APIキー
   - `NOTIFY_EMAIL`: **Resend に登録したメールアドレス**
   - `TURNSTILE_SECRET_KEY` (Secret): Turnstile Secret Key
5. もう一度デプロイして環境変数を反映します:
   ```powershell
   npx wrangler pages deploy public --project-name=get-the-gap
   ```
6. 公開URL (`https://get-the-gap.pages.dev`) を開き、以下を確認します:
   - [ ] BTC / ETH / XRP の4取引所価格差がすべてリアルタイム表示される
   - [ ] PC/スマホの OSダークモード切替、およびヘッダーの手動テーマ切替が効く
   - [ ] 画面下部のお問い合わせフォーム送信で Resend 経由の通知メールが届く
