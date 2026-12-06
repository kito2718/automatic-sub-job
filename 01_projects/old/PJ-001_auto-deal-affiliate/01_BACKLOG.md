# 01_BACKLOG: [PJ-001] セール・値下げ監視 × 自動配信アフィリエイトBot

> `00_PROJECT_CHARTER.md` の実現に向けた調査・設計・実装・改善タスクの一覧です（優先順位順）。

## Ready / Next (次に取り組むタスク)
- [ ] PBI-013: [PO作業 / 最優先ブロッカー] Yahoo!デベロッパーネットワークでのアプリ登録・Client ID (`appid`) 発行 (`https://kito2718.github.io/today-sale-info/` 登録、審査なし)
- [ ] PBI-015: [PO作業 / Blocked] バリューコマース (ASP) 登録および Yahoo!ショッピング提携申請・`affiliate_id` 取得 (実商品ページ公開後に申請)
- [ ] PBI-016: [PO & Dev継続監視] 楽天ウェブサービス (`webservice.rakuten.co.jp`) の 503 復旧チェック (PO・Google Antigravity 双方で随時確認)
- [ ] PBI-009: [PO作業] Bitwarden への認証情報・パスワード登録・管理および `src/.env` 設定 (Yahoo! Client ID / バリューコマース ID / 楽天APIキー / Blueskyアプリパスワード等)
- [ ] PBI-012: [PO作業] 配信先SNS (Bluesky) 専用アカウント準備・アプリパスワード発行 (SNSテスト投稿を行う場合)
- [ ] PBI-003: データ取得 → ルール判定 → 自動投稿までの最小プロトタイプ(MVP)実装 (`src/`) ※モック検証完了、残りは Yahoo! API 実疎通・テスト公開・Bluesky実投稿連携 (PBI-013〜015 等待ち)
- [ ] PBI-008: [PO作業 / 保留(楽天503待ち)] Rakuten Developers へのアプリ登録・認証情報取得 (`applicationId` / `accessKey` 取得) ※503復旧次第再開
- [ ] PBI-011: [PO作業 / 保留(楽天503待ち)] 楽天アフィリエイトの `affiliateId` 確認 ※サイト情報登録 (`Today Sale Info` / 1位) は完了済み
- [ ] PBI-004: GitHub Actions 等を用いた定期自動実行・重複投稿防止の仕組み構築 (※自動化時に GitHub Secrets への認証情報登録が必要)

## Backlog (アイデア・今後の改善候補)
- [ ] PBI-017: [Sprint 001系アイデア保持] 楽天・Yahoo!以外の代替フロー候補①〜③ (①他EC/ASP APIルート / ②認証不要な公開セールAPI・RSS×Web自動公開 / ③GitHub Actions自動デプロイ＋Bluesky自動投稿基盤先行)
- [ ] PBI-005: 過去の価格履歴を保存し「実質最安値」判定を追加する
- [ ] PBI-006: クリック率・成約率に応じた配信ジャンル・時間帯の最適化
- [ ] PBI-007: 他ジャンル・他プラットフォーム（Webまとめサイト自動生成等）への横展開

## Done (完了済み)
- [x] PBI-001: 取得対象EC・アフィリエイトAPI(楽天、Amazon、Yahoo!等)と配信先SNS APIの規約・利用条件調査
- [x] PBI-002: 初期ターゲットジャンルと「お得判定ルール」の定義
- [x] PBI-010: [PO作業] PJ-001 用の公開URL (GitHub Pages) の準備 (`https://kito2718.github.io/today-sale-info/`)
- [x] PBI-014: [Dev作業] `src/deal_watcher.py` の Yahoo!ショッピング API (v3) 対応 (`--source yahoo` / `rakuten` 切替、`affiliate_type=vc` 対応、必須クレジット表記 `Web Services by Yahoo! JAPAN` 対応)
