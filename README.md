# automatic-sub-job
※この名称はちょっと英語オンチのネーミングらしい。ぼく日本人だからちょうどいい。

目的: 自律で収益改修するシステムへの挑戦
Google Antigravityを最大限に活用し、**調査(Spike) → 設計・実装(Build) → 公開・回収(Release & Monetize)** を回しながら、最終的に **「生成AIのランニングコストすら不要な、ルールベースプログラムによる自律収益」** を目指す自律収益実験プロジェクトです。
Scrumban × Experiment-Drivenの形式で進めます。


- **North Star(最終ビジョン)**: AIが「仕組み(ルールベースプログラム)」を作り、人間も生成AIもほぼ動かさずにプログラムが自律稼働して収益を生む状態
- **Initial Milestone(初期目標)**: 月商 30,000円(Google AI Ultra 20x プラン相当の回収)
- **運用体制**: スクラムバン(Scrumban) × 仮説・実験ドリブン(Experiment-Driven)

> **全体の最新状況を一目で確認したい場合は [PROJECT_DASHBOARD.md](PROJECT_DASHBOARD.md) を開いてください。**

---

## 全体ワークフロー (Scrumban × Experiment-Driven)

```mermaid
flowchart LR
    I[01_ideation<br/>ブレスト・付箋出し] --> A[02_product-backlog<br/>アイデア・PBI]
    A --> B[03_spikes<br/>調査・フィージビリティ検証]
    B -->|Go| C[04_sprints<br/>設計・実装 / WIP制限]
    B -->|No-Go| X[Archive / Kill]
    C --> D[05_experiments<br/>公開・仮説検証]
    D -->|Pivot / Improve| A
    D -->|Scale| E[06_products<br/>ルールベース自律稼働]
    E --> F[07_operations<br/>収益回収・監視]
```

---

## フォルダ構成

| フォルダ / ファイル | 役割 | アジャイル/スクラムバンでの位置づけ |
| :--- | :--- | :--- |
| `PROJECT_DASHBOARD.md` | 全フォルダ統合ダッシュボード | 進捗・WIP・収益の統合ビュー |
| `00_governance/` | 運用ルール、DoR/DoD、WIP制限 | Working Agreements / チーム憲章 |
| `01_ideation/` | ブレスト・付箋出し・グルーピング | Ideation / Upstream Discovery (上流工程) |
| `02_product-backlog/` | 副業アイデア、PBI、カンバンボード | Product Backlog & Kanban Board |
| `03_spikes/` | 技術調査・市場調査・実現性検証 | Spike (タイムボックス付き調査タスク) |
| `04_sprints/` | 実装サイクルの計画・振り返り | Sprint / Iteration (Planning, Review, Retro) |
| `05_experiments/` | MVP公開後の数値計測と仮説検証 | Build-Measure-Learn (仮説検証ログ) |
| `06_products/` | 検証を通過した本番プログラム群 | Increment / Production Assets |
| `07_operations/` | 収益管理、定期実行、障害対応手順 | Operations / Revenue Ledger |

---

## アジャイル開発用語クイックリファレンス (学習用)

- **Ideation / Discovery (アイデア出し・発散と収束)**: バックログに入れる前のスタート地点。ブレストで付箋を大量に出し(発散)、親和図法などでグルーピング・評価して(収束)、価値がありそうなものだけをPBIに昇格させる。
- **Product Backlog (プロダクトバックログ)**: やりたい副業アイデアや機能改善を優先順位付きで並べたリスト。アイテム1つを **PBI (Product Backlog Item)** と呼ぶ。
- **Spike (スパイク)**: 不確実性を減らすための「調査・実験専用のタイムボックス(期限付き)活動」。コードを書く前に「本当に儲かるか？」「APIや規約上できるか？」を数時間〜数日で調べる。
- **Sprint (スプリント)**: 1〜2週間などの固定期間で成果物(Increment)を作るサイクル。スクラムバンでは「スプリントの規律(振り返り等)」と「カンバンのフロー制御」を併用する。
- **WIP Limit (Work In Progress 制限 / 仕掛品制限)**: **WIP** は **Work In Progress** (または Work In Process)の略で、トヨタ生産方式などの製造業に由来する「着手したが、まだ完成していない途中状態のモノ(仕掛品)」を意味する。開発においては「同時に進行中にしてよいタスク数の上限」を指し、副業で一番危険な「あれもこれも手を付けて全部中途半端になる」を防ぐために設ける。
- **DoR (Definition of Ready / 着手可能の定義)**: バックログから開発に着手してよい条件(例: 市場調査Spikeが完了し、収益導線が明確であること)。
- **DoD (Definition of Done / 完了の定義)**: タスクが完了したとみなす条件(例: 自動テスト通過、デプロイ完了、監視設定済み)。
- **MVP (Minimum Viable Product / 実用最小限の製品)**: 価値検証ができる「最小限の機能だけを備えた試作品」。最初から完璧なもの(例: いきなり瀬戸内海を走る本格潜水艇や多機能アプリ)を作ろうとすると時間や予算が尽きるため、まず最小単位(例: 1機能だけのアプリ、卓上サイズの実験機)を素早く作って動かし、結果から学ぶために作る。
- **Retrospective (レトロスペクティブ / ふりかえり)**: スプリントや実験の終わりに「Keep(続けること) / Problem(課題) / Try(次に試すこと)」を整理する活動。
