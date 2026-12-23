---
title: "レンタルサーバー代はもう不要。Cloudflare Pages × Resend でランニングコスト0円のWebサイトを構築する全手順"
emoji: "🚀"
type: "tech"
topics: ["cloudflare", "cloudflarepages", "resend", "web開発", "個人開発"]
published: false
series: ""
tags: ["cloudflare", "cloudflarepages", "resend", "ランニングコスト0円", "個人開発"]
---

![Cloudflare Pages と Resend によるランニングコスト0円Webサイト構成のイメージ](./images/eyecatch.svg)
*ランニングコスト0円Webサイトの構築方法*

## Abstract
- ランニングコスト0円サイトの構築の仕方
  - **対象読者**: LPや小規模サイト、ポートフォリオを毎月のサーバー固定費なしで公開したい個人・事業者
  - **対象外**: WordPressのような動的CMS、ECカート、1日100件超の大量送信が前提のシステム

## 概要

ふと思い立って、個人的にWebページを置いておきたいと思ったとです。

「ちょっとしたLPページなのに、サーバー代毎月ってなぁ……」

で、調べたらあって。
Cloudflare Pages・Turnstile・Resend の組み合わせで、維持費無料のWeb公開ができるんですね。やってみて正直びっくり
したんですが、無料なのに想像以上にちゃんとしてます。

- **商用利用可**
- **閲覧数・アクセス数**: 無制限で無料
- **SSL化(HTTPS)**: 無料(自動で発行・更新)
- **スパム対策**: 無料
- **問い合わせフォームからの受信**: 制限付き無料(月3,000通・1日100通まで受信可)

さらには、**クレジットカードの登録不要**で始められます。なのでそもそも課金しようがない。
無料枠を超えても、勝手に課金されたりない安心感。あぁ素晴らしい。
とはいえ、さすがにここまで無料なのは申し訳なく、何かで儲かったら有料プランに切替えるぞ。

僕が作って、僕が設置したんで、本当に0円で公開できました。
これはすごい。

久々に感動したので記事としてまとめてみました。
自分が作ったコードと手順を、そのまま一式まとめておきますね。

## 結論: ランニングコスト0円サイト、できます！

## 構築手順


## ランニングコスト0円サイトの仕組みと構築手順

まとめ

- サイトの公開(ホスティング・自動SSL)には **Cloudflare Pages** を使う
- お問い合わせ送信の裏方APIには **Cloudflare Pages Functions**(`functions/api/contact.js`)を使う
- スパム対策には **Cloudflare Turnstile**を使う
- メール配信のエンジンには **Resend** を使う

全体のつながりを図にすると、次のとおりです。

```mermaid
flowchart LR
    U["閲覧者ブラウザ"] -->|"HTTPS / 自動SSL"| P["Cloudflare Pages (public/)"]
    U -->|"ボット検証"| T["Turnstile ウィジェット"]
    P -->|"POST /api/contact"| F["Pages Functions (functions/api/contact.js)"]
    F -->|"トークン検証"| TV["Turnstile Verify API"]
    F -->|"メール送信依頼"| R["Resend API"]
    R -->|"通知メール"| A["管理者受信トレイ"]
    R -.->|"独自ドメイン時のみ任意"| AR["送信者への自動返信"]
```

サーバーを24時間借りておく必要はありません。必要なときだけPages Functionsが動いてメールを届ける設計です。

#### 1. 使う無料サービス3つと無料枠・制限事項

まずは使うサービスと無料枠の上限を整理しておきます。ここを最初に知っておくと、あとで「そげん制限あったと？」とならずに済みます。

| サービス | 役割 | 無料枠の上限 | 上限超過時の挙動 | クレカ登録 |
| :--- | :--- | :--- | :--- | :---: |
| **Cloudflare Pages** | サイト公開・高速配信・自動SSL・裏方API実行 | 閲覧数・帯域は無制限 / サイトの更新・公開回数は月500回まで | 自動課金なし。更新のみ翌月回復(公開済みサイトは表示継続) | 不要 |
| **Cloudflare Turnstile** | お問い合わせフォームの無料スパム対策 | 無料プランで利用可能 | - | 不要 |
| **Resend** | フォームからのメール通知配信 | 月3,000通 / 1日100通まで | 自動課金なし。翌月または翌UTC 0時(日本時間9時)に自動回復 | 不要 |

ここで、費用と制限について2点だけ正直に補足しておきます。

1. **独自ドメインを使う場合のみ実費がかかる**
   Cloudflareが発行する`*.pages.dev`のまま使うなら、文字通り完全0円です。`example.com`のような独自ドメインを接続する場合だけ、ドメインの取得・更新実費(年1,500〜2,000円程度)がかかります。
2. **独自ドメインなし(`*.pages.dev`)時のResend仕様**
   独自ドメイン認証を行わない場合、送信元は`onboarding@resend.dev`になります。この仕様上、通知先として指定できるのは **`Resendアカウント登録時メールアドレス`のみ** です(別のアドレス宛てに送ると`403`エラーになります)。また、問い合わせた相手への「サンクス自動返信」を送る場合も独自ドメイン認証が必須です。

通常のお問い合わせ窓口であれば、更新回数月500回・通知月3,000通(独自ドメインで自動返信を使う場合は1件2通消費なので月1,500件・1日50件)に届くケースはまずありません。

#### 2. ローカル構成(`public/`と`functions/`)とCloudflare Pages公開

まず、手元のPCに次のようなフォルダ構成を用意します。

```text
my-zero-cost-site/
├── public/                 # 公開するサイト本体
│   ├── index.html          # トップページ(LP)
│   ├── styles.css          # スタイルシート
│   └── form.js             # フォーム送信クライアントJS
└── functions/              # 裏方API(Cloudflareが自動検出)
    └── api/
        └── contact.js      # POST /api/contact の処理
```

ポイントは、`public/`と`functions/`を**同じ階層に並べること**です。

Cloudflareへ無料アカウント登録したら、Node.js環境で`wrangler`コマンドを使って公開します。

```bash
# 初回のみブラウザ認証(Cloudflareへログイン)
npx wrangler login

# プロジェクトフォルダ直下で公開実行
npx wrangler pages deploy public --project-name="my-zero-cost-site" --branch=main
```

初回実行時にプロジェクト作成の確認が出るので、`Create a new project`を選んでそのままEnterを押せば公開完了です。表示された`https://<プロジェクト名>.pages.dev`を開くと、その時点ですでに**SSL化(HTTPS)**された状態で動いています。

> **注意点**: Cloudflareのブラウザ画面からフォルダを手動アップロードすると静的ファイル専用扱いになり、`functions/`(問い合わせAPI)が動作しません。フォームを使う構成では、必ず`wrangler pages deploy`で公開してください。

#### 3. お問い合わせフォーム(Resend)とスパム対策(Turnstile)の組み込み

ここから、問い合わせフォームを動かすための最小コードをそのまま載せます。

##### 3-1. HTMLフォームの配置(`public/index.html`)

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

##### 3-2. フロント側送信スクリプト(`public/form.js`)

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

##### 3-3. 裏方API(`functions/api/contact.js`)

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

##### 3-4. Turnstile・Resend APIキー・Cloudflare環境変数の設定

送信処理の流れはこうなります。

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

具体的な管理画面での設定は3つだけです。

1. **Resend**: アカウント登録後、`API keys`から`Sending access`(送信専用)のAPIキーを発行して控える
2. **Cloudflare Turnstile**: 左メニュー`Turnstile` → `ウィジェットを手動で追加` → ホスト名に`<プロジェクト名>.pages.dev`(独自ドメイン利用時はそれも追加)、モードは`Managed`を選択し、`Site Key`と`Secret Key`を控える
3. **Cloudflare Pages 環境変数**: 対象プロジェクトの`設定` → `変数とシークレット`(プロダクション)へ以下を登録する

| 変数名 | タイプ | 設定値 | 備考 |
| :--- | :---: | :--- | :--- |
| `NOTIFY_EMAIL` | テキスト | 受信メールアドレス | `*.pages.dev`時は`Resendアカウント登録時メールアドレス`と一致必須 |
| `RESEND_API_KEY` | **シークレット** | `re_xxxxxxxx...` | 必ずシークレットを選択 |
| `TURNSTILE_SECRET_KEY` | **シークレット** | `0x4AAAAAAA...` | 必ずシークレットを選択 |
| `RESEND_FROM_EMAIL` | テキスト | `noreply@独自ドメイン` | 独自ドメイン認証後のみ追加 |
| `ENABLE_AUTOREPLY` | テキスト | `true` | 自動返信を有効化したい場合のみ追加 |

最後に`public/index.html`の`YOUR_TURNSTILE_SITE_KEY`を本番の`Site Key`へ書き換え、もう一度`npx wrangler pages deploy`を実行すれば開通です。

#### 4. 独自ドメイン接続・自動SSL化・サンクス自動返信の有効化

独自ドメインを使いたい場合は、以下の2ステップを追加するだけでSSL化も自動返信もそろいます。

1. **Cloudflare Pages側**: 対象プロジェクト → `カスタム ドメイン`から独自ドメインを追加し、案内されたDNSレコードをドメイン管理会社へ設定する。DNS反映が終わると、ステータスが`アクティブ`になり、**無料のSSL証明書が自動発行・自動更新**されます。
2. **Resend側**: 左メニュー`Domains`へドメインを追加し、表示されたTXT/MX/CNAMEレコードをドメイン管理会社へ登録して`Verify`を押す。認証が通ったら、環境変数へ`RESEND_FROM_EMAIL`と`ENABLE_AUTOREPLY=true`を追加して再デプロイします。

※すでにその独自ドメインで通常メールを受信している場合は、既存MXレコードとぶつからないよう、`mail.example.com`のようなサブドメインでResend認証して`RESEND_FROM_EMAIL=noreply@mail.example.com`にするのが定番です。

運用パターンの早見表はこうなります。

| パターン | 独自ドメイン | 問い合わせ管理者通知 | 送信者への自動返信 | ランニングコスト |
| :--- | :---: | :---: | :---: | :---: |
| **`*.pages.dev`最小構成** | なし | 対応(`Resendアカウント登録時メールアドレス`宛) | 非対応 | **完全0円** |
| **独自ドメイン・通知のみ** | あり | 対応(任意のアドレス宛) | 非対応 | ドメイン年額実費のみ |
| **独自ドメイン・自動返信あり** | あり | 対応(任意のアドレス宛) | 対応(1件2通消費) | ドメイン年額実費のみ |

## 実際に組んでみて感じた「地味に面倒だった」ポイント

ここまで書いておいて何ですが、手順としては本当にシンプルです。ただ、実際に全部ゼロから通してみると、地味にエネルギーを持っていかれる箇所がいくつかありました。

- **3サービスを行き来する初期配線**: Cloudflare・Turnstile・Resendをまたいで、公開鍵/秘密鍵・APIキー・シークレット環境変数・デプロイの順番を揃える手間
- **無料枠と送信制限の事前チェック**: `onboarding@resend.dev`の制約や、独自ドメインで既存メールを使っているときのサブドメイン分離、更新回数・メール通数の上限確認
- **公開するサイトそのものの仕上げ**: スマホ対応レイアウト、OGP画像・ファビコン・`sitemap.xml`・`robots.txt`、特商法表記やプライバシーポリシーなどの定型ページ作成

ひとつひとつは小さな作業とけど、まとめてやろうとすると結構な時間になります。そげん時間ばっかり使っとられん、という本音もありますよね。

---

### 「自分で組む時間がない」方向けの選択肢

ここまでの手順とコードで、ご自身で初期費もランニングコストも0円のままWebサイトを公開できます。自分で触って仕組みを理解したい方は、そのまま進めてみてください。

一方で、**「自分でもできそうだけど、そこに時間を使いたくない」「本業に集中したいから、面倒な設定やページ作成は丸投げしたい」**という方向けに、構築代行の窓口も用意しています。

- HTMLデータ持込・ランニングコスト0円サイト構築代行: **68,000円(税込)**
- ゼロからLP制作丸投げ(スマホ対応1ページLP＋定型ページ最大2P＋基本SEO/OGP込み): **98,000円(税込)**

ご自身の状況に合う方を選んでもらえればと思います。

- **BOOTH**(ブログ経由の直販窓口): `<!-- TODO: BOOTH URL -->`
- **ココナラ**: `<!-- TODO: ココナラ URL -->`
- **ランサーズ(パッケージ)**: `<!-- TODO: ランサーズ URL -->`
- **自社サイト**: `<!-- TODO: 自社HP URL -->`

## まとめ

ランニングコスト0円のWebサイト構築の要点をまとめると、以下の4つです。

- **構成**: Cloudflare Pages(公開・自動SSL・閲覧数無制限無料)＋Pages Functions＋Turnstile(無料スパム対策)＋Resend(メール通知)の3サービス構成。
- **無料枠の目安**: サイトの更新・公開回数は月500回まで、メール通知受信は月3,000通/1日100通まで無料(超過しても自動課金・サイト非表示なし)。
- **費用境界線**: `*.pages.dev`なら完全0円。独自ドメインを使う場合だけ年額実費(1,500〜2,000円程度)が必要で、その分サンクス自動返信や任意の受信アドレス指定が使える。
- **公開のコツ**: `public/`と`functions/`を同階層に並べ、`wrangler pages deploy`で公開すれば裏方APIまでまとめて動く。

今回まとめた構成とコードは、そのままコピペして使えるように置いておきます。お役に立てれば。
