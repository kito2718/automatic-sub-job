/**
 * Get the Gap - Cloudflare Pages Function: POST /api/contact
 * Inherited from PJ-004 (Turnstile verification + Resend email notification).
 */

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const RESEND_EMAILS_URL = "https://api.resend.com/emails";
const DEFAULT_FROM_EMAIL = "onboarding@resend.dev";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function isOnboardingSender(fromEmail) {
  return String(fromEmail || "").toLowerCase().includes("@resend.dev");
}

async function verifyTurnstileToken({ secret, token, remoteIp, fetchImpl }) {
  if (!token) {
    return false;
  }

  const form = new URLSearchParams();
  form.set("secret", secret);
  form.set("response", token);
  if (remoteIp) {
    form.set("remoteip", remoteIp);
  }

  const res = await fetchImpl(TURNSTILE_VERIFY_URL, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    return false;
  }

  const data = await res.json();
  return Boolean(data && data.success === true);
}

async function sendResendEmail({ apiKey, emailPayload, fetchImpl }) {
  const res = await fetchImpl(RESEND_EMAILS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(emailPayload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Resend API error (${res.status}): ${errText}`);
  }

  return res.json();
}

/**
 * Handles POST /api/contact.
 * @param {{ request: Request, env: Record<string, string>, fetchImpl?: typeof fetch }} context
 */
export async function handleContactPost({ request, env = {}, fetchImpl = globalThis.fetch }) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: "リクエスト本文が不正なJSONです。" }, 400);
  }

  if (!payload || typeof payload !== "object") {
    return jsonResponse({ ok: false, error: "リクエスト本文が空です。" }, 400);
  }

  if (String(payload.website ?? "").trim() !== "") {
    return jsonResponse({ ok: false, error: "不正な送信が検出されました。" }, 400);
  }

  const name = String(payload.name ?? "").trim();
  const email = String(payload.email ?? "").trim();
  const message = String(payload.message ?? "").trim();
  const source = String(payload.source ?? "Get-the-Gap-PJ006").trim();
  const turnstileToken = String(payload.turnstileToken ?? "").trim();

  if (!name || name.length > 80) {
    return jsonResponse({ ok: false, error: "お名前が未入力または文字数超過です。" }, 400);
  }
  if (!email || email.length > 120 || !EMAIL_REGEX.test(email)) {
    return jsonResponse({ ok: false, error: "メールアドレスの形式が正しくありません。" }, 400);
  }
  if (!message || message.length > 2000) {
    return jsonResponse({ ok: false, error: "お問い合わせ内容が未入力または文字数超過です。" }, 400);
  }

  if (env.TURNSTILE_SECRET_KEY) {
    const remoteIp = request.headers.get("CF-Connecting-IP") || "";
    const verified = await verifyTurnstileToken({
      secret: env.TURNSTILE_SECRET_KEY,
      token: turnstileToken,
      remoteIp,
      fetchImpl,
    });
    if (!verified) {
      return jsonResponse(
        { ok: false, error: "スパム検証に失敗しました。ページを再読み込みしてください。" },
        403
      );
    }
  }

  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) {
    return jsonResponse(
      { ok: false, error: "Server mail settings (RESEND_API_KEY / NOTIFY_EMAIL) are not configured." },
      500
    );
  }

  const fromEmail = String(env.RESEND_FROM_EMAIL || DEFAULT_FROM_EMAIL).trim();
  const receivedAt = new Date().toISOString();

  await sendResendEmail({
    apiKey: env.RESEND_API_KEY,
    fetchImpl,
    emailPayload: {
      from: fromEmail,
      to: [env.NOTIFY_EMAIL],
      reply_to: email,
      subject: `[Get the Gap お問い合わせ] ${name} 様より`,
      text: [
        "Get the Gap から新しいお問い合わせが届きました。",
        "",
        `受付日時(UTC): ${receivedAt}`,
        `お名前: ${name}`,
        `メール: ${email}`,
        `送信元: ${source}`,
        "",
        "--- お問い合わせ内容 ---",
        message,
      ].join("\n"),
    },
  });

  let autoReplySent = false;
  let autoReplyNote = "disabled";

  if (String(env.ENABLE_AUTOREPLY || "").toLowerCase() === "true") {
    if (isOnboardingSender(fromEmail)) {
      autoReplyNote = "skipped_onboarding_sender_requires_verified_domain";
    } else {
      await sendResendEmail({
        apiKey: env.RESEND_API_KEY,
        fetchImpl,
        emailPayload: {
          from: fromEmail,
          to: [email],
          reply_to: env.NOTIFY_EMAIL,
          subject: "【自動返信】Get the Gap お問い合わせ受付",
          text: [
            `${name} 様`,
            "",
            "Get the Gap へのお問い合わせありがとうございます。",
            "以下の内容で受け付けました。",
            "",
            "--- お問い合わせ内容 ---",
            message,
          ].join("\n"),
        },
      });
      autoReplySent = true;
      autoReplyNote = "sent";
    }
  }

  return jsonResponse({
    ok: true,
    backend: "pages_function_resend",
    mailSent: true,
    autoReplySent,
    autoReplyNote,
  });
}

export async function onRequestPost(context) {
  return handleContactPost({
    request: context.request,
    env: context.env,
  });
}
