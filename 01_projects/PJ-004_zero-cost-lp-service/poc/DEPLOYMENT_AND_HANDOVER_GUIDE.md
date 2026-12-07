# PJ-004 PoC デプロイ & クライアント引き渡し手順書

このガイドは、`poc/` フォルダのテンプレートを **実際のクラウド環境 (Cloudflare Pages / Turnstile / Google Apps Script)** に載せて通電確認 (`PBI-002`) するための手順書です。
ローカルのPC上で完結せず、本番と同じインターネット上の無料枠を使ってテストすることを目的としています。

---

## 0. 全体構成と費用内訳 (2026年時点の確認値)

本 PoC では、クライアントの希望に合わせて **2つのバックエンド方式** を切り替えられるようにしています (`poc/public/form.js` は設定されたURLで自動判別します)。

| 比較項目 | パターンA: GAS + スプレッドシート | パターンB: Cloudflare Pages Functions + Resend |
| :--- | :--- | :--- |
| **月額固定費** | **0円** | **0円** |
| **顧客側のGoogle作業** | 必要 (GAS・シート作成) | **不要** (Cloudflare 管理画面内で完結) |
| **問い合わせの自動保存** | **スプレッドシートへ自動蓄積** | メール受信のみ (別途DBを付けない場合) |
| **無料枠の上限** | `MailApp` **100通/日** / `UrlFetch` 2万回/日 | Resend **月3,000通・日100通** / Functions 10万req/日 |
| **Pages デプロイ方法** | 管理画面ドラッグ&ドロップでOK | **Git連携** または **Wrangler CLI (`npx wrangler pages deploy`)** 必須 |
| **送信先・自動返信の制約** | 送信先制約なし | 独自ドメイン未認証 (`onboarding@resend.dev`) 時は **Resend登録アドレス宛のみ送信可** (客への自動返信不可) |
| **向いている納品形態** | データ納品・顧客自身でシート管理したい案件 | **制作者がメンバー招待で公開する「丸投げ代行パック」** |

### 共通コンポーネント費用

| コンポーネント | 採用サービス | 月額固定費 | 無料枠の上限・注意点 |
| :--- | :--- | :---: | :--- |
| **Webホスティング** | Cloudflare Pages | **0円** | 商用利用OK、静的転送量・リクエスト無制限、ビルド月500回、独自ドメイン最大100 |
| **スパム対策** | Cloudflare Turnstile | **0円** | 認証リクエスト無制限、ウィジェット最大20個/アカウント |
| **ドメイン (任意)** | `*.pages.dev` サブドメイン | **0円** | 独自ドメイン (`example.com` 等) を使う場合のみ年1,500〜2,000円程度が実費 |

---

## 1. 事前テスト (ローカルでの確認)

PowerShell または任意のターミナルで以下を実行し、自動テストが全件 PASS することを確認します。

```powershell
node --test "01_projects/PJ-004_zero-cost-lp-service/poc/tests/test_lp_form.mjs"
```

---

## 2. ステップ1: Cloudflare Pages への公開 (約5分)

ビルドコマンドは不要 (`HTML/CSS/JS` をそのまま配信) です。

1. [Cloudflare Dashboard](https://dash.cloudflare.com/) に無料アカウントでログインします。
2. 左メニュー **Workers & Pages** → **Create** → **Pages** タブ → **Upload assets (アセットをアップロード)** を選びます。
   - *(Git連携を使う場合は GitHub リポジトリを指定し、Build command 空欄 / Build output directory を対象パスに設定)*
3. プロジェクト名 (例: `kito-lp-poc`) を入力し、**`poc/public/` フォルダの中身** (`index.html`, `styles.css`, `form.js`) をドラッグ&ドロップして **Deploy site** をクリックします。
4. 発行された URL (例: `https://kito-lp-poc.pages.dev`) をブラウザで開き、画面が表示されることを確認します。

---

## 3. ステップ2: Cloudflare Turnstile の設定 (約3分)

スパム送信を防ぐため、Google reCAPTCHA の代わりに無料かつ高速な Turnstile を設定します。

1. Cloudflare ダッシュボード左メニュー **Turnstile** → **Add widget** をクリックします。
2. 以下を入力します:
   - **Widget name**: `kito-lp-poc`
   - **Hostname Management**: ステップ1で発行されたホスト名 (`kito-lp-poc.pages.dev`) を追加
     - *(ローカル確認もしたい場合は `localhost` も追加)*
   - **Widget Mode**: `Managed` (推奨)
3. 作成後に表示される **Site Key** と **Secret Key** を控えます (Bitwarden 等に一時保管)。

---

## 4. ステップ3: GAS バックエンドのデプロイ (約10分)

1. Google ドライブで新規 **Google スプレッドシート** を作成します (例: `LP問い合わせ受信ログ`)。URLの `/d/【ここがスプレッドシートID】/edit` 部分を控えます。
2. スプレッドシートのメニュー **拡張機能** → **Apps Script** を開きます。
3. エディタの `コード.gs` の中身をすべて消し、`poc/gas/contact_form_handler.gs` の内容を貼り付けて保存します。
4. 左歯車アイコン (**プロジェクトの設定**) → **スクリプト プロパティ** に以下の3つを追加して保存します:
   - `SPREADSHEET_ID`: 手順1で控えたID
   - `NOTIFY_EMAIL`: 通知を受け取るメールアドレス
   - `TURNSTILE_SECRET_KEY`: ステップ2の Secret Key
5. 右上の **デプロイ** → **新しいデプロイ** をクリックします:
   - 種類の選択: **ウェブアプリ**
   - 次のユーザーとして実行: **自分**
   - アクセスできるユーザー: **全員** (※これを選ばないと外部Webサイトから送信できません)
6. 初回のみ Google の権限承認画面が出るため、「詳細」→「(安全ではないページ) に移動」→「許可」をクリックします。
7. 発行された **ウェブアプリ URL** (`https://script.google.com/macros/s/.../exec`) を控えます。

---

## 5. ステップ4: フロントエンド設定の反映と疎通テスト (約5分)

1. `poc/public/index.html` の `data-sitekey` を、ステップ2の **Site Key** に書き換えます。
   - `REPLACE_WITH_TURNSTILE_SITE_KEY` → 実際の Site Key
   - あわせて `index.html` の Turnstile `<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>` が有効であることを確認します。
2. `poc/public/form.js` の `DEFAULT_ENDPOINT` (または `index.html` の `data-gas-endpoint`) を、ステップ3の **ウェブアプリ URL** に書き換えます。
3. 変更した `poc/public/` を Cloudflare Pages に再アップロード (Create new deployment) します。
4. 公開された `https://kito-lp-poc.pages.dev` にアクセスし、フォームからテスト送信します:
   - [ ] 画面上に「お問い合わせを受け付けました」と表示される
   - [ ] スプレッドシートに「受付日時・氏名・メール・会社名・内容」が1行追記される
   - [ ] `NOTIFY_EMAIL` 宛に通知メールが届く

---

## 5-B. [パターンB] Cloudflare Pages Functions + Resend 検証手順 (Google不要ルート)

Google スプレッドシートを使わず、Cloudflare 上だけでメール通知まで完結させたい場合はこちらを検証します。

### 事前におさえる2つの重要仕様 (2026年時点)
1. **管理画面のドラッグ&ドロップは `/functions` 非対応**:
   - ブラウザからの直接アップロード (Upload assets) では静的ファイルしか公開されず、`/functions/api/contact.js` は動きません。
   - **GitHubリポジトリ連携** (Root directory に `01_projects/PJ-004_zero-cost-lp-service/poc`、Build command 空欄、Build output directory `public` を指定) または **Wrangler CLI** を使います。
2. **Resend 無料枠 (`onboarding@resend.dev`) の宛先制限**:
   - 独自ドメインのDNS認証をする前は、テスト用送信元 `onboarding@resend.dev` から **「Resendアカウント登録メールアドレス宛て」にしか送信できません** (フォーム送信者への自動返信はエラーになります)。
   - お問い合わせ者へ自動返信メールを送りたい場合は、独自ドメインを用意して Resend の Domains で DNS (TXT/MX等) を認証する必要があります (`RESEND_FROM_EMAIL` に設定。無料枠で最大3ドメイン登録可)。

### 手順
1. [Resend](https://resend.com/) で無料アカウントを作成し、**API Keys** から API キー (`re_...`) を発行します。
2. `poc/public/index.html` のフォーム属性を書き換えます:
   - `data-gas-endpoint="/api/contact"` に変更 (`form.js` が自動で Pages Functions モードに切り替わります)
   - Turnstile を使う場合は `data-sitekey` も本番 Site Key に変更
3. **Wrangler CLI で公開する場合** (作業PCから最短で試す方法):
   - Cloudflare Pages でプロジェクト (例: `kito-lp-fn-poc`) を用意するか、初回デプロイ時に新規作成します。
   - 以下のコマンドを `poc/` フォルダをカレントにして実行します (`functions/` が自動検出されて一緒にデプロイされます):
   ```powershell
   cd "01_projects/PJ-004_zero-cost-lp-service/poc"
   npx wrangler pages deploy public --project-name=kito-lp-fn-poc
   ```
   *(※ Git連携を使う場合は、プッシュするだけで自動デプロイされます)*
4. Cloudflare ダッシュボードの該当 Pages プロジェクト → **Settings** → **Environment variables** (Production) に以下を設定し、再デプロイします:
   - `RESEND_API_KEY` (Secret): 手順1のAPIキー
   - `NOTIFY_EMAIL`: **Resend に登録した自分のメールアドレス** (独自ドメイン認証前はこの宛先のみ可)
   - `TURNSTILE_SECRET_KEY` (Secret / 任意): Turnstile の Secret Key
   - *(独自ドメイン認証済みで自動返信したい場合のみ追加)* `RESEND_FROM_EMAIL` (例: `noreply@yourdomain.com`), `ENABLE_AUTOREPLY` (`true`)
5. 公開URL (`https://kito-lp-fn-poc.pages.dev`) からフォーム送信し、Resend 経由で通知メールが届くことを確認します。

---

## 6. 技術的な落とし穴と対策 (実装済み)

1. **CORS プリフライト (`OPTIONS`) エラー**:
   - GAS Webアプリはブラウザからの `Content-Type: application/json` によるプリフライトリクエストを正常処理できません。
   - 本 PoC の `form.js` では `Content-Type: text/plain;charset=utf-8` として JSON 文字列を送信し、GAS 側で `JSON.parse(e.postData.contents)` することで回避しています。
2. **GAS のコールドスタート (1〜3秒待ち)**:
   - GAS Webアプリは初回アクセス時に1〜3秒程度の遅延があります。送信ボタンを連打されないよう、送信中はボタンを無効化 (`disabled`) して「送信中...」を表示する制御を入れています。
3. **メール送信上限 (1日100通) 超過時の安全策**:
   - 無料Googleアカウントの `MailApp` は1日100通上限があります。万一上限に達しても、スプレッドシートへの記録は絶対に失敗しないよう、`MailApp.getRemainingDailyQuota()` チェックと `try/catch` 分離を入れています。

---

## 7. ココナラ納品時のクライアント引き渡しチェックリスト

受託案件として納品する場合、制作者の個人アカウントにクライアントサイトを残し続けると責任・上限枠の競合が起きます。以下を基本フローとします。

- [ ] クライアント本人名義の Google アカウント上でスプレッドシート・GAS をコピーセットアップする (または手順書を渡して実行支援)
- [ ] クライアント本人名義の Cloudflare アカウントで Pages + Turnstile を公開する (制作者をメンバー招待して構築後、権限解除してもらう方法が最もスムーズ)
- [ ] 独自ドメインを使う場合のみ、ドメイン取得/DNS設定費 (年1,500〜2,000円程度) はクライアント負担であることを納品前・出品ページの両方で合意する
- [ ] 「テキスト修正の手順 (HTML該当箇所の案内)」「1日100通制限」「問い合わせログのスプレッドシートURL」を納品書にまとめる
