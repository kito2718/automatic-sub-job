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
- [ ] もしもアフィリエイト管理画面 ([ログイン](https://af.moshimo.com/af/shop/login) / [管理画面トップ](https://af.moshimo.com/af/shop/index)) で提携済みプロモーション(Amazon / 楽天 / Yahoo!ショッピング等)を確認する
- [ ] `books.html` 6枠へ掲載する商品(暗号資産の入門書・確定申告本・セキュリティ書籍・ハードウェアウォレット等)を選定し、[かんたんリンク作成画面](https://af.moshimo.com/af/shop/promotion/easy-link) でHTMLタグを取得する
- [ ] 改修版を `cd "01_projects/PJ-008_get-the-gap/src"` → `npx wrangler pages deploy public --project-name=get-the-gap` で本番公開し、表示・リンク遷移・PR表記を確認する

### Devタスク (`PBI-001`)
- [x] `src/public/styles.css` にて「もしもかんたんリンク」のライト/ダーク自動追従・レスポンシブCSSを事前整備する (空スロット破線抑制 `.moshimo-slot:has(*)` 含む)
- [ ] 取得した「かんたんリンク」HTMLタグを `src/public/books.html` の6枠へ差し込む(ライト/ダーク両対応・レスポンシブ表示確認)
- [x] PR / 広告表記および `src/public/privacy.html` の記載整合性を確認・本番運用仕様へ整備する (お問い合わせ `source` の `PJ006` → `PJ008` 整理・運用台帳 `accounts-inventory.md` 更新含む)
- [x] 単体テスト `node --test "01_projects/PJ-008_get-the-gap/src/tests/test_price_engine.mjs"` の全件パスを確認する (アフィリエイトCSS・PR表記・`PJ008`チェック追加済 / タグ差込後に再実行予定)

---

## 3. 作業ログ・計測結果 (Progress & Measure)
### 進捗・調査メモ
- 2026-12-26: `PJ-006_api-price-news-site` から `Get the Gap` のソース・設計書・収益化計画を独立移管し、`PJ-008_get-the-gap` を新規立ち上げ。もしもアフィリエイト申請承認を反映し、`Sprint 001` を開始。
- 2026-12-26: Dev事前整備完了 (`styles.css` かんたんリンク対応・`privacy.html` PR表記本番仕様化・`index.html`/`app.js`/`contact.js` の `Get-the-Gap-PJ008` 統一・`accounts-inventory.md` 承認済更新・単体テスト強化＆全件パス確認)。残りは PO 側のかんたんリンクHTMLタグ取得 → `books.html` 差込 → 再テスト → 本番デプロイ。
- 2026-12-26: もしもアフィリエイトのメディア登録条件「5記事以上・独自コンテンツ」および将来の暗号資産ASP審査 (`PBI-002`) 対策として、解説コラム一覧 (`columns.html`) ＋ 独自解説コラム記事5本 (`column-01-spread-basics.html`〜`column-05-security-basics.html`) を追加実装。全既存ページのナビ・フッター導線接続、単体テスト9件パス、Cloudflare Pages (`https://get-the-gap.pages.dev`) への本番デプロイおよび全URL HTTP 200 疎通確認を実施。

#### `books.html` 6枠 おすすめ商品候補 (もしもかんたんリンク検索用)

| 枠 | カテゴリ | 第一候補 | 代替候補 / 注意点 |
| :---: | :--- | :--- | :--- |
| 1 | 入門書 / 仕組み理解 | 『いまさら聞けないビットコインとブロックチェーン 最新改訂版』(大塚雄介 著 / ディスカヴァー・トゥエンティワン, 2025年9月改訂版) | 『いちばんやさしいブロックチェーンの教本』(杉井靖典 著 / インプレス) |
| 2 | 実践 / 取引ルール | 『世界一やさしい暗号資産・ビットコインの教科書1年生』(松田康生 著 / ソーテック社) | 『マスタリング・ビットコイン 第3版』(オライリー・ジャパン / エンジニア寄り) |
| 3 | 税金 / 確定申告 | 『これ1冊で大丈夫! 仮想通貨の確定申告がわかる本』(小山晃弘 著) | 『事例でわかる! NFT・暗号資産の税務』 |
| 4 | 実務 / 会計管理 | 『一冊ですべてわかる! 暗号資産の税務処理と調査対応のポイント』(武田恒男 監修 / 第一法規) | 最新の個人・副業向け確定申告実務書 (e-Tax対応) |
| 5 | ハードウェアウォレット | `Ledger Nano S Plus` または `Trezor Safe 3` | ※楽天・Amazonは非公式転売品が混在し得るため「公式・正規代理店確認」の注意書きを維持。安全重視なら金属製シードフレーズ耐火プレート `Billfodl` / `Cryptosteel` 等へ差し替えも可 |
| 6 | アカウント防御 | `YubiKey 5C NFC` | 楽天市場に「Yubico 公式楽天市場店」、Amazonにも公式ストアがあり正規流通で安心 |

#### PO向け「かんたんリンク」取得メモ
- ログイン: https://af.moshimo.com/af/shop/login
- 管理画面トップ: https://af.moshimo.com/af/shop/index
- かんたんリンク作成画面: https://af.moshimo.com/af/shop/promotion/easy-link

1. もしも管理画面で「楽天市場」「Yahoo!ショッピング」「Amazon.co.jp」の提携状況を確認する。Amazonのみ個別提携審査に時間がかかる場合は、**先に「楽天＋Yahoo!」の2ボタンでかんたんリンクを生成してスピード公開し、Amazon承認後に差し替える**のが憲章の方針 (`スピード vs 作り込み`) に合致する。
2. かんたんリンク作成画面の「商品名」欄に全角カッコ `（）` が入っていたら半角 `()` にしてからソースをコピーすると単体テストのチェックをそのまま通せる (貼り付け後に Dev 側でも最終確認する)。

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
