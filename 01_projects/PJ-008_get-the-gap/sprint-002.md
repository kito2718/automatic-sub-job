# Sprint 002: [PJ-008] アクセストレード提携＆暗号資産・ネット銀行リンク本番接続

- **期間**: 2026-12-28 〜 2027-01-04
- **Sprint Goal (このスプリントで達成する目的)**: アクセストレードで暗号資産取引所・ネット銀行等の個別プログラムへ提携申請し、承認されたリンクコードを `guide.html`・`index.html` (`STEP 1〜4`)・`app.js` (`EXCHANGE_LINKS` / `isPr: true`) へ規約遵守(コード無改変・PR表記)で組み込み、単体テスト通過後に `https://get-the-gap.pages.dev` へ本番デプロイする。

---

## 1. 仮説 (Hypothesis)
> このスプリントで何を検証するか。

「`Get the Gap` の比較テーブルおよび4ステップ導線・『このサイトの見方』(`guide.html`)へ、正規の暗号資産取引所・ネット銀行アフィリエイト導線(PR表記明記)を接続すれば、ユーザー体験と信頼性を維持したまま高単価案件のクリック・初成約に向けた計測状態を作れるはずだ」

---

## 2. Sprint Backlog (PO・Devタスク)

### POタスク (外部設定・確認)
- [ ] アクセストレード パートナー管理画面 ([ログイン](https://member.accesstrade.net/) / [公式サイト](https://www.accesstrade.ne.jp/)) へログインし、登録情報が正しいか確認する
- [ ] 上部メニュー `プログラム情報` から国内4取引所 (`Coincheck` / `GMOコイン` / `bitbank` / `bitFlyer`) およびネット銀行 (`住信SBIネット銀行` / `GMOあおぞらネット銀行` / `楽天銀行` 等) を検索して提携申請する
- [ ] 提携完了したプログラムの `＞リンクコード` から **テキスト広告** (またはバナー) のHTMLコードを取得して共有する

### Devタスク (`PBI-002`)
- [ ] 取得したリンクコードを改変せず `src/public/guide.html`・`src/public/index.html` (`STEP 1〜4`)・`src/public/app.js` (`EXCHANGE_LINKS`, `isPr: true`) へ組み込み、PR表記・インプレッション計測タグ (`1x1 img`)・ライト/ダーク視認性を確認する
- [ ] 単体テスト `node --test "01_projects/PJ-008_get-the-gap/src/tests/test_price_engine.mjs"` の全件パスを確認する
- [ ] Cloudflare Pages (`https://get-the-gap.pages.dev`) へ本番デプロイし、表示・リンク遷移・PR表記を確認する

---

## 3. 作業ログ・計測結果 (Progress & Measure)
### 進捗・調査メモ
- 2026-12-28: アクセストレードからパートナー登録完了(承認)メールを受領。`accounts-inventory.md` / `01_BACKLOG.md` / `01_PROJECTS_DASHBOARD.md` を更新し、`Sprint 002` (`PBI-002`) を開始。

### 実験・計測結果
- **現在のAI依存度**: 構築・改修のみAI、本番稼働は `Lv4` 完全ルールベース

| 指標 | 目標 | 実績 | 備考 |
| :--- | :---: | :---: | :--- |
| コスト (時間 / 円) | 0円 (無料枠内) | 0円 | Cloudflare Pages維持費0円 |
| 提携プログラム数 | 取引所2社以上 + 銀行1社以上 | 申請準備中 | アクセストレード管理画面にて確認 |
| 反応 (PV / クリック) | 導線開通・クリック発生確認 | | |
| 収益 (円) | 初発生 | 0円 | 高単価口座開設案件 |

---

## 4. 学びとふりかえり (Review, Learn & KPT)
- **判定**: `Continue (継続)` / `Scale (拡大)` / `Pivot (改善・方針転換)` / `Archive (撤退・学び完了)`
- **できたこと / 得られた学び**:
  - *(スプリント終了時に記入)*
- **Keep / Problem / Try**:
  - Keep:
  - Problem:
  - Try:
