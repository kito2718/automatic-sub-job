# [PJ-004/PJ-005共用] ランニングコスト0円サイト 作業手順書(`SERVICE_OPERATIONS_RUNBOOK`)

本番への設置手順書です。

## ●定義
- **依頼様[管理者]**: サイトの依頼主・運営者 (Cloudflare / Resend / Google アカウントの所有者)
- **作業者[弊社]**: 制作・設置代行の担当者 (本手順書の実行者)
- **お客様[消費者]**: 公開サイトを閲覧し、フォームから問い合わせを行うエンドユーザー
- **基本情報(公開URL)**:
  - Basicプラン準備ガイド : https://kito2718-lp-guide.pages.dev/
  - +500円プラン準備ガイド: https://kito2718-lp-guide.pages.dev/gas-setup.html

## ●可変変数 (案件別手順書の自動置換対象)
`tools/generate_case_runbook.mjs` がこの表を動的に読み込み、案件専用手順書 (HTML) 内のプレースホルダを自動置換・リアルタイム入力連動します。今後、変数名や本文中の表記を変更する場合はこの表を合わせて更新してください。

| 変数名 | 置換対象プレースホルダ (本文中の表記) | 取得元 | 説明 / 例 |
| :--- | :--- | :--- | :--- |
| `ORDER_ID` | `<注文番号>` | メール自動復号 | 注文番号 / ご購入者識別ID (`[CC\|BT\|HG]-YYYYMMDD-NNN` / 例: `HG-20261219-001`) Bitwardenフォルダ名にも使用する。|
| `CLIENT_EMAIL` | `<依頼様[管理者]の受信メールアドレス>` | メール自動復号 | 依頼様[管理者]の通知先メールアドレス |
| `RESEND_API_KEY` | `re_xxxxxxxx...`, `re_xxxxx` | メール自動復号 | 依頼様[管理者]の Resend APIキー (`Sending access`) |
| `CLOUDFLARE_ACCOUNT_ID` | `<コピーしたAccount ID>` | 画面入力 | `wrangler whoami` で確認した 32 桁の Account ID |
| `PROJECT_NAME` | `<案件プロジェクト名>` | 画面入力 | サイト英語名 (例: `tanaka-salon-lp`) |
| `LOCAL_PROJECT_DIR` | `<案件のローカルプロジェクトフォルダパス>` | 画面入力 | 作業PC上の納品用 LP プロジェクトフォルダパス |
| `TURNSTILE_WIDGET_NAME` | `<案件名>` | 画面入力 | Turnstile ウィジェット名 (例: `tanaka-salon-lp-turnstile`) |
| `TURNSTILE_SITE_KEY` | `<Turnstile Site Key>` | 画面入力 | Turnstile 公開鍵 (`public/index.html` の `data-sitekey`) |
| `TURNSTILE_SECRET_KEY` | `0x4AAAAAAA...` | 画面入力 | Turnstile 秘密鍵 (Cloudflare 環境変数 / GAS 用) |
| `GAS_WEBAPP_URL` | `https://script.google.com/macros/s/.../exec` | 画面入力 | `+500円プラン` で発行された GAS ウェブアプリ URL |
| `FROM_EMAIL` | `noreply@独自ドメイン` | 画面入力 | `+独自ドメインプラン` 時の送信元アドレス (例: `noreply@example.com`) |

---

## ●メンテ手順
弊社では、[Basicプラン準備ガイド](https://kito2718-lp-guide.pages.dev/)、[+500円プラン準備ガイド](https://kito2718-lp-guide.pages.dev/gas-setup)をメンテする必要があります。
※修正に関しては適宜実施してください。ここでは述べません。
- **基本情報(ソースコード)**:
  - **GitHub**: https://github.com/kito2718/automatic-sub-job.git
  - Basicプラン準備ガイド: `01_projects/PJ-004_zero-cost-lp-service/src/client-guide/index.html`
  - +500円プラン準備ガイド: `01_projects/PJ-004_zero-cost-lp-service/src/client-guide/gas-setup.html`
  - 画像: `01_projects/PJ-004_zero-cost-lp-service/src/client-guide/images/*.png`
  - 署名付きURLアクセス制御ミドルウェア (403拒否 + noindex付与): `01_projects/PJ-004_zero-cost-lp-service/src/client-guide/functions/_middleware.js`
  - 暗号化キー通知API: `01_projects/PJ-004_zero-cost-lp-service/src/client-guide/functions/api/notify-key.js`
  - 専用URL発行ツール: `01_projects/PJ-004_zero-cost-lp-service/tools/make_guide_url.mjs`
  - 受注管理台帳GAS (自動採番 & 署名URL生成): `01_projects/PJ-004_zero-cost-lp-service/tools/gas/order_ledger_handler.gs`
  - 案件専用手順書生成ツール: `01_projects/PJ-004_zero-cost-lp-service/tools/generate_case_runbook.mjs` (ダブルクリック起動: `tools/generate_case_runbook.bat`)
  - URLのsig引数(署名鍵)はBitwardenに保管: Basicプラン準備ガイドURLのsig引数の署名鍵
  - メール復号用の秘密鍵はBitwardenに保管: Basicプラン準備ガイドURLからのメール復号用秘密鍵option
<br/>

- **Basicプラン準備ガイドと +500円プラン準備ガイド の同時更新(同時更新のみ対応)** : 作業者[弊社]
   - 再デプロイ手順
   ※Wrangler は自動で差分アップロードをやってくれます。
      ```bat
      rem 1. 対象プロジェクトの作業フォルダへ移動 (/d を付けると別ドライブでも移動可能)
      cd /d "<自分のパス>\automatic-sub-job\01_projects\PJ-004_zero-cost-lp-service"

      rem 2. デプロイ先アカウント名(メール)と既存プロジェクト名を確認
      npx wrangler whoami
      > ┌────────────────────────────────┬──────────────────────────────────┐
      > │ Account Name                   │ Account ID                       │
      > ├────────────────────────────────┼──────────────────────────────────┤
      > │ Higash2026@gmail.com's Account │ d7bfaccd48922c8c46ec33f91c4dfaf6 │
      > └────────────────────────────────┴──────────────────────────────────┘
      npx wrangler pages project list
      > ┌───────────────────┬─────────────────────────────┬──────────────┬───────────────┐
      > │ Project Name      │ Project Domains             │ Git Provider │ Last Modified │
      > ├───────────────────┼─────────────────────────────┼──────────────┼───────────────┤
      > │ kito2718-lp-guide │ kito2718-lp-guide.pages.dev │ No           │ 9 hours ago   │
      > ├───────────────────┼─────────────────────────────┼──────────────┼───────────────┤
      > │ get-the-gap       │ get-the-gap.pages.dev       │ No           │ 1 week ago    │
      > └───────────────────┴─────────────────────────────┴──────────────┴───────────────┘

      rem 3. 対象アカウントIDをセット (cmd.exe では = の前後に空白・引用符を入れない)
      set CLOUDFLARE_ACCOUNT_ID=d7bfaccd48922c8c46ec33f91c4dfaf6

      rem 4. 公開対象と functions/ を一時フォルダへコピー(raw_shots/ や *.md 等の非公開ファイルを除外)
      set PROJ=%CD%
      set STAGE=%TEMP%\kito2718-lp-guide-deploy
      if exist "%STAGE%" rmdir /s /q "%STAGE%"
      mkdir "%STAGE%\public\images"
      mkdir "%STAGE%\functions\api"
      copy /y ".\src\client-guide\*.html" "%STAGE%\public\"
      copy /y ".\src\client-guide\images\*.png" "%STAGE%\public\images\"
      copy /y ".\src\client-guide\functions\_middleware.js" "%STAGE%\functions\"
      copy /y ".\src\client-guide\functions\api\notify-key.js" "%STAGE%\functions\api\"

      rem 5. デプロイ (functions/ を同時にバンドルするため %STAGE% で実行)
      cd /d "%STAGE%"
      npx wrangler pages deploy "public" --project-name="kito2718-lp-guide" --branch=main

      rem 6. 元のフォルダへ戻り、一時フォルダを削除
      cd /d "%PROJ%"
      rmdir /s /q "%STAGE%"
      ```

- **動作確認** : 作業者[弊社]
  - Basicプラン準備ガイド[URL](https://kito2718-lp-guide.pages.dev/)のアクセス確認
    - Basicプラン準備ガイド[URL](https://kito2718-lp-guide.pages.dev/)は、引数なし通常アクセスを推奨していません。
     (導線としては残しています。その場合、「注文番号 / ご購入者識別ID」欄は空 `""` になり手入力する運用になります。)
    - アクセス確認をする時は、下記手順で URL を生成してアクセスします。
      ```bat
      # 1. プロジェクトルート(`01_projects\PJ-004_zero-cost-lp-service`)に移動
      cd 01_projects\PJ-004_zero-cost-lp-service
      # 2. 注文番号を設定して実行
      node tools/make_guide_url.mjs TEST-111
      > === 署名付き専用ガイド URL ===
      > 注文番号                  : TEST-111
      > Basic準備ガイド           : https://kito2718-lp-guide.pages.dev/?order=TEST-111&sig=_uIOXFyXni6XX8KuFzNM-BKu
      > 納品時 招待解除 (Step 4)  : https://kito2718-lp-guide.pages.dev/?order=TEST-111&sig=_uIOXFyXni6XX8KuFzNM-BKu#step4
      > +500円プラン GAS設定ガイド: https://kito2718-lp-guide.pages.dev/gas-setup.html?order=TEST-111&sig=_uIOXFyXni6XX8KuFzNM-BKu
      > ==============================
      > ※ Basic準備ガイド URL をクリップボードへコピーしました。
      ```

  - Basicプラン準備ガイド[URL](https://kito2718-lp-guide.pages.dev/)からの依頼様[管理者]メール受信確認
    1. 届いたメールを確認。開いておく。
    2. プロジェクトに移動
         ```bat
         cd 01_projects\PJ-004_zero-cost-lp-service
         ```
    4. 届いたメール本文の `-----BEGIN KITO2718 ENCRYPTED KEY-----` 〜 `-----END KITO2718 ENCRYPTED KEY-----` を丸ごとコピーする。
    5. decrypt_client_key.mjsを実行し、下記が表示されればOK
         ```bat
         node tools/decrypt_client_key.mjs
         > === 復号結果 (取り扱い注意 / 画面共有NG) ===
         > ご購入者名 / 注文番号 : HG-20261220-001
         > 通知先メールアドレス  : aad@aaa.com
         > RESEND_API_KEY        : re_test_dummy_1234567890
         > ブラウザ送信日時(UTC) : 2026-12-20T04:43:12.656Z
         > =============================================
         ```
---

## 1. 提供プラン一覧

依頼様[管理者]向けメニューは **Basicプラン** がベース。
オプションについては下記表を参照。

- **Basicプラン**
- **+500円プラン**
- **+独自ドメインプラン**
- あとは検討中

---

## 2. 全体業務フロー

```mermaid
sequenceDiagram
    autonumber
    actor Client as 依頼様[管理者]
    participant Platform as 購入PF (ココナラ/BOOTH/自社)
    participant Sheet as 受注台帳 (Gmail+GAS+Sheet)
    participant Guide as 準備ガイド (CF Pages)
    participant Op as 作業者[弊社] (PC+Bitwarden)
    participant Prod as 本番環境 (CF/Resend/GAS)

    rect rgb(241, 245, 249)
        Note over Client,Prod: 開始点: 受注・注文番号採番・初回案内 (4. 注文番号を採番する)
        Client->>Platform: 商品を購入
        Platform->>Sheet: 第1段階メール送信 (higash2026@gmail.com)
        Sheet->>Sheet: メニュー「2. Gmailから購入メールを手動取込み」→ Orders追記・採番 & 署名付きURL & 初回案内文生成
        Sheet-->>Op: 受注・初回案内メッセージ (M列) 確認
        Op->>Platform: 署名付きURL (?order=...&sig=...)・事前準備案内を送付 (自社は自動返信)
        Platform->>Client: 初回案内メッセージ通知
    end

    rect rgb(254, 225, 254)
        Note over Client,Prod: 事前準備・APIキー受取 (本線ルート vs 例外的ココナラルート)
        Client->>Guide: 署名付きURLで準備ガイド閲覧 (注文番号自動入力 / readOnly)
        Client->>Prod: Step 1〜2: Cloudflare登録 & 作業者[弊社]をAdministrator招待
        Prod-->>Op: Cloudflare招待メール着弾
        Client->>Prod: Step 3: Resend登録 & APIキー (Sending access) 発行

        alt 本線ルート (BOOTH / 自社販促サイト)
            Client->>Guide: 「APIキーを暗号化して通知する」ボタン押下 (ブラウザ内暗号化)
            Guide->>Sheet: 暗号化通知メール送信 (higash2026@gmail.com)
            Sheet-->>Op: 暗号化通知メール着弾
            Op->>Op: ローカル復号 & 個別HTML手順書生成 (generate_case_runbook.bat)
        else 例外的ココナラルート (トークルーム完結 / 規約安全)
            Client->>Platform: 返信テンプレートをトークルームへ貼付 (注文番号は自動埋込済)
            Platform-->>Op: トークルーム通知確認
            Op->>Op: 手動確認 / トークルーム完結フローで対応
        end
        Op->>Op: Bitwardenフォルダ作成 (名前: 注文番号) & キー一時保存
    end

    rect rgb(219, 234, 254)
        Note over Client,Prod: Basicプラン 構築 (独自ドメインなし / 月額0円)
        Op->>Prod: wrangler pages deploy & Turnstile発行 & 環境変数登録 (RESEND_API_KEY等)
        Op->>Prod: 本番URLでテスト送信・通知メール受信確認
    end

    rect rgb(220, 252, 231)
        Note over Client,Prod: +500円プラン 構築 (GAS連携 / スプレッドシート記録+自動返信)
        Op->>Prod: 手順A: Turnstile発行
        Op->>Platform: GASガイド署名付きURL・原本/copy URL・Secret Key 送付
        Platform->>Client: 3点案内通知
        Client->>Prod: 手順B: シート複製・プロパティ3項目設定・GASウェブアプリ承認
        Client->>Platform: GASウェブアプリURLを共有
        Op->>Prod: 手順C: index.html設定 & wrangler pages deploy & 4点通電確認
    end

    rect rgb(243, 232, 255)
        Note over Client,Prod: +独自ドメインプラン 構築 (DNS認証 + Resend自動返信)
        Op->>Prod: Basic手順に加えて Resend Domains でDNS認証 & FROM_EMAIL追加
        Client->>Prod: ドメイン管理画面でDNSレコード設定 (別途案内)
        Op->>Prod: 本番URLで通知メール・サンクス自動返信の両方を確認
    end

    rect rgb(241, 245, 249)
        Note over Client,Prod: 納品・権限解除・後片付け (全プラン共通)
        Op->>Platform: 完成URL・ZIP・Step 4 (招待解除) 署名付きURL を納品送付
        Platform->>Client: 納品通知
        Client->>Prod: Step 4: Cloudflareから作業者[弊社]メンバーを削除
        Op->>Op: Bitwardenの注文番号フォルダ削除 & %TEMP%個別HTML削除
        Op->>Sheet: Ordersシートのステータスを「5.完了」へ更新
    end
```

---

## 3. 事前準備

### 3-1. 用意してもらうもの(プラン別 / 初回案内メッセージに含める内容)
`Orders` シートの M 列 (初回案内メッセージ) は、下記の内容がプラン別・チャネル別に自動生成されます。

- **Basicプラン**(共通)
  - **依頼様[管理者]に準備いただくもの**
    - ご希望のサイト英語名 (例: `tanaka-salon-lp`)
    - Cloudflare / Resend 登録用メールアドレス
    - Cloudflare のメンバー招待(`higash2026@gmail.com` を `Administrator` のみ ON)
  - **作業者[弊社]へ伝えて頂くもの**
    - `RESEND_API_KEY`(`re_...`)
    - 通知先メールアドレス
    - *(※本線: 暗号化ボタン / ココナラ: トークルーム返信テンプレ)*
  - **メール送信仕様(`From` / `To` / `Reply-To`)**
    -  `From`: `onboarding@resend.dev`
    -  `To`: 依頼様[管理者]
    -  `Reply-To`: お客様[消費者]<br/>
    -  ・自動返信: なし
- **`+500円プラン`** (GAS連携)
  - **依頼様[管理者]に準備いただくもの**
    - 上記 (Basic共通) に加えて:
    - ご自身の **Google アカウント** (パスワード共有不要)
    - 手順 B の GAS 設定・ウェブアプリ承認 (`gas-setup.html`) 
  - **作業者[弊社]へ伝えて頂くもの**
    - 上記に加えて:
    - GAS ウェブアプリ URL(`https://script.google.com/macros/s/.../exec`)
    - *(※実際は `RESEND_API_KEY` 不使用でも稼働可)*
  - **メール送信仕様(`From` / `To` / `Reply-To`)**
      - 依頼様[管理者]通知 + `Inquiries` シート自動記録
      - お客様[消費者]サンクス自動返信あり (Gmail無料枠: 1日実質50件まで)
- **`+独自ドメインプラン`**
  - **依頼様[管理者]に準備いただくもの**
    - 上記 (Basic共通) に加えて:
    - 使用する独自ドメイン名
    - DNS レコード設定のためドメイン管理画面へログインできる環境 (パスワード共有不要)
  - **作業者[弊社]へ伝えて頂くもの**
    - 独自ドメイン名
    - DNS 認証レコード設定完了の連絡
  - **メール送信仕様(`From` / `To` / `Reply-To`)**
    - ①通知: `From`/`To`=依頼様[管理者], `Reply-To`=お客様[消費者]
    - ②自動返信: `From`=依頼様[管理者], `To`=お客様[消費者], `Reply-To`=依頼様[管理者] |

### 3-2. 弊社で準備するもの

- **作業PC・ツール環境**
  - Node.js (`npx.cmd wrangler` および `node tools/*.mjs` が動く環境であればどの PC でも作業可)
  - Bitwarden (認証情報・APIキー管理用 / 別 PC でもログインで同期可能)
  - githubからcloneしとく: https://github.com/kito2718/automatic-sub-job.git

- **秘密鍵・設定ファイルを配置する(Bitwarden直下にデータ保存している)**
  - `PJ-004_zero-cost-lp-service/secrets/guide_signing_secret.txt`: BasicプランガイドURLの署名鍵(Cloudflare Pages `GUIDE_URL_SIGNING_SECRET` と `PJ-004_受注管理台帳GAS` にも同じ値を使用)
  - `PJ-004_zero-cost-lp-service/secrets/notify_key_private.pem`: 暗号化通知メールの復号用秘密鍵

- **Google スプレッドシート / GAS (初回1回だけ準備して全案件で使い回し)**
  - **`PJ-004_受注管理台帳`(`Orders` シート)**: [スプレッドシート](https://docs.google.com/spreadsheets/d/1SF5dK9Gbv-sYzZ30zjIqdOGveKjpAaLHFCg52-iDsyI/edit?gid=0#gid=0) / [Apps Script (`PJ-004_受注管理台帳GAS`)](https://script.google.com/u/0/home/projects/1jYEIhAGf3rLs_DBT8tvncfjJOWOnDjzk6t7CPr8EczlZJq2sb1x3UYp8/edit)
     1. higash2026@gmail.com で Google ドライブにログイン → 新規スプレッドシートを作成 → ファイル名を PJ-004_受注管理台帳 に変更。

     2. スプレッドシート上部メニュー 拡張機能 → Apps Script を開き、プロジェクト名を PJ-004_受注管理台帳GAS に変更。

     3. コード.gs の初期コードを全削除し、order_ledger_handler.gs の全コードを貼り付けて Ctrl + S で保存。

     4. Apps Script 左メニューの歯車アイコン (プロジェクトの設定) → 最下部 スクリプト プロパティ で以下を登録して保存。
         - プロパティ: GUIDE_URL_SIGNING_SECRET
         - 値: secrets/guide_signing_secret.txt の中身 (64文字)

     5. スプレッドシートに戻って F5 で再読み込み → 上部メニュー PJ-004 受注台帳 → 1. Ordersシート初期セットアップ を実行(初回のみ Google アクセス承認を許可)。

  - **`お問い合わせ管理`** (`+500円プラン` 原本 / `/copy` 配布用): `https://docs.google.com/spreadsheets/d/1nD35wI1nevpaDdFbuA9_aBJCPqxIGZ3XvwN-nQ6kez8/copy`

- **出品チャネル側の準備**
  - ココナラ / BOOTH / 自社販促サイトの出品ページ
  - BOOTH ダウンロード商品用の固定ファイル (`はじめに.txt` 等): ガイド URL は載せず「担当より BOOTH のメッセージ欄で専用 URL をお送りします」と記載しておく

- **(設定済)業務用アカウント(全部: `higash2026@gmail.com` に統一)**
  - Google アカウント: Gmail 受信・スプレッドシート・GAS用
  - Cloudflare アカウント: 各種準備ガイドホスティング・Turnstile用 / 依頼様[管理者]からのメンバー招待
  - Resend アカウント: 各種準備ガイドからの暗号化通知メール送信用

- **(情報だけ)Cloudflare Pages 準備ガイド & ローカルツール群**
  - 準備ガイド本番環境: `kito2718-lp-guide` (`https://kito2718-lp-guide.pages.dev/` / `gas-setup.html`)
    - 環境変数登録済み: `GUIDE_URL_SIGNING_SECRET` / `TURNSTILE_SECRET_KEY` / `RESEND_API_KEY` (すべてシークレット) / `NOTIFY_EMAIL` (`higash2026@gmail.com`)
  - 署名付き URL 発行ツール: [`tools/make_guide_url.mjs`](./tools/make_guide_url.mjs) (自分自身の動作確認用に `ADMIN-CHECK` で 1 本ブックマーク推奨)
  - 案件専用手順書生成ツール: [`tools/generate_case_runbook.mjs`](./tools/generate_case_runbook.mjs) / [`tools/generate_case_runbook.bat`](./tools/generate_case_runbook.bat)

---

## 4. 注文番号を採番する

> **★ ここが受注〜納品フローのスタート地点です。**
> 第1段階メール(購入通知メール)受信後、スプレッドシート **`PJ-004_受注管理台帳`** のメニュー **`PJ-004 受注台帳` → `2. Gmailから購入メールを手動取込み`** を実行すると、GAS (`tools/gas/order_ledger_handler.gs`) が未取込メール (過去30日) を `Orders` シートへ追記し、注文番号の採番・署名 (`O`列)・署名付きURL・初回案内文を生成します。

### 採番ルール
- 形式: **`[CC|BT|HG]-YYYYMMDD-NNN`** (例: `HG-20261219-001`)
  - `CC`: ココナラ / `BT`: BOOTH / `HG`: 自社販促サイト
  - `YYYYMMDD`: 受注日 (8桁)
  - `NNN`: 全受注件数の 3桁連番(`001`〜)

### 管理方式 (`Gmail → GAS → Google スプレッドシート`)
- **スプレッドシート (`PJ-004_受注管理台帳`)**: https://docs.google.com/spreadsheets/d/1SF5dK9Gbv-sYzZ30zjIqdOGveKjpAaLHFCg52-iDsyI/edit?gid=0#gid=0
- **Apps Script (`PJ-004_受注管理台帳GAS`)**: https://script.google.com/u/0/home/projects/1jYEIhAGf3rLs_DBT8tvncfjJOWOnDjzk6t7CPr8EczlZJq2sb1x3UYp8/edit
- **使用スクリプト**: [`./tools/gas/order_ledger_handler.gs`](./tools/gas/order_ledger_handler.gs)
- **スクリプト プロパティ** (`PJ-004_受注管理台帳` の Apps Script → プロジェクトの設定):
  - `GUIDE_URL_SIGNING_SECRET`: `secrets/guide_signing_secret.txt` と同じ 64 桁の署名鍵 (必須)
  - `OPERATOR_INVITE_EMAIL`: `higash2026@gmail.com` (任意 / 既定値あり)
  - `PROCESSED_LABEL`: `PJ-004_受注登録済` (任意 / 既定値あり)
- **取込方法 / トリガー**:
  - **Gmail 手動取込み**: メニュー **`PJ-004 受注台帳` → `2. Gmailから購入メールを手動取込み`** (`importPurchaseEmailsManually` / 過去30日の未ラベルメールを取込み、取込済みに `PJ-004_受注登録済` ラベルを付与)
  - *(任意・推奨)* 関数 `onOrdersEdit` を編集時トリガーに設定 (メニュー **`4. 入力時の自動署名トリガーを有効化`** からワンクリック登録可 / `B`・`C` 列入力で `O` 列 `sig` を自動計算)

### スプレッドシート列構成 (`Orders` シート / A〜O列)
| 列 | 項目名 | 生成方法 | 説明 |
| :---: | :--- | :--- | :--- |
| `A` | 注文番号 | 数式 | `=IF(OR(B2="",C2=""),"",C2&"-"&TEXT(B2,"yyyymmdd")&"-"&TEXT(ROW()-1,"000"))` (Bitwarden フォルダ名にも使用) |
| `B` | 受注日 | 入力 / GAS 自動 | 購入通知メールの受信日 (`YYYY/MM/DD`) |
| `C` | チャネルコード | プルダウン / GAS 自動 | `CC`=ココナラ / `BT`=BOOTH / `HG`=自社 |
| `D` | 元注文番号 | 第1段階メール抽出 / 手入力 | ココナラトークルームID / BOOTH注文番号 / 自社決済ID |
| `E` | `OP:+500円` | チェックボックス | `Basic` (必須ベース) に OR 結合 (`TRUE`/`FALSE`) |
| `F` | `OP:+独自ドメイン` | チェックボックス | `Basic` (必須ベース) に OR 結合 (`TRUE`/`FALSE`) |
| `G` | `OP:その他` | 自由入力 | `Basic` に OR 結合するその他オプション (例: アクセス解析, 特急) |
| `H` | 依頼様[管理者]名 | 第1段階メール抽出 / 手入力 | 購入アカウント名・ニックネーム |
| `I` | ステータス | プルダウン | `1.ガイド送付待` / `2.準備完了待` / `3.制作・設置中` / `4.納品・解除待` / `5.完了` / `キャンセル` |
| `J` | Basic準備ガイドURL | 数式 | `=IF(OR(A2="",O2=""),"","https://kito2718-lp-guide.pages.dev/?order="&A2&"&sig="&O2)` |
| `K` | +500円GASガイドURL | 数式 | `=IF(OR(A2="",O2=""),"","https://kito2718-lp-guide.pages.dev/gas-setup.html?order="&A2&"&sig="&O2)` |
| `L` | 納品時Step4 URL | 数式 | `=IF(OR(A2="",O2=""),"","https://kito2718-lp-guide.pages.dev/?order="&A2&"&sig="&O2&"#step4")` |
| `M` | 初回案内メッセージ | 数式 | `C` 列 (`CC` vs `BT`/`HG`)・`E`〜`G` 列 (OP)・`J`〜`K` 列を参照して自動切替 |
| `N` | 備考 | 自動 / 手入力 | 取込元メール件名や希望サイト英語名など |
| `O` | 署名 `sig` (自動) | GAS 自動計算 | スクリプト プロパティ `GUIDE_URL_SIGNING_SECRET` から計算 (※カスタム関数は仕様上 `PropertiesService` を読めないため、`O` 列のみ GAS 計算にして秘密鍵をシートから完全に隔離しています) |

### 運用ルール・注意点
- **末尾追記・行削除禁止**: 新規受注は必ず **末尾行へ追記** し、採番済みの過去行は削除しない (`ROW()-1` の番号ずれ防止のため、キャンセル時は `I` 列を `キャンセル` に変更する)。
- **BOOTH 固定ファイル運用**: BOOTH のダウンロード商品に添付する固定ファイル (`はじめに.txt` 等) にはガイド URL を載せず、「担当より BOOTH のメッセージ欄で専用 URL をお送りします」と案内し、個別メッセージ送付へ統一してオペミスを防ぐ。
- **セキュリティ厳守**: スプレッドシートには **`RESEND_API_KEY` や `TURNSTILE_SECRET_KEY` 等の秘密鍵を絶対に記載しない** (秘密鍵は Bitwarden のみで管理)。
- **初回実メール後の調整**: 実物のココナラ・BOOTH 購入通知メールが届いたら、`order_ledger_handler.gs` 冒頭の `CHANNEL_RULES` (検索クエリ・正規表現) を実メール形式に合わせて微調整する。

---

## 5. Bitwarden管理ルール
依頼様[管理者]のデータを安全に保持/廃棄するためにBitwardenを使用します。
- 作業者[弊社]系情報は直下で。
- 依頼様[管理者]系情報はフォルダで。(命名規則: <注文番号> / 例: HG-20261219-001)

---

## 3. Basicプランの手順

### 3-1. 依頼様[管理者]への準備ガイド案内
引数なし URL (`https://kito2718-lp-guide.pages.dev/`) はサーバー側で **403 拒否** されるため、**必ず署名付き専用 URL (`?order=<注文番号>&sig=<署名>`)** を案内する。
1. `Orders` シート `J` 列 (または `M` 列の初回案内メッセージ) から署名付き URL をコピーする *(手動発行時は `01_projects\PJ-004_zero-cost-lp-service` で `node tools/make_guide_url.mjs <注文番号>` を実行)*。
2. 購入プラットフォームの非公開連絡経路(ココナラのトークルーム / BOOTH の注文詳細メッセージ欄 / 自社サイト自動返信)で依頼様[管理者]へ送付する。
   - *(※作業者[弊社]自身の動作確認用 URL は `node tools/make_guide_url.mjs ADMIN-CHECK` で 1 本発行してブックマークしておくと便利です)*

完了したら下記が届くはず。届かなければ催促する。
- Cloudflare のメンバー招待(Step 2 の結果、Cloudflare から招待メールが届く)
- `RESEND_API_KEY` (`re_...` / Step 3 の返信テンプレートで届く) ※+500円プランならなくてもOK
- 通知先メールアドレス(Step 3 の返信テンプレートで届く / Resend に登録した依頼様[管理者]のアドレス)

### 3-2. Bitwarden 登録
#### Bitwardenへ`RESEND_API_KEY`を登録しとく
依頼様[管理者]から受け取った `RESEND_API_KEY` を紛失しないようにBitwardenへ登録する。
**<手順>**
1. [Bitwarden](https://vault.bitwarden.com/#/login) へログイン
   - ID: `higash2026@gmail.com` / Password: 16桁のパスワード
2. フォルダ作成: Web版の右上の **`+ 新規` → `フォルダ`** (ブラウザ拡張機能では右下 `+` → `フォルダ`) を開く
   - フォルダー名: `<注文番号>`
   - Nest folder under: `None`
   - → **保存**
3. APIキーを追加: Web版の右上の **`+ 新規` → `ログイン`** を開く
   - アイテム名: `<注文番号>`
   - フォルダー: 手順2で作成したフォルダ
   - ユーザー名: 依頼様[管理者]のメールアドレス(例: `example@gmail.com`)
   - パスワード: 空欄でOK
   - 下へスクロールして **`+ フィールドを追加`** をクリック
     - フィールドタイプ: `テキスト`
     - フィールドラベル: `RESEND_API_KEY`
     - 値入力の空欄: `re_xxxxx` (依頼様[管理者]からもらったキー)
   - → **保存**

###  3-3. Cloudflare Pages 初回公開
> **※+500円プラン契約時は** この手順をとばし、代わりに[+500円プラン手順A](#plus500-step-a) を実施する。

**作業者[弊社]のローカルフォルダから、依頼様[管理者]の Cloudflare Pages へ公開する手順。**

#### (1) アカウント設定(`CLOUDFLARE_ACCOUNT_ID`)
   - Windows PowerShell 起動
   (作業が一通り終わるまでPowerShellは閉じない。閉じると `$env:CLOUDFLARE_ACCOUNT_ID` が消えてしまう)。

- `Account ID` と、メールアドレスを確認(誤デプロイを防ぐ)
  1. 下記コマンド実行:
      ```powershell
      npx.cmd wrangler whoami
      > ┌────────────────────────────────┬──────────────────────────────────┐
      > │ Account Name                   │ Account ID                       │
      > ├────────────────────────────────┼──────────────────────────────────┤
      > │ xxxxx@yyyyy.com's Account      │ 00001111222233334444555566667777 │
      > └────────────────────────────────┴──────────────────────────────────┘
      ```
  2. 下記コマンド実行。デプロイ先アカウントを設定:
     ```powershell
     $env:CLOUDFLARE_ACCOUNT_ID = "<コピーしたAccount ID>"
     ```
#### (2) 初回デプロイ実行
プロジェクトのルート (`public/` と `functions/` が並んでいるフォルダ) へ移動して実行します。

```powershell
cd "<案件のローカルプロジェクトフォルダパス>"
# <案件プロジェクト名>は依頼様[管理者]からヒアリングしたはず。
# 2度目以降であれば、↓コマンドで確認できる
npx.cmd wrangler pages project list
npx.cmd wrangler pages deploy public --project-name="<案件プロジェクト名>" --branch=main
```
- 初回は以下のように表示されるため、**`↑` / `↓` キー** で `> Create a new project` を選択
- 続く本番ブランチ名の確認も `main` のまま Enter を押 押下。
  ```text
  ? The project you specified does not exist: "<案件プロジェクト名>". Would you like to create it?
  > Create a new project
  ```
- 完了すると `https://<案件プロジェクト名>.pages.dev` のURLが表示されるので、ブラウザで表示・動作を確認。

> **❌ 絶対NGトラップ**: [Cloudflare ダッシュボード](https://dash.cloudflare.com/) の `Workers & Pages` 右上にある青いボタン **「デプロイを作成する」** からフォルダを手動アップロードしてはいけません。
> - **どうなるか**: ブラウザアップロードは静的ファイル専用となり、`functions/` (バックエンドAPI) が無効化されます。HTML 自体は表示されますが、フォーム送信時だけ `404 / 405` エラーになって動かなくなります。
> - **リカバリ手段**: 万が一ブラウザからアップロードしてしまっても壊れるわけではありません。上記の **`npx.cmd wrangler pages deploy ...` コマンドを PowerShell から再実行** すれば数秒で上書き復旧できます(またはダッシュボードの `デプロイ` 履歴から直前の成功デプロイをロールバックします)。

### 3-4. Turnstile (無料スパム対策) の設定
> **※+500円プラン契約時は**この手順をとばし、代わりに[+500円プラン手順b](#plus500-step-b) を実施する。

- **Turnstile とは**: スパムを自動でブロックしてくれる無料ツール。
- **`Site Key`** (HTMLに貼る公開鍵) と **`Secret Key`** (問い合わせを受け取る裏側プログラム `functions/` や GAS が、Cloudflare へ「スパムでない本物の送信か」を裏側で照合するための秘密鍵) の2つを発行して連携します。

1. [Cloudflare ダッシュボード](https://dash.cloudflare.com/) 左上が対象アカウントになっていることを確認し、左メニュー **`Turnstile`** を開く。
2. 画面右上の白いボタン **「ウィジェットを手動で追加」** をクリックする。
   > **⚠️ 2026年UI注意点**: 大きく目立つ青いボタン **「Spin でセットアップ」** は AI コーディングエージェント自動連携用の別機能なので押しません。必ず白い **「ウィジェットを手動で追加」** を選びます。

   > **リカバリ手段**: 万が一「Spin でセットアップ」を押してしまっても、AIツール連携用の案内画面が開くだけで設定が壊れたり課金されたりしません。ブラウザの「戻る」または左メニュー **`Turnstile`** を押し直し、白い **「ウィジェットを手動で追加」** を選び直せば復旧できます。
3. 以下を入力して「作成」をクリックする:
   - **ウィジェット名**: 分かりやすい識別名(管理画面からの入力なら全角でも可。CLIコマンド実行時は英数字推奨。例: `client-lp-prod`)
   - **ホスト名**: `<案件プロジェクト名>.pages.dev` *(独自ドメイン使用時はそれも追加)*
   - **ウィジェットモード**: `Managed` (管理対象 / 推奨)
4. 発行された2つのキーを控える:
   - **サイトキー (`Site Key`)**: HTMLに貼る公開用キー
      → `public/index.html` の `data-sitekey="..."` に設定。
   - **シークレットキー (`Secret Key`)**: サーバー側検証用の秘密鍵
      → そのまま次の「3-4. Cloudflare 環境変数の設定」へ直接貼り付ける。

### 3-4. Cloudflare 環境変数の設定 & 再デプロイ & 通電確認

#### (1) 環境変数の登録
1. [Cloudflare ダッシュボード](https://dash.cloudflare.com/) (`Workers & Pages` → 対象プロジェクト → **`設定`** タブ → **`変数とシークレット`**) を開く *(対象が `プロダクション` になっていることを確認)*。
2. 右側の **`+ 追加`** から以下の環境変数を登録する:

| 変数名 | タイプ選択 | 設定値 | 備考 |
| :--- | :---: | :--- | :--- |
| `NOTIFY_EMAIL` | **`テキスト`** | `<依頼様[管理者]の受信メールアドレス>` | 平文表示でOKな通知先アドレス |
| `RESEND_API_KEY` | **`シークレット`** | `re_xxxxxxxx...` | 手順 3-1 で控えたキー。**必ず「シークレット」を選択!** |
| `TURNSTILE_SECRET_KEY` | **`シークレット`** | `0x4AAAAAAA...` | 手順 3-3 の Secret Key。**必ず「シークレット」を選択!** |
| `FROM_EMAIL` *(+独自ドメインプランのみ)* | **`テキスト`** | `noreply@独自ドメイン` | Resend `Domains` でのDNS認証完了後のみ追加 |

> **⚠️ 必須チェック**: ドロップダウンの初期値は「テキスト」になっています。`RESEND_API_KEY` と `TURNSTILE_SECRET_KEY` は**必ず「シークレット」へ変更**して保存してください(「テキスト」のままだと管理画面上で値が見えてしまいます)。

##### Resend (問い合わせ通知メール送信サービス) の送信仕様補足 (`Basicプラン` vs `+独自ドメインプラン`)
- **Basicプラン (独自ドメインなし)**:
  - 送信元: `onboarding@resend.dev` 固定。
  - 送信先: **依頼様[管理者]の(Resendに登録した)メールアドレス**。`Reply-To` ヘッダにお客様[消費者]のメールアドレスが自動設定されるため、Gmail 等で「返信」を押せばそのままお客様[消費者]へ返信できます。
- **`+独自ドメインプラン`**: サンクス自動返信メールも可能になります。
  **手順:** Resend 左メニュー `Domains` で独自ドメインを追加 → DNS レコード(TXT / MX / CNAME)を登録 → `Verify` → 上の表の `FROM_EMAIL` を設定。

#### (2) Site Key 反映後の再デプロイ & 通電確認
1. `public/index.html` の `data-sitekey` を手順 3-3 の本番 `Site Key` に更新済みであることを確認し、PowerShell から再デプロイする *(※PowerShell を一度閉じていた場合は、手順 3-2 (1) の `$env:CLOUDFLARE_ACCOUNT_ID = "..."` を再実行してからデプロイする)*:
   ```powershell
   cd "<案件のローカルプロジェクトフォルダパス>"
   npx.cmd wrangler pages deploy public --project-name="<案件プロジェクト名>" --branch=main
   ```
2. 本番URL (`https://<案件プロジェクト名>.pages.dev`) をブラウザで開き、以下を確認する:
   - Turnstile ウィジェットが正常表示・認証されること
   - テスト問い合わせ送信後、完了メッセージが出ること
   - **依頼様[管理者]のメール受信トレイに通知メールが届き**、`Reply-To` にお客様[消費者]のアドレスが入っていること

### 3-5. 納品完了 (招待解除・Bitwarden整理) & 緊急キーローテーション

#### 納品クロージング手順
1. 依頼様[管理者]へ納品
   購入プラットフォームの非公開連絡経路(ココナラのトークルーム / BOOTH の注文詳細メッセージ機能など)で下記情報を送る。
   - 完成サイトURL
   - 納品用ソースコード一式(ZIP)
2. 依頼様[管理者]へ準備ガイド Step 4 の URL ([https://kito2718-lp-guide.pages.dev/#step4](https://kito2718-lp-guide.pages.dev/#step4)) を案内し、ガイドに沿って作業者[弊社]アカウント (`higash2026@gmail.com`) のメンバー権限を削除 (招待解除) してもらう。
3. Bitwarden に作成した依頼様[管理者]の案件アイテム・フォルダ (`<注文番号>`) を削除。

#### ❌緊急セキュリティ対応 (画面共有やスクショでキーが露出してしまった場合)
万が一、作業中のスクリーンショットや画面共有等で `RESEND_API_KEY` または `TURNSTILE_SECRET_KEY` が平文で見えてしまった場合は、以下2分でローテーションできます:

1. **Resend**: [Resend API keys](https://resend.com/api-keys) で新キーを作成 → 古いキーを `Delete API key` (依頼様[管理者]側操作)
2. **Turnstile**: [Cloudflare ダッシュボード](https://dash.cloudflare.com/) の左メニュー `Turnstile` → 対象ウィジェット設定画面で **シークレットキーをローテーション (`Rotate Secret Key`)**
3. **Cloudflare Pages**:
   - [Cloudflare ダッシュボード](https://dash.cloudflare.com/) の `Workers & Pages` → 対象プロジェクト → `設定` タブ → `変数とシークレット` を開く。
   - 新しいキーを必ずタイプ **`シークレット`** として上書き保存する。
   - PowerShell から以下を実行して再デプロイする *(※PowerShell を閉じていた場合は手順 3-2 (1) の `$env:CLOUDFLARE_ACCOUNT_ID` を再設定)*:
     ```powershell
     cd "<案件のローカルプロジェクトフォルダパス>"
     npx.cmd wrangler pages deploy public --project-name="<案件プロジェクト名>" --branch=main
     ```

---

## 4. +500円プランの手順

### V-02: GAS＋スプレッドシート連携＆サンクス自動返信 手動導入手順 (実証済 / 2026-12-15)

`+500円プラン` (独自ドメインなし、スプレッドシート自動追記＋お客様[消費者]へのサンクス自動返信)を構築・導入する手順です。

#### 第3章 (Basicプラン) との進め方の関係
- 「準備ガイド案内 & Bitwarden 登録」の手順は、Basicプランの「手順3-1(準備ガイド案内 & Bitwarden 登録)」で実施済。
- **手順 3-2〜3-4 の代わりに**、本章の **手順 A〜C** を実施する。
- 納品時は **手順 3-5 (招待解除・Bitwarden 整理)** で完了します。
- *(※すでに手順 3-3 で Turnstile を作成済みの場合は、手順 A で作り直さず既存のキーをそのまま利用します)*

#### 仕様・制約(依頼様[管理者]へ事前案内)
- **Google アカウント必須 (パスワード預かり不要)**: Cloudflare 登録アドレスに関わらず、依頼様[管理者]の **Google アカウント(Gmail / Google Workspace)** が必須です。**ただし Google アカウントのパスワードを作業者[弊社]へ共有していただく必要は一切ありません(預かりません)**。Google 側の設定(手順 B)は、作業者[弊社]がお渡しする画像付き公開ガイドを見ながら依頼様[管理者]のブラウザで約10〜15分で実施していただきます。
- **スプレッドシートのシート名**: **`Inquiries`** という名前のシートが自動生成され、`受付日時` / `お名前` / `メールアドレス` / `屋号・会社名` / `ご相談内容` / `送信元` の6列で自動追記されます(2回目以降は同シート末尾へ追記)。
- **自動返信の送信元 (`From`) と無料上限**: サンクス自動返信は、無料 Gmail 枠上限であり、**1日 100通** なので、1件あたり「依頼様[管理者]への通知＋お客様[消費者]へのサンクス自動返信」の2通を消費するため **実質1日50件まで** が無料です(上限超過時はメール送信のみスキップし、スプレッドシート記録は継続します)。

#### 原本スプレッドシート準備 (作業者[弊社]が初回1回だけ作成・全案件共通で使い回し)
- **配布用 `/copy` URL**: `https://docs.google.com/spreadsheets/d/1nD35wI1nevpaDdFbuA9_aBJCPqxIGZ3XvwN-nQ6kez8/copy`
  - 元の編集 URL 例: `https://docs.google.com/spreadsheets/d/1aBcDeFgHiJkLmNoPqRsTuVwXyZ/edit#gid=0`
  - 末尾を書き換えた配布用 URL 例: `https://docs.google.com/spreadsheets/d/1aBcDeFgHiJkLmNoPqRsTuVwXyZ/copy`
- **作成手順 (初回のみ)**:
  1. 作業者[弊社]の Google ドライブで新規スプレッドシートを作成し、**ファイル名** を **`お問い合わせ管理`** にする。
  2. 上部メニュー **`拡張機能 → Apps Script`** を開き、左上のプロジェクト名を `お問い合わせ自動受付GAS` へ変更、エディタ内の `function myFunction() { }` を削除して [`./poc/gas/contact_form_handler.gs`](./poc/gas/contact_form_handler.gs) の全コードを貼り付けて **保存 (`Ctrl + S`)** する *(※作業者[弊社]が作る原本スプレッドシート側では、スクリプト プロパティの入力やデプロイは行わず空のまま保存するだけでOK)*。
  3. スプレッドシート画面に戻り、右上の **`共有`** → 一般的なアクセスを **「リンクを知っている全員」/ 権限「閲覧者」** に設定する。
  4. スプレッドシート URL の末尾 `/edit...` を **`/copy`** に書き換えた URL を、本手順書の「配布用 `/copy` URL」欄へ書き写して保存しておく *(※`contact_form_handler.gs` は紐付け先のシートを自動取得する `SpreadsheetApp.getActiveSpreadsheet()` と、既定値 `AUTO_REPLY_ENABLED = true` に対応済みのため、依頼様[管理者]側のコードコピペ・`SPREADSHEET_ID` 入力を丸ごと省略できます)*。

<a id="plus500-step-a"></a>

#### 手順 A: 作業者[弊社]にて、Turnstile 発行

1. PowerShell を開き、以下のコマンドを実行して Turnstile ウィジェットを作成する(PowerShell での誤解釈を防ぐため引数は必ず `""` で括る):
   ```powershell
   npx.cmd wrangler whoami
   # 左列 Account Name (依頼様[管理者]のメールアドレス) を確認し、右列の Account ID をコピー
   $env:CLOUDFLARE_ACCOUNT_ID = "<コピーしたAccount ID>"

   npx.cmd wrangler turnstile widget create "<案件名>" --domain "<案件プロジェクト名>.pages.dev" --mode managed
   ```
   - **`"<案件名>"`**: Cloudflare 管理画面上で識別するための自由なウィジェット名(例: `"tanaka-salon-lp-turnstile"`)。
   - **`"<案件プロジェクト名>.pages.dev"`**: 手順 3-2 (2) で決める公開URLドメイン。すでに Pages プロジェクトを作成済みの場合は、`npx.cmd wrangler pages project list` または [Cloudflare ダッシュボード](https://dash.cloudflare.com/) の `Workers & Pages` で正確なプロジェクト名を確認して指定する。
2. コマンド出力結果の **`Site Key`** と **`Secret Key`** を控える:
   - **キーの受け渡し方向の違いに注意**: `RESEND_API_KEY` は「依頼様[管理者] → 作業者[弊社]」ですが、`Turnstile Secret Key` は作業者[弊社]が Cloudflare 上で発行して依頼様[管理者]の Google (GAS) 側へ入力してもらう鍵のため、**「作業者[弊社] → 依頼様[管理者]」** へ渡します。
   - **`Site Key`**: 手順 C で作業者[弊社]が `public/index.html` の `data-sitekey` に貼り付ける公開鍵のため、**作業者[弊社]の手元に控えるだけでOK(依頼様[管理者]へ送る必要はありません)**。
   - **依頼様[管理者]へ送る 3 点**: 購入プラットフォームの非公開チャット経路(ココナラ: トークルーム / BOOTH: 注文詳細のメッセージ機能)で以下を送る:
     1. `+500円プラン` GAS設定ガイドの URL (`https://kito2718-lp-guide.pages.dev/gas-setup.html`、または `?order=<注文番号>` 付き URL)
     2. 本手順書の「配布用 `/copy` URL」欄に控えておいた原本スプレッドシートの `/copy` URL
     3. 手順 A-1 で発行した Turnstile **`Secret Key`**

<a id="plus500-step-b"></a>
#### 手順 B: 依頼様[管理者]側 Google 作業 (所要目安: 約 10〜15 分 / 画像付き公開ガイド参照 / パスワード預かり不要)
*(※Google のセキュリティ仕様上、Apps Script の初回「アクセス承認」はアカウント所有者本人しか許可できないため、パスワードを預からず依頼様[管理者]のブラウザで実施していただきます。依頼様[管理者]には画像付き公開ガイド ([https://kito2718-lp-guide.pages.dev/gas-setup.html](https://kito2718-lp-guide.pages.dev/gas-setup.html)) を見て進めてもらい、下記5ステップは作業者[弊社]が質問対応する際の確認用まとめです)*
1. 手順 A-2 で作業者[弊社]から案内された「配布用 `/copy` URL」を開き、**「コピーを作成」** をクリックする(GAS コードが最初から入った状態のスプレッドシートが依頼様[管理者]の Google ドライブへ複製されます)。
2. 複製されたスプレッドシートの上部メニュー **`拡張機能 → Apps Script`** を開く。
3. 左メニュー歯車アイコン (**プロジェクトの設定**) → 最下部 **スクリプト プロパティ** → 「スクリプト プロパティを追加」から以下 **3項目のみ** を登録して保存する:
   - `NOTIFY_EMAIL`: 依頼様[管理者]が通知を受け取るメールアドレス
   - `BRAND_NAME`: 自動返信メールの件名・署名に表示する屋号/サイト名
   - `TURNSTILE_SECRET_KEY`: 作業者[弊社]から共有された Turnstile Secret Key
   - *(※`contact_form_handler.gs` が `SpreadsheetApp.getActiveSpreadsheet()` による紐付けシート自動取得と `AUTO_REPLY_ENABLED = true` を既定動作としているため、`SPREADSHEET_ID` と `AUTO_REPLY_ENABLED` の入力は不要です)*
4. 右上の **`デプロイ → 新しいデプロイ`** をクリックし、左の歯車「種類の選択」から **ウェブアプリ** を選択して設定し、`デプロイ → アクセスを承認` で権限を許可する:
   - `新しい説明文`: 任意で。(例: `問い合わせフォーム初回公開`、空欄でも可)
   - `次のユーザーとして実行`: **`自分`**
   - `アクセスできるユーザー`: **`全員`** *(※「Googleアカウントを持つ全員」ではなく一番下の「全員」)*
   - 「このアプリは Google で確認されていません」画面はリンク文言が英語になることがあるため、左下の **詳細 (`Advanced`)** → **`Go to <プロジェクト名> (unsafe)`** (安全ではないページに移動) をクリックする。
   - **`Select what <プロジェクト名> can access`** のチェック画面では **以下3項目すべてにチェック** を入れて `Continue` (`許可`) をクリックする:
     - `See, edit, create, and delete all your Google Sheets spreadsheets` (シート記録に必須)
     - `Connect to an external service` (Turnstile API との外部通信に必須)
     - `Send email as you` (依頼様[管理者]への通知・お客様[消費者]へのサンクス自動返信メール送信に必須)
5. 画面に表示された **ウェブアプリ URL (`https://script.google.com/macros/s/.../exec`)** をコピーして作業者[弊社]へ共有する。

<a id="plus500-step-c"></a>
#### 手順 C: 作業者[弊社]側 Cloudflare Pages 公開・通電確認 (4点チェック)
1. **Bitwarden への一時メモ (作業を日を跨ぐ場合・納品前に複数回修正する場合のみ)**:
   - 手順 A〜C を即日そのまま続けて完了する場合はメモ不要です。
   - 作業を翌日に持ち越す場合や、納品完了まで控えを残したい場合のみ、Bitwarden の依頼様[管理者]フォルダ (`<注文番号>`) へ以下3点を一時メモします(納品完了時に手順 3-5 に従いフォルダごと削除します):
     - GAS ウェブアプリ URL (`https://script.google.com/macros/s/.../exec` / 手順 B で依頼様[管理者]から共有されたもの)
     - Turnstile `Site Key` (手順 A で発行したもの)
     - Turnstile `Secret Key` (手順 A で発行したもの / 依頼様[管理者]への再案内が必要になった場合の控え)
2. 納品用 LP の `public/index.html` に以下2点を設定する(`functions/` の配置や Cloudflare Pages 側への `RESEND_API_KEY` 設定は不要。`form.js` が `Content-Type: text/plain;charset=utf-8` で送信し、GAS リダイレクト時の CORS プリフライトを回避します):
   - **`data-gas-endpoint`**: 手順 B で依頼様[管理者]から共有された GAS ウェブアプリ URL
   - **`data-sitekey`**: 手順 A で控えた Turnstile `Site Key`
3. PowerShell を開き、対象アカウントとプロジェクト名を確認したうえで公開する(引数の誤解釈防止のため `""` で括る):
   - **対象 Account ID の確認方法**: `npx.cmd wrangler whoami` を実行し、左列 `Account Name` (依頼様[管理者]のメールアドレス) を目視確認して右列の 32 桁をコピーする(または [Cloudflare ダッシュボード](https://dash.cloudflare.com/) 右側の `Account ID` からコピーする)。
   - **`<案件プロジェクト名>` の確認方法**: 新規公開時は依頼様[管理者]と合意した希望名(英小文字・数字・`-`)を指定し、既存更新時は `npx.cmd wrangler pages project list` または [Cloudflare ダッシュボード](https://dash.cloudflare.com/) の `Workers & Pages` 一覧で確認する。
   ```powershell
   cd "<案件のローカルプロジェクトフォルダパス>"
   npx.cmd wrangler whoami
   $env:CLOUDFLARE_ACCOUNT_ID = "<コピーしたAccount ID>"
   npx.cmd wrangler pages deploy public --project-name="<案件プロジェクト名>" --branch=main
   ```
4. 本番URLを開き、お客様[消費者]役として別メールアドレスを入力して1件テスト送信し、以下4点を確認する:
   1. ブラウザ上で CORS エラーが出ず、「お問い合わせを受け付けました。」等の完了表示になること
   2. 依頼様[管理者]のスプレッドシート内にシート名 **`Inquiries`** が自動作成され、1行追記されること
   3. `NOTIFY_EMAIL` 宛てに依頼様[管理者]への通知メール (`Reply-To` にお客様[消費者]のアドレス) が届くこと
   4. お客様[消費者]役の別メールアドレス宛てに **`【自動返信】お問い合わせありがとうございます (<BRAND_NAME>)`** が届くこと

### V-03: 内部SEO・高速化＋OGP画像/ファビコン生成 (未検証)
*(PoC 未実施。検証完了後に手順を追記)*

---

## 5. 商品化前 PoC 検証まとめ (`V-01`〜`V-10`)

商品化 ([`sprint-002.md`](./sprint-002.md) / `PBI-003b`) における各項目の実現性・実測工数・本体/OP採否および検証ログは、PoC まとめドキュメントへ一元化しています。検証が完了して本番手順が確立した項目から、本手順書へ順次組み込みます。

- **検証一覧表・ログ管理先**: **[`POC_SUMMARY_REPORT.md`](./POC_SUMMARY_REPORT.md)**
