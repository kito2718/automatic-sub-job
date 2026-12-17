# Backlog: [PJ-012] 海外(英語)向け文章構造解析＆再現生成(英語圏エッセイ・技術発信)

> `00_PROJECT_CHARTER.md` の実現に向けた調査・設計・実装・改善タスクの一覧です(優先順位順)。

## Ready / Next(次に取り組むタスク)
- [ ] PBI-004: 日本語話者PO向けの英文品質・面白さ検閲プロトコル(文化的背景・ニュアンス解説・AI臭フレーズ検知・DEV.to規約チェック)の整備

## Backlog(アイデア・今後の改善候補)
- [ ] PBI-005: テスト記事1本の英語再現生成・POレビューおよびMedium/DEV.to等での反応検証
- [ ] PBI-006: `PJ-701`や`PJ-010`の記事ネタを英語圏読者向けに再構成する連携ワークフロー構築

## Done(完了済み)
- [x] PBI-001: ターゲット英語媒体・ジャンルと参考英語コーパスの選定方針策定(2026-12-17完了: 投稿先=Medium/DEV.to/Substackと全文無料コーパス源=HN/Substack無料/DEV.toの分離、および客観指標＋文化的背景重視への方針確定)
- [x] PBI-002: 英語記事(面白さ vs 人間・平凡 vs ボット)の定量分析スクリプト作成＆客観指標＋文化的背景ベースの対照リバースエンジニアリング(2026-12-17 v2.0完了: [05_REVIEW_OPUS.md](05_REVIEW_OPUS.md)反映・78記事2層分離・16＋10本全文精読・[04_PBI002_CONTRASTIVE_ANALYSIS_REPORT.md](04_PBI002_CONTRASTIVE_ANALYSIS_REPORT.md) v2.0作成)
- [x] PBI-003: 英語向け構成パターン集＆PO英語ボイスプロファイルの作成(2026-12-17 v2.0完了: [EN_ARTICLE_PATTERNS.md](EN_ARTICLE_PATTERNS.md) / [EN_WRITING_STYLE.md](EN_WRITING_STYLE.md) v2.0改訂・現代AI癖上限＆安定性検証プロトコル追加)
