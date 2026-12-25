# Sprint 001: [PJ-008] もしもアフィリエイト「かんたんリンク」実装＆本番公開

- **期間**: 2026-12-26 〜 2027-01-02
- **Sprint Goal (このスプリントで達成する目的)**: 承認された「もしもアフィリエイト」のかんたんリンクを `src/public/books.html` (6枠) へ実装し、PR表記・単体テストを確認したうえで `https://get-the-gap.pages.dev` へ本番デプロイして最初の収益導線を開通させる。

---

## 1. 仮説 (Hypothesis)
> このスプリントで何を検証するか。

「`Get the Gap` の比較機能を利用するユーザーに対して、トップのシンプルさを損なわずに別ページ(`books.html`)で関連書籍・セキュリティ商品の『かんたんリンク』を提供すれば、規約遵守(PR表記)とデザイン品質を保ったまま最初の物販収益導線を稼働させられるはずだ」

---

## 2. Sprint Backlog (PO・Devタスク)

### POタスク (外部設定・確認)
- [ ] もしもアフィリエイト管理画面で提携済みプロモーション(Amazon / 楽天 / Yahoo!ショッピング等)を確認する
- [ ] `books.html` 6枠へ掲載する商品(暗号資産の入門書・確定申告本・セキュリティ書籍・ハードウェアウォレット等)を選定し、「かんたんリンク」HTMLタグを取得する
- [ ] 改修版を `cd "01_projects/PJ-008_get-the-gap/src"` → `npx wrangler pages deploy public --project-name=get-the-gap` で本番公開し、表示・リンク遷移・PR表記を確認する

### Devタスク (`PBI-001`)
- [ ] 取得した「かんたんリンク」HTMLタグを `src/public/books.html` の6枠へ差し込む(ライト/ダーク両対応・レスポンシブ表示確認)
- [ ] PR / 広告表記および `src/public/privacy.html` の記載整合性を確認する
- [ ] 単体テスト `node --test "01_projects/PJ-008_get-the-gap/src/tests/test_price_engine.mjs"` の全件パスを確認する

---

## 3. 作業ログ・計測結果 (Progress & Measure)
### 進捗・調査メモ
- 2026-12-26: `PJ-006_api-price-news-site` から `Get the Gap` のソース・設計書・収益化計画を独立移管し、`PJ-008_get-the-gap` を新規立ち上げ。もしもアフィリエイト申請承認を反映し、`Sprint 001` を開始。

### 実験・計測結果
- **現在のAI依存度**: 構築・改修のみAI、本番稼働は `Lv4` 完全ルールベース

| 指標 | 目標 | 実績 | 備考 |
| :--- | :---: | :---: | :--- |
| コスト (時間 / 円) | 0円 (無料枠内) | | Cloudflare Pages維持費0円 |
| 反応 (PV / クリック) | 導線開通・クリック発生確認 | | |
| 収益 (円) | 初発生 | | もしも合算 |

---

## 4. 学びとふりかえり (Review, Learn & KPT)
- **判定**: `Continue (継続)` / `Scale (拡大)` / `Pivot (改善・方針転換)` / `Archive (撤退・学び完了)`
- **できたこと / 得られた学び**:
  - *(スプリント終了時に記入)*
- **Keep / Problem / Try**:
  - Keep:
  - Problem:
  - Try:
