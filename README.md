# automatic-sub-job

※この名称はちょっと英語オンチのネーミングらしい。ぼく日本人だからちょうどいい。

目的: 自律で収益回収するシステムへの挑戦。
Google Antigravityを最大限に活用し、**プロジェクト憲章の策定 → スプリントによる調査・実装 → 仮説検証(Experiment) → 本番自律稼働** を回しながら、最終的に **「生成AIのランニングコストすら不要な、ルールベースプログラムによる自律収益」** を目指す自律収益実験ラボです。

- **North Star (最終ビジョン)**: AIが「仕組み(ルールベースプログラム)」を作り、人間も生成AIもほぼ動かさずにプログラムが自律稼働して収益を生む状態
- **Initial Milestone (初期目標)**: 月商 30,000円 (Google AI Ultra 20x プラン相当の回収)
- **基本文化**: 失敗許容・無駄あり・挑戦しないのなし
- **運用体制**: プロジェクト憲章起点 × スクラムバン(Scrumban) × 仮説・実験ドリブン(Experiment-Driven) ※WIP制限なし・並行稼働前提

> **全プロジェクトの最新状況を一目で確認したい場合は [01_PROJECTS_DASHBOARD.md](01_PROJECTS_DASHBOARD.md) を開いてください。**

---

## 全体ワークフロー

```mermaid
flowchart LR
    subgraph Pool ["プロセス外 (常時・浮いたタスク)"]
        I["_ideation/ideas.md<br/>アイデアのネタ帳<br/>(いつでも都度追加)"]
    end

    I -.->|"つまむ・組み合わせる"| C["1. 起案 (Proposed)<br/>ID採番 & 00_PROJECT_CHARTER.md"]

    subgraph Process ["メインプロセス (Scrumban × Experiment-Driven / WIP制限なし)"]
        C --> A{"2. オーナー承認"}
        A -->|見送り| X["Archived"]
        A -->|Go| B["01_BACKLOG.md<br/>タスク整理・優先順位付け"]
        B --> S["3. sprint-xxx.md<br/>調査・実装(src/)・仮説検証・学び"]
        S -->|Pivot / Improve| B
        S -->|Archived| X
        S -->|Scale| P["Production<br/>ルールベース自律稼働"]
        P --> O["02_operations/<br/>収益回収・監視"]
    end
```

---

## フォルダ構成

| フォルダ / ファイル | 役割 |
| :--- | :--- |
| `00_GOVERNANCE.md` | ラボ全体の文化（失敗許容・挑戦重視）と共通運用ルール |
| `01_PROJECTS_DASHBOARD.md` | 並行稼働する全プロジェクトのステータス・進捗・収益の統合ビュー |
| `README.md` | 全体像、ワークフロー、命名規則、用語集 |
| `01_projects/` | 起案した個別プロジェクト群 (`PJ-001_xxx/` 形式で格納) |
| `02_operations/` | 全プロジェクト横断の収支台帳・自律レベル管理 |
| `_ideation/` | **【プロセス外】** アイデアのネタ帳 (`ideas.md` に集約) |
| `_templates/` | 新規プロジェクト立ち上げ時にコピーして使うテンプレート群 |

### 個別プロジェクト (`01_projects/PJ-XXX_xxx/`) の構成例
フォルダは `src/` のみを置き、憲章・バックログ・スプリント（調査・実装・仮説検証を統合）を直下に並べる簡素な構成です。

```text
01_projects/PJ-001_example/
├── 00_PROJECT_CHARTER.md # プロジェクト憲章 (迷った時の道標 / ステータスは書かない)
├── 01_BACKLOG.md         # プロジェクト全体のタスク一覧
├── sprint-001.md         # スプリント計画・調査・実装・仮説検証・学び
└── src/                  # 実装コード・本番スクリプト群
```

---

## ファイル命名規則

- **全大文字 (`UPPER_SNAKE_CASE`)**: `README.md`, `00_GOVERNANCE.md`, `01_PROJECTS_DASHBOARD.md`, `00_PROJECT_CHARTER.md`, `01_BACKLOG.md` のように、**ルート直下やプロジェクト直下に置く恒久的な基準・管理ファイル**に使用します。
- **ケバブケース (`kebab-case`, 全小文字+ハイフン)**: `sprint-001.md`, `revenue-tracker.md` のように、**イテレーションごとに増えるファイルや一般ドキュメント**に使用します。
- **スネークケース (`snake_case`, 全小文字+アンダースコア)**: `src/` 内の Python スクリプトや、番号プレフィックス付きのディレクトリ名（`01_projects/` 等）に使用します。

---

## アジャイル開発用語クイックリファレンス

- **Ideation (アイデア出し)**: メインプロセス外の常時ストック活動。実現性を気にせず付箋としてネタを溜め、必要な時につまんで組み合わせる。
- **Project Charter (プロジェクト憲章)**: プロジェクト起案時に作る道標。「なぜやるか」「誰に何を届けるか」「どう自律化するか」「迷った時の判断基準」を明記する (`00_PROJECT_CHARTER.md`)。
- **Product Backlog (プロダクトバックログ)**: 憲章を実現するための調査・実装・改善タスクを並べたプロジェクト全体の貯蔵庫 (`01_BACKLOG.md`)。
- **PBI (Product Backlog Item / プロダクトバックログアイテム)**: プロダクトバックログ (`01_BACKLOG.md`) の中に並んでいる個々のタスク・要件1件1件のこと (`PBI-001` のように連番で管理)。
- **Sprint (スプリント)**: 調査・設計・実装・仮説検証・振り返りをまとめて進める作業サイクル (`sprint-xxx.md`)。
- **MVP (Minimum Viable Product / 実用最小限の製品)**: 価値検証ができる最小限の試作品。まず小さく作って動かし、結果から学ぶために作る。
- **Retrospective (レトロスペクティブ / ふりかえり)**: スプリントの終わりに「Keep(続けること) / Problem(課題) / Try(次に試すこと)」と学びを整理する活動。
