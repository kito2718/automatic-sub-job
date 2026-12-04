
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
> 採番目安: `PJ-001〜699` = 短期〜中期の検証・収益化プロジェクト / `PJ-700番台` = 中長期の資産育成・メディア/制作プロジェクト
> ステータス目安: `Proposed (承認待ち)` / `Discovery & Build (調査・実装)` / `Experimenting (仮説検証中)` / `Production (自律稼働中)` / `Paused (保留)` / `Archived (撤退・学び完了)`

| ID | プロジェクト名 | ステータス | 現在のスプリント / 焦点 | 自律Lv | 月間売上 | フォルダ |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| `PJ-001` | [セール・値下げ監視 × 自動配信アフィリエイトBot](01_projects/PJ-001_auto-deal-affiliate/00_PROJECT_CHARTER.md) | `Discovery & Build` | [sprint-001](01_projects/PJ-001_auto-deal-affiliate/sprint-001.md): 一時停止・楽天503/Yahoo!確認継続中 (別ルート案①〜③はアイデア保持) | Lv1 (予定Lv4) | `0円` | [PJ-001](01_projects/PJ-001_auto-deal-affiliate/) |
| `PJ-002` | [収益化特化・短期自律プロジェクト (3案選定中)](01_projects/PJ-002_proposed/00_PROJECT_CHARTER.md) | `Proposed` | 収益化計画3案からPO選定待ち (Webツール / 自動化テンプレ販売 / pSEO) | 未定 (予定Lv4) | `0円` | [PJ-002](01_projects/PJ-002_proposed/) |
| `PJ-701` | [中長期・資産育成プロジェクト (候補選定中)](01_projects/PJ-701_proposed/00_PROJECT_CHARTER.md) | `Proposed` | 中長期(700番台)候補選定中 (情報発信メディア / 自動動画 / 3DCG映像 / 制作発信) | 未定 | `0円` | [PJ-701](01_projects/PJ-701_proposed/) |

---

## 3. ラボ全体サマリー

- **稼働中プロジェクト数 (`Discovery & Build` / `Experimenting`)**: `1`
- **承認待ち (`Proposed`)**: `2`
- **自律稼働中 (`Production`)**: `0`
- **撤退・学び完了 (`Archived`)**: `0`

---

## 4. クイックリンク

- [プロジェクト説明書 & ワークフロー](README.md)
- [ガバナンス (文化・共通ルール)](00_GOVERNANCE.md)
- [アイデアのネタ帳 (プロセス外・随時追加)](_ideation/ideas.md)
- [新規プロジェクト用テンプレート](_templates/)
- [収支・自律レベルトラッカー](02_operations/revenue-tracker.md)
- [外部サービス・認証情報マップ (Bitwarden対応表)](02_operations/accounts-inventory.md)
