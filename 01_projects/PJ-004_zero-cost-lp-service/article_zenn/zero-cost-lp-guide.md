![](./images/eyecatch.svg)![](https://static.zenn.studio/user-upload/5261b909ffeb-20261224.png)
*ランニングコスト0円Webサイトの構築方法*

## Abstract
- ランニングコスト0円サイトの構築の手順まとめ
  - **対象読者**: LPや小規模サイト、ポートフォリオを毎月のサーバー固定費なしで公開したい個人・事業者
  - **対象外**: WordPressのような動的CMS、ECカート、1日100件超の大量送信が前提のシステム

## 概要

ふと思い立って、個人的にWebページを置いておきたいと思ったとです。

「でもなぁ、ほんとちょっとしたLPページなのにサーバー代ってなぁ……」

で、調べたらあるんですよ。
今どき、維持費無料でWeb公開ができるんですね。
実際にやってみて正直びっくりしたんですが、無料なのに想像以上にちゃんとしてます。

- **商用利用可**
- **閲覧数・アクセス数**: 無制限で無料
- **SSL化(HTTPS)**: 無料(自動で発行・更新)
- **スパム対策**: 無料
- **問い合わせフォームからの受信**: 制限付き無料(月3,000通・1日100通まで受信可)

さらには、**クレジットカード登録不要**なんです!! だからそもそも課金が起きない。
無料枠を超えても、勝手に課金されたりない安心感。あぁ素晴らしい。

さすがに、
ここまで無料なのは申し訳なく、何かで儲かったら有料プランに切替えさせてください。

これはすごい。
Web素材も僕が作って、僕が設置したんで、本当に0円で公開できました。
Web制作 **0円**
設置 **0円**
ランニングコスト **0円**

久々に感動したので記事としてまとめてみました。
自分が作ったソースコードと手順を、そのまま一式書いておきますね。

#### &emsp;&emsp; 結論: ランニングコスト0円サイト、できます！
やったね！これであなたも0円生活！

---

## 無料の理由
なんで無料が実現できるのか？気になるところかと思いますのでその理由を軽く。
それは、**Cloudflare社**、**Resend社** がサービス無料で展開してくれてるからなんですね。

### 無料サービス3つと無料枠・制限事項

使用するサービスと無料枠の上限を整理しておきます。ここを最初に知っておくと、あとで困らずに済みます。

| サービス | 役割 | 無料枠の上限 | 上限超過時の挙動 | クレカ登録 |
| :--- | :--- | :--- | :--- | :---: |
| **Cloudflare Pages** | サイト公開・SSL・裏方API実行 | 閲覧数・帯域は無制限<br/>サイトの更新回数は月500回まで | 自動課金なし。翌月回復 | 不要 |
| **Cloudflare Turnstile** | お問合せフォームの無料スパム対策 | 無料プランで利用可能 | - | 不要 |
| **Resend** | お問合せフォームからのメール送信 | <br/>月3,000通まで<br/>1日100通まで | 自動課金なし。翌月回復<br/>翌日回復 | 不要 |

※通常のお問合せなら、まず上限越えはありません。ご安心を。

それと補足情報なんですが、下記の実費はかかります。

- **独自ドメインを使う場合**
   `*.com` とか `*.co.jp` とかのような独自ドメインを使う時は、ドメインの維持費がかかります。ドメイン管理会社に払う費用ですね。
   Cloudflareが提供する`*.pages.dev`のまま使うなら、完全0円です。

あともう一つ補足情報(制限事項)です。

- **(独自ドメインじゃない時の)お問い合わせメールの送信先制限**
  ちょっと説明が長くて分かりにくい気もしますが、消費者様からのお問合せメールの話です。
  独自ドメインじゃない時は、Webページからのメールが、送信元:`onboarding@resend.dev`、送信先は **`Resend社へのアカウント登録時メールアドレス`のみ** です。
   つまり、下記ですね。
   |独自ドメイン|独自ドメインじゃない|
   |---|---|
   |from: `noreply@独自ドメイン`<br/>to: `お好きなメールアドレス`<br/>replay to: `送信してくれたお客様`|from: `onboarding@resend.dev`<br/>to: `Resend社へのアカウント登録時メールアドレス`<br/>replay to: `送信してくれたお客様`|

  ※fromとtoの違いがポイントです。
  
- また、`送信してくれたお客様`への「サンクスメール」を返信する場合、自分で送ればいいのですけどそれはちょっと面倒です。
  なので自動返信ができるのですけど、「独自ドメイン」と「そうじゃない」時でやり方が違くってちょっとメンドイ。

---

でやっと
## 構築手順

### 0. 準備するもの

作業に入る前に、次の4つを手元に用意してください。

1. **ご自身のメールアドレス** (Googleアカウントが楽です)
   Cloudflaredのアカウント登録用メールアドレスと、
   Resendのアカウント登録用メールアドレス。お問い合わせメールはこっちに届きます。
   ※一緒でも全然OKです。
2. **任意のパスワード**
   Cloudflaredと、Resendのアカウント登録に使います(Googleログインなら不要なので楽)。
   ※**英字(アルファベット)・数字・記号(特殊文字)の3種類すべてを含み、12文字以上**。
3. **インターネット接続環境**
   スマホよりは、PCブラウザのほうが作業が全然楽です。(というかPC必須っす)
4. **Node.js環境**
   公開コマンド(`npx wrangler`)を実行するために使います。

> クレジットカード情報・携帯電話番号(SMS認証)・レンタルサーバー契約は一切不要です。

### 1. Cloudflare 無料アカウントを作成する

※すでにCloudflareアカウントをお持ちの場合は、この手順はスキップして [2](#2.-resend-無料アカウントを作成-→-送信apiキーを発行する) へ進んでください。

1. Cloudflareの登録ページを開きます: <https://dash.cloudflare.com/sign-up>
   英語表示になっている場合は、右上の言語選択から **`日本語`** に切り替え →「私はロボットではありません」にチェック → `Sign up`を押します。
![](https://static.zenn.studio/user-upload/cb2f82a7b29b-20261224.png)

3. 準備した「ご自身のメールアドレス」と「任意のパスワード」を `メール`・`パスワード` 欄に入力し(人間確認が出た場合はチェックを入れて) **`サインアップ`** をクリックします。登録完了と同時に管理画面へログインし、確認メールが自動送信されます(`Googleで続行`ボタンからログインだとより簡単です)。
![](https://static.zenn.studio/user-upload/0c7a00d1c6d0-20261224.png)

4. 自動ログイン後のCloudflareホーム画面の上部に **`利用可能なすべての Cloudflare 機能を有効化`** というメール確認案内バナーが表示されます。この画面はそのまま開いておき、メール受信を確認します(届いていない場合はバナー右側の `確認メールを再送信` をクリックしてください)。
![](https://static.zenn.studio/user-upload/8546e357da03-20261224.png)

5. メールソフト(僕の場合は秀丸メール)の受信トレイを開き、Cloudflareから届いた確認メール(件名: **`[要対応] メールアドレスを確認してください`**)を開きます。
![](https://static.zenn.studio/user-upload/4e645dfa2ca1-20261224.png)

6. メール本文内のオレンジ色の **`メールを確認する`** ボタンをクリックすると、メールアドレス認証が完了します(認証後、ホーム画面上部の青い案内バナーが消えます)。
![](https://static.zenn.studio/user-upload/80ae51f3ed60-20261224.png =500x)

> **安心ポイント**: Cloudflare Pagesの無料枠(Freeプラン)のみを使用するため、クレジットカード登録や月額料金は一切かかりません。

---

### 2. Resend 無料アカウントを作成 → 送信APIキーを発行する

消費者様からのお問合せをメールで受け取るための設定です。
(月3,000通・1日100通まで無料、超えたら受信不可、クレジットカード不要)

1. Resendの登録ページを開き、`Create a Resend account`画面から無料アカウントを作成します:
   登録ページ: <https://resend.com/signup>
   - `Email`: ご自身のメールアドレス
   - `Password`: 任意のパスワード(英字・数字・記号の3種類すべてを含めて12文字以上)
   (Googleログインだと楽です)
   - ※独自ドメインなしの時、`Email`には「消費者様からのお問合せを受信するメールアドレス」を設定してください。
![](https://static.zenn.studio/user-upload/64e0d5d2f0c9-20261224.png)

2. ログイン後、左メニューの **`API keys`** を開き、画面中央(または右上)の **`+ Create API key`** をクリックします。
![](https://static.zenn.studio/user-upload/a5b2c8d58acd-20261224.png)

3. `Add API Key`画面が開いたら、以下を設定
   - **Name**: 分かりやすい任意の名前(例: `0円太郎`)
   - **Permission**: 必ず **`Sending access`**を選択
   - **Domain**: デフォルトの `All domains` のまま

  &emsp;&emsp;左下の **`Add`** をクリックします。
![](https://static.zenn.studio/user-upload/e7296b5c5c7a-20261224.png)

4. `View API Key`画面が開いたら、`API Key`欄右端の **コピーアイコン** を押して `re_` から始まる英数字(APIキー)をコピーし、メモ帳等へ控えてから **`Done`** をクリックします。
  :::message alert
  ※**APIキーは発行直後の1回しか画面に表示されません**(`Done`を押すと再表示不可)。実際の文字列を目視したい場合は、コピーアイコン左隣の目のアイコンを押してください。
  :::
![](https://static.zenn.studio/user-upload/2b9674301d1f-20261224.png)

5. 元の `API keys` 一覧画面に戻り、作成したAPIキーが追加されていることを確認します。
![](https://static.zenn.studio/user-upload/89db0c51ca0c-20261224.png)

  :::message
  `Done`を押して閉じると同じAPIキーを再表示できませんが、すぐに削除して作り直せます。
<手順>
  1. Resend左メニューの `API keys`(<https://resend.com/api-keys>)を開きます。
  2. 作り直したいキーの行右端の `...` → `Delete API key` を選択します。
  3. 確認画面でキーの名前をそのまま入力し、`Delete API Key`をクリックして削除します。
  4. 上の手順2〜4へ戻り、新しくAPIキー(`Sending access`)を作成して控えてください。
  :::

:::message
この、**API Key(APIキー)** を代行業者に渡すことになります。
:::

---
---

### 3. HTMLコード一式の準備・初回公開
HTMLコード一式はWebサイト一式ですね。
まず、手元のPCに次のようなフォルダ構成を用意します。
```text
my-zero-cost-site/
├── public/                 # 公開するサイト本体
│   ├── index.html          # トップページ(LP)
│   ├── styles.css          # スタイルシート
│   └── form.js             # メール送信スクリプト(Webページ → あなたのメールアドレス)
└── functions/              # 裏方API(Cloudflareが自動検出)
    └── api/
        └── contact.js      # 入力値チェック・Turnstileトークン検証を実行する
```
index.htmlと、styles.cssは自分で準備してくださいね。サイトデザインに関するファイルなので。
form.jsと、contact.js はこの記事の下の方にコードを貼り付けてます。
ポイントは、`public/`と`functions/`を**同じ階層に並べること**です。

Cloudflareへ無料アカウント登録したら、Node.js環境で`wrangler`コマンドを使って公開します。

```bash
# プロジェクトフォルダに移動
cd my-zero-cost-site
# 初回のみブラウザ認証(Cloudflareへログイン)
npx wrangler login
# プロジェクトフォルダ直下で公開実行
npx wrangler pages deploy public --project-name="my-zero-cost-site" --branch=main
```

初回実行時にプロジェクト作成の確認が出るので、`Create a new project`を選んでそのままEnterを押せば公開完了です。表示された`https://<プロジェクト名>.pages.dev`を開くと、その時点ですでに **SSL化(HTTPS)** された状態で動いています。

> **注意点**: Cloudflareのブラウザ画面からフォルダを手動アップロードすると静的ファイル専用扱いになり、`functions/`(問い合わせAPI)が動作しません。フォームを使う構成では、必ず`wrangler pages deploy`で公開してください。

### ここからはソースコードですね。参考にしてください。

#### 3-1. HTMLフォームの配置(`public/index.html`)

Turnstileのスクリプトを読み込み、隠し項目(Honeypot: `website`)とウィジェット枠を用意します。

```html
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
<script type="module" src="./form.js"></script>

<form id="lp-contact-form" data-endpoint="/api/contact" data-source="my-site">
  <label>お名前 <input type="text" name="name" maxlength="80" required></label>
  <label>メールアドレス <input type="email" name="email" maxlength="120" required></label>
  <label>屋号・会社名(任意) <input type="text" name="company" maxlength="100"></label>
  <label>ご相談内容 <textarea name="message" maxlength="2000" required></textarea></label>

  <!-- ボット対策の隠し項目(Honeypot) -->
  <div style="position:absolute;left:-9999px;" aria-hidden="true">
    <input type="text" name="website" tabindex="-1" autocomplete="off">
  </div>

  <!-- Turnstile ウィジェット -->
  <div class="cf-turnstile" data-sitekey="YOUR_TURNSTILE_SITE_KEY"></div>

  <label><input type="checkbox" name="privacyAgree" required> プライバシーポリシーに同意する</label>
  <button id="submit-btn" type="submit">送信する</button>
  <p id="form-status" role="status" aria-live="polite"></p>
</form>
```

#### 3-2. フロント側送信スクリプト(`public/form.js`)

同じドメイン上の`/api/contact`へJSONでPOSTするだけのシンプルな実装です。

```javascript
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateInquiry(input) {
  const name = String(input.name ?? "").trim();
  const email = String(input.email ?? "").trim();
  const company = String(input.company ?? "").trim();
  const message = String(input.message ?? "").trim();
  const website = String(input.website ?? "").trim();
  const turnstileToken = String(input.turnstileToken ?? "").trim();

  if (website.length > 0) return { ok: false, error: "不正な送信が検出されました。" };
  if (!name || name.length > 80) return { ok: false, error: "お名前を正しく入力してください。" };
  if (!email || email.length > 120 || !EMAIL_REGEX.test(email)) {
    return { ok: false, error: "メールアドレスの形式が正しくありません。" };
  }
  if (company.length > 100) return { ok: false, error: "屋号・会社名は100文字以内で入力してください。" };
  if (!message || message.length > 2000) return { ok: false, error: "ご相談内容を正しく入力してください。" };
  if (!input.privacyAgree) return { ok: false, error: "プライバシーポリシーへの同意が必要です。" };
  if (!turnstileToken) return { ok: false, error: "スパム対策の確認を完了してから送信してください。" };

  return { ok: true, data: { name, email, company, message, website, turnstileToken } };
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("lp-contact-form");
  if (!form) return;

  const submitBtn = document.getElementById("submit-btn");
  const statusEl = document.getElementById("form-status");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const fd = new FormData(form);
    const checked = validateInquiry({
      name: fd.get("name"),
      email: fd.get("email"),
      company: fd.get("company"),
      message: fd.get("message"),
      website: fd.get("website"),
      privacyAgree: Boolean(fd.get("privacyAgree")),
      turnstileToken: fd.get("cf-turnstile-response"),
    });

    if (!checked.ok) {
      statusEl.textContent = checked.error;
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "送信中...";

    try {
      const res = await fetch(form.getAttribute("data-endpoint") || "/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...checked.data,
          source: form.getAttribute("data-source") || "my-site",
          submittedAt: new Date().toISOString(),
        }),
      });
      const result = await res.json();
      if (!res.ok || !result.ok) throw new Error(result.error || "送信に失敗しました。");

      statusEl.textContent = "お問い合わせを受け付けました。ご連絡をお待ちください。";
      form.reset();
      if (globalThis.turnstile) globalThis.turnstile.reset();
    } catch (err) {
      statusEl.textContent = err instanceof Error ? err.message : "通信エラーが発生しました。";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "送信する";
    }
  });
});
```

#### 3-3. 裏方API(`functions/api/contact.js`)

サーバー側でも入力値チェック・Turnstileトークン検証・Resend送信を実行します。`reply_to`にお問い合わせ者のメールアドレスを入れておくので、届いたメールへそのまま返信できます。

```javascript
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const RESEND_EMAILS_URL = "https://api.resend.com/emails";
const DEFAULT_FROM_EMAIL = "onboarding@resend.dev";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function isOnboardingSender(fromEmail) {
  return String(fromEmail || "").toLowerCase().includes("@resend.dev");
}

async function verifyTurnstile({ secret, token, remoteIp }) {
  if (!token) return false;
  const form = new URLSearchParams({ secret, response: token });
  if (remoteIp) form.set("remoteip", remoteIp);
  const res = await fetch(TURNSTILE_VERIFY_URL, { method: "POST", body: form });
  if (!res.ok) return false;
  const data = await res.json();
  return Boolean(data && data.success === true);
}

async function sendResendEmail(apiKey, payload) {
  const res = await fetch(RESEND_EMAILS_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Resend API error (${res.status}): ${await res.text()}`);
  return res.json();
}

export async function onRequestPost({ request, env }) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "リクエスト本文が不正なJSONです。" }, 400);
  }

  if (String(payload?.website ?? "").trim() !== "") {
    return jsonResponse({ ok: false, error: "不正な送信が検出されました。" }, 400);
  }

  const name = String(payload?.name ?? "").trim();
  const email = String(payload?.email ?? "").trim();
  const company = String(payload?.company ?? "").trim();
  const message = String(payload?.message ?? "").trim();
  const source = String(payload?.source ?? "my-site").trim();
  const turnstileToken = String(payload?.turnstileToken ?? "").trim();

  if (!name || name.length > 80 || !EMAIL_REGEX.test(email) || !message || message.length > 2000) {
    return jsonResponse({ ok: false, error: "入力内容を確認してください。" }, 400);
  }

  if (env.TURNSTILE_SECRET_KEY) {
    const ok = await verifyTurnstile({
      secret: env.TURNSTILE_SECRET_KEY,
      token: turnstileToken,
      remoteIp: request.headers.get("CF-Connecting-IP") || "",
    });
    if (!ok) return jsonResponse({ ok: false, error: "スパム検証に失敗しました。" }, 403);
  }

  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) {
    return jsonResponse({ ok: false, error: "メール設定が未完了です。" }, 500);
  }

  const fromEmail = String(env.RESEND_FROM_EMAIL || DEFAULT_FROM_EMAIL).trim();
  await sendResendEmail(env.RESEND_API_KEY, {
    from: fromEmail,
    to: [env.NOTIFY_EMAIL],
    reply_to: email,
    subject: `[LP問い合わせ] ${name} 様より`,
    text: [
      "Webサイトから新しいお問い合わせが届きました。",
      `お名前: ${name}`,
      `メール: ${email}`,
      `屋号・会社名: ${company || "(未入力)"}`,
      `送信元: ${source}`,
      "",
      "--- ご相談内容 ---",
      message,
    ].join("\n"),
  });

  let autoReplySent = false;
  if (String(env.ENABLE_AUTOREPLY || "").toLowerCase() === "true" && !isOnboardingSender(fromEmail)) {
    await sendResendEmail(env.RESEND_API_KEY, {
      from: fromEmail,
      to: [email],
      reply_to: env.NOTIFY_EMAIL,
      subject: "【自動返信】お問い合わせを受け付けました",
      text: `${name} 様\n\nお問い合わせありがとうございます。以下の内容で受け付けました。\n\n${message}`,
    });
    autoReplySent = true;
  }

  return jsonResponse({ ok: true, mailSent: true, autoReplySent });
}
```

### 4. Turnstile作成とCloudflare環境変数の設定・再デプロイ

消費者様からのお問い合わせメール送信処理の流れはこうなります。

```mermaid
sequenceDiagram
    autonumber
    actor Visitor as 閲覧者
    participant Page as Cloudflare Pages
    participant Fn as Pages Functions
    participant TS as Turnstile Verify
    participant RS as Resend API
    participant Admin as 管理者メール

    Visitor->>Page: フォーム入力 & 送信
    Page->>Fn: POST /api/contact (JSON + turnstileToken)
    Fn->>TS: トークン検証リクエスト
    TS-->>Fn: success: true
    Fn->>RS: 通知メール送信 (Reply-To: 閲覧者)
    RS-->>Admin: お問い合わせ通知が届く
    opt 独自ドメイン + ENABLE_AUTOREPLY=true
        Fn->>RS: 自動返信メール送信
        RS-->>Visitor: サンクスメールが届く
    end
    Fn-->>Page: { ok: true }
```
煩雑に見えますが、
具体的な管理画面での設定は2つだけです(Resend APIキーは 2 で発行済みなので)。

1. **Cloudflare Turnstile**: 左メニュー`Turnstile` → `ウィジェットを手動で追加` → ホスト名に`<プロジェクト名>.pages.dev`(独自ドメイン利用時はそれも追加)、モードは`Managed`を選択し、`Site Key`と`Secret Key`を控える
2. **Cloudflare Pages 環境変数**: 対象プロジェクトの`設定` → `変数とシークレット`(プロダクション)へ以下を登録する

| 変数名 | タイプ | 設定値 | 備考 |
| :--- | :---: | :--- | :--- |
| `NOTIFY_EMAIL` | テキスト | 受信メールアドレス | `*.pages.dev`時は`Resendアカウント登録時メールアドレス`と一致必須 |
| `RESEND_API_KEY` | **シークレット** | `re_xxxxxxxx...` | 必ずシークレットを選択 |
| `TURNSTILE_SECRET_KEY` | **シークレット** | `0x4AAAAAAA...` | 必ずシークレットを選択 |
| `RESEND_FROM_EMAIL` | テキスト | `noreply@独自ドメイン` | 独自ドメイン認証後のみ追加 |
| `ENABLE_AUTOREPLY` | テキスト | `true` | 自動返信を有効化したい場合のみ追加 |

最後に`public/index.html`の`YOUR_TURNSTILE_SITE_KEY`を本番の`Site Key`へ書き換え、もう一度`npx wrangler pages deploy`を実行すれば開通です。

これで、設定完了です。お疲れ様でした。

---
さらにオプション。
### 5. 独自ドメイン接続・自動SSL化・サンクス自動返信の有効化(任意)

独自ドメインを使いたい場合は、以下の2ステップを追加してください。SSL化も自動返信もそろいます。

1. **Cloudflare Pages側**: 対象プロジェクト → `カスタム ドメイン`から独自ドメインを追加し、案内されたDNSレコードをドメイン管理会社へ設定する。DNS反映が終わると、ステータスが`アクティブ`になり、**SSL証明書が自動発行・自動更新**されます。
2. **Resend側**: 左メニュー`Domains`へドメインを追加し、表示されたTXT/MX/CNAMEレコードをドメイン管理会社へ登録して`Verify`を押す。認証が通ったら、環境変数へ`RESEND_FROM_EMAIL`と`ENABLE_AUTOREPLY=true`を追加して再デプロイします。

※すでにその独自ドメインで通常メールを受信している場合は、既存MXレコードとぶつからないよう、`mail.example.com`のようなサブドメインでResend認証して`RESEND_FROM_EMAIL=noreply@mail.example.com`にするのが定番です。

運用パターンの早見表はこうなります。

| パターン |  問い合わせ管理者通知 | 送信者への自動返信 | ランニングコスト |
| :--- | :---: | :---: | :---: |
| **独自ドメインなし** | `Resendアカウント登録時メールアドレス`宛 | GASで頑張れば可能 | **完全0円** |
| **独自ドメイン・通知のみ** | 対応(任意のアドレス宛) | 非対応 | ドメイン年額実費 |
| **独自ドメイン・自動返信あり** | 対応(任意のアドレス宛) | 対応(1件2通消費) | ドメイン年額実費 |

これで、完了です。お疲れ様でした。

---

## 実際に組んでみて感じたこと

**めんどい。**
**めんどい。** **めんどい。** **めんどい。** **めんどい。**

ここまでさんざん無料と持ち上げておいて何ですが、めんどい。
ホントーにめんどい。

めんどいポイント:
- **3サービスを行き来する初期設定**: Cloudflare・Turnstile・Resendをまたいで、公開鍵/秘密鍵・APIキー・シークレット環境変数・デプロイの順番を揃える手間がめんどいです。
- **無料枠と送信制限の事前チェック**: `onboarding@resend.dev`の制約や、独自ドメインで既存メールを使っているときのサブドメイン分離、更新回数・メール通数の上限確認もめんどい。
- **公開するサイトそのものの仕上げ**: スマホ対応レイアウト、OGP画像・ファビコン・`sitemap.xml`・`robots.txt`、特商法表記やプライバシーポリシーなどの定型ページ作成も地味にめんどい。

これはー、そげん手間やっとられんばい、という本音もありますよね。

### 「自分で設定する時間がない」方向けの選択肢

ここまでまとめた手順とソースコードがあるので、ご自身で初期費も維持費も0円サイトの構築できます。自分で触って仕組みを理解したい方は、是非チャレンジしてみてください。

でも、
**「自分でもできそうだけど、時間をそこに使いたくない」**
**「本業に集中したいから、面倒な設定やページ作成は丸投げしたい」**
という方向けに、サイト構築の代行を始めました。

- LP制作のみ(HTMLデータ一式ZIP納品 / 全サーバー対応): **58,000円(税込)** *(※ココナラは60,000円 / 英語ページ追加+20,000円)*
- ランニングコスト0円サイト構築の代行だけ: **88,000円(税込)** *(※ココナラは5,000円刻み制約のため90,000円)*
- LP制作から丸投げ(スマホ対応1ページLP＋定型ページ最大2P＋基本SEO/OGP込み): **118,000円(税込)** *(※ココナラは120,000円)*

ご自身の状況に合うお役に立てればと思っています。

【ランニングコスト0円サイト構築代行・丸投げプラン】
- **BOOTH**(ブログ経由の直販窓口): https://kito2718.booth.pm/items/9513779
- **ココナラ**: https://coconala.com/services/4615547
- **ランサーズ(パッケージ)**: https://www.lancers.jp/menu/detail/1365553
- **自社サイト**: 準備中

【LP制作のみ(HTMLデータ一式ZIP納品 / 全サーバー対応)】
- **BOOTH**(ブログ経由の直販窓口): https://kito2718.booth.pm/items/9570008
- **ココナラ**: https://coconala.com/services/4626542
- **ランサーズ(パッケージ)**: https://www.lancers.jp/menu/detail/1366760
- **自社サイト**: 準備中

【無料ツール・関連記事】
- **配色確認用サイト**(6配置×12スタイル×100配色・無料・ブラウザ完結): https://higash-lp-palette.pages.dev
- **静的LP制作・自動品質チェックの仕組み(Zenn記事)**: https://zenn.dev/rg687076/articles/b0f687eddae969

#### まとめ

- サイトの公開には **Cloudflare Pages**。
- お問い合わせ送信の裏方APIには **Cloudflare Pages Functions**。
- スパム対策には **Cloudflare Turnstile**。
- メール配信のエンジンには **Resend** 。

便利な世の中になったもんだ。
お役に立てれば。
