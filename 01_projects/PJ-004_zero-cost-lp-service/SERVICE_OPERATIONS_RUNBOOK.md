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
  - 共通レスポンスヘッダミドルウェア (noindex付与): `01_projects/PJ-004_zero-cost-lp-service/src/client-guide/functions/_middleware.js`
  - 暗号化キー通知API: `01_projects/PJ-004_zero-cost-lp-service/src/client-guide/functions/api/notify-key.js`
  - 専用URL発行ツール: `01_projects/PJ-004_zero-cost-lp-service/tools/make_guide_url.mjs`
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

## 2. 提供プラン一覧

依頼様[管理者]向けメニューは **Basicプラン** がベース。
オプションについては下記表を参照。

| プラン名 | 構成 | 月額維持費 | 依頼様[管理者]のGoogle作業 | 依頼様[管理者]への通知 | お客様[消費者]への自動返信 | 位置づけ |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Basicプラン** | ・Cloudflare完結<br/>・独自ドメインなし<br/> (`Pages + Functions + Turnstile + Resend`) | **0円** | **不要** | **あり** (`Reply-To`付で返信可) | なし (`Resend`無料仕様) | 標準<br/>V-00<br/>V-01<br/>V-03 |
| **+500円プラン** | **GAS連携型** (`Cloudflare Pages + Google Apps Script`) | **0円** | あり (シート+GAS承認必須) | **あり** (+`Inquiries`シート自動記録) | あり (独自ドメイン不要) | V-02 |
| **+独自ドメインプラン** | ・Cloudflare完結<br/>・独自ドメイン<br/>・DNS認証代行 | 0円 (ドメイン年1,500〜2,000円実費) | **不要** | **あり** | **あり** (`noreply@独自ドメイン`) | V-05<br/>V-10 |
| ここから↓は検討中<br/>**OPプラン** | アクセス解析 / お引っ越し / 英語ページ / 特急 等 | 0円〜 (内容により要見積) | 内容による | **あり** | - | V-04<br/>V-06<br/>V-07<br/>V-08<br/>V-09 |

---

## 3. 事前準備 (必要なもの)

### 依頼様[管理者]側に用意してもらうもの
- サイト英語名(例: "tanaka-salon-lp" / "https://xxxxx.pages.dev/"のxxxxxの部分になる)。
- メールアドレス
- `RESEND_API_KEY` ... 問合せメールを送信するための専用キー。Basicプラン準備ガイド完了で受け取る。※実は`+500円プラン`では不要。
  [送受信情報]
  - Basicプラン(独自ドメインなし)
    - From: onboarding@resend.dev, To: 依頼様[管理者], Reply-To(返信先): お客様[消費者]
  - +独自ドメインプラン
    - ① 問い合わせ通知　 → From: 依頼様[管理者], To: 依頼様[管理者], Reply-To(返信先): お客様[消費者]
    - ② サンクス自動返信 → From: 依頼様[管理者], To: お客様[消費者], Reply-To(返信先): 依頼様[管理者]
- `+500円プラン`かどうか ... 依頼様[管理者]でGAS系作業をやってもらう必要がある。
- `+独自ドメインプラン`かどうか ... `+500円プラン`は不要になる。

### 作業者[弊社]側に用意するもの
- Node.js(`npx.cmd wrangler`)が動く環境ならどのPCでも作業可。
- Bitwarden(認証情報・APIキー管理用) ... 別PCでもログインで同期可能。
- 作業者[弊社]メールアドレス: higash2026@gmail.com (依頼様[管理者]からメンバー招待してもらう必要がある)

---

## 4. 注文番号を採番する
基本的には higash2026@gmail.com に第一段階メールを受信すると、スプレッドシートに自動追加する。

### 採番ルール
- 形式: **`[CC|BT|HG]-YYYYMMDD-NNN`** (例: `HG-20261219-001`)
  - `CC`: ココナラ / `BT`: BOOTH / `HG`: 自社販促サイト
  - `YYYYMMDD`: 受注日 (8桁)
  - `NNN`: 同一チャネル・同一日の 3 桁連番 (`001`〜)

### 管理方式 (`Gmail → Google スプレッドシート`)
- `higash2026@gmail.com` の Gmail で第 1 段階メール (購入通知メール) を受信したら、同アカウントの Google スプレッドシート **`PJ-004_受注管理台帳`** (シート名: **`Orders`**) の末尾行へ追記して自動採番・一元管理する。

### スプレッドシート列構成 (`Orders` シート / A〜L列)
| 列 | 項目名 | 入力 / 数式 (2行目の例) | 説明 |
| :---: | :--- | :--- | :--- |
| `A` | 注文番号 | `=IF(OR(B2="",C2=""),"",C2&"-"&TEXT(B2,"yyyymmdd")&"-"&TEXT(COUNTIFS($B$2:B2,B2,$C$2:C2,C2),"000"))` | 自動採番 (`[CC|BT|HG]-YYYYMMDD-NNN`) |
| `B` | 受注日 | `YYYY/MM/DD` (`Ctrl + ;`) | 購入通知メールの受信日 |
| `C` | チャネルコード | プルダウン (`CC` / `BT` / `HG`) | `CC`=ココナラ / `BT`=BOOTH / `HG`=自社 |
| `D` | 元注文番号 | 手入力 | ココナラトークルームID / BOOTH注文番号 / 自社決済ID |
| `E` | プラン | プルダウン (`Basic` / `+500円` / `+独自ドメイン`) | 契約プラン |
| `F` | 依頼様[管理者]名 | 手入力 | 購入アカウント名・ニックネーム |
| `G` | ステータス | プルダウン (`1.ガイド送付待` / `2.準備完了待` / `3.制作・設置中` / `4.納品・解除待` / `5.完了` / `キャンセル`) | 進捗管理 |
| `H` | Basic準備ガイドURL | `=IF(A2="","","https://kito2718-lp-guide.pages.dev/?order="&A2)` | 注文番号自動入力付き URL (`make_guide_url.mjs` で `sig` 付与も可) |
| `I` | +500円GASガイドURL | `=IF(A2="","","https://kito2718-lp-guide.pages.dev/gas-setup.html?order="&A2)` | `+500円プラン` 案内用 URL |
| `J` | 納品時Step4 URL | `=IF(A2="","","https://kito2718-lp-guide.pages.dev/?order="&A2&"#step4")` | 納品時の招待解除案内用 URL |
| `K` | 初回案内メッセージ | `=IF(A2="","","ご購入ありがとうございます。以下の専用準備ガイドに沿って事前準備をお願いいたします。"&CHAR(10)&H2&CHAR(10)&"※手順2の招待先メールアドレス: higash2026@gmail.com")` | トークルーム / メッセージ欄へのコピペ用 |
| `L` | 備考 | 手入力 | 希望サイト英語名など |

### 運用ルール・注意点
- **末尾追記・行削除禁止**: 新規受注は必ず **末尾行へ追記** し、採番済みの過去行は削除しない (行削除すると `COUNTIFS` による以降の連番がずれるため、キャンセル時は G 列を `キャンセル` に変更する)。
- **BOOTH 固定ファイル運用**: BOOTH のダウンロード商品に添付する固定ファイル (`はじめに.txt` 等) にはガイド URL を載せず、「担当より BOOTH のメッセージ欄で専用 URL をお送りします」と案内し、ココナラと同じ個別メッセージ送付へ統一してオペミスを防ぐ。
- **セキュリティ厳守**: スプレッドシートには **`RESEND_API_KEY` や `TURNSTILE_SECRET_KEY` 等の秘密鍵を絶対に記載しない** (秘密鍵は Bitwarden のみで管理)。
- **将来の自動化**: 第 1 段階の購入通知メールには秘密情報が含まれないため、受注増加時は `higash2026@gmail.com` の GAS 時間主導トリガーで Gmail を検知し、`Orders` シート末尾へ自動追記する拡張が可能。

---

## 5. Bitwarden管理ルール
依頼様[管理者]のデータを安全に保持/廃棄するためにBitwardenを使用します。
- 作業者[弊社]系情報は直下で。
- 依頼様[管理者]系情報はフォルダで。(命名規則: <注文番号> / 例: HG-20261219-001)

---

## 3. Basicプランの手順

### 3-1. 依頼様[管理者]への準備ガイド案内
**URL (`https://kito2718-lp-guide.pages.dev/`) のみは非推奨。**
(それでもURLのみを通知する場合は、注文番号を依頼様[管理者]が手入力してもらう必要がある。)
1. プロジェクトルート(`01_projects\PJ-004_zero-cost-lp-service`) で `node tools/make_guide_url.mjs <注文番号>` を実行する(Basic用 / Step 4解除用 / `+500円プラン` GAS用 の 3 URL が出力される)。
2. 準備ガイドの URL (通常 URL または注文番号付き URL) を、購入プラットフォームの非公開連絡経路(ココナラのトークルーム / BOOTH の注文詳細メッセージ欄)で依頼様[管理者]へ送付する。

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
