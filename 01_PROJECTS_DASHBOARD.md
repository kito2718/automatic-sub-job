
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
> ステータス目安: `Proposed (承認待ち)` / `Discovery & Build (調査・実装)` / `Experimenting (仮説検証中)` / `Production (自律稼働中)` / `Paused (保留)` / `Archived (撤退・学び完了)`

| ID | プロジェクト名 | ステータス | 現在のスプリント / 焦点 | 自律Lv | 月間売上 | フォルダ |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| `PJ-001` | [セール・値下げ監視 × 自動配信アフィリエイトBot](01_projects/PJ-001_auto-deal-affiliate/00_PROJECT_CHARTER.md) | `Discovery & Build` | [sprint-001](01_projects/PJ-001_auto-deal-affiliate/sprint-001.md): 楽天503継続監視しつつYahoo! API(v3)先行へ切替 → Client ID発行 & API実装 | Lv1 (予定Lv4) | `0円` | [PJ-001](01_projects/PJ-001_auto-deal-affiliate/) |

---

## 3. ラボ全体サマリー

- **稼働中プロジェクト数**: `1`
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
