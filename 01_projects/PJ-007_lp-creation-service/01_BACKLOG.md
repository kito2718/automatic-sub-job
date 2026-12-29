# Backlog: [PJ-007] LPサイト制作プラン (HTMLデータ納品・PJ-004連携)

> `00_PROJECT_CHARTER.md` の実現に向けたタスク一覧です。`PJ-004` `PBI-013` の「商材ローンチ完全セット (3フェーズ8ステップ)」をそのまま適用しています (優先順位順)。

## Phase 1: 設計・整備 (基盤づくり) *(Sprint 002 継続 / Ready / Next)*
- [ ] PBI-002b: **[Step 2 拡張 / Sprint 002 優先] LP制作方法・品質基準・制作パイプラインの確立** — `58,000〜60,000円` 単体商品として通用する12デザインスタイル×100配色・3層画像調達・Google Fonts・CVにつなげるための7構成・自動スクショ品質確認の確定 *(仕様正本 → [RunBook.md](./RunBook.md) / [DESIGN.md](./DESIGN.md) / [COLOR_PALETTES_100.md](./COLOR_PALETTES_100.md) / [sprint-002.md](./sprint-002.md))*
- [ ] PBI-002c-1: **[Step 2 拡張 / 受注毎オーダーメイド] 1ファイル完結 `配色見本index.html`** — Step 1 送付用の1ファイル完結 `配色見本index.html` (`配色見本HTML.zip` 含む / 全チャネル共通)。基本は受注毎に顧客属性に合わせてオーダーメイド生成する方針 *(初回サンプル作成は任意)* *(仕様 → [DESIGN.md](./DESIGN.md) / [RunBook.md](./RunBook.md))*

## Phase 2: 公開・集客 (認知と流入づくり) *(Next)*
- [ ] PBI-003: **[Step 3] チャネル公開 (3チャネル出品キット作成・公開)** — **出品キット作成済・PO公開待ち** ([01_COCONALA_LISTING.md](./listing_kit/01_COCONALA_LISTING.md) `60,000円` / [02_LANCERS_PACKAGE.md](./listing_kit/02_LANCERS_PACKAGE.md) 3プラン `58,000円`・`118,000円`・`138,000円` / [03_BOOTH_LISTING.md](./listing_kit/03_BOOTH_LISTING.md) `58,000円` + 自動DL [はじめに.pdf](./listing_kit/booth_download/はじめに.pdf) / サムネ3種 / `PJ-004` 出品文への相互導線追記済)
- [ ] PBI-004: **[Step 4] ブログ連携 (Zenn / note)** — **原稿・アイキャッチ・`PJ-004` 相互リンク文案作成済・PO公開待ち** ([Zenn記事](./article_zenn/lp-production-pipeline.md) / [アイキャッチ](./article_zenn/images/eyecatch.png) / [note記事](./article_note/lp-creation-essay.md) / `PJ-004` 既存 Zenn・note 記事へのメニュー表・相互リンク枠追記済)
- [ ] PBI-005: **[Step 5] SNS販促 (X / Facebook 等)** — `PJ-004` / `PJ-007` の比較図解・ターゲット別告知投稿の展開
- [ ] PBI-006: **[Step 6] SEO対策 & 自社サイト連携** — 検索キーワード設計、自社サイト (`PJ-004 PBI-011` と共用) への直販窓口 (`58,000円`) 統合、Google Search Console 登録とリライト

## Phase 3: 計測・改善 (実績化とループ) *(Backlog)*
- [ ] PBI-007: **[Step 7] 効果測定 / 流入計測** — 3チャネルの閲覧数・お気に入り・見積相談数・受注数および `PJ-007 → PJ-004` アップセル転換率の計測・記録
- [ ] PBI-008: **[Step 8] レビュー回収・実績化・改善ループ** — 納品後レビュー回収・ポートフォリオ拡充・価格/訴求/導線見直し、および「3フェーズ8ステップ」型の実践フィードバックを `PJ-004 PBI-013` へ還元

## Backlog (将来拡張・Lv4自律化候補)
- [ ] PBI-009: 業種別LPスターターテンプレートの BOOTH `Lv4` デジタル商品販売化検討
- [ ] PBI-010: 拡張オプション検討 (構成・コピーライティング支援 / 多言語対応 / 特急納品 / 追加ページ)

## Done (完了済み)
- [x] PBI-011: **デザインスタイル別の大胆なレイアウト差別化 (`L01`〜`L06` / 6レイアウト配置)** *(2026-12-29 前倒し完了: [layouts.json](./design-system/layouts.json)・[layouts.css](./design-system/layouts.css) でジグザグ段差・ベントー非対称・斜めポップ帯等6種を実装し、配色確認用サイト https://higash-lp-palette.pages.dev へ反映＆再公開、Zenn/note記事・比較図解も更新済)*
- [x] PBI-002c-2: **[Step 2 拡張 / Sprint 002] 配色確認用サイト (`palette-previewer/public/`)** *(2026-12-28 公開済: https://higash-lp-palette.pages.dev / `HTML一式.zip` を完全ブラウザ内処理で読み込み100配色・12スタイルを着せ替え確認 / **BOOTH・自社サイト向けのみ、ココナラ・ランサーズは対象外** / ビルド不要・外部CDNなし・Cloudflare 0円公開・Playwright E2Eライブ検証済)*
- [x] PBI-002: **[Step 2] 商材開発 & 受注オペ整備** *(2026-12-27 完了: [RunBook.md](./RunBook.md) / [CLIENT_HEARING_SHEET.md](./CLIENT_HEARING_SHEET.md) / `PO-1` 案①確定)*
- [x] PBI-001: **[Step 1] 市場・規約調査 & 導線設計** *(2026-12-27 完了: [RunBook.md](./RunBook.md) へ統合済・旧メモファイルは重複解消のため削除 / `PO-2` 案B確定)*
- [x] 起案・憲章・バックログ・初回スプリント立ち上げ (2026-12-26)
