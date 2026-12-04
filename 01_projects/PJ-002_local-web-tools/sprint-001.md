# Sprint 001: [PJ-002] 完全ローカルWebツール群 × 自動化パック販売 (LocalBox Tools)

- **期間**: 2026-12-04 〜 2026-12-11 (1週間目安)
- **Sprint Goal (このスプリントで達成する目的)**: 外部 API キー不要・維持費 0 円で即日公開可能な完全ローカル Web ツール群 MVP v0.1 (`src/`) を構築・検証し、公開と有料パック出品へ進める状態を作る。

---

## 1. 仮説 (Hypothesis)
「外部サーバー送信なしの完全ローカル処理 Web ツール群 (画像変換・インボイス手取り計算・日本語ユーティリティ) を無料公開し、同系統の大量一括処理スクリプトパックへ導線を張れば、アカウント審査待ちなしで早期の公開・検証と初収益テストができるはずだ」

---

## 2. Sprint Backlog (調査・実装タスク)

### 🔴 PO作業チェックリスト (あなたのアクション)
- [ ] **PO-1**: GitHub で公開リポジトリを作成し、Web版 (`src/index.html`, `styles.css`, `app.js`, `logic.js`) を GitHub Pages で公開 (`PBI-003`)
- [ ] **PO-2**: BOOTH または note で出品設定を行い、`src/batch_pack/` (配布4ファイル) を ZIP 化して `SALES_PAGE_DRAFT.md` をもとに販売公開 (`PBI-004出品`)
- [ ] **PO-3**: 確定した GitHub Pages URL と販売ページ URL を Antigravity へ共有 (`PBI-005`)

### Dev作業・全体タスク
- [x] [決定] 権限委譲に基づき「案1 + 案2 統合型 (LocalBox Tools)」を採用し、MVP スコープ3ツールを確定 (`PBI-001`)
- [x] [設計・実装] `src/` にビルド不要・外部依存ゼロの静的 Web アプリ (画像一括変換 / インボイス・源泉徴収計算 / テキスト・和暦変換) と純粋ロジック (`logic.js`) を実装 (`PBI-002`)
- [x] [テスト] `src/test_logic.js` (`node --test`) および `node --check` による自動検証を完了 (`PBI-002`)
- [x] [実装・テスト] `src/batch_pack/` に大量画像一括処理スクリプトパック (`localbox_batch_image.py`, `run_windows.bat`, `README_USER.md`, `SALES_PAGE_DRAFT.md`, `test_batch_image.py`) を作成・テスト完了 (`PBI-004試作`)
- [ ] [接続 / Blocked] 確定した販売ページ URL を Web 版 (`src/index.html`) へ反映 (`PO-1` / `PO-2` 完了後)

---

## 3. 作業ログ・計測結果 (Progress & Measure)
### 進捗・調査メモ
- 2026-12-04: PO より決定権限を委譲されたため、案1 (無料 Web ツール群) + 案2 (有料自動化パック) の統合型「LocalBox Tools」で正式起動。
- 2026-12-04: `src/logic.js`、`src/index.html`、`src/styles.css`、`src/app.js`、`src/test_logic.js` を実装完了。外部ライブラリ・ビルド工程なしでそのままブラウザ / GitHub Pages で動作する構成を採用。
- 2026-12-04: `node --test` および `node --check` で全テスト PASS を確認。
- 2026-12-04: `PBI-004` の Dev 作業として `src/batch_pack/` 一式 (`localbox_batch_image.py`, `run_windows.bat`, `requirements.txt`, `README_USER.md`, `SALES_PAGE_DRAFT.md`, `test_batch_image.py`) を作成し、`unittest` 全テスト PASS を確認。PO作業 (`PO-1`〜`PO-3`) を明記。

### 実験・計測結果 (MVP公開時など)
- **現在のAI依存度**: 構築のみAI（公開後の運用は完全ルールベース・ランタイムAIコスト 0円）

| 指標 | 目標 | 実績 | 備考 |
| :--- | :---: | :---: | :--- |
| コスト (時間 / 円) | 0円 | 0円 (確認済み) | 静的HTML/CSS/JSのみ・維持費ゼロ |
| 反応 (PV / DL / CV) | - | - | GitHub Pages 公開後に計測 |
| 収益 (円) | - | - | パック出品・広告設定後に計測 |

---

## 4. 学びとふりかえり (Review, Learn & KPT)
- **判定**: `Continue (継続)`
- **できたこと / 得られた学び (失敗からの知見含む)**:
  - *(スプリント終了時に記入)*
- **ルールベース化への課題**:
  - *(スプリント終了時に記入)*
- **Keep (続けること) / Problem (課題) / Try (次に試すこと)**:
  - Keep: 
  - Problem: 
  - Try: 
