# Backlog: [PJ-006] 速報サイト / 価格監視サイト の開発 (Lv4自律運用 & PJ-004/005実証基盤)

> `00_PROJECT_CHARTER.md` の実現に向けた調査・開発・公開・フィードバックタスクの一覧です (スプリント分割後)。

## Ready / Next (次に取り組むタスク・スプリント計画)
- [ ] PBI-004 (**`Sprint 002` / 進行中**): **`Get the Gap` 収益化検討 → 実装 → 改修** (`Step 1: もしもかんたんリンク` → `Step 2: 暗号資産アフィ` → `Step 3: ブログ等集客＋高単価アフィ準備`)
- [ ] PBI-005 (**`Sprint 003` / 予定**): **`PJ-004` (0円LP制作) へのフィードバック完了** (実戦公開手順書仕上げ・`Get the Gap` 営業実績URL掲載・出品文反映)
- [ ] PBI-006 (**`Sprint 004` / 予定**): **`PJ-005` (0円販売サイト) へのフィードバック完了** (比較UI/法務表記知見・Stripe Payment Links販売導線テスト)
- [ ] PBI-006b (**`Sprint 005` / 予定 / `Sprint 002` 外**): **⑦ 汎用0円サイト基盤テンプレートの `BOOTH` 出品 (`Lv4` デジタル資産化) & `note/Zenn/Qiita` ブログ連携送客**

## Backlog (別PJ分離・今後の拡張候補)
- [ ] *(別PJ分離)*: **デジタル庁 jGrants 補助金速報サイト** → **`PJ-007` へ分離** (`01_PROJECTS_DASHBOARD.md` に未起票として記載)
- [ ] PBI-007: **`PJ-008` 候補 (保持)**: 共通コア (`src/core/priceSpreadEngine.js`) からの SNS自動投稿Bot (X/Bluesky)・通知Bot (Discord/Slack/LINE/メール) 展開 (`PJ-006` 完了後/並行検討)
- [ ] PBI-008: `[付箋R-04]` / `[付箋R-07]` に紐づく「個別サイト監視Bot受託」としてのココナラ展開検討

## Done (完了済み / `Sprint 001` 完了)
- [x] ~~PBI-001: 速報・価格監視系 7テーマの公式API・規約・拡張性調査と `sprint-001.md` への統合 (Sランク抽出)~~
- [x] ~~PBI-002: [PO確認・承認] 修正版 `PJ-006` 憲章・`sprint-001.md` の最終確認 (`Go` 承認完了: 2026-12-08)~~
- [x] ~~PBI-003a: [PO確認] `DESIGN.md` のレビュー・確定 (`Get the Gap` / 3銘柄同時表示 / フォーム設置 / ライト基本+OS自動ダーク)~~
- [x] ~~PBI-003: [案1 先行] `Get the Gap` MVP構築 & 4取引所実API疎通テスト・単体テスト完了 (`src/` 配下 / 6/6 PASS)~~
- [x] ~~PBI-003b: [PO公開作業] Cloudflare Pages へ `Get the Gap` (`src/public`) を公開 & Turnstile / Resend 通知メール受信まで完全開通 (`2026-12-09 完了`: `https://get-the-gap.pages.dev`)~~
