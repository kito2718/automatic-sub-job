# Backlog: [PJ-010] 文章の構造解析＆文章再現生成エンジン(日本語コア・佐賀弁育成・バリエーション拡張)

> `00_PROJECT_CHARTER.md` の実現に向けた調査・設計・実装・改善タスクの一覧です(優先順位順)。

## Ready / Next(次に取り組むタスク)
- [ ] PBI-003: `Style 02`(PO式Zenn 267本)の低Like原因診断結果を踏まえた `WRITING_STYLE.md` 採否判断 ＆ `Style 03`([STYLE_03_INSIGHT_PRACTICE.md](STYLE_03_INSIGHT_PRACTICE.md))の実戦検証 / `Style 04` 着手判断([VARIATION_ROADMAP.md](core/VARIATION_ROADMAP.md) / [sprint-001.md](sprint-001.md))

## Backlog(アイデア・今後の改善候補)
- [ ] PBI-005: 実験ノウハウの記事化(`[付箋S-02]` Zenn技術記事)およびテンプレート/解析支援サービスの市場・需要検証
- [ ] PBI-006: `PJ-011`(SNS展開)・`PJ-012`(英語展開)へ共通フレームワークを連携する仕様統一

## Done(完了済み)
- [x] PBI-001: `PJ-701`(`PBI-007`)の解析手順・定量分析手法・`ARTICLE_PATTERNS.md`・`WRITING_STYLE.md`(Section 10 v1.0統合)を`PJ-010`共通コア資産として整理・移植 → [ARTICLE_GENERATOR.md](ARTICLE_GENERATOR.md) / [ARTICLE_PATTERNS.md](ARTICLE_PATTERNS.md) / [WRITING_STYLE.md](WRITING_STYLE.md) / [ANALYSIS_METHODOLOGY.md](core/ANALYSIS_METHODOLOGY.md)
- [x] PBI-002: PO専用「博多＋佐賀マイルド弁」育成プロトコルの設計(赤入れ差分・日常メモ・会話ログからの増分学習ルール＆`がばい`適量の検証) → [PO_VOICE_PROTOCOL.md](core/PO_VOICE_PROTOCOL.md)

## Dropped / On Hold(見送り)
- [x] PBI-004: 定量解析・ドラフト自動検閲スクリプト(`src/`)の実装 → **見送り・削除(2026-12-13)**: PO判断により、生成後テキストの機械チェックはとがった文章を枝刈りして平凡化する恐れがあるため、いったん不要とし削除した。
