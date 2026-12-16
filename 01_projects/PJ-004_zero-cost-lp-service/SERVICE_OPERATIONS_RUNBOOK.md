# [PJ-004/PJ-005共用] ランニングコスト0円サイト 作業手順書(`SERVICE_OPERATIONS_RUNBOOK`)

本番への設置手順書です。

---

## 0. 提供プラン一覧

顧客向けメニューは **Basicプラン** がベース。
オプションについては下記表を参照。

| プラン名 | 構成 | 月額維持費 | お客様[管理者]のGoogle作業 | 運営者メール通知 | 送信者(客)への自動返信 | 位置づけ |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Basicプラン** | ・Cloudflare完結<br/>・独自ドメインなし<br/> (`Pages + Functions + Turnstile + Resend`) | **0円** | **不要** | **あり** (`Reply-To`付で返信可) | なし (`Resend`無料仕様) | 標準<br/>V-00<br/>V-01 |
| **+500円プラン** | **GAS連携型** (`Cloudflare Pages + Google Apps Script`) | **0円** | あり (シート+GAS承認必須) | **あり** (+`Inquiries`シート自動記録) | あり (独自ドメイン不要) | V-02<br/>V-03 |
| **+独自ドメインプラン** | ・Cloudflare完結<br/>・独自ドメイン<br/>・DNS認証代行 | 0円 (ドメイン年1,500〜2,000円実費) | **不要** | **あり** | **あり** (`noreply@独自ドメイン`) | V-05<br/>V-10 |
| ここから↓は検討中<br/>**OPプラン** | アクセス解析 / お引っ越し / 英語ページ / 特急 等 | 0円〜 (内容により要見積) | 内容による | **あり** | プランに準拠 | V-04<br/>V-06<br/>V-07<br/>V-08<br/>V-09 |

> **⚠️ 超重要ポイント**
> **Basicプラン** と **+独自ドメインプラン** はブラウザのドラッグ&ドロップでは公開できません (`/functions` が動かないため)。
> `+500円プラン` (GAS連携型) と含めて手順を統一するため、全プランで開発者PCからコマンド (`npx.cmd wrangler pages deploy`) で代理公開します。

---

## 1. 事前準備 (必要なもの)

### お客様[管理者]側に用意してもらうもの
- メールアドレス(Googleアカウント推奨) ... ※SMS/クレジットカード不要
- `RESEND_API_KEY` ... 問い合わせメールを送信するための専用キー (`Sending access`)。準備ガイドを1本化して運用をシンプルにするため、**全プラン共通**で準備ガイドの途中で発行してもらい受け取る(`+500円プラン` では技術上 GAS の `MailApp` で送信するため Cloudflare Pages 側への設定は行わず、納品時に Bitwarden の顧客フォルダごと削除する)。
- `+500円プラン` ... Google アカウント (スプレッドシート作成＋GAS承認)
- `+独自ドメインプラン` ... 独自ドメイン名とドメイン管理画面への招待/設定許可

### 開発者(自社)側に用意するもの
- Windows PowerShell + Node.js (`npx.cmd wrangler` が動く環境)「どのPCでも作業可」
- Bitwarden(認証情報・APIキー管理用)「別PCでもログインで同期可能」
- 開発用メールアドレス: higash2026@gmail.com (お客様[管理者]からメンバー招待を受け取るアドレス)

---

## 2. Bitwarden管理ルール
お客様データを安全に保持/廃棄するためにBitwardenを使用します。
- 開発者(弊社)系情報は直下で。
- お客様(管理者)系情報はフォルダで。(命名規則: C日付_顧客名)

---

## 3. Basicプランの手順

### 3-1. お客様への準備ガイド案内 & Bitwarden 登録
お客様へは下記URLの準備ガイドを案内し、準備の実施を促す。
- 準備ガイドURL: https://kito2718-lp-guide.pages.dev/

完了したら下記が届くはず。届かなければ催促する。
- Cloudflare のメンバー招待(Step 2 の結果、Cloudflare から招待メールが届く)
- `RESEND_API_KEY` (`re_...` / Step 3 の返信テンプレートで届く)
- 通知先メールアドレス(Step 3 の返信テンプレートで届く / Resend に登録したお客様のアドレス)

#### Bitwardenへ`RESEND_API_KEY`を登録しとく
お客様から受け取った `RESEND_API_KEY` を紛失しないようにBitwardenへ登録する。
1. [Bitwarden](https://vault.bitwarden.com/#/login) へログイン
   - ID: `higash2026@gmail.com` / Password: 16桁のパスワード
2. フォルダ作成: Web版の右上の **`+ 新規` → `フォルダ`** (ブラウザ拡張機能では右下 `+` → `フォルダ`) を開く
   - フォルダー名: `Cyyyymmdd_お客様名`
   - Nest folder under: `None`
   - → **保存**
3. APIキーを追加: Web版の右上の **`+ 新規` → `ログイン`** を開く
   - アイテム名: `Cyyyymmdd_お客様名`
   - フォルダー: 手順2で作成したフォルダ
   - ユーザー名: お客様のメールアドレス(例: `example@gmail.com`)
   - パスワード: 空欄でOK
   - 下へスクロールして **`+ フィールドを追加`** をクリック
     - フィールドタイプ: `テキスト`
     - フィールドラベル: `RESEND_API_KEY`
     - 値入力の空欄: `re_xxxxx` (お客様からもらったキー)
   - → **保存**

### 3-2. Cloudflare Pages 初回公開

開発者[弊社]のローカルフォルダから直接お客様[管理者]の Cloudflare Pages へ公開する手順。

#### (1) 対象アカウントの確認 (`CLOUDFLARE_ACCOUNT_ID`)
開発者[弊社]が、間違ったアカウントにデプロイしないよう PowerShell で毎回 Account ID を確認する。

1. Cloudflare ダッシュボード左上の **`デフォルトアカウント ↕`** で対象アカウントを選択。
2. `Workers & Pages` 画面の右側「アカウントの詳細」にある **`Account ID`** をコピー。
3. PowerShell で以下を実行する:
   ```powershell
   $env:CLOUDFLARE_ACCOUNT_ID = "<コピーしたAccount ID>"
   ```

#### (2) 初回デプロイ実行
プロジェクトのルート (`public/` と `functions/` が並んでいるフォルダ) へ移動し、実行します。

```powershell
npx.cmd wrangler pages deploy public --project-name=<案件プロジェクト名> --branch=main
```

- 初回は以下のように聞かれるので **`Create a new project`** を選択し、本番ブランチ名は **`main`** のまま Enter を押す。
  ```text
  ? The project you specified does not exist: "<案件プロジェクト名>". Would you like to create it?
  > Create a new project
  ```
- 完了すると `https://<案件プロジェクト名>.pages.dev` のURLが表示されるので、ブラウザで表示・動作を確認する。

> **❌ 絶対NGトラップ**: Cloudflare 管理画面の `Workers & Pages` 右上にある青いボタン **「デプロイを作成する」** からフォルダを手動アップロードしてはいけません。ブラウザアップロードは静的ファイル専用となり、`functions/` (バックエンドAPI) が無効化されてフォーム送信が `404 / 405` で動かなくなります。再デプロイ時も**必ず上記 `npx.cmd wrangler pages deploy` コマンド**を使ってください。

### 3-3. Turnstile (無料スパム対策) の設定

1. Cloudflare ダッシュボード左上が対象アカウントになっていることを確認し、左メニュー **`Turnstile`** を開く。
2. 画面右上の白いボタン **「ウィジェットを手動で追加」** をクリックする。
   - **⚠️ 2026年UI注意点**: 大きく目立つ青いボタン **「Spin でセットアップ」** は AI コーディングエージェント自動連携用の別機能なので押しません。必ず白い **「ウィジェットを手動で追加」** を選びます。
3. 以下を入力して「作成」をクリックする:
   - **ウィジェット名**: 分かりやすい識別名 (例: `client-lp-prod`)
   - **ホスト名**: `<案件プロジェクト名>.pages.dev` *(独自ドメイン使用時はそれも追加)*
   - **ウィジェットモード**: `Managed` (管理対象 / 推奨)
4. 発行された2つのキーを控える:
   - **サイトキー (`Site Key`)**: HTMLに貼る公開用キー (`public/index.html` の `data-sitekey="..."` を差し替え)
   - **シークレットキー (`Secret Key`)**: サーバー側検証用の秘密鍵 → そのまま次の「3-4. Cloudflare 環境変数の設定」へ直接貼り付ける(手元へ残す場合は手順 3-1 の顧客 Bitwarden フォルダへメモし、納品後に削除する)

### 3-4. Cloudflare 環境変数の設定 & 再デプロイ & 通電確認

1. Cloudflare ダッシュボード (`Workers & Pages` → 対象プロジェクト → **`設定`** タブ → **`変数とシークレット`**) を開く *(対象が `プロダクション` になっていることを確認)*。
2. 右側の **`+ 追加`** から以下の環境変数を登録する:

| 変数名 | タイプ選択 | 設定値 | 備考 |
| :--- | :---: | :--- | :--- |
| `NOTIFY_EMAIL` | **`テキスト`** | `<お客様[管理者]の受信メールアドレス>` | 平文表示でOKな通知先アドレス |
| `RESEND_API_KEY` | **`シークレット`** | `re_xxxxxxxx...` | 手順 3-1 で控えたキー。**必ず「シークレット」を選択!** |
| `TURNSTILE_SECRET_KEY` | **`シークレット`** | `0x4AAAAAAA...` | 手順 3-3 の Secret Key。**必ず「シークレット」を選択!** |
| `FROM_EMAIL` *(+独自ドメインプランのみ)* | **`テキスト`** | `noreply@独自ドメイン` | Resend `Domains` でのDNS認証完了後のみ追加 |

> **⚠️ 必須チェック**: ドロップダウンの初期値は「テキスト」になっています。`RESEND_API_KEY` と `TURNSTILE_SECRET_KEY` は**必ず「シークレット」へ変更**して保存してください(「テキスト」のままだと管理画面上で値が見えてしまいます)。

#### Resend 送信仕様の補足 (`Basicプラン` vs `+独自ドメインプラン`)
- **Basicプラン (独自ドメインなし)**: 送信元は `onboarding@resend.dev` 固定、送信先は **Resend に登録したお客様[管理者]のメールアドレス宛てのみ** 送信可能です。`Reply-To` ヘッダに問い合わせ者のメールアドレスが自動設定されるため、Gmail 等で「返信」を押せばそのまま問い合わせ者へ返信できます。
- **`+独自ドメインプラン` (OP)**: Resend 左メニュー `Domains` で独自ドメインを追加して DNS レコード (TXT / MX / CNAME) を登録・`Verify` し、上の表の `FROM_EMAIL` を設定すると問い合わせ者へのサンクス自動返信メールも有効になります。

3. `public/index.html` の `data-sitekey` を手順 3-3 の本番 `Site Key` に更新済みであることを確認し、PowerShell から再デプロイする:
   ```powershell
   npx.cmd wrangler pages deploy public --project-name=<案件プロジェクト名> --branch=main
   ```
4. 本番URL (`https://<案件プロジェクト名>.pages.dev`) をブラウザで開き、以下を確認する:
   - Turnstile ウィジェットが正常表示・認証されること
   - テスト問い合わせ送信後、完了メッセージが出ること
   - **お客様[管理者]のメール受信トレイに通知メールが届き**、`Reply-To` に送信者アドレスが入っていること

### 3-5. 納品完了 (招待解除・Bitwarden整理) & 緊急キーローテーション

#### 納品クロージング手順
1. 完成サイトURLおよび機密情報を含まない納品用ソースコード一式 (ZIP) をココナラのトークルームでお客様[管理者]へ納品する。
2. お客様[管理者]側で Cloudflare ダッシュボード **`アカウントを管理 → 設定 → Access management → Account members`** を開き、準備ガイドの **Step 4** に沿って開発者アカウントを削除 (権限解除) してもらう。
3. 開発者側のローカル環境変数 (`$env:CLOUDFLARE_ACCOUNT_ID`) をクリアし、Bitwarden に作成した顧客案件アイテム・フォルダ (`Cyyyymmdd_お客様名`) をゴミ箱へ削除して手元の控えを整理・納品完了。
   - *(補足: 2026-12-13 実機検証にて、削除後は開発者側から対象アカウントへアクセス不可になること、および納品後の保守依頼時にもお客様[管理者]から再度メンバー招待してもらえば安全に作業再開できることを実証済み。)*

#### 緊急セキュリティ対応 (画面共有やスクショでキーが露出してしまった場合)
万が一、作業中のスクリーンショットや画面共有等で `RESEND_API_KEY` または `TURNSTILE_SECRET_KEY` が平文で見えてしまった場合は、以下2分でローテーションできます:

1. **Resend**: `API keys` で新キーを作成 → 古いキーを `Delete API key` (お客様側操作)
2. **Turnstile**: 対象ウィジェット設定画面で **シークレットキーをローテーション (`Rotate Secret Key`)**
3. **Cloudflare Pages**: `設定 → 変数とシークレット` で新しいキーを必ずタイプ **`シークレット`** として上書き保存し、`npx.cmd wrangler pages deploy public --project-name=<案件プロジェクト名> --branch=main` で再デプロイする

### 3-6. (メンテ情報) 準備ガイドを更新した時の再デプロイ手順(自社運用)
- **対象ソース(github)**: https://github.com/kito2718/automatic-sub-job.git
  - `01_projects/PJ-004_zero-cost-lp-service/src/client-guide/index.html`
  - `01_projects/PJ-004_zero-cost-lp-service/src/client-guide/images/*.png`
- **公開URL**: [https://kito2718-lp-guide.pages.dev/](https://kito2718-lp-guide.pages.dev/)
- **プロジェクト名**: `kito2718-lp-guide` ※引数 `--project-name=kito2718-lp-guide` で必要になる。
- **自社 Cloudflare アカウント**: higash2026@gmail.com
- htmlソースコードの更新手順:
  ```powershell
  cd "自分のパス\automatic-sub-job\01_projects\PJ-004_zero-cost-lp-service"

  npx.cmd wrangler whoami
  # d7bfaccd48922c8c46ec33f91c4dfaf6 ← この値が"自社Account ID"になる

  $stage = "$env:TEMP\kito2718-lp-guide-deploy"
  if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
  New-Item -ItemType Directory -Path "$stage\images" -Force | Out-Null
  Copy-Item ".\src\client-guide\index.html" "$stage\index.html" -Force
  Copy-Item ".\src\client-guide\images\*.png" "$stage\images\" -Force
  $env:CLOUDFLARE_ACCOUNT_ID = "d7bfaccd48922c8c46ec33f91c4dfaf6"
  npx.cmd wrangler pages deploy $stage --project-name=kito2718-lp-guide --branch=main
  ```

---

## 4. +500円プランの手順

### V-02: GAS＋スプレッドシート連携＆サンクス自動返信 手動導入手順 (実証済 / 2026-12-15)

`+500円プラン` (独自ドメインなし・月額維持費0円、スプレッドシート自動記録＋送信者向けサンクス自動返信を実現する方式)を構築・導入する手順。

#### 仕様・制約サマリー (お客様へ事前案内)
- **準備ガイドは全プラン共通・Google アカウント必須**: 準備ガイドの分岐を防ぐため、手順 3-1 と同じく準備ガイド (https://kito2718-lp-guide.pages.dev/) を最後まで実施してもらい `RESEND_API_KEY` もそのまま受け取ります(技術上のメール送信は GAS の `MailApp.sendEmail` が担うため、`+500円プラン` では受け取った `RESEND_API_KEY` を Cloudflare Pages へ設定せず、納品時に Bitwarden から削除します。将来 `+独自ドメインプラン` 等へ切替える際にも流用可能です)。また、Cloudflare 登録アドレスに関わらず **Google アカウント (Gmail / Google Workspace)** が必須です。
- **スプレッドシートのシート名**: 初回のフォーム送信時に、対象スプレッドシート内に **`Inquiries`** という名前のシートが自動生成され、`受付日時` / `お名前` / `メールアドレス` / `屋号・会社名` / `ご相談内容` / `送信元` の6列で自動追記されます(2回目以降は同シート末尾へ追記)。
- **自動返信の送信元 (`From`) と無料上限**: サンクス自動返信の送信元アドレスは、GAS をデプロイした Google アカウントのメールアドレスになります(表示名 `BRAND_NAME` のみ任意指定可)。無料 Gmail 枠の上限は **1日 100通** で、1件あたり「管理者通知＋サンクス自動返信」の2通を消費するため **実質1日50件まで** 無料です(上限超過時はメール送信のみスキップし、スプレッドシート記録は継続します)。

#### 手順 A: 制作者側 Cloudflare 事前準備 (Turnstile 発行)
1. お客様の Cloudflare ダッシュボード(招待済み環境)で **`Turnstile → ウィジェットを手動で追加`** を開く(または `npx.cmd wrangler turnstile widget create <案件名> --domain <案件プロジェクト名>.pages.dev --mode managed`)。
2. **`Site Key`** と **`Secret Key`** を取得し、`Secret Key` のみを安全なチャット経路でお客様へ連携する。

#### 手順 B: お客様側 Google 手動作業 (実測目安: 約3分 / パスワード預かり不要)
1. Google スプレッドシートを新規作成し、分かりやすいタイトル(例: `お問い合わせ管理`)を付ける。ブラウザの URL (`/spreadsheets/d/<ここがID>/edit`) から **`SPREADSHEET_ID`** を控える。
   - *(※コード上はコンテナバインド時の `getActiveSpreadsheet()` フォールバックもありますが、確実性のため `SPREADSHEET_ID` の明示設定を推奨します)*
2. スプレッドシート上部メニュー **`拡張機能 → Apps Script`** を開く。
3. 左上の「無題のプロジェクト」を任意のプロジェクト名へ変更し、エディタ(`コード.gs`)内の `function myFunction() { }` をすべて削除して [`./poc/gas/contact_form_handler.gs`](./poc/gas/contact_form_handler.gs) の全コードを貼り付け、**保存 (`Ctrl + S`)** する。
4. 左メニュー歯車アイコン (**プロジェクトの設定**) → 最下部 **スクリプト プロパティ** → 「スクリプト プロパティを追加」から以下5項目を登録して保存する:
   - `SPREADSHEET_ID`: 手順1で控えたスプレッドシートID
   - `NOTIFY_EMAIL`: 管理者通知を受け取るメールアドレス
   - `AUTO_REPLY_ENABLED`: `true`
   - `BRAND_NAME`: 自動返信メールの件名・署名に表示する屋号/サイト名
   - `TURNSTILE_SECRET_KEY`: 制作者から共有された Turnstile Secret Key
5. 右上の **`デプロイ → 新しいデプロイ`** をクリックし、左の歯車「種類の選択」から **ウェブアプリ** を選択して以下を設定する:
   - `新しい説明文`: 任意のメモ (例: `問い合わせフォーム初回公開`、空欄でも可)
   - `次のユーザーとして実行`: **`自分`**
   - `アクセスできるユーザー`: **`全員`** *(※「Googleアカウントを持つ全員」ではなく一番下の「全員」)*
6. **`デプロイ → アクセスを承認`** をクリックし、対象 Google アカウントを選択する:
   - 「このアプリは Google で確認されていません」画面はリンク文言が英語になることがあるため、左下の **詳細 (`Advanced`)** → **`Go to <プロジェクト名> (unsafe)`** (安全ではないページに移動) をクリックする。
   - **`Select what <プロジェクト名> can access`** のチェック画面では **以下3項目すべてにチェック** を入れて `Continue` (`許可`) をクリックする:
     - `See, edit, create, and delete all your Google Sheets spreadsheets` (シート記録に必須)
     - `Connect to an external service` (Turnstile API との外部通信に必須)
     - `Send email as you` (管理者通知・サンクス自動返信メール送信に必須)
7. 画面に表示された **ウェブアプリ URL (`https://script.google.com/macros/s/.../exec`)** をコピーして制作者へ共有する。

#### 手順 C: 制作者側 Cloudflare Pages 公開・通電確認 (4点チェック)
1. *(任意メモ)* 必要に応じて Bitwarden の顧客フォルダ (`Cyyyymmdd_お客様名`) へ共有された GAS ウェブアプリ URL 等をメモする。
2. 納品用 LP の `index.html` で `data-gas-endpoint` に共有された GAS ウェブアプリ URL、`data-sitekey` に手順 A の Turnstile `Site Key` を設定する(`functions/` の配置や Cloudflare Pages 側への `RESEND_API_KEY` 設定は不要。`form.js` が `Content-Type: text/plain;charset=utf-8` で送信し、GAS リダイレクト時の CORS プリフライトを回避します)。
3. PowerShell で `$env:CLOUDFLARE_ACCOUNT_ID = "<対象Account ID>"` を設定し、`npx.cmd wrangler pages deploy public --project-name=<案件プロジェクト名> --branch=main` で公開する。
4. 本番URLを開き、送信者役として別メールアドレスを入力して1件テスト送信し、以下4点を確認する:
   1. ブラウザ上で CORS エラーが出ず、「お問い合わせを受け付けました。」等の完了表示になること
   2. お客様のスプレッドシート内にシート名 **`Inquiries`** が自動作成され、1行追記されること
   3. `NOTIFY_EMAIL` 宛てに管理者通知メール (`Reply-To` に送信者アドレス) が届くこと
   4. 送信者側の別メールアドレス宛てに **`【自動返信】お問い合わせありがとうございます (<BRAND_NAME>)`** が届くこと

### V-03: 内部SEO・高速化＋OGP画像/ファビコン生成 (未検証)
*(PoC 未実施。検証完了後に手順を追記)*

---

## 5. 商品化前 PoC 検証まとめ (`V-01`〜`V-10`)

商品化 ([`sprint-002.md`](./sprint-002.md) / `PBI-003b`) における各項目の実現性・実測工数・本体/OP採否および検証ログは、PoC まとめドキュメントへ一元化しています。検証が完了して本番手順が確立した項目から、本手順書へ順次組み込みます。

- **検証一覧表・ログ管理先**: **[`POC_SUMMARY_REPORT.md`](./POC_SUMMARY_REPORT.md)**
