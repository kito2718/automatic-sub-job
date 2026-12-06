# PJ-001 MVP (`deal_watcher.py`)

Yahoo!ショッピング API (v3) および楽天ウェブサービス新API (`openapi.rakuten.co.jp`) から商品データを取得し、ルールベースで厳選したお得商品の SNS投稿テキスト (`output/posts.txt`) と静的HTMLページ (`output/index.html`) を自動生成する最小プロトタイプです。
外部ライブラリ不要（Python 3 標準ライブラリのみ）で動作します。

---

## 1. セットアップ（本番API接続時）

### A. Yahoo!ショッピング API (v3) 先行ルート (`--source yahoo`, デフォルト)
1. [Yahoo!デベロッパーネットワーク](https://developer.yahoo.co.jp/) でアプリを登録し、Client ID (`appid`) を取得します（審査なし・即時発行）。
2. (収益化連携時) バリューコマースで Yahoo!ショッピングと提携後、`affiliate_id` を確認します。
3. `.env.example` をコピーして `src/.env` を作成し、`YAHOO_CLIENT_ID`（および必要に応じて `YAHOO_VC_AFFILIATE_ID`）を設定します。

### B. 楽天ウェブサービス新API (`--source rakuten`)
1. [Rakuten Developers](https://webservice.rakuten.co.jp/) でアプリを登録し、以下の認証情報を取得します。
   - `applicationId`（新UUID形式）
   - `accessKey`（必須）
   - `affiliateId`（楽天アフィリエイトID）
   - ※ アプリ設定画面で、利用予定の許可ドメイン（`Referer`）または接続元IPアドレスの登録が必要です。
2. `src/.env` に `RAKUTEN_APPLICATION_ID` / `RAKUTEN_ACCESS_KEY` / `RAKUTEN_AFFILIATE_ID` / `RAKUTEN_REFERER` を設定します。

---

## 2. 実行方法

### オフライン・モック動作確認（APIキー不要）
```bash
python deal_watcher.py --source yahoo --mock --dry-run
python deal_watcher.py --source rakuten --mock --dry-run
```

### 本番API取得（投稿テキスト・HTML生成のみ、履歴保存あり）
```bash
python deal_watcher.py --source yahoo --keyword "USB-C 充電器 GaN"
python deal_watcher.py --source yahoo --keyword "USB-C 充電器 GaN" --output-html output/today-sale.html
python deal_watcher.py --source rakuten --keyword "USB-C 充電器 GaN"
```
