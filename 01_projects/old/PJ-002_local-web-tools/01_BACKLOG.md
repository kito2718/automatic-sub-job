# 01_BACKLOG: [PJ-002] 完全ローカルWebツール群 × 自動化パック販売 (LocalBox Tools)

> `00_PROJECT_CHARTER.md` の実現に向けた調査・設計・実装・改善タスクの一覧です（優先順位順）。

## 🔴 PO作業一覧 (あなたのアクション待ち)
*(現在、PO のアクション待ち項目はありません🎉)*
- [x] **PO-1 (`PBI-003`)**: GitHub で公開リポジトリ (`kito2718/localbox-tools`) を作成し、`src/index.html`, `styles.css`, `app.js`, `logic.js` を配置して GitHub Pages を有効化 (`https://kito2718.github.io/localbox-tools/`)
- [x] **PO-2 (`PBI-004出品`)**: BOOTH ショップ `kito2718 Lab` (`https://kito2718.booth.pm/`) を開設し、配布4ファイル ZIP とサムネイルを設定して商品公開 (`https://kito2718.booth.pm/items/9305439` / 500円)
- [x] **PO-3 (`PBI-005`)**: 確定した GitHub Pages 公開 URL と BOOTH 販売ページ URL を Antigravity へ共有 (Web版 `src/index.html` へ購入導線実装済み)
- [x] **PO-4 (`PBI-005 反映`)**: 更新済みの `src/index.html` (BOOTH購入ボタン追加済み) を公開リポジトリ `kito2718/localbox-tools` の `docs/index.html` へ反映・プッシュ (本番反映・表示確認済み)

## Ready / Next (次に取り組むタスク)
- [ ] PBI-006: ツール拡充 (オープンデータ活用の営業日/祝日計算機、JSON/CSV整形など) と SEO 導線強化

## Backlog (アイデア・今後の改善候補)
- [ ] PBI-007: GAS / スプレッドシート版「請求・経費自動集計テンプレート」パックの追加展開
- [ ] PBI-008: 英語版 UI 対応 (海外向けツール利用・サポート獲得)

## Done (完了済み)
- [x] PBI-001: [決定] PO 権限委譲に基づく計画確定 (案1 + 案2 統合型「LocalBox Tools」) とプロジェクト憲章策定
- [x] PBI-002: [Dev作業] MVP v0.1 (完全ローカル画像一括変換 / インボイス・源泉徴収計算 / 日本語テキスト・和暦変換) の実装と単体テスト作成・検証 (`src/`)
- [x] PBI-003: [PO-1完了] GitHub Pages 公開リポジトリ (`kito2718/localbox-tools`) デプロイ (`https://kito2718.github.io/localbox-tools/`)
- [x] PBI-004 (試作): [Dev作業] 有料スクリプトパック (`src/batch_pack/`: 一括画像変換・EXIF削除スクリプト、Windows用 `.bat`、自動テスト、購入者マニュアル、販売ページ紹介文ドラフト) の作成・検証完了
- [x] PBI-004 (出品): [PO-2完了] BOOTH への商品ページ作成と有料パック公開 (`https://kito2718.booth.pm/items/9305439` / 500円)
- [x] PBI-005: [PO-3/PO-4完了] Web版 (`docs/index.html`) への BOOTH 販売リンク接続・本番反映完了 (初流入・収益検証フェーズへ)
