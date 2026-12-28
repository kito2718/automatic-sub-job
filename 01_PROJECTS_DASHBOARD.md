
# 01_PROJECTS_DASHBOARD

> **このファイルを見れば、並行稼働中の全プロジェクトのステータス・現在地・収益・次のアクションが一目で分かります。**

---

## 1. North Star & Milestone (目標と現在地)

- **North Star (最終ビジョン)**: 人間も生成AIも手を動かさず、ルールベースプログラムが自律稼働して収益を生む状態
- **Initial Milestone (初期目標)**: 月商 **30,000円** (Google AI Ultra 20x プラン相当の回収)
- **現在の月間収益**: `0円` / 30,000円 (達成率: `0%`) -> [収支台帳](02_operations/revenue-tracker.md)

---

## 2. プロジェクト一覧 (並行稼働管理)

> WIP制限は設けず並行稼働を前提としています。各プロジェクトのステータスはここで一元管理します。
> 採番目安: `PJ-001〜699` = 短期・収益化検証プロジェクト / `PJ-700番台` = 中期育成プロジェクト (情報発信・メディア等) / `PJ-800番台` = 長期育成プロジェクト (動画・映像制作・大型資産等)
> ステータス目安: `Proposed (承認待ち)` / `Discovery & Build (調査・実装)` / `Experimenting (公開済・仮説検証中)` / `Production (自律稼働中)` / `Paused (保留)` / `Archived (撤退・学び完了)`

| ID | プロジェクト名 | ステータス | 現在のスプリント / 焦点 | 自律Lv | 月間売上 | フォルダ |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| `PJ-008` | [Get the Gap (暗号資産リアルタイム価格差モニター)](01_projects/PJ-008_get-the-gap/00_PROJECT_CHARTER.md) | `Experimenting (公開済・仮説検証中)` | [sprint-002](01_projects/PJ-008_get-the-gap/sprint-002.md): アクセストレード承認済(2026-12-28) → 暗号資産取引所・ネット銀行プログラム提携申請＆guide.html/STEP1〜4/テーブル接続 (`PBI-002`) | Lv4 (本番稼働中) | `0円` | [PJ-008](01_projects/PJ-008_get-the-gap/) |
| `PJ-006` | [速報サイト / 価格監視サイト の開発 (親R&D)](01_projects/PJ-006_api-price-news-site/00_PROJECT_CHARTER.md) | `Paused (保留)` | `Get the Gap` 本体を [`PJ-008`](01_projects/PJ-008_get-the-gap/) へ独立分離済(2026-12-26 / 親R&D・フィードバック知見保管) | Lv1 | `0円` | [PJ-006](01_projects/PJ-006_api-price-news-site/) |
| `PJ-007` | [LPサイト制作プラン (HTMLデータ納品・PJ-004連携)](01_projects/PJ-007_lp-creation-service/00_PROJECT_CHARTER.md) | `Discovery & Build (調査・実装)` | [sprint-001](01_projects/PJ-007_lp-creation-service/sprint-001.md) 完了 → **[sprint-002](01_projects/PJ-007_lp-creation-service/sprint-002.md)**: LP制作方法・品質基準の検討 (`PBI-002b`) → 3チャネル出品キット作成・公開 (`PBI-003`) *(単体 58,000円 / ココナラ 60,000円)* | Lv1 (将来Lv4) | `0円` | [PJ-007](01_projects/PJ-007_lp-creation-service/) |
| `PJ-004` | [ランニングコスト0円LPサイト制作サービス (`higash ai`)](01_projects/PJ-004_zero-cost-lp-service/00_PROJECT_CHARTER.md) | `Experimenting (公開済・仮説検証中)` | 3チャネル公開済(ココナラ / BOOTH / ランサーズ)＋Zenn/note公開済 → 残: SNS販促(`PBI-010`) / 自社サイト(`PBI-011`) / SEO(`PBI-012`) | Lv1 (将来Lv4) | `0円` | [PJ-004](01_projects/PJ-004_zero-cost-lp-service/) |
| `PJ-005` | [ランニングコスト0円 販売サイト作れます。 (ココナラ出品検証)](01_projects/PJ-005_zero-cost-shop-service/00_PROJECT_CHARTER.md) | `Discovery & Build (調査・実装)` | [sprint-001](01_projects/PJ-005_zero-cost-shop-service/sprint-001.md): Stripe Payment Links PoC・特商法/手数料シミュレーター作成完了 → テスト決済通電 & 2ルート比較検証待ち (`PBI-002`) | Lv1 (将来Lv4) | `0円` | [PJ-005](01_projects/PJ-005_zero-cost-shop-service/) |
| `PJ-701` | [中期育成: 情報発信メディア (「2都物語」制作メイキング)](01_projects/PJ-701_2to-making-media/00_PROJECT_CHARTER.md) | `Paused (保留)` | [sprint-001](01_projects/PJ-701_2to-making-media/sprint-001.md): `PBI-007`・`PBI-002`完了(文体・構成リバースエンジニアリング＋note #1標準語/佐賀弁・Zenn #1ドラフト完) → **保留中**: 「2都物語」本編の進捗待ち＆10記事ほど書き溜めてから公開(`PBI-003`)方針 | Lv1 | `0円` | [PJ-701](01_projects/PJ-701_2to-making-media/) |
| `PJ-010` | [文章の構造解析＆文章再現生成エンジン(日本語コア・佐賀弁育成・バリエーション拡張)](01_projects/PJ-010_text-structure-style-engine/00_PROJECT_CHARTER.md) | `Discovery & Build (調査・実装)` | [sprint-001](01_projects/PJ-010_text-structure-style-engine/sprint-001.md): `Style 03`([STYLE_03_INSIGHT_PRACTICE.md](01_projects/PJ-010_text-structure-style-engine/STYLE_03_INSIGHT_PRACTICE.md) v1.0)完成＋PO Zenn 267本低Like原因診断完了 → 次: `Style 02`採否判断＆`Style 03`実戦検証(`PBI-003`) | 予定Lv2〜3 | `0円` | [PJ-010](01_projects/PJ-010_text-structure-style-engine/) |
| `PJ-011` | [文章構造解析＆再現生成のSNS投稿展開(短文・スレッド)](01_projects/PJ-011_sns-style-generation/00_PROJECT_CHARTER.md) | `Discovery & Build (調査・実装)` | [sprint-001](01_projects/PJ-011_sns-style-generation/sprint-001.md): `PBI-001`完了(X 1媒体集中)・[短文解析設計 v1.0](01_projects/PJ-011_sns-style-generation/03_ANALYSIS_METHOD.md)確定(定期見直し付) → PO作業待ち(`PO-1` 新規Xアカウント開設 / `PO-2` 面白い短文 `good` 追加収集) | 予定Lv2〜3 | `0円` | [PJ-011](01_projects/PJ-011_sns-style-generation/) |
| `PJ-012` | [海外(英語)向け文章構造解析＆再現生成](01_projects/PJ-012_english-style-generation/00_PROJECT_CHARTER.md) | `Discovery & Build (調査・実装)` | [sprint-001](01_projects/PJ-012_english-style-generation/sprint-001.md): `PBI-001`〜`PBI-003` v2.0完了([05_REVIEW_OPUS.md](01_projects/PJ-012_english-style-generation/05_REVIEW_OPUS.md)反映・78記事2層分離＆26本全文精読・[EN_ARTICLE_PATTERNS.md](01_projects/PJ-012_english-style-generation/EN_ARTICLE_PATTERNS.md)/[EN_WRITING_STYLE.md](01_projects/PJ-012_english-style-generation/EN_WRITING_STYLE.md) v2.0改訂) → 次: `PBI-004` PO向け検閲プロトコル＆チェッカー整備 | 予定Lv2〜3 | `0円` | [PJ-012](01_projects/PJ-012_english-style-generation/) |
| ~~`PJ-001`~~ | ~~[セール・値下げ監視 × 自動配信アフィリエイトBot](01_projects/old/PJ-001_auto-deal-affiliate/00_PROJECT_CHARTER.md)~~ | `Archived (撤退・学び完了)` | ~~[sprint-001](01_projects/old/PJ-001_auto-deal-affiliate/sprint-001.md)~~ 撤退・学び完了 ~~(2026-12-06):~~ ~~[楽天503](https://webservice.rakuten.co.jp/)~~・~~[Yahoo!アカウント制約(TEL縛り)](https://login.yahoo.co.jp/config/login?.src=www&.done=https://www.yahoo.co.jp/)~~ ~~＆収益見込み低のためクローズ (API規約知見・運用基盤を回収)~~ | ~~Lv1 (終了)~~ | ~~`0円`~~ | ~~[PJ-001](01_projects/old/PJ-001_auto-deal-affiliate/)~~ |
| ~~`PJ-002`~~ | ~~[完全ローカルWebツール群 × 自動化パック販売 (LocalBox Tools)](01_projects/old/PJ-002_local-web-tools/00_PROJECT_CHARTER.md)~~ | `Archived (失敗終了・学び完了)` | ~~[sprint-001](01_projects/old/PJ-002_local-web-tools/sprint-001.md) 完了~~ 失敗終了 ~~(2026-12-06 棚卸終了): Web版＋BOOTH公開＆導線開通済み・維持費0円静置 (市場調査不足の学びを PJ-003 へ継承)~~ | ~~Lv4 (終了・静置)~~ | ~~`0円`~~ | ~~[PJ-002](01_projects/old/PJ-002_local-web-tools/)~~ |
| `PJ-003` | [初収益プロダクト検証 (Gemini主導)](01_projects/PJ-003_demand-first-fast-revenue/00_PROJECT_CHARTER.md) | `Experimenting (公開済・仮説検証中)` | [sprint-001](01_projects/PJ-003_demand-first-fast-revenue/sprint-001.md): ココナラ2枠公開完了 ([出品①GAS](https://coconala.com/services/4561268) / [出品②MT4・5](https://coconala.com/services/4561325)) → 反応・初受注計測中 (`PBI-005`) | Lv1 (予定Lv4) | `0円` | [PJ-003](01_projects/PJ-003_demand-first-fast-revenue/) |

---

## 3. ラボ全体サマリー

- **稼働中プロジェクト数 (`Discovery & Build` / `Experimenting`)**: `8`
- **保留中 (`Paused`)**: `2` *(`PJ-006`: `Get the Gap` を `PJ-008` へ独立済 / `PJ-701`: 本編進捗＆10記事書き溜め待ち)*
- **承認待ち (`Proposed`)**: `0` *(※ `jGrants` 補助金速報は採番を外し `_ideation/ideas.md` ネタ帳へ戻し)*
- **自律稼働中 (`Production`)**: `0`
- **撤退・学び完了 (`Archived`)**: `2`

---

## 4. クイックリンク

- [プロジェクト説明書 & ワークフロー](README.md)
- [ガバナンス (文化・共通ルール)](00_GOVERNANCE.md)
- [アイデアのネタ帳 (プロセス外・随時追加)](_ideation/ideas.md)
- [新規プロジェクト用テンプレート](_templates/)
- [収支・自律レベルトラッカー](02_operations/revenue-tracker.md)
- [外部サービス・認証情報マップ (Bitwarden対応表)](02_operations/accounts-inventory.md)
- [管理対象一覧 (公開URL・BOOTH・保守チェック)](02_operations/managed-assets.md)
- [横断 受注・運用 RunBook Hub (PJ-007 / PJ-004 / PJ-005 / 汎用)](02_operations/order-hub/README.md)
