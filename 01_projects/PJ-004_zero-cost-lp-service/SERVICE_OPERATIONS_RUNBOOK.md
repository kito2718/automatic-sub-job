# [PJ-004] 商用ゼロコストLP 制作・納品 手順書 (`SERVICE_OPERATIONS_RUNBOOK`)

- **最終検証日**: 2026-12-09 (実サイト `https://get-the-gap.pages.dev` にて全工程通電・メール受信確認済) / 2026-12-13 (Phase 7 招待解除・アクセス不可・再招待復帰まで実証済) / 2026-12-14 (`V-01` 顧客向け準備ガイド [`https://kito2718-lp-guide.pages.dev/`](https://kito2718-lp-guide.pages.dev/) 本番公開・実機表示確認済)
- **目的**: 検証を完了して確立された本番の制作・公開・納品手順書です。2026年時点の最新 Cloudflare 日本語UI・`wrangler` CLI・Turnstile・Resend を用い、**お客さんのパスワードを一切預からず**、月額維持費0円のLP/Webサイトを代理構築し、安全に引き渡すための再現マニュアルとして運用します。
  *(※商品化前の未検証項目 `V-01`〜`V-10` の実現性・工数まとめは [`POC_SUMMARY_REPORT.md`](./POC_SUMMARY_REPORT.md) で管理し、検証が完了して手順が確立した項目から順次この手順書へ昇格させます)*

---

## 0. 提供プランの結論と本手順書の対象範囲

顧客向けメニューは **プラン① / プラン② / プラン③** の3段階で整理します。本手順書は **今回実機検証を完了した「プラン①」を標準手順** とし、プラン②への拡張ポイントも併記します。

| プラン名 | 構成 | 月額維持費 | お客さんのGoogle作業 | 運営者メール通知 | 送信者(客)への自動返信 | 位置づけ |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **プラン① (基本)** | **Cloudflare完結 / 独自ドメインなし** (`Pages + Functions + Turnstile + Resend`) | **0円** | **不要** | **あり** (`Reply-To`付で返信可) | なし (`Resend`無料仕様) | **★今回実証済み・標準主力** |
| **プラン② (有料OP)** | **Cloudflare完結 / 独自ドメイン＋DNS認証代行** | 0円 (ドメイン年1,500〜2,000円実費) | **不要** | **あり** | **あり** (`noreply@独自ドメイン`) | プラン①から後から切替可 |
| **プラン③ (特注候補)** | **GAS連携型** (`Cloudflare Pages + Google Apps Script`) | **0円** | あり (シート+GAS承認必須) | **あり** (+シート自動記録) | あり (独自ドメイン不要) | PoCコード実装済 / 採否検討中 |

> **⚠️ 超重要ポイント**: プラン①②はブラウザのドラッグ&ドロップでは公開できません (`/functions` が動かないため)。必ず開発者PCからコマンド (`npx wrangler pages deploy`) で代理公開します。

---

## 1. 事前準備 (必要なもの)

### お客さん側に用意してもらうもの
- メールアドレス 1つ (Googleアカウント推奨、SMS/クレジットカード不要)
- *(プラン②の場合のみ)* 独自ドメイン名とドメイン管理画面への招待/設定許可

### 開発者 (自分) 側に用意するもの
- Windows PowerShell + Node.js (`npx wrangler` が動く環境)
- Bitwarden (認証情報・APIキー管理用)
- 開発用メールアドレス (お客さんからメンバー招待を受け取るアドレス)

---

## 2. Phase 1: お客さん側 Cloudflare 登録 & メンバー招待

**目標**: お客さんのログインパスワードを聞かずに、開発者が代理デプロイできる権限を開く。

> **★ お客様案内用 準備ガイド (`V-01` 実証済み / 案内工数 約1分/件)**:
> - **本番ガイドURL (`noindex`)**: [`https://kito2718-lp-guide.pages.dev/`](https://kito2718-lp-guide.pages.dev/)
> - 受注後、上記のガイドURL (またはブラウザの「印刷 / PDF保存」で出力したPDF) と、制作者(弊社)の招待用メールアドレスをあわせてお客様へ送付します。これだけで **Step 1〜3** (Cloudflare 登録・メンバー招待・Resend APIキー発行共有) を迷わず自力で進めていただけます。

1. お客さん側で Cloudflare 無料アカウントを作成する。
2. 左メニュー下部の **`アカウントを管理`** → **`設定`** → **`Access management`** → **`Account members`** → **`+ メンバーを招待`** を開く。
   - *(参考ショートカットURL: `https://dash.cloudflare.com/<AccountID>/home` から設定可能)*
3. **`メールアドレスを追加する`** 欄に開発者のメールアドレスを入力する。
4. **`権限ポリシーを追加する`** の検索欄 (`ロール名で検索...`) に `Administrator` と入力し、**`Administrator`** のスイッチだけを ON にする。
   - **❌ 絶対NG**: 一覧上部の `全体的なロール (0/33)` 一括スイッチや `Super Administrator - All Privileges` は絶対にONにしない (請求情報やメンバー削除権限まで開発者に渡ってしまうため)。
5. **`ポリシーを作成`** → **`メンバーを招待`** をクリックして招待を送信する。
6. 開発者側の受信トレイに届いた招待メールのリンクを開き、承認 (`Active` ステータス確認) する。

### 顧客向け準備ガイドの更新・再デプロイ手順 (自社運用)
- **ソース配置先**: [`./src/client-guide/index.html`](./src/client-guide/index.html) ＋ `src/client-guide/images/*.png`
- **公開URL / プロジェクト名**: `https://kito2718-lp-guide.pages.dev/` (プロジェクト: `kito2718-lp-guide` / 自社 Cloudflare アカウント)
- **更新時のデプロイ注意**: 未マスクの元画像 (`src/client-guide/raw_shots/`) や `images/README.md` は絶対に含めず、公開対象ファイル (`index.html` と `images/*.png`) だけを一時フォルダへコピーしてデプロイします:
  ```powershell
  $stage = "$env:TEMP\kito2718-lp-guide-deploy"
  if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
  New-Item -ItemType Directory -Path "$stage\images" -Force | Out-Null
  Copy-Item ".\src\client-guide\index.html" "$stage\index.html" -Force
  Copy-Item ".\src\client-guide\images\*.png" "$stage\images\" -Force
  $env:CLOUDFLARE_ACCOUNT_ID = "<自社Account ID>"
  npx.cmd wrangler pages deploy $stage --project-name=kito2718-lp-guide --branch=main
  ```

---

## 3. Phase 2: Bitwarden 認証情報の保存ルール

実戦で迷いやすかった **Google SSO ログイン時** と **APIキー** の保存形式を統一します。

| 対象 | Bitwardenの種類 | ユーザー名 | パスワード | カスタムフィールド (種類: **`非表示`**) | メモ欄の例 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `[共通] Cloudflare` | ログイン | メールアドレス | **空欄でOK** (Googleログイン時) | `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` / `CLOUDFLARE_ACCOUNT_ID` | GoogleアカウントでSSOログイン |
| `[共通] Resend` | ログイン | メールアドレス | **空欄でOK** (Googleログイン時) | `RESEND_API_KEY` (`re_...`) | GoogleアカウントでSSOログイン。用途: フォーム通知送信 |

> **⚠️ 顧客案件時の分離ルール**: 自社資産 (`[共通]`) とお客さん案件のキーは混ぜず、顧客案件時は Bitwarden に案件フォルダまたは `[PJ-顧客名] Resend / Turnstile` として分けて一時保管し、納品後はお客さんへ引き継いで自分のローカル控えを整理します。

---

## 4. Phase 3: Wrangler Direct Upload による初回公開

GitHub連携を使わず、開発者のローカルフォルダから直接お客さんの Cloudflare Pages へ公開します (クライアントごとの GitHub リポジトリ作成や権限共有が不要になります)。

### 4-1. 対象アカウントの確認 (`CLOUDFLARE_ACCOUNT_ID`)
開発者が「自分のアカウント」と「お客さんのアカウント」の両方に所属している場合、間違ったアカウントにデプロイしないよう PowerShell で毎回 Account ID を明示します。

1. Cloudflare ダッシュボード左上の **`デフォルトアカウント ↕`** で対象アカウントを選択。
2. `Workers & Pages` 画面の右側「アカウントの詳細」にある **`Account ID`** をコピー。
3. PowerShell で以下を実行する:
   ```powershell
   $env:CLOUDFLARE_ACCOUNT_ID = "<コピーしたAccount ID>"
   ```

### 4-2. 初回デプロイ実行
プロジェクトのルート (`public/` と `functions/` が並んでいるフォルダ) へ移動し、実行します。

```powershell
npx wrangler pages deploy public --project-name=<案件プロジェクト名>
```

- 初回は以下のように聞かれるので **`Create a new project`** を選択し、本番ブランチ名は **`main`** のまま Enter を押す。
  ```text
  ? The project you specified does not exist: "<案件プロジェクト名>". Would you like to create it?
  > Create a new project
  ```
- 完了すると `https://<案件プロジェクト名>.pages.dev` のURLが表示されるので、ブラウザで表示・動作を確認する。

> **❌ 絶対NGトラップ**: Cloudflare 管理画面の `Workers & Pages` 右上にある青いボタン **「デプロイを作成する」** からフォルダを手動アップロードしてはいけません。ブラウザアップロードは静的ファイル専用となり、`functions/` (バックエンドAPI) が無効化されてフォーム送信が `404 / 405` で動かなくなります。再デプロイ時も**必ず上記 `npx wrangler pages deploy` コマンド**を使ってください。

---

## 5. Phase 4: Turnstile (無料スパム対策) の設定

1. Cloudflare ダッシュボード左上が対象アカウントになっていることを確認し、左メニュー **`Turnstile`** を開く。
2. 画面右上の白いボタン **「ウィジェットを手動で追加」** をクリックする。
   - **⚠️ 2026年UI注意点**: 大きく目立つ青いボタン **「Spin でセットアップ」** は AI コーディングエージェント自動連携用の別機能なので押しません。必ず白い **「ウィジェットを手動で追加」** を選びます。
3. 以下を入力して「作成」をクリックする:
   - **ウィジェット名**: 分かりやすい識別名 (例: `client-lp-prod`)
   - **ホスト名**: `<案件プロジェクト名>.pages.dev` *(独自ドメイン使用時はそれも追加)*
   - **ウィジェットモード**: `Managed` (管理対象 / 推奨)
4. 発行された2つのキーを控える:
   - **サイトキー (`Site Key`)**: HTMLに貼る公開用キー (`public/index.html` の `data-sitekey="..."` を差し替え)
   - **シークレットキー (`Secret Key`)**: サーバー側検証用の秘密鍵 → **Bitwarden (非表示フィールド)** に保存

---

## 6. Phase 5: Resend (無料メール送信) の設定

1. お客さん側 (または案件用) メールアドレスで Resend 無料アカウントを作成する (月 3,000通 / 1日 100通無料、クレカ不要)。
2. 左メニュー **`API Keys`** → **`Create API Key`** をクリックする。
   - **Name**: `cloudflare-pages-contact` 等
   - **Permission**: **`Sending access`** (最小権限 / 推奨)
3. 発行された APIキー (`re_...`) は **1回しか表示されない** ため、即座に Bitwarden (非表示フィールド) へ保存する。

### プラン① vs プラン② による Resend 仕様の切り替え
- **プラン① (独自ドメインなし)**:
  - 送信元は `onboarding@resend.dev` 固定 (表示名のみ例: `お問い合わせ窓口 <onboarding@resend.dev>` とカスタマイズ可能)。
  - 送信先は **Resend に登録したお客さんのメールアドレス宛てのみ** 送信可能。`Reply-To` ヘッダに問い合わせ者のメールアドレスが自動設定されるため、Gmail 等で「返信」を押せばそのままお客さんの顧客へ返信できる。
- **プラン② (独自ドメインあり / 自動返信あり)**:
  - Resend 左メニュー `Domains` で独自ドメインを追加し、表示される DNS レコード (TXT / MX / CNAME) をドメイン側 (または Cloudflare DNS) へ登録・`Verify` する。
  - Cloudflare 環境変数 `FROM_EMAIL` に `noreply@独自ドメイン` 等を設定すると、`functions/api/contact.js` 側の自動返信ガードが解除され、問い合わせ者へのサンクス自動返信メールも有効になる。

---

## 7. Phase 6: Cloudflare 環境変数の設定 & 再デプロイ & 通電確認

1. Cloudflare ダッシュボード (`Workers & Pages` → 対象プロジェクト → **`設定`** タブ → **`変数とシークレット`**) を開く *(対象が `プロダクション` になっていることを確認)*。
2. 右側の **`+ 追加`** から以下の環境変数を登録する:

| 変数名 | タイプ選択 | 設定値 | 備考 |
| :--- | :---: | :--- | :--- |
| `NOTIFY_EMAIL` | **`テキスト`** | `<お客さんの受信メールアドレス>` | 平文表示でOKな通知先アドレス |
| `RESEND_API_KEY` | **`シークレット`** | `re_xxxxxxxx...` | **必ず「シークレット」を選択!** |
| `TURNSTILE_SECRET_KEY` | **`シークレット`** | `0x4AAAAAAA...` | **必ず「シークレット」を選択!** |
| `FROM_EMAIL` *(プラン②のみ)* | **`テキスト`** | `noreply@独自ドメイン` | 独自ドメインDNS認証完了後のみ追加 |

> **⚠️ 必須チェック**: ドロップダウンの初期値は「テキスト」になっています。`RESEND_API_KEY` と `TURNSTILE_SECRET_KEY` は**必ず「シークレット」へ変更**して保存してください (「テキスト」のままだと管理画面上で値が見えてしまいます)。

3. `public/index.html` の `data-sitekey` を Phase 4 の本番 `Site Key` に更新済みであることを確認し、PowerShell から再デプロイする:
   ```powershell
   npx wrangler pages deploy public --project-name=<案件プロジェクト名>
   ```
4. 本番URL (`https://<案件プロジェクト名>.pages.dev`) をブラウザで開き、以下を確認する:
   - Turnstile ウィジェットが正常表示・認証されること
   - テスト問い合わせ送信後、完了メッセージが出ること
   - **お客さんのメール受信トレイに通知メールが届き**、`Reply-To` に送信者アドレスが入っていること

---

## 8. Phase 7: 納品完了 (招待解除) & セキュリティ対応

### 納品クロージング手順
1. 完成サイトURLおよび機密情報を含まない納品用ソースコード一式 (ZIP) をココナラのトークルームでお客さんへ納品する。
2. お客さん側で Cloudflare ダッシュボード **`アカウントを管理 → 設定 → Access management → Account members`** を開き、ガイドの **Step 4** に沿って開発者アカウントを削除 (権限解除) してもらう。
3. 開発者側のローカル環境変数 (`$env:CLOUDFLARE_ACCOUNT_ID`) をクリアし、納品完了。
   - *(補足: 2026-12-13 実機検証にて、削除後は開発者側から対象アカウントへアクセス不可になること、および納品後の保守依頼時にもお客さんから再度メンバー招待してもらえば安全に作業再開できることを実証済み。)*

### 緊急セキュリティ対応 (画面共有やスクショでキーが露出してしまった場合)
万が一、作業中のスクリーンショットや画面共有等で `RESEND_API_KEY` または `TURNSTILE_SECRET_KEY` が平文で見えてしまった場合は、以下2分でローテーションできます:

1. **Resend**: `API Keys` で新キーを作成 → 古いキーを `Revoke / Delete`
2. **Turnstile**: 対象ウィジェット設定画面で **シークレットキーをローテーション (`Rotate Secret Key`)**
3. **Cloudflare Pages**: `設定 → 変数とシークレット` で新しいキーを必ずタイプ **`シークレット`** として上書き保存し、`npx wrangler pages deploy public` で再デプロイする

---

## 9. 商品化前 PoC 検証まとめ (`V-01`〜`V-10`)

商品化 ([`sprint-002.md`](./sprint-002.md) / `PBI-003b`) における各項目の実現性・実測工数・本体/OP採否および検証ログは、PoC まとめドキュメントへ一元化しています。検証が完了して本番手順が確立した項目から、本手順書へ順次組み込みます。

- **検証一覧表・ログ管理先**: **[`POC_SUMMARY_REPORT.md`](./POC_SUMMARY_REPORT.md)**
