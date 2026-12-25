# Backlog: [PJ-004] ランニングコスト0円LPサイト制作サービス (3チャネル出品検証: ココナラ / ランサーズ / BOOTH)

> `00_PROJECT_CHARTER.md` の実現に向けた調査・設計・PoC検証・出品タスクの一覧です (優先順位順)。

## Ready / Next (次に取り組むタスク)
- [ ] **Zenn技術記事・noteエッセー記事の本公開** (3チャネルURL反映済 → Web下書きへ同期して公開 / Zenn: https://zenn.dev/rg687076/articles/8f5eae87955745)

## Backlog (アイデア・将来拡張・個別見積枠)
- [ ] PBI-006: PoC テンプレートのバリエーション拡充 (店舗向け / コンサル向け / デジタル商品紹介向け) と BOOTH `Lv4` 既製品テンプレ販売化検討
- [ ] PBI-008: **[保留・個別見積対応 `V-06`〜`V-10`]** 必要になったタイミング・相談発生時に検証する拡張項目 (アクセス解析 / 既存サイトからの0円お引っ越し移行 / 英語ページ対応 / お急ぎ特急納品 / Cloudflare Email Routing)

## Done (完了済み)
- [x] PBI-004: **3チャネル出品キット公開 (ココナラ / ランサーズ / BOOTH 全公開済)** *(2026-12-25 完了: ココナラ https://coconala.com/services/4615547 / BOOTH https://kito2718.booth.pm/items/9513779 / ランサーズ https://www.lancers.jp/menu/detail/1365553 / `higash ai` ブランド統一・[listing_kit/](./listing_kit/))*
- [x] PBI-003b: **[出品前最小検証] `V-03` 内部SEO/OGP/ファビコン・`V-04` LP AI生成タイムトライアル・Resend無料枠招待/解除** *(2026-12-21 完了: `https://pj004-lp-trial.pages.dev` / `tools/generate_seo_assets.py` 作成 / `V-05` 独自ドメイン実機確認のみ初回独自ドメイン案件・ドメイン取得時に実施予定・RunbookへMX衝突回避メモ追記済)*
- [x] PBI-007: **[再設計 / Sprint 003] プラン単純化 (本体 `68,000円` + Option `+30,000円` 計 `98,000円`)・3チャネル選定 (ココナラ / ランサーズ パッケージ / BOOTH、CW/MENTA不採用)・初回やり取り簡略化 (Cloudflare・Resend メンバー招待 (Googleログイン可) / 独自ドメイン管理会社のみ仮PW預かり・納品後PW変更)・関連ドキュメント反映** *(2026-12-21 完了: [sprint-003.md](./sprint-003.md))*
- [x] PBI-003: **競合相場・チャネル比較調査と価格確定** *(2026-12-21 完了: ココナラ / ランサーズ / BOOTH / クラウドワークス / MENTA 比較完了・`68,000円` / `98,000円` 単価優先モデル確定)*
- [x] PBI-005: **GAS + スプレッドシート連携型 (サンクス自動返信) の実環境検証** *(2026-12-15 `V-02` 4点通電実証済 → Sprint 003 で通常メニュー外の「裏対応 (相談時のみ)」として保管)*
- [x] PBI-002: **[PO実環境検証] Cloudflare完結型 (Pages + Pages Functions + Turnstile + Resend) の代理公開・通知通電・招待解除テスト** *(2026-12-13 完了: `PO-1`〜`PO-6` 全通電・招待解除/再招待テスト完了)*
- [x] PBI-001: **静的LPテンプレート + Turnstile + GASフォーム & Pages Functions/Resend両対応 PoC + 単体テスト + 手順書の構築** (`poc/` 配下)
