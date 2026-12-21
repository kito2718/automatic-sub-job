/**
 * PJ-004 Pattern B: Cloudflare Pages Functions + Resend Contact Form Handler
 * Route: POST /api/contact (deployed from poc/functions/api/contact.js)
 *
 * Environment Variables (Cloudflare Pages > Settings > Environment variables):
 * - RESEND_API_KEY (Secret): Resend API key
 * - NOTIFY_EMAIL: Admin email address that receives inquiry notifications
 * - TURNSTILE_SECRET_KEY (Secret, optional): Cloudflare Turnstile secret key
 * - RESEND_FROM_EMAIL (optional): Verified domain sender, e.g. "noreply@example.com".
 *   Defaults to "onboarding@resend.dev" (restricted by Resend to account owner email only).
 * - ENABLE_AUTOREPLY (optional): Set "true" to send an auto-reply to the inquirer
 *   (only executed when RESEND_FROM_EMAIL uses a custom verified domain).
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
 * Handles POST /api/contact with injectable fetchImpl for deterministic testing.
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

  // Honeypot rejection
  if (String(payload.website ?? "").trim() !== "") {
    return jsonResponse({ ok: false, error: "不正な送信が検出されました。" }, 400);
  }

  const name = String(payload.name ?? "").trim();
  const email = String(payload.email ?? "").trim();
  const company = String(payload.company ?? "").trim();
  const message = String(payload.message ?? "").trim();
  const source = String(payload.source ?? "PJ-004-LP-POC").trim();
  const turnstileToken = String(payload.turnstileToken ?? "").trim();

  if (!name || name.length > 80) {
    return jsonResponse({ ok: false, error: "お名前が未入力または文字数超過です。" }, 400);
  }
  if (!email || email.length > 120 || !EMAIL_REGEX.test(email)) {
    return jsonResponse({ ok: false, error: "メールアドレスの形式が正しくありません。" }, 400);
  }
  if (company.length > 100) {
    return jsonResponse({ ok: false, error: "屋号・会社名が文字数超過です。" }, 400);
  }
  if (!message || message.length > 2000) {
    return jsonResponse({ ok: false, error: "ご相談内容が未入力または文字数超過です。" }, 400);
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
      subject: `[LP問い合わせ] ${name} 様より`,
      text: [
        "Webサイトから新しいお問い合わせが届きました。",
        "",
        `受付日時(UTC): ${receivedAt}`,
        `お名前: ${name}`,
        `メール: ${email}`,
        `屋号・会社名: ${company || "(未入力)"}`,
        `送信元: ${source}`,
        "",
        "--- ご相談内容 ---",
        message,
      ].join("\n"),
    },
  });

  let autoReplySent = false;
  let autoReplyNote = "disabled";

  if (String(env.ENABLE_AUTOREPLY || "").toLowerCase() === "true") {
    if (isOnboardingSender(fromEmail)) {
      // Resend restricts onboarding@resend.dev to only the account owner's email address.
      autoReplyNote = "skipped_onboarding_sender_requires_verified_domain";
    } else {
      await sendResendEmail({
        apiKey: env.RESEND_API_KEY,
        fetchImpl,
        emailPayload: {
          from: fromEmail,
          to: [email],
          reply_to: env.NOTIFY_EMAIL,
          subject: "【自動返信】お問い合わせを受け付けました",
          text: [
            `${name} 様`,
            "",
            "お問い合わせありがとうございます。以下の内容で受け付けました。",
            "担当者より折り返しご連絡いたしますので、今しばらくお待ちください。",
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

/**
 * Cloudflare Pages Functions entry point for POST /api/contact
 */
export async function onRequestPost(context) {
  return handleContactPost({
    request: context.request,
    env: context.env,
  });
}
