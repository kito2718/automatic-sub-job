# ランニングコスト0円サイト 準備ガイド

お客さまご自身の名義で無料アカウントを作成いただき、**ログインパスワードを一切お預かりせずに**安全にサイトを構築し、引き渡しするための手順書です。

- **所要時間目安**: 約10〜15分
- **パスワード共有**: **不要**
- **クレジットカード・SMS認証**: **不要**
- **月額サーバー維持費**: **0円** *(※独自ドメインをご利用の場合のみドメイン年額実費がかかります)*

---

## 準備するもの

---

## 全体の流れ
 - 公開のための作業は Step 1〜3。
 - 納品完了時に Step 4 を実施します。

| タイミング | ステップ | 内容 | 所要時間目安 |
| :--- | :--- | :--- | :---: |
| **準備** | **Step 1** | Cloudflare 無料アカウントを作成する | 約3分 |
| **準備** | **Step 2** | 制作者を「メンバー招待」して代理公開を許可する | 約3分 |
| **準備** | **Step 3** | Resend 無料アカウントを作成し、送信APIキーを共有する | 約5分 |
| **後片付け** | **Step 4** | 制作者のメンバー招待を解除して安全に引き渡しを完了する | 約1分 |

※Step 1～3を完了することで、私どもが作業することができるようになります。

---

## Step 1: Cloudflare 無料アカウントを作成する (目安: 約3分)

※すでに作成済であればこの手順は不要です。Step 2へ進んでください。

1. Webサイトの公開先となる **Cloudflare** の新規登録ページを開きます。
   - URL: `https://dash.cloudflare.com/sign-up`

  日本語にして、"私はロボットではありません"にチェック → Sign upを押下
  <img src="001_change_jp.png" width=700/>
1. 受信確認ができるメールアドレス (Googleアカウント推奨) と任意のパスワードを入力して無料登録します。
   - *(「Continue with Google」から Google ログインを使うこともできます)*

![Cloudflare 無料アカウント作成画面](./images/01_cloudflare_signup.png)
<!-- [撮影・加工メモ] Sign up 画面のメールアドレス入力・Continue with Google の位置を赤枠で示す -->

3. 登録したメールアドレス宛に確認メールが届きますので、メール内の認証リンクをクリックしてメールアドレス認証を完了します。

![Cloudflare メール認証画面](./images/02_cloudflare_verify_email.png)
<!-- [撮影・加工メモ] 受信メール内の「Verify email」ボタン、またはダッシュボード認証完了表示に赤枠 -->

> **安心ポイント**: Cloudflare Pages の無料枠 (Freeプラン) のみを使用するため、クレジットカード登録や月額料金は一切かかりません。

- [ ] **Step 1 完了**: Cloudflare 無料アカウントを作成し、メール認証まで済んだ

---

## Step 2: 制作者を「メンバー招待」して代理公開を許可する (目安: 約3分)

パスワードを教えていただく代わりに、制作者へ「サイト公開作業だけを行える権限」を一時的に付与します。

1. Cloudflare 管理画面へログインし、左メニューの **`Settings` (管理)** → **`Members` (メンバー)** → **`All members`** を開きます。
2. 右上の青いボタン **`Invite members`** をクリックします。

![Cloudflare Members 画面と Invite members ボタン](./images/03_cloudflare_members_menu.png)
<!-- [撮影・加工メモ] 左メニュー Settings > Members > All members と右上の「Invite members」ボタンを赤枠 -->

3. **`Add email addresses`** 欄に、ココナラのトークルームでご案内した **制作者のメールアドレス** を入力します。

![制作者メールアドレス入力欄](./images/04_cloudflare_invite_email.png)
<!-- [撮影・加工メモ] Add email addresses 入力欄を赤枠。テスト用アドレスが映る場合はぼかし/ダミー化 -->

4. **`Add permission policies`** の検索欄に **`Administrator`** と入力し、**`Administrator` のスイッチだけを ON** にします。
5. 画面下部の **`Create policy`** → **`Invite members`** をクリックして招待を送信します。

![Administrator のみ ON にする権限設定画面](./images/05_cloudflare_admin_only.png)
<!-- [撮影・加工メモ] 検索欄に「Administrator」と入力し「Administrator」のみ ON になっている状態を緑枠/赤枠で強調。上部の Overall roles 33/33 や Super Administrator - All Privileges には「✕ 絶対NG」マークを重ねる -->

> **⚠️ 絶対 NG のご注意**:
> 一覧上部の **`Overall roles 33/33`** 一括スイッチや **`Super Administrator - All Privileges`** は絶対に ON にしないでください。お客さまの請求情報やアカウント管理権限まで制作者に渡ってしまうのを防ぐためです。

- [ ] **Step 2 完了**: `Administrator` のみ ON にして制作者へ招待を送信した

---

## Step 3: Resend 無料アカウントを作成し、送信APIキーを共有する (目安: 約5分)

お問い合わせフォームに入力された内容を、お客さまのメール受信トレイへ届けるための送信サービス (月3,000通・1日100通まで無料、クレカ不要) を準備します。

1. **Resend** の公式サイトを開き、無料アカウントを作成します。
   - URL: `https://resend.com/`
   - *(※独自ドメインを使わない標準プラン①では、**Resend に登録したお客さまのメールアドレス宛て** に問い合わせ通知が届きます。通知を受け取りたいメールアドレスでご登録ください)*

![Resend サインアップ画面](./images/06_resend_signup.png)
<!-- [撮影・加工メモ] Resend トップ/サインアップ画面の登録ボタン位置を赤枠 -->

2. ログイン後、左メニューの **`API Keys`** → **`Create API Key`** をクリックします。
3. 以下の内容を入力して作成します:
   - **Name**: 分かりやすい名前 (例: `lp-contact-form`)
   - **Permission**: 必ず **`Sending access`** (最小権限) を選択

![Resend API Key 作成モーダル (Sending access 選択)](./images/07_resend_create_api_key.png)
<!-- [撮影・加工メモ] Name 欄と Permission「Sending access」選択箇所を赤枠で強調 -->

4. 画面に表示された **`re_`** から始まる英数字 (APIキー) をコピーし、お客さま自身のメモ帳等へ控えたうえで、ココナラのトークルームへ貼り付けてお知らせください。

![Resend API Key コピー画面 (1回のみ表示)](./images/08_resend_api_key_copy.png)
<!-- [撮影・加工メモ] APIキー表示・Copyボタンに赤枠。映っている実際のキー文字列には必ずモザイク/ぼかしを入れる -->

> **⚠️ ご注意: APIキーは「作成直後の1回」しか表示されません**:
> 画面を閉じると二度と同じキーを確認できなくなります。コピーし忘れた場合は、Resend 画面で古いキーを削除 (`Revoke`) し、新しく作り直せば問題ありません。

> **独自ドメインなし (標準プラン①) のメール仕様について**:
> 独自ドメインを使わない標準プランでは、Resend に登録したお客さまのメールアドレス宛てに問い合わせ通知が届きます (メール内の「返信」ボタンでそのまま問い合わせ者へ返信できます)。

### トークルーム返信テンプレート (コピペ用)
```text
Cloudflare のメンバー招待を送信しました。
Resend の APIキー (Sending access) と通知先メールアドレスは以下です。
・Resend APIキー: re_xxxxxxxxxxxxxxxxxxxx
・通知先メールアドレス: example@gmail.com
```

- [ ] **Step 3 完了**: Resend APIキー (`Sending access`) を発行し、トークルームへ共有した

---

## Step 4: 納品完了後のメンバー招待解除 (目安: 約1分)

LPの公開とテストメール受信をご確認いただいたあと、最後に制作者のアクセス権限を削除して納品完了となります。

1. Cloudflare 管理画面の左メニュー **`Settings` (管理)** → **`Members` (メンバー)** → **`All members`** を開きます。
2. 一覧から制作者のメールアドレスの行を探し、削除 (**`Remove`** / 削除) を実行します。

![Cloudflare メンバー削除画面](./images/09_cloudflare_remove_member.png)
<!-- [撮影・加工メモ] All members 一覧の制作者行と「Remove / 削除」ボタンを赤枠。個人メールアドレスにはぼかしを入れる -->

> **納品後の安全性と将来の保守について**:
> 削除が完了した瞬間から、制作者はお客さまの Cloudflare 管理画面や公開サイトへ一切アクセスできなくなります。将来「文言を差し替えたい」「別ページを追加したい」など保守をご依頼いただく場合も、Step 2 と同じ手順で再度ご招待いただければ安全に作業を再開できます。

- [ ] **Step 4 完了**: 納品確認後に制作者のメンバー権限を削除した

---

## よくあるご質問 (FAQ)

- **Q. なぜパスワードを教えずに作業してもらえるのですか?**
  - Cloudflare には「複数人で1つのアカウントを共同管理するメンバー招待機能」が標準で備わっているためです。必要な権限 (`Administrator`) だけを一時的にお渡しいただき、納品時に削除することで、パスワード流出や不正アクセスのリスクをゼロにできます。
- **Q. 独自ドメインを使う場合、この手順はどう変わりますか?**
  - Cloudflare と Resend のアカウント準備・メンバー招待の流れは同じです。独自ドメインオプションをご希望の場合は、Resend 側の `Domains` へドメインのDNS認証レコードを設定する必要があるため、ドメイン管理画面の設定方法について別途ご案内します (独自ドメインの取得・更新実費のみお客さまご負担となります)。
- **Q. Resend の無料枠を超えると勝手に課金されますか?**
  - クレジットカードを登録しない限り勝手に課金されることはありません。無料枠は「月 3,000通 / 1日 100通まで」のため、通常のLPお問い合わせ窓口であれば十分無料で運用いただけます。
- **Q. Resend の APIキー画面をうっかり閉じてしまい、控え忘れました。**
  - セキュリティ上、同じキーの再表示はできません。左メニュー `API Keys` から該当キーを削除 (`Revoke`) したうえで、もう一度 `Create API Key` から作り直していただければ大丈夫です。

---

## 【制作者(PO)用】差し込みスクリーンショット撮影チェックリスト
*(※本番公開用 HTML へ変換する際は、このセクションを除外します)*

| No. | 保存ファイル名 (`./images/` 配下) | 対象画面 | 赤枠・強調・ぼかし加工のポイント | 状態 |
| :---: | :--- | :--- | :--- | :---: |
| 01 | `01_cloudflare_signup.png` | Cloudflare Sign up 画面 | メール/パスワード入力欄と「Continue with Google」を赤枠 | 未撮影 |
| 02 | `02_cloudflare_verify_email.png` | Cloudflare 認証メールまたは認証済表示 | 「Verify email」ボタンまたは認証完了表示を赤枠 *(個人アドレスぼかし)* | 未撮影 |
| 03 | `03_cloudflare_members_menu.png` | Cloudflare `Settings > Members` | 左メニュー経路と右上 `Invite members` ボタンを赤枠 *(Account ID・既存アドレスぼかし)* | 未撮影 |
| 04 | `04_cloudflare_invite_email.png` | 招待画面 `Add email addresses` | メール入力欄を赤枠 *(個人アドレスぼかし)* | 未撮影 |
| 05 | `05_cloudflare_admin_only.png` | 権限設定 `Add permission policies` | `Administrator` 検索＋ON を強調し、`Overall roles 33/33` / `Super Administrator` に「絶対NG」表示 | 未撮影 |
| 06 | `06_resend_signup.png` | Resend 登録画面 | サインアップ入口ボタンを赤枠 | 未撮影 |
| 07 | `07_resend_create_api_key.png` | Resend `Create API Key` モーダル | `Name` 欄と `Permission: Sending access` を赤枠 | 未撮影 |
| 08 | `08_resend_api_key_copy.png` | Resend APIキー発行直後画面 | コピーボタンと「1回表示」枠を強調。**実キー `re_...` 文字列には必ずモザイク** | 未撮影 |
| 09 | `09_cloudflare_remove_member.png` | Cloudflare `All members` 削除操作 | 制作者行の `Remove` / 削除メニューを赤枠 *(個人アドレスぼかし)* | 未撮影 |
