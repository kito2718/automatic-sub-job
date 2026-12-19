/**
 * PJ-004 Client Guide: Encrypted API Key Notification Handler
 * Route: POST /api/notify-key
 *
 * Security model:
 * - Browser encrypts { v: 1, buyerId, notifyEmail, resendApiKey, submittedAt }
 *   with AES-256-GCM and wraps the AES key with the operator's RSA-2048 public key
 *   (RSA-OAEP SHA-256).
 * - This endpoint NEVER receives plaintext RESEND_API_KEY or customer email addresses.
 * - Requires buyerId (for matching to the purchaser), honeypot check, and Cloudflare
 *   Turnstile verification.
 *
 * Environment Variables (Cloudflare Pages > Settings > Variables & Secrets):
 * - TURNSTILE_SECRET_KEY (Secret): Cloudflare Turnstile secret key (required)
 * - RESEND_API_KEY (Secret): Operator's Resend API key for delivery (required)
 * - NOTIFY_EMAIL (Text): Operator's Resend-registered email address (required)
 * - RESEND_FROM_EMAIL (Text, optional): Defaults to "onboarding@resend.dev"
 */

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const RESEND_EMAILS_URL = "https://api.resend.com/emails";
const DEFAULT_FROM_EMAIL = "onboarding@resend.dev";
const BEGIN_MARKER = "-----BEGIN KITO2718 ENCRYPTED KEY-----";
const END_MARKER = "-----END KITO2718 ENCRYPTED KEY-----";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function formatJstTimestamp(date = new Date()) {
  const jst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const y = jst.getUTCFullYear();
  const m = String(jst.getUTCMonth() + 1).padStart(2, "0");
  const d = String(jst.getUTCDate()).padStart(2, "0");
  const hh = String(jst.getUTCHours()).padStart(2, "0");
  const mm = String(jst.getUTCMinutes()).padStart(2, "0");
  const ss = String(jst.getUTCSeconds()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm}:${ss} JST`;
}

function isValidEncryptedBlock(block) {
  if (!block || block.length > 4096) {
    return false;
  }
  const startIdx = block.indexOf(BEGIN_MARKER);
  const endIdx = block.indexOf(END_MARKER);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return false;
  }
  const inner = block.slice(startIdx + BEGIN_MARKER.length, endIdx).replace(/\s+/g, "");
  return inner.length >= 100 && /^[A-Za-z0-9+/=]+$/.test(inner);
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
 * Handles POST /api/notify-key with injectable fetchImpl for deterministic testing.
 * @param {{ request: Request, env: Record<string, string>, fetchImpl?: typeof fetch }} context
 */
export async function handleNotifyKeyPost({ request, env = {}, fetchImpl = globalThis.fetch }) {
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

  const buyerId = String(payload.buyerId ?? "").trim();
  const encryptedBlock = String(payload.encryptedBlock ?? "").trim();
  const turnstileToken = String(payload.turnstileToken ?? "").trim();

  if (!buyerId || buyerId.length > 100) {
    return jsonResponse({ ok: false, error: "ご購入者名または注文番号を入力してください(100文字以内)。" }, 400);
  }

  if (!isValidEncryptedBlock(encryptedBlock)) {
    return jsonResponse({ ok: false, error: "暗号化データの形式が不正です。" }, 400);
  }

  if (!env.TURNSTILE_SECRET_KEY) {
    return jsonResponse({ ok: false, error: "現在サーバー側のスパム検証設定が未完了です。" }, 503);
  }

  if (!turnstileToken) {
    return jsonResponse({ ok: false, error: "スパム検証(Turnstile)を完了してから送信してください。" }, 400);
  }

  const remoteIp = request.headers.get("CF-Connecting-IP") || "";
  const verified = await verifyTurnstileToken({
    secret: env.TURNSTILE_SECRET_KEY,
    token: turnstileToken,
    remoteIp,
    fetchImpl,
  });

  if (!verified) {
    return jsonResponse({ ok: false, error: "スパム検証に失敗しました。もう一度やり直してください。" }, 403);
  }

  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) {
    return jsonResponse({
      ok: false,
      error: "現在メール通知設定が準備中です。お手数ですが下の返信テンプレートでそのままお送りください。",
    }, 503);
  }

  const fromEmail = String(env.RESEND_FROM_EMAIL || DEFAULT_FROM_EMAIL).trim();
  const receivedAt = formatJstTimestamp();
  const subject = `[PJ-004 暗号化キー通知] ${buyerId}`;
  const body = [
    "顧客向け準備ガイドから、暗号化済みの API キー通知が届きました。",
    "",
    `受信日時: ${receivedAt}`,
    `ご購入者名 / 注文番号: ${buyerId}`,
    "",
    "--- 復号手順 (作業者[弊社]ローカルPC) ---",
    "1. 下の BEGIN〜END のブロック全体をコピーする",
    "2. プロジェクトルートで次を実行:",
    "   node tools/decrypt_client_key.mjs",
    "",
    encryptedBlock,
    "",
    "※このメールには平文の API キーやメールアドレスは含まれていません。",
  ].join("\n");

  try {
    await sendResendEmail({
      apiKey: env.RESEND_API_KEY,
      emailPayload: {
        from: fromEmail,
        to: [env.NOTIFY_EMAIL],
        subject,
        text: body,
      },
      fetchImpl,
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: "通知メールの送信に失敗しました。時間をおくか下の返信テンプレートをご利用ください。",
    }, 502);
  }

  return jsonResponse({ ok: true, receivedAt });
}

export async function onRequestPost(context) {
  return handleNotifyKeyPost({
    request: context.request,
    env: context.env,
  });
}

export async function onRequest() {
  return jsonResponse({ ok: false, error: "Method Not Allowed" }, 405);
}
