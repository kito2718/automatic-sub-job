# 01_BACKLOG: [PJ-001] セール・値下げ監視 × 自動配信アフィリエイトBot

> `00_PROJECT_CHARTER.md` の実現に向けた調査・設計・実装・改善タスクの一覧です（優先順位順）。

## Ready / Next (次に取り組むタスク)
- [ ] PBI-008: [PO作業 / ブロッカー] Rakuten Developers へのアプリ登録・認証情報取得 (既存楽天IDで公開URL・許可ドメインを登録し `applicationId` / `accessKey` を取得)
- [ ] PBI-011: [PO作業 / ブロッカー] 楽天アフィリエイト管理画面での `affiliateId` 確認およびサイト情報登録 (GitHub Pages URL / 配信先SNSプロフィールURL) ※規約上必須
- [ ] PBI-012: [PO作業] 配信先SNS (Bluesky) 専用アカウント準備・アプリパスワード発行 (SNSテスト投稿を行う場合)
- [ ] PBI-009: [PO作業] Bitwarden への認証情報・パスワード登録・管理および `src/.env` 設定 (楽天APIキー・アカウント情報、配信先SNSアプリパスワード等)
- [ ] PBI-003: データ取得 → ルール判定 → 自動投稿までの最小プロトタイプ(MVP)実装 (`src/`) ※モック検証完了、残りは Bluesky実投稿実装・実API疎通・テスト公開 (PBI-008/009/011/012 待ちでブロック中)
- [ ] PBI-004: GitHub Actions 等を用いた定期自動実行・重複投稿防止の仕組み構築 (※自動化時に GitHub Secrets への認証情報登録が必要)

## Backlog (アイデア・今後の改善候補)
- [ ] PBI-005: 過去の価格履歴を保存し「実質最安値」判定を追加する
- [ ] PBI-006: クリック率・成約率に応じた配信ジャンル・時間帯の最適化
- [ ] PBI-007: 他ジャンル・他プラットフォーム（Webまとめサイト自動生成等）への横展開

## Done (完了済み)
- [x] PBI-001: 取得対象EC・アフィリエイトAPI(楽天、Amazon、Yahoo!等)と配信先SNS APIの規約・利用条件調査
- [x] PBI-002: 初期ターゲットジャンルと「お得判定ルール」の定義
- [x] PBI-010: [PO作業] PJ-001 用の公開URL (GitHub Pages) の準備 (`https://kito2718.github.io/today-sale-info/`)
