# 01_BACKLOG: [PJ-002] 完全ローカルWebツール群 × 自動化パック販売 (LocalBox Tools)

> `00_PROJECT_CHARTER.md` の実現に向けた調査・設計・実装・改善タスクの一覧です（優先順位順）。

## 🔴 PO作業一覧 (あなたのアクション待ち)
- [ ] **PO-1 (`PBI-003`)**: GitHub で公開リポジトリ (例: `localbox-tools`) を作成し、`src/index.html`, `styles.css`, `app.js`, `logic.js` を配置して GitHub Pages を有効化する (公開 URL 確定)
- [ ] **PO-2 (`PBI-004出品`)**: BOOTH または note でショップ/出品設定 (特商法表記の代行設定含む) を行い、`src/batch_pack/` (配布用4ファイル: `localbox_batch_image.py`, `run_windows.bat`, `requirements.txt`, `README_USER.md`) を ZIP 化して `SALES_PAGE_DRAFT.md` をもとに公開する
- [ ] **PO-3 (`PBI-005`)**: 確定した GitHub Pages 公開 URL と販売ページ URL を Antigravity へ共有する (Web版への販売リンク接続・アクセス計測設定)

## Ready / Next (次に取り組むタスク)
- [ ] PBI-003: [PO作業待ち: PO-1] GitHub Pages 公開リポジトリ準備・デプロイおよびアクセス計測設定
- [ ] PBI-004 (出品): [PO作業待ち: PO-2] BOOTH / note への商品ページ作成と有料パック公開
- [ ] PBI-005: [PO作業待ち: PO-3] Web版への販売リンク接続・広告/支援導線の設置と収益計測開始
- [ ] PBI-006: ツール拡充 (オープンデータ活用の営業日/祝日計算機、JSON/CSV整形など) と SEO 導線強化

## Backlog (アイデア・今後の改善候補)
- [ ] PBI-007: GAS / スプレッドシート版「請求・経費自動集計テンプレート」パックの追加展開
- [ ] PBI-008: 英語版 UI 対応 (海外向けツール利用・サポート獲得)

## Done (完了済み)
- [x] PBI-001: [決定] PO 権限委譲に基づく計画確定 (案1 + 案2 統合型「LocalBox Tools」) とプロジェクト憲章策定
- [x] PBI-002: [Dev作業] MVP v0.1 (完全ローカル画像一括変換 / インボイス・源泉徴収計算 / 日本語テキスト・和暦変換) の実装と単体テスト作成・検証 (`src/`)
- [x] PBI-004 (試作): [Dev作業] 有料スクリプトパック (`src/batch_pack/`: 一括画像変換・EXIF削除スクリプト、Windows用 `.bat`、自動テスト、購入者マニュアル、販売ページ紹介文ドラフト) の作成・検証完了
