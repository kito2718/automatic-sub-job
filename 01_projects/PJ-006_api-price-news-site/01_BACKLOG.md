# Backlog: [PJ-006] 速報サイト / 価格監視サイト の開発 (Lv4自律運用 & PJ-004/005実証基盤)

> `00_PROJECT_CHARTER.md` の実現に向けた調査・開発・公開・フィードバックタスクの一覧です (優先順位順)。

## Ready / Next (次に取り組むタスク)
- [ ] PBI-004: **`PJ-004` / `PJ-005` への技術知見・実績フィードバック反映 & リリース後の収益モデル再検討** (アフィリエイト / 自社送客 / `PJ-005` 課金 等)
- [ ] PBI-005: **[案2 第2弾] デジタル庁 jGrants 補助金速報検索サイト MVP構築 & Cloudflare Pages 公開**

## Backlog (アイデア・今後の改善候補)
- [ ] PBI-006: 公開後のアクセス計測・UI改善 (`Lv4` 自律運用評価)
- [ ] PBI-007: **`PJ-007` 候補 (保持)**: 共通コアからの SNS自動投稿Bot (X/Bluesky) ・通知Bot (Discord/Slack/LINE/メール) 展開 (`PJ-006` 集中中は着手しない)
- [ ] PBI-008: `[付箋R-04]` / `[付箋R-07]` に紐づく「個別サイト監視Bot受託」としてのココナラ展開検討

## Done (完了済み)
- [x] PBI-001: **速報・価格監視系 7テーマの公式API・規約・拡張性調査と `sprint-001.md` への統合** (Sランク2案抽出)
- [x] PBI-002: **[PO確認・承認]** 修正版 `PJ-006` 憲章・`sprint-001.md` の最終確認 (`Go` 承認完了: 2026-12-08)
- [x] PBI-003a: **[PO確認] `DESIGN.md` のレビュー・確定** (`Get the Gap` / 3銘柄同時表示 / フォーム設置 / ライト基本+OS自動ダーク)
- [x] PBI-003: **[案1 先行] `Get the Gap` MVP構築 & 4取引所実API疎通テスト・単体テスト完了** (`src/` 配下 / 6/6 PASS)
- [x] PBI-003b: **[PO公開作業] Cloudflare Pages へ `Get the Gap` (`src/public`) を公開 & Turnstile / Resend 通知メール受信まで完全開通** (`2026-12-09 完了`: `https://get-the-gap.pages.dev`)
