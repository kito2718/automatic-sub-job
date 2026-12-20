/**
 * PJ-004 Client Guide: Signed-URL Access Control Middleware (Cloudflare Pages Functions)
 *
 * Security model (100% Cloudflare, zero GAS):
 * - Blocks ALL unsigned or forged requests (HTML pages, images, and /api/*) with HTTP 403
 *   to protect the guide from unauthorized visitors/crawlers and eliminate manual order ID typos.
 * - Accepts a valid HMAC-SHA256 signed URL (?order=<id>&sig=<24-char base64url>) and sets
 *   an HttpOnly; Secure; SameSite=Lax cookie so subsequent image/page/API requests within
 *   the same browser session pass seamlessly.
 * - Required secret (Cloudflare Pages > Settings > Variables & Secrets):
 *   GUIDE_URL_SIGNING_SECRET
 */

export const ORDER_ID_REGEX = /^[A-Za-z0-9._-]{1,64}$/;
export const AUTH_COOKIE_NAME = "kito2718_guide_auth";
const COOKIE_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days

function bytesToBase64Url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function computeOrderSignature(order, secret) {
  if (!ORDER_ID_REGEX.test(String(order || "")) || !secret) {
    return "";
  }
  const enc = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    enc.encode(String(secret)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await globalThis.crypto.subtle.sign("HMAC", key, enc.encode(`order:${order}`));
  return bytesToBase64Url(new Uint8Array(sigBuf)).slice(0, 24);
}

export async function verifyOrderSignature(order, sig, secret) {
  const cleanOrder = String(order || "").trim();
  const cleanSig = String(sig || "").trim();
  if (!ORDER_ID_REGEX.test(cleanOrder) || !cleanSig || !secret) {
    return false;
  }
  const expected = await computeOrderSignature(cleanOrder, secret);
  return constantTimeEqual(cleanSig, expected);
}

function parseCookieHeader(cookieHeader, name) {
  if (!cookieHeader) return "";
  const parts = String(cookieHeader).split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return "";
}

function forbiddenResponse(pathname) {
  if (pathname.startsWith("/api/")) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: "専用URLからのアクセス認証が必要です。ご案内した専用URLを開き直してください。",
      }),
      {
        status: 403,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
        },
      }
    );
  }

  const html = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <meta name="color-scheme" content="light dark">
  <title>ご購入者様専用ページ | kito2718 Lab</title>
  <style>
    :root { color-scheme: light dark; --bg: #f6f8fb; --card: #ffffff; --text: #0f172a; --muted: #475569; --border: #cbd5e1; --accent: #0f4c81; }
    @media (prefers-color-scheme: dark) {
      :root { --bg: #0f172a; --card: #1e293b; --text: #f1f5f9; --muted: #94a3b8; --border: #334155; --accent: #38bdf8; }
    }
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; background: var(--bg); color: var(--text); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Kaku Gothic ProN", "Hiragino Sans", Meiryo, sans-serif; line-height: 1.7; }
    .box { max-width: 520px; width: 100%; background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 28px 24px; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.08); }
    .badge { display: inline-block; font-size: 0.78rem; font-weight: 700; color: var(--accent); background: rgba(15, 76, 129, 0.1); padding: 3px 10px; border-radius: 999px; margin-bottom: 10px; }
    h1 { margin: 0 0 12px; font-size: 1.3rem; }
    p { margin: 0 0 10px; color: var(--muted); font-size: 0.94rem; }
    .code { font-size: 0.8rem; opacity: 0.75; margin-top: 14px; margin-bottom: 0; }
  </style>
</head>
<body>
  <main class="box">
    <span class="badge">kito2718 Lab / アクセス制限</span>
    <h1>このページはご購入者様専用です</h1>
    <p>お送りした <strong>専用 URL (署名付きリンク)</strong> からアクセスしてください。URL に不備がある場合や再案内が必要な場合は、購入プラットフォームのメッセージ欄よりご連絡ください。</p>
    <p class="code">HTTP 403 Forbidden</p>
  </main>
</body>
</html>`;

  return new Response(html, {
    status: 403,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

function attachHeaders(response, { setCookieHeader, isHtml }) {
  const headers = new Headers(response.headers);
  if (setCookieHeader) {
    headers.append("Set-Cookie", setCookieHeader);
  }
  if (isHtml) {
    headers.set("X-Robots-Tag", "noindex, nofollow");
    headers.set("Cache-Control", "private, no-store");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export async function handleAccessControl({ request, env = {}, next }) {
  const url = new URL(request.url);
  const secret = String(env.GUIDE_URL_SIGNING_SECRET || "").trim();

  if (!secret) {
    return new Response("Access control secret is not configured.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  const queryOrder = (url.searchParams.get("order") || "").trim();
  const querySig = (url.searchParams.get("sig") || "").trim();
  let authorized = false;
  let setCookieHeader = "";

  if (queryOrder || querySig) {
    if (await verifyOrderSignature(queryOrder, querySig, secret)) {
      authorized = true;
      setCookieHeader = `${AUTH_COOKIE_NAME}=${encodeURIComponent(`${queryOrder}.${querySig}`)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE_SECONDS}`;
    } else {
      return forbiddenResponse(url.pathname);
    }
  } else {
    const cookieVal = parseCookieHeader(request.headers.get("Cookie") || "", AUTH_COOKIE_NAME);
    const lastDot = cookieVal.lastIndexOf(".");
    if (lastDot > 0) {
      const cookieOrder = cookieVal.slice(0, lastDot);
      const cookieSig = cookieVal.slice(lastDot + 1);
      if (await verifyOrderSignature(cookieOrder, cookieSig, secret)) {
        authorized = true;
      }
    }
  }

  if (!authorized) {
    return forbiddenResponse(url.pathname);
  }

  const res = await next();
  const contentType = res.headers.get("Content-Type") || "";
  const isHtml = contentType.toLowerCase().includes("text/html") || url.pathname === "/" || url.pathname.endsWith(".html");
  if (setCookieHeader || isHtml) {
    return attachHeaders(res, { setCookieHeader, isHtml });
  }
  return res;
}

export async function onRequest(context) {
  return handleAccessControl({
    request: context.request,
    env: context.env,
    next: context.next,
  });
}
