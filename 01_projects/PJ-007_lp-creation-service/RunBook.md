# [PJ-007] LPサイト制作 運用手順書 (`RunBook`)

> **普段の運用・ボタン実行 (全PJ共通ハブへ一本化)**: **[02_operations/order-hub/RunBookHub.bat](../../02_operations/order-hub/RunBookHub.bat)** をダブルクリックすると、黒い画面を出さずに **[RunBookHub.html](../../02_operations/order-hub/RunBookHub.html)** がブラウザで開きます。`PJ-007`・`PJ-004`・他PJの受注フォルダ作成〜進捗チェック〜SEO/画像生成〜3画面スクショ確認〜ZIP作成〜納品前自動チェック〜後片付け削除・メンテナンス実行まで、すべて1つの画面で完結します。**ブラウザのタブを閉じるとサーバーも自動で終了**します。

- **ブランド / 窓口**: `higash ai` / 窓口メール: `higash2026@gmail.com`
- **呼称ルール**:
  - **`依頼様[管理者]`**: LP制作の依頼主 (原稿・画像・掲載情報の提供者)
  - **`作業者[弊社]`**: 制作・検収・納品の担当者 (PO + AI)
  - **`お客様[消費者]`**: 公開されたLPを見るエンドユーザー
- **0円サイト構築を伴う場合**: 制作完了後に [PJ-004 作業手順書](../PJ-004_zero-cost-lp-service/SERVICE_OPERATIONS_RUNBOOK.md) の公開手順へ引き継ぎます。

---

## 1. 提供プラン・価格・チャネル・対応範囲

### 1-1. チャネル別 料金早見表

| チャネル | 販売プラン・価格 | 手数料 | 手取り目安 | 主な役割・絶対ルール |
| :--- | :--- | :--- | :---: | :--- |
| **ココナラ** | - LP制作のみ: **`60,000円`** *(5,000円刻み制約)*<br>- 英語ページ追加オプション (日英2言語): **`+20,000円`** (計 **`80,000円`**) | `22%` | `46,800円`<br>`62,400円` | 検索流入①。外部URL誘導厳禁・ZIP添付 `100MB` 迄 |
| **ランサーズ (パッケージ)** | - ベーシック (LP制作のみ): **`58,000円`**<br>- スタンダード (`PJ-004` 丸投げ相当): **`118,000円`**<br>- プレミアム (スタンダード＋日英2言語): **`138,000円`** | `19.8%` | `46,516円`<br>`94,636円`<br>`110,676円` | 検索流入②。**仮払い完了まで着工厳禁**・ZIP添付 `100MB` 迄 |
| **BOOTH** | - LP制作のみ: **`58,000円`**<br>- 英語ページ追加 (日英2言語): **`78,000円`** *(+20,000円)* | `5.6% + 45円` | `54,707円`<br>`73,587円` | ブログ・SNS直販窓口。`はじめに.pdf` → メール1通で受取 |
| **自社サイト** *(将来)* | - LP制作のみ: **`58,000円`**<br>- 英語ページ追加 (日英2言語): **`78,000円`** *(+20,000円)* | `0%` | `58,000円`<br>`78,000円` | 手数料0%の直販窓口 (`PJ-004 PBI-011` と共用予定) |

### 1-2. 対応範囲 (スコープ定義)

- **やること (標準範囲)**:
  - スマホ対応1ページLP制作 (静的HTML/CSS/JS 一式 ZIP納品 / 修正2回まで)
  - 支給原稿を、**`CV` (Conversion: 予約・問い合わせ・購入などの最終行動)** につなげるための7構成へ整理・見出しリライト
  - 定型ページ作成 (特定商取引法に基づく表記・プライバシーポリシー・会社概要等 最大2ページ)
  - 基本内部SEO・高速化 (OGP `1200x630`・ファビコン3種・WebP最適化・`JSON-LD`・`sitemap.xml`・`robots.txt`)
  - リンク・埋め込み・UI (SNS / LINE / 予約 / 決済 / Googleマップ / YouTube / 固定CTA / `tel:` / FAQ / `404.html`)
- **やらないこと (対象外)**:
  - サーバー設置・DNS/SSL設定・問い合わせフォームのバックエンド開通 (`PJ-004` 担当)
  - WordPress等の動的CMS構築 / ゼロからの取材・全文ライティング
  - 本格ロゴ制作・写真撮影・有料素材購入 (フリー素材購入含む)
  - SNSタイムラインの動的自動埋め込み (リンクボタンのみ)
- **`PJ-004` との相互案内 (1行ルール)**:
  - サイト公開は `PJ-004` 丸投げプラン (`118,000円` / ココナラ `120,000円`、個別合算より `28,000円` [ココナラ `30,000円`] お得) へ案内する。
  **注意:ココナラ・ランサーズでは同一PF内のURLのみ記載**。

---

## 2. 全体運用フロー (受注〜納品までの6ステップ)

```mermaid
sequenceDiagram
    autonumber
    actor Client as 依頼様[管理者]
    participant PF as 取引窓口 (ココナラ / ランサーズ / BOOTH)
    participant Op as 作業者[弊社] (PO + AI)

    Note over Client,Op: Step 1: 受注・初回受付 (1stコンタクト)
    Client->>PF: 購入 (ランサーズは見積回答→仮払い完了確認まで着工NG)
    Op->>Op: RunBookHub.bat のボタン (または init_case_workspace.bat) で作業フォルダ作成
    Op->>PF: ヒアリングシート + 配色見本index.html を同時送付
    Note right of Op: ※BOOTHは自動DLの はじめに.pdf で案内

    Note over Client,Op: Step 2: ヒアリング回収
    Client->>Client: 配色確認
    Client->>PF: 希望スタイル/配色番号 + 必須4項目 + 原稿・写真素材一式 (ZIP) 送付
    Op->>Op: 不足確認 & 納期カウント開始宣言

    Note over Op: Step 3: LP制作
    Op->>Op: CVにつなげるための7構成整理 → デザイン/配色適用 → 画像3層準備 → HTML/CSS制作

    Note over Client,Op: Step 4: 仮プレビュー確認 & 修正対応 (標準2回まで)
    Op->>PF: 3サイズ全画面スクショ (PC/タブレット/スマホ) + 確認用ZIP 送付
    Client->>PF: 確認・修正依頼 (最大2回まで)
    Op->>Op: 修正反映 & 再確認

    Note over Client,Op: Step 5: 品質チェック & 完成ZIP納品
    Op->>Op: 納品前チェックリスト確認 + README_DELIVERY.md 同梱 (全チャネル共通安全版)
    Op->>PF: 完成ZIP送付・納品連絡

    Note over Client,Op: Step 6: 検収・レビュー・後片付け
    Client->>PF: 検収・レビュー
    Op->>Op: ローカル一時フォルダ削除 (公開込みプランは PJ-004 手順書へ引き継ぎ)
```

### 6ステップ早見表

| Step | 依頼様[管理者]のやること | 作業者[弊社] (`PO` + AI) のやること | 厳守ルール |
| :---: | :--- | :--- | :--- |
| **Step 1** | 購入 (ランサーズは仮払い) | **作業フォルダ作成** → ヒアリングシート＋**配色見本index.html** を同時送付 | ランサーズ仮払い前着工NG / ココナラ外部URL NG |
| **Step 2** | 見本番号・必須4項目・原稿/写真送付 | 不足確認・納期カウント開始宣言 | 素材が揃うまで納期カウントを始めない |
| **Step 3** | *(待ち)* | 構成整理・デザイン選定・画像整備・HTML制作 | ローカル作業のみ (`D:\temp\`) / `functions/` 非同梱 |
| **Step 4** | プレビュー確認・修正指示 (最大2回) | 3サイズ全画面スクショ＋確認用ZIP送付・修正反映 | 3回目以降の修正は別途見積 |
| **Step 5** | 完成ZIP受取 | 品質チェック → `README_DELIVERY.md` 同梱 → 送付 | **全チャネル共通安全版をそのまま同梱** |
| **Step 6** | 検収・レビュー | ローカル一時フォルダ削除 (構築込みは `PJ-004` へ) | 顧客データを PC/GitHub に残さない |

---

## 3. Step別・実務手順

> **通常運用**: **[02_operations/order-hub/RunBookHub.bat](../../02_operations/order-hub/RunBookHub.bat)** から開いた **[RunBookHub.html](../../02_operations/order-hub/RunBookHub.html)** 上で、新規受注 (フォルダ作成) と各ステップのボタンを実行できます (案件ごとの進捗は各フォルダの `runbook_state.json` に自動保存)。以下は手動実行する場合のコマンド一覧です。

### Step 1: 受注・初回受付 (1stコンタクト)
- **0. 最初に作業フォルダを作成 (1コマンド)**:
  受注・最初のアプローチ時点で、お客様情報から、管理フォルダを生成する。**日付＋依頼様名/注文番号等**
  - ココナラ: 購入通知・トークルームに表示される 購入者のアカウント名 (ニックネーム) と トークルームID
  - ランサーズ: 注文通知・メッセージボードに表示される クライアントアカウント名 と 案件ID
  - BOOTH: 注文通知・管理画面に表示される 注文番号 と 購入者名

  ```powershell
  tools\init_case_workspace.bat "D:\temp\<案件名>-lp"
  ```
  - **全角 (日本語) も使用可能** (例: `20261228-田中整体` / `20261228-cc-01`)。*※納品ZIP名や `PJ-004` の Cloudflare 公開名に流用する場合は半角英数字ハイフンが無難。*
  - **販売チャネルの指定は不要** (`README_DELIVERY.md` は外部URLなしの全チャネル共通安全版が自動生成されるため、取り違え事故が起きない)。
- **1. 全チャネル共通で最初に送るもの**: ① [CLIENT_HEARING_SHEET.md](./CLIENT_HEARING_SHEET.md) の案内文、② **「配色見本index.html」 (外部ファイル不要の1ファイル完結 / 受注毎に顧客属性に合わせてオーダーメイド生成、初回サンプルは任意)**。白紙から好みを聞くより、番号で選んでもらう方がやり取りが圧倒的に早くなる。
  - **BOOTH / 自社サイト向け**: `HTML一式.zip` をブラウザ内処理で読み込み6配置・12スタイル・100配色を着せ替え確認できる **配色確認用サイト** (公開済: https://higash-lp-palette.pages.dev / ソース: [palette-previewer/public/](./palette-previewer/public/)) を案内する (**ココナラ / ランサーズは規約上対象外**)。
- **チャネル別の違い**:
  - **ココナラ**: 購入通知から **48時間以内** にトークルームへ手動送信 (外部URL・メール誘導厳禁 / 拡張子制限回避のため `配色見本HTML.zip` [中に `index.html`] を添付 / ZIP添付 `100MB` 迄)。
  - **ランサーズ (パッケージ)**: 見積回答 → **「仮払い完了」を必ず確認してから** メッセージボードで送信 (仮払い前のデータ受取・着工厳禁 / `配色見本HTML.zip` [中に `index.html`] を添付 / ZIP添付 `100MB` 迄)。
  - **BOOTH**: 自動ダウンロード資料パック (`はじめに.pdf` + ヒアリングシート + 配色見本index.html) の案内に従い、`higash2026@gmail.com` 宛メール1通で「BOOTH注文番号 + ヒアリング回答 + 素材ZIP」を受領する (BOOTHメッセージはZIP添付不可のため)。

### Step 2: ヒアリング回収
以下の項目をまとめて回収する (コピペ原文は [CLIENT_HEARING_SHEET.md](./CLIENT_HEARING_SHEET.md))。

- **必須4項目**:
  1. サイト名 / 屋号・サービス名・キャッチコピー
  2. 掲載する原稿テキスト・写真 / ロゴ素材一式
  3. お問い合わせ・導線希望 (LINE / 予約 / 決済 / `mailto:` / `tel:` / 問い合わせフォーム枠[見た目のみ・機能しません※実装は別途相談])
  4. 定型ページ希望 (特商法表記 / プライバシーポリシー / 会社概要 から最大2ページ＋掲載情報)
- **任意4項目**:
  5. 公開予定URL (決まっている場合 / SEOタグ・サイトマップ設定に使用)
  6. 希望デザインスタイル番号 (`T01`〜`T12`) ・配色番号 (`P001`〜`P100`) ・レイアウト配置番号 (`L01`〜`L06`)*
  7. 埋め込み希望 (Googleマップ / YouTube・Vimeo / SNSアカウントURL)
  8. 追加UI希望 (スマホ画面下の常時表示ボタン[予約・相談] / よくある質問アコーディオン / カスタム `404.html`)

### Step 3: LP制作 (デザイン・画像・構成・実装ルール)

#### (a) デザイン選定・画像調達・技術ルール
- 詳細は **[DESIGN.md](./DESIGN.md)**、全100配色コード一覧は **[COLOR_PALETTES_100.md](./COLOR_PALETTES_100.md)** に定義済み。
  - **デザイン**: 6レイアウト配置 (`L01`〜`L06`) × 12デザインスタイル (`T01` ビジネス系〜`T12` クリエイティブ系) × 100配色パレット (`WCAG AA` [コントラスト比 `4.5:1` 以上の読みやすさ国際基準])
  - **画像3層ルール** (外部フリー素材サイト探索なし): ①クライアント支給写真 (WebP化) → ②インラインSVG ＋ 汎用SEO/画像生成 → ③文字なしAI画像生成 (文字は必ずHTML/CSS重ね)
  - **技術**: ビルド不要の素の HTML / CSS / 最小JS ＋ Google Fonts (1〜2種) ＋ 原則ライトモード固定

#### (b) CVにつなげるための7構成 (AI想定メモ読み取り専用運用)
支給原稿を整理するときは、以下の **7構成** を基本骨格にする (詳細: [DESIGN.md](./DESIGN.md))。
- **事前確認の往復を増やさない運用**: AI が `runbook_state.json` 内 `vars.structureMemo` (`RunBookHub.html` Step 3 の読み取り専用領域へ自動反映 / 他の項目は触らない) に **1〜7構成の整理・仮案補完箇所** を追記してから `public/index.html` を制作する。すでにメモが入力されている状態で「AI制作指示文をコピー」を押すと、その内容も自動で指示文に含まれる。仮案箇所は **Step 4 の初稿プレビュー確認時にあわせて依頼様へ確認してもらう**。

1. **FV (First View / ファーストビュー)**: 開いた瞬間に誰のどんな悩みをどう解決するかを伝え、すぐ押せる行動ボタン (`CTA`: Call To Action) を置く。
2. **お悩み・共感**: 「こんなことで困っていませんか？」と読者の課題を言語化する。
3. **解決策・選ばれる理由 (3点)**: 他社との違いや強みを3つに絞って示す。
4. **メニュー・料金**: 価格と内容を明快な表で見せ、費用の不安を消す。
5. **ご利用の流れ (3ステップ)**: 申込〜完了までの手順を見せ、安心感を作る。
6. **お客様の声 / FAQ**: 第三者の声と疑問への先回り回答で迷いを解消する。
7. **最終 CTA (申し込み・問い合わせエリア) ＋ アクセス・運営者情報**: 最終行動導線と住所・地図・連絡先などの信頼情報を置く。

#### (c) 3つの絶対事故防止ルール
1. **顧客データはローカルPCのみ**: Step 1 で作成した Git 管理外の `D:\temp\<案件名>-lp\` のみを使用し、GitHub へ絶対に入れない *(まだ未作成の場合は `RunBookHub.bat` の「＋ 新規受注 (フォルダ作成)」または `tools\init_case_workspace.bat` を先に実行する)*。
2. **`functions/` は単体納品に入れない**: 一般レンタルサーバーで `/api/contact` が `404` エラーになるため、`PJ-007` 単体ZIPには Cloudflare Pages 専用の `functions/api/contact.js` や Turnstile 前提の `form.js` を含めない (静的フォームHTMLは `action="YOUR_FORM_ENDPOINT"` 注記付きで渡す)。
3. **URL拡張子とパスはどのサーバーでも動く形式に統一**: レンタルサーバー・自社サーバー・Cloudflare Pages 問わず動作するよう、**`.html` 付き・相対パス** (`/privacy.html` 等) で `canonical`・`sitemap.xml`・内部リンクを統一する。

### Step 4: 仮プレビュー確認 & 修正対応 (`PO-1` 案①確定)
- **標準確認方法**: **PC (`1440px`) / タブレット (`768px`) / スマホ (`390px`) の全画面スクショ画像 ＋ 確認用ZIP** を取引窓口で送付する。
  - *(※BOOTH/自社サイト等で実機URL希望時のみ `noindex` 付き一時 `*.pages.dev` URLを発行し、検収後に削除する。)*
- 修正依頼は **標準2回まで** 対応 (3回目以降は別途お見積り)。

### Step 5: 納品前チェック & 完成ZIP送付

#### (a) 納品ZIPのフォルダ構成
```text
<案件名>-lp-delivery.zip
├── README_DELIVERY.md      ← 納品説明書 (全チャネル共通安全版)
└── public/                 ← サーバー公開ルートへそのままアップ可能
    ├── index.html          (日英2言語時は en/index.html も含む)
    ├── styles.css
    ├── privacy.html        (希望時・定型最大2P)
    ├── tokushoho.html      (希望時・定型最大2P)
    ├── 404.html            (希望時)
    ├── favicon.svg / favicon.ico / apple-touch-icon.png
    ├── sitemap.xml / robots.txt
    └── assets/             (ogp.png / hero.webp 等)
```

#### (b) `README_DELIVERY.md` (全チャネル共通安全版に統一)
- 取り違え事故を防ぐため、`init_case_workspace.bat` が生成する `README_DELIVERY.md` は **外部URL・メールアドレスを含まない全チャネル共通安全版** に統一しています。
- BOOTH / 自社サイト購入者への Zenn 自力0円公開ガイド・`PJ-004` 構築代行案内は、自動DLの `はじめに.pdf` および納品メール本文に記載して届けます *(※直販専用の別テンプレートが必要な時だけ `--channel direct` を付けて生成可能)*。

#### (c) 納品前品質チェック (1コマンド自動検証 ＋ 目視1点)
- **自動チェック (1コマンド実行)**:
  ```powershell
  tools\verify_delivery.bat "D:\temp\<案件名>-lp"
  # 完成ZIPのサイズ確認まで含める場合:
  tools\verify_delivery.bat "D:\temp\<案件名>-lp" --zip-path "D:\temp\<案件名>-lp-delivery.zip"
  ```
  - 上記1コマンドで以下をすべて自動判定 (`FAIL` が出たら納品前に修正):
    - HTTP 200・リンク切れなし・PC (`1440px`) / タブレット (`768px`) / スマホ (`390px`) 横スクロールなし・全画像読込 & `alt` 属性あり・コンソールエラーなし
    - **定型ページ上限 (`index.html`・`404.html` を除き2ページ以下)**・`UTF-8` (BOMなし)・`.html` 付き相対パス統一
    - `.git` / `.wrangler` / `functions/` / テストファイル混入なし・過去デモ文言 (`こもれび整体` / `茶寮 季の葉` 等) 残存なし
    - SEOタグ・`JSON-LD`・ファビコン3種・`assets/ogp.png` (`1200x630px`)・`sitemap.xml`・`robots.txt`・静的フォーム未接続注記
    - 日英2言語時 (`en/index.html` あり): `lang="ja"/"en"`・相互 `hreflang`・`sitemap.xml` の `<xhtml:link>`
    - `README_DELIVERY.md` の存在確認と **PF版禁止URLガード** (`zenn.dev` / `note.com` / `booth.pm` / メールアドレス等の混入検出)
    - *(※`--zip-path` 指定時)* 完成ZIPサイズ上限 (`100MB` 以下 / 目安 `10MB` 以下)
- **人の目視確認 (1点のみ)**:
  - [ ] `qa_output/preview_pc_1440.png` / `preview_tablet_768.png` / `preview_mobile_390.png` を開き、デザイン崩れ・文字切れがないことを確認する *(誤字脱字は Step 4 の依頼様確認で担保、ご支給素材の著作権・肖像権は事前免責文で責任分界)*

### Step 6: 検収・クローズ・後片付け
1. 取引窓口で完成ZIPを納品連絡し、検収・レビューを依頼する。
2. *(ランサーズ スタンダード `118,000円` / プレミアム `138,000円` で0円サイト構築込みの場合)* そのまま [PJ-004 作業手順書](../PJ-004_zero-cost-lp-service/SERVICE_OPERATIONS_RUNBOOK.md) の公開手順 (Cloudflare / Turnstile / Resend) へ引き継ぐ。
3. 取引完了後、ローカル一時フォルダ (`D:\temp\<案件名>-lp\`) と確認用・納品用ZIPを削除して完了 (`RunBookHub.html` の「一時フォルダ & ZIPを削除」ボタンから安全に実行できます)。

---

## 4. メンテナンス手順 (価格改定・文言修正・ツール更新時)

普段の受注〜納品では使いません。価格・出品文言・ツール・配色確認用サイトを更新した時だけ実行します。

### 4-1. 出品サムネイル画像の再生成 (`listing_kit/generate_listing_thumbnails.py`)
価格や訴求文言を変更した際に実行すると、`listing_kit/images/thumb_{coconala,lancers,booth}.{svg,png}` を一括再生成します (`1220x1016`×2 / `1200x1200`×1)。
```powershell
python listing_kit\generate_listing_thumbnails.py
```

### 4-2. BOOTH自動DL PDF の再生成 (`listing_kit/build_pdfs.py`)
`listing_kit/booth_download/はじめに.html` や添付画像を修正した際に実行すると、`はじめに.pdf` を再出力します。
```powershell
python listing_kit\build_pdfs.py
```

### 4-3. 配色確認用サイトの更新・再公開 (`palette-previewer/`)
`design-system/` の6レイアウト配置・12スタイル・100配色や `demo/bilingual-lp/`、UI を更新した際に実行します。
```powershell
python palette-previewer\build_previewer_assets.py
cd palette-previewer
npx.cmd wrangler pages deploy public --project-name=higash-lp-palette --branch=main
```
*(※`wrangler 4.177+` で新規 `*.pages.dev` プロジェクトを作成する初回のみ `npx.cmd wrangler pages project create <プロジェクト名> --production-branch=main --force` を実行する。)*

### 4-4. 変更後の自動チェック (`tools/tests/`)
出品文・PDF・サムネ・ツール・`RunBook` を更新した後、文字数上限・PF外部URL禁止規約・サムネ寸法・ツール動作・`RunBook` 画面/サーバー動作に問題がないか一括チェックします。
```powershell
python -m unittest discover -s tools\tests -v
```

### 4-5. 別PCへの移行・復元手順 (GitHub ＋ Googleドライブ)
道具は GitHub、進行中案件・完了履歴 (`_order_history.csv`) は Google ドライブの非公開フォルダに分けて管理します *(詳細・HTML画面版は [02_operations/order-hub/README.md](../../02_operations/order-hub/README.md) と [RunBookHub.html](../../02_operations/order-hub/RunBookHub.html) 下部を参照)*。
1. 前提ツールを導入: [Git for Windows](https://git-scm.com/downloads/win) / [Python 3](https://www.python.org/downloads/windows/) (`Add python.exe to PATH` にチェック) / [Node.js (LTS)](https://nodejs.org/) / [パソコン版 Google ドライブ](https://www.google.com/drive/download/)
2. GitHub から復元:
   ```powershell
   git clone https://github.com/kito2718/automatic-sub-job.git
   ```
3. `PJ-007` の OGP生成・自動スクショを使う場合は追加パッケージを導入:
   ```powershell
   python -m pip install pillow playwright
   python -m playwright install chromium
   ```
4. `02_operations\order-hub\RunBookHub.bat` を起動し、画面上部の「案件フォルダ保存先」に Google ドライブの非公開フォルダ (例: `G:\マイドライブ\higash-orders`) を指定して **「再読込」** を押す (次回以降は自動記憶)。
5. [Bitwarden](https://vault.bitwarden.com/) にログイン (Cloudflare 公開作業時は `npx.cmd wrangler login`)。

---

## 付録: 関連ドキュメント
- [RunBookHub.bat](../../02_operations/order-hub/RunBookHub.bat) — 全PJ共通の起動ランチャー (黒い画面非表示・ブラウザ終了でサーバー自動停止)
- [RunBookHub.html](../../02_operations/order-hub/RunBookHub.html) — 全PJ横断 受注一覧・実行・メンテナンス画面本体
- [DESIGN.md](./DESIGN.md) — 用語メモ・CVにつなげるための7構成・6レイアウト配置・12デザインスタイル定義・画像3層ルール・技術仕様・配色確認用サイト仕様
- [COLOR_PALETTES_100.md](./COLOR_PALETTES_100.md) — 100配色パレット (`P001`〜`P100`) 一覧表
- [CLIENT_HEARING_SHEET.md](./CLIENT_HEARING_SHEET.md) — Step 1 で依頼様へそのままコピペ送付するテンプレート
- *(仮置き試作: `design-system/`・`tools/`・`demo/` は PO承認により仮置き維持中)*
