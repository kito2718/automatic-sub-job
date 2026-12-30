# Sprint 002: [PJ-007] LP制作方法・品質基準の確立 (`PBI-002b`) → 3チャネル出品キット作成・公開 (`PBI-003`)

- **期間**: 2026-12-27 〜 2027-01-05
- **ステータス**: 3チャネル出品キット (`PBI-003`) ＋ Zenn/note 告知記事・相互リンク文案 (`PBI-004`) 作成済 *(PO公開待ち: `PO-3`・`PO-4`)*
- **Sprint Goal (このスプリントで達成する目的)**: 単体 `58,000円` (ココナラ `60,000円`) の商材として胸を張って納品できる **LP制作方法・ビジュアル品質基準・自動検証/スクショパイプライン (`PBI-002b`)** とランサーズ案Bの3プラン設計を確定したうえで、3チャネル出品キット作成・公開 (`PBI-003` / Step 3) へ進む。

---

## 1. 仮説 (Hypothesis)
「12デザインスタイル × 100配色パレット × 3層画像調達 (支給 / SVG＋汎用SEO生成 / 文字なしAI画像) × 自動フルページスクショ&品質検証」の制作パイプラインを確立することで、制作スピード (AI活用) を維持しながら `58,000〜60,000円` 単体商材に相応しい見た目品質と再現性を両立でき、自信を持って3チャネル出品 (`PBI-003`) へ進めるはずだ。

---

## 2. Sprint Backlog (PO確認・決定チェックリスト & Devタスク)

### 🔴 PO確認・決定チェックリスト (あなたのアクション)
- [x] **PO-1 (LP制作方法5論点の方針決定)**: **確定済** (`2026-12-27`: 12デザインスタイル×100配色 / 3層画像調達 / Google Fonts・ライト固定 / CVにつなげるための7構成整理・見出しリライト標準 / 自動フルページスクショ品質確認 / ランサーズ案B-2変形 → [DESIGN.md](./DESIGN.md)・[COLOR_PALETTES_100.md](./COLOR_PALETTES_100.md)・[RunBook.md](./RunBook.md) へ反映済)
- [x] **PO-1b (ランサーズ プレミアム最終金額確認 & 実装着手Go)**: **`138,000円` (税込) 確定** (`2026-12-27`: スタンダード `118,000円` ＋ 日英2言語 `+20,000円`)
- [ ] **PO-2 (新制作パイプライン試作レビュー)**: [demo/bilingual-lp/](./demo/bilingual-lp/) の試作結果・自動スクショ (`qa_output/preview_*.png`)・[catalog.html](./design-system/catalog.html) を確認する
- [x] **PO-3 (3チャネル出品キット最終レビュー・公開)**: **3チャネル全公開完了** (`2026-12-30`: ココナラ https://coconala.com/services/4626542 / ランサーズ https://www.lancers.jp/menu/detail/1366760 / BOOTH https://kito2718.booth.pm/items/9570008)
- [x] **PO-4 (Zenn / note 記事公開 & 記事URL差し替え)**: **公開・相互リンク反映完了** (`2026-12-30`: Zenn https://zenn.dev/rg687076/articles/b0f687eddae969 / note https://note.com/kito2718/n/n0f702cd54052)

### Devタスク (`PBI-002b`・`PBI-003`)
- [x] [提案 / `PBI-002b`] LP制作方法の検討たたき台作成・確定仕様整理 ([DESIGN.md](./DESIGN.md) / [COLOR_PALETTES_100.md](./COLOR_PALETTES_100.md) へ統合済・旧メモ削除済) *(2026-12-27 完了)*
- [x] [実装 / `PBI-002b-1`] 12デザインスタイル定義 ([tastes.json](./design-system/tastes.json) + [tastes.css](./design-system/tastes.css) + [base.css](./design-system/base.css)) & 100配色パレット ([palettes.json](./design-system/palettes.json) / WCAG AA `100/100 PASS` 最小 `5.24:1`) & カタログ ([catalog.html](./design-system/catalog.html)) の作成 *(2026-12-27 完了)*
- [x] [実装 / `PBI-002b-2`] 汎用版 [tools/generate_seo_assets.py](./tools/generate_seo_assets.py) の構築 (案件設定JSON/CLI引数対応・支給写真WebP最適化・OGP/ファビコン/`sitemap.xml` [`.html`有無切替・`hreflang`]/`robots.txt`) *(2026-12-27 完了)*
- [x] [実装 / `PBI-002b-3`] 1コマンド自動フルページスクショ & 品質検証スクリプト ([tools/verify_and_capture_lp.py](./tools/verify_and_capture_lp.py): PC `1440px` / タブレット `768px` / スマホ `390px` 撮影＋品質自動チェック) の構築 *(2026-12-27 完了)*
- [x] [試作 / `PBI-002b-4`] 新制作パイプラインでの日英2言語デモLP試作 ([demo/bilingual-lp/](./demo/bilingual-lp/) / 和モダン系 `T10` × 生成り×抹茶 `P071` / 自動QA **`39/39 PASS`** / 単体テスト **`6/6 OK`** / 目視確認済) と [RunBook.md](./RunBook.md) 最終反映 *(2026-12-27 完了)*
- [ ] [運用・都度生成 / `PBI-002c-1`] **1ファイル完結 `配色見本index.html`** (`配色見本HTML.zip` 含む / 全チャネル共通) — 受注毎に顧客属性に合わせてオーダーメイド生成する方針 *(初回サンプル作成は任意)*
- [x] [実装 / `PBI-002c-2`] **配色確認用サイト** (公開済: https://higash-lp-palette.pages.dev / ソース: [palette-previewer/public/](./palette-previewer/public/) / `HTML一式.zip` を完全ブラウザ内処理で読み込み100配色・12スタイルを着せ替え確認 / **BOOTH・自社サイト向けのみ、ココナラ・ランサーズは対象外** / ビルド不要・外部CDNなし・Cloudflare Pages 0円公開・ライブE2E検証済) *(2026-12-28 公開完了)*
- [x] [公開 / `PBI-003`] 3チャネル出品キット作成・公開完了 ([listing_kit/](./listing_kit/): ココナラ https://coconala.com/services/4626542 / ランサーズ https://www.lancers.jp/menu/detail/1366760 / BOOTH https://kito2718.booth.pm/items/9570008 / サムネ画像3種・自動DL `はじめに.pdf`・`PJ-004` 出品文&記事への相互導線URL全反映済) *(2026-12-30 公開完了)*
- [x] [公開 / `PBI-004`] Zenn/note 告知記事公開・相互リンク反映完了 (Zenn https://zenn.dev/rg687076/articles/b0f687eddae969 / note https://note.com/kito2718/n/n0f702cd54052 / `PJ-004` 既存記事・出品キットへ全URL反映済) *(2026-12-30 公開完了)*

---

## 3. 作業ログ・計測結果 (Progress & Measure)
### 進捗・調査メモ
- 2026-12-30 (`PBI-004` / `PO-4` Zenn・note 公開完了・全相互リンク反映): Zenn (https://zenn.dev/rg687076/articles/b0f687eddae969)・note (https://note.com/kito2718/n/n0f702cd54052) を公開。`PJ-007`・`PJ-004` の記事・出品キット全ファイルの URL プレースホルダーを実URLへ差し替え完了 (残数 0件)。
- 2026-12-30 (`PBI-003` / `PO-3` 3チャネル全公開完了・全URL一括反映): ココナラ (https://coconala.com/services/4626542)・ランサーズ (https://www.lancers.jp/menu/detail/1366760)・BOOTH (https://kito2718.booth.pm/items/9570008) の3チャネル全公開を完了。文字数調整 (CRLF換算)・3チャネル共通ブロック統一・ココナラ「トークルーム回答例」・ランサーズ「注文時のお願い」「営業自動メッセージ」を追加し、`PJ-007` Zenn/note記事および `PJ-004` 既存出品キット・記事の相互リンク枠へ全3URLを反映済。残りは `PO-4` (Zenn → note 公開＆記事URL差し替え)。
- 2026-12-29 (`PBI-011` 前倒し実装完了・本番再公開・記事刷新): [layouts.json](./design-system/layouts.json)・[layouts.css](./design-system/layouts.css) で6レイアウト配置 (`L01` スタンダード〜`L06` ダイナミック・ポップ / ジグザグ段差配置含む) を実装し、配色確認用サイト (`https://higash-lp-palette.pages.dev`) へ「5. レイアウト配置 (6種)」を追加・本番再公開済。Zenn/note 記事へ3軸説明・赤枠3点ガイド画像・配置比較画像・他社HTML制限の3点明記・`※OGP画像とは` 説明を反映済。
- 2026-12-29 (`PBI-004` Zenn/note 記事・アイキャッチ・相互リンク文案作成完了): [article_zenn/lp-production-pipeline.md](./article_zenn/lp-production-pipeline.md)・`1200x630px` PNG アイキャッチ ([eyecatch.png](./article_zenn/images/eyecatch.png))・[article_note/lp-creation-essay.md](./article_note/lp-creation-essay.md) を作成し、`PJ-004` の既存 Zenn/note 記事へ `58,000円` メニュー・`PJ-007` 導線枠・配色確認用サイト URL を追記。POによる3チャネル出品 (`PO-3`) と記事公開 (`PO-4`) 待ち。
- 2026-12-28 (`PBI-002c-2` Cloudflare Pages `*.pages.dev` 切替公開・実URL反映): 配色確認用サイト (`100配色＋12スタイル切替`) を Workers (`*.workers.dev`) から削除し、従来の Cloudflare Pages (`--force`) へ切替公開: https://higash-lp-palette.pages.dev (月額0円 / 今後の更新は `npx.cmd wrangler pages deploy public --project-name=higash-lp-palette --branch=main`)。Playwright ライブ検証で `STATUS: 200`・デモLP読込・`P001` 切替・`T01` スタイル切替・コンソールエラー0件を確認。BOOTH出品文・`はじめに.pdf`・ヒアリングシート (PF差替注記維持)・運用手順書へ実URLを反映済み (ココナラ/ランサーズ公開文には非記載)。あわせて `RunBook.md` に `<案件名>` 決定タイミング (Step 2受領直後・Step 3着手時に作業者決定) を追記。
- 2026-12-27 (`PBI-003` 3チャネル出品キット作成完了): [listing_kit/](./listing_kit/) にココナラ (`60,000円`)・ランサーズ 3プラン (`58,000円` / `118,000円` / `138,000円`)・BOOTH (`58,000円` + 自動DL `はじめに.pdf` A4 2P) の出品文一式、Trust Navy 配色のサムネイル3種 (`1220x1016`×2 / `1200x1200`×1)、PDF/サムネ生成スクリプトを作成。あわせて `PJ-004/listing_kit/` の3チャネル出品文へ `PJ-007` 相互導線を追記。文字数上限・外部URL禁止規約・サムネ寸法・PDFリンクの自動テスト (`test_listing_kit.py`) を追加し、POレビュー＆公開待ち (`PO-3`)。
- 2026-12-27 (`PBI-002c-2` 配色確認用サイト実装・検証完了 / `PBI-002c-1` 方針更新): BOOTH・自社サイト向けの静的・完全ブラウザ内処理Webアプリ [palette-previewer/public/](./palette-previewer/public/) を構築 (`build_previewer_assets.py` で `catalog_data.js` と `demo_sample.zip` を生成)。純JS ZIP解凍 (`DecompressionStream("deflate-raw")` / Stored対応)、`HTML/CSS/画像` Blob URL書換、100配色リアルタイム切替、12スタイル切替、ページ切替 (`en/index.html` 等)、PC/タブレット/スマホ幅切替、汎用HTML強制適用トグル、希望内容コピー機能を実装。Playwright E2E (`tools/tests/test_palette_previewer.py`) と全テスト **`7/7 OK`**、目視スクショ確認で発見した未選択チップの空枠ドットも解消済み。あわせて `PBI-002c-1` (`配色見本index.html`) は「受注毎に顧客属性に合わせてオーダーメイド生成 (初回サンプルは任意)」の方針へ更新。
- 2026-12-27 (矛盾解消・計画確定): PO指摘を受け全7ファイルの整合性を修正。①サーバー環境ヒアリングを廃止し、全サーバーで動作する `.html` 付き・相対パス統一へ変更、②1ファイル完結 `配色見本index.html` (`配色見本HTML.zip`) と BOOTH/自社サイト向け配色確認用サイト (ココナラ/ランサーズは対象外) を `PBI-002c-1`・`PBI-002c-2` として計画に正式組込、③フリー素材選定の古い記述を削除、④誤字修正 & 「CVにつなげるための7構成」統一、⑤不要な一般略語解説を削除、⑥憲章へランサーズ3プランを併記。POの実装着手Go待ち。
- 2026-12-27 (構成再整理・重複削除): PO承認により `design-system/`・`tools/`・`demo/` は仮置き維持。旧メモ2ファイル (`01_MARKET_AND_FUNNEL_DESIGN.md` / `02_LP_PRODUCTION_METHOD_PROPOSAL.md`) の削除を受け、[DESIGN.md](./DESIGN.md)・[COLOR_PALETTES_100.md](./COLOR_PALETTES_100.md) を新規作成し、[RunBook.md](./RunBook.md) をシーケンス図・1stコンタクト見本添付・全略語フルスペル解説・定番7ブロック説明付きへ更新。PO発案の「配色確認用サイト (`HTML一式.zip` 着せ替え)」を `PBI-002c` として [01_BACKLOG.md](./01_BACKLOG.md) へ登録。
- 2026-12-27 (運用マニュアル一本化): PO指摘 (「実装着手はまだ」「情報が散らばっていて分かりにくい」) を受け、確定仕様と受注〜制作〜納品の6ステップ運用フローを [RunBook.md](./RunBook.md) 1冊へ再構成・一本化。先行作成した試作 (`design-system/`・`tools/`・`demo/`) は仮置き扱いとし、PO確認後に扱いを確定する。
- 2026-12-27 (基盤実装・試作完了): POよりランサーズ プレミアム `138,000円` (税込) 確定。`PBI-002b-1`〜`4` を実装・検証完了。自動QA初回で検知した `tablet_768` ヘッダーはみ出し (`scrollWidth=876`) を `@media (max-width: 960px)` 切替へ修正し、目視確認で検知した `styles.css` 結合順バグ (パレット `:root` が `base.css` に上書き) と `scroll-behavior: smooth` によるスクショ途中撮影を解消。再実行で **`39/39 PASS`**・単体テスト **`6/6 OK`**・WCAG AA **`100/100 PASS` (最小 `5.24:1`)**。
- 2026-12-27 (方針確定): POと LP制作方法5論点を確定 (12デザインスタイル×100配色パレット、3層画像調達、Google Fonts・ライト固定、定番7ブロック構成整理・見出しリライト標準、1コマンド自動フルページスクショ品質確認、ランサーズ案B-2変形: `58,000円` / `118,000円` / 日英2言語 `138,000円`[仮])。[RunBook.md](./RunBook.md)・[DESIGN.md](./DESIGN.md) へ統合し、`PBI-002b-1`〜`4` に分解 *(旧メモ2ファイルは後続整理で削除済)*。
- 2026-12-27: [sprint-001.md](./sprint-001.md) クローズ (`PO-1` 案① / `PO-2` 案B / `PO-3` Go) に伴い起票。LP制作方法の5論点たたき台を作成 *(後に [DESIGN.md](./DESIGN.md) へ統合・旧メモ削除済)*。POとの方針協議待ち。

### 実験・計測結果
- **現在のAI依存度**: 制作パイプライン設計・実装・検証はAI活用、方針決定・最終検収はPO (`Lv1` / 将来 `Lv4` テンプレ販売化予定)

| 指標 | 目標 | 実績 | 備考 |
| :--- | :---: | :---: | :--- |
| コスト (時間 / 円) | 制作基盤確立 / 0円 | - | 既存環境・無料ツール活用 |
| 反応 (相談 / PV) | 公開後計測 | - | `PBI-007` で本格計測 |
| 収益 (円) | 公開後計測 | 0円 | 単体 `58,000円` / ココナラ `60,000円` |

---

## 4. 学びとふりかえり (Review, Learn & KPT)
- **判定**: *(スプリント完了時に記入: `Continue` / `Scale` / `Pivot` / `Archive`)*
- **できたこと / 得られた学び**:
  - 
- **ルールベース化・`Lv4` 資産化への課題**:
  - 
- **Keep / Problem / Try**:
  - Keep: 
  - Problem: 
  - Try: 
