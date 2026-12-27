# Sprint 001: [PJ-007] Phase 1 基盤整備 (Step 1: 市場・規約調査&導線設計 / Step 2: 商材仕様・受注オペ整備)

- **期間**: 2026-12-26 〜 2026-12-27
- **ステータス**: 完了 (PO-1 案① / PO-2 案B / PO-3 Go 確定・2026-12-27 クローズ → [sprint-002.md](./sprint-002.md) へ移行)
- **Sprint Goal (このスプリントで達成する目的)**: 「3フェーズ8ステップ」の Phase 1 (`PBI-001`・`PBI-002`) を完了し、3チャネル出品キット作成 (`PBI-003` / Step 3) へ即着手できる状態を整える。

---

## 1. 仮説 (Hypothesis)
`PJ-004` で実証済みの LP AI高速制作 (`V-04`)・SEO/OGP自動生成 (`V-03`) を流用し、HTML納品単体 (`58,000円` / ココナラ `60,000円`) の市場規約調査と受注オペレーションを先に固めておくことで、手戻りなく3チャネル出品へ進め、`PJ-004` とのセット割相互導線を機能させられるはずだ。

---

## 2. Sprint Backlog (PO確認・決定チェックリスト & Devタスク)

### 🔴 PO確認・決定チェックリスト (確定済)
- [x] **PO-1 (仮プレビュー確認方式の確定)**: **案① 確定** (`2026-12-27`: PC・スマホ全画面スクショ画像＋確認用ZIP送付を標準、BOOTH等で希望時のみ `noindex` 付き一時 `*.pages.dev` URLを使用 → [LP_PRODUCTION_RUNBOOK.md](./LP_PRODUCTION_RUNBOOK.md) 反映済)
- [x] **PO-2 (ランサーズ3プラン構成 & 相互案内表現の確認)**: **案B 確定** (`2026-12-27`: `PJ-004` 完全分離・単体特化 / 3プラン差分詳細は `Sprint 002` の `PBI-002b` で確定 → [01_MARKET_AND_FUNNEL_DESIGN.md](./01_MARKET_AND_FUNNEL_DESIGN.md) 反映済)
- [x] **PO-3 (Phase 1 完了レビュー・Go判断)**: **Go 確定** (`2026-12-27`: `Sprint 002` 着手承認。ただし出品キット作成の前に LP制作方法の検討 `PBI-002b` を先行実施)

### Devタスク (`PBI-001`・`PBI-002`)
- [x] [調査 / `PBI-001`] ココナラ・ランサーズ パッケージ・BOOTH の「LP制作・HTML納品」競合相場・推奨カテゴリ・ランサーズ3プラン(ベーシック/スタンダード/プレミアム)設計・同一出品者サービス間導線規約の整理 *(2026-12-27 完了 → [01_MARKET_AND_FUNNEL_DESIGN.md](./01_MARKET_AND_FUNNEL_DESIGN.md))*
- [x] [設計 / `PBI-001`] `PJ-004` ⇔ `PJ-007` 相互導線マップ (出品文・見積相談・納品後・Zenn/note) の策定 *(2026-12-27 完了 → [01_MARKET_AND_FUNNEL_DESIGN.md](./01_MARKET_AND_FUNNEL_DESIGN.md))*
- [x] [整備 / `PBI-002`] `LP_PRODUCTION_RUNBOOK.md` (受注〜ヒアリング〜AI制作〜SEO/OGP生成〜プレビュー〜修正2回〜ZIP納品手順) および顧客ヒアリングシート・納品ZIP品質チェックリストの作成 *(2026-12-27 完了 → [LP_PRODUCTION_RUNBOOK.md](./LP_PRODUCTION_RUNBOOK.md) / [CLIENT_HEARING_SHEET.md](./CLIENT_HEARING_SHEET.md))*
- [x] [整備 / `PBI-002`] 既存デモ (`pj004-lp-trial.pages.dev`)・自動化スクリプト (`PJ-004/tools/generate_seo_assets.py`) の共用ルール整理と、必要に応じた追加業種サンプル検討 *(2026-12-27 完了 → [LP_PRODUCTION_RUNBOOK.md](./LP_PRODUCTION_RUNBOOK.md))*

---

## 3. 作業ログ・計測結果 (Progress & Measure)
### 進捗・調査メモ
- 2026-12-27 (クローズ): PO判断 (`PO-1` 案① / `PO-2` 案B / `PO-3` Go) を確定し、[LP_PRODUCTION_RUNBOOK.md](./LP_PRODUCTION_RUNBOOK.md)・[01_MARKET_AND_FUNNEL_DESIGN.md](./01_MARKET_AND_FUNNEL_DESIGN.md)・[01_BACKLOG.md](./01_BACKLOG.md)・ダッシュボードへ反映。出品キット作成前に LP制作方法・品質基準を検討する `PBI-002b` を先頭にした [sprint-002.md](./sprint-002.md) へ移行。
- 2026-12-27: Devタスク4件完了。①3チャネル競合相場・カテゴリ・規約調査 (ランサーズ3プラン案A/B比較、BOOTHの完成済みデジタル資料パック構成対策、同一PF内 `PJ-004` 相互導線マップ・`README_DELIVERY.md` のPF版/直販版分離ルール) を [01_MARKET_AND_FUNNEL_DESIGN.md](./01_MARKET_AND_FUNNEL_DESIGN.md) に整理。②受注〜納品手順書・20項目品質チェックリスト・`PJ-004` 資産共用ルールを [LP_PRODUCTION_RUNBOOK.md](./LP_PRODUCTION_RUNBOOK.md) に整備 (`generate_seo_assets.py` にデモ店舗文言・色・拡張子なし `sitemap.xml` がハードコードされている落とし穴を特定し、ローカルコピー＆差し替え必須ルールを明記)。③全チャネル共通 [CLIENT_HEARING_SHEET.md](./CLIENT_HEARING_SHEET.md) を作成。PO確認 (`PO-1`〜`PO-3`) 待ち。
- 2026-12-26: `PJ-007` 憲章 ([00_PROJECT_CHARTER.md](./00_PROJECT_CHARTER.md))・バックログ ([01_BACKLOG.md](./01_BACKLOG.md))・`Sprint 001` を起票。`PJ-004` 確定価格 (`58,000円` / ココナラ `60,000円`) と「3フェーズ8ステップ」の型を継承。

### 実験・計測結果
- **現在のAI依存度**: 制作・オペ整備はAI活用、窓口・最終確認はPO (`Lv1` / 将来 `Lv4` テンプレ販売化予定)

| 指標 | 目標 | 実績 | 備考 |
| :--- | :---: | :---: | :--- |
| コスト (時間 / 円) | Phase 1 完了 / 0円 | - | `PJ-004` 資産流用 |
| 反応 (相談 / PV) | Phase 2 以降で計測 | - | `PBI-007` で本格計測 |
| 収益 (円) | Phase 2 以降で計測 | 0円 | 単体 `58,000円` / ココナラ `60,000円` |

---

## 4. 学びとふりかえり (Review, Learn & KPT)
- **判定**: `Continue` (Phase 1 基盤整備完了 → [sprint-002.md](./sprint-002.md) へ移行)
- **できたこと / 得られた学び**:
  - 3チャネル (ココナラ / ランサーズ / BOOTH) の価格・規約制約・`PJ-004` との相互導線・`README_DELIVERY.md` のPF版/直販版分離ルールを出品前に固めることができた。
  - `PJ-004/tools/generate_seo_assets.py` のハードコード (デモ店舗文言・色・拡張子なし `sitemap.xml`) や、`functions/` 非同梱ルールを実コード確認で事前に潰せた。
- **ルールベース化・`Lv4` 資産化への課題**:
  - 現状のデモ生成方式 (Pillow図形カード中心) は単体 `58,000〜60,000円` 商材のビジュアル品質としては改善余地があり、`Sprint 002` (`PBI-002b`) で制作方法・画像調達・自動フルページスクショ検証を固める必要がある。
- **Keep / Problem / Try**:
  - Keep: `PJ-004` 資産をそのまま信用せず実コードを確認してから共用ルール化する姿勢。
  - Problem: ランサーズ案Bにおける単体LPの3プラン差分が未確定。
  - Try: `Sprint 002` 先頭で LP制作方法・品質基準を確立し、同時にランサーズ案Bの3プラン構成を確定して3チャネル出品 (`PBI-003`) へ進む。
