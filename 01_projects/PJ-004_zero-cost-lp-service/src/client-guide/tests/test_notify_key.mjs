import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { handleNotifyKeyPost } from "../functions/api/notify-key.js";
import {
  AUTH_COOKIE_NAME,
  computeOrderSignature,
  verifyOrderSignature,
  handleAccessControl,
} from "../functions/_middleware.js";
import { BEGIN_MARKER, END_MARKER, decryptEncryptedBlock } from "../../../tools/decrypt_client_key.mjs";

function generateTestKeyPair() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "der" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
  return {
    publicKeyDer: publicKey,
    publicKeyB64: publicKey.toString("base64"),
    privateKeyPem: privateKey,
  };
}

async function encryptLikeBrowser(payloadObj, publicKeyB64) {
  const subtle = globalThis.crypto.subtle;
  const spki = Buffer.from(publicKeyB64, "base64");
  const rsaKey = await subtle.importKey(
    "spki",
    spki,
    { name: "RSA-OAEP", hash: "SHA-256" },
    false,
    ["encrypt"]
  );
  const aesKey = await subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const plainBytes = new TextEncoder().encode(JSON.stringify(payloadObj));
  const ctBuf = await subtle.encrypt({ name: "AES-GCM", iv }, aesKey, plainBytes);
  const rawAesKey = await subtle.exportKey("raw", aesKey);
  const ekBuf = await subtle.encrypt({ name: "RSA-OAEP" }, rsaKey, rawAesKey);

  const envelope = {
    v: 1,
    ek: Buffer.from(ekBuf).toString("base64"),
    iv: Buffer.from(iv).toString("base64"),
    ct: Buffer.from(ctBuf).toString("base64"),
  };
  const b64 = Buffer.from(JSON.stringify(envelope), "utf8").toString("base64");
  const wrapped = b64.match(/.{1,64}/g).join("\n");
  return `${BEGIN_MARKER}\n${wrapped}\n${END_MARKER}`;
}

function makePostRequest(body, headers = {}) {
  return new Request("https://kito2718-lp-guide.pages.dev/api/notify-key", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

test("Web Crypto hybrid encryption round-trips cleanly with decryptEncryptedBlock", async () => {
  const kp = generateTestKeyPair();
  const sample = {
    v: 1,
    buyerId: "ORD-2026-0099 / 山田花子",
    notifyEmail: "hanako.example@gmail.com",
    resendApiKey: "re_test_secret_1234567890abcdef",
    submittedAt: "2026-12-19T09:00:00.000Z",
  };
  const block = await encryptLikeBrowser(sample, kp.publicKeyB64);
  assert.ok(block.includes(BEGIN_MARKER));
  assert.ok(block.includes(END_MARKER));
  assert.equal(block.includes(sample.resendApiKey), false);
  assert.equal(block.includes(sample.notifyEmail), false);

  const decrypted = decryptEncryptedBlock(block, kp.privateKeyPem);
  assert.deepEqual(decrypted, sample);
});

test("decryptEncryptedBlock rejects tampered ciphertext", async () => {
  const kp = generateTestKeyPair();
  const block = await encryptLikeBrowser(
    {
      v: 1,
      buyerId: "ORD-1",
      notifyEmail: "a@example.com",
      resendApiKey: "re_tamper_test_key_0001",
      submittedAt: "2026-12-19T09:00:00.000Z",
    },
    kp.publicKeyB64
  );
  const inner = block.replace(BEGIN_MARKER, "").replace(END_MARKER, "").replace(/\s+/g, "");
  const env = JSON.parse(Buffer.from(inner, "base64").toString("utf8"));
  const ctBuf = Buffer.from(env.ct, "base64");
  ctBuf[0] ^= 0xff;
  env.ct = ctBuf.toString("base64");
  const tamperedB64 = Buffer.from(JSON.stringify(env), "utf8").toString("base64");
  const tamperedBlock = `${BEGIN_MARKER}\n${tamperedB64}\n${END_MARKER}`;

  assert.throws(() => decryptEncryptedBlock(tamperedBlock, kp.privateKeyPem));
});

test("handleNotifyKeyPost validates inputs and honeypot", async () => {
  const kp = generateTestKeyPair();
  const validBlock = await encryptLikeBrowser(
    { buyerId: "B-1", notifyEmail: "a@b.jp", resendApiKey: "re_valid_test_key_1234" },
    kp.publicKeyB64
  );
  const env = {
    TURNSTILE_SECRET_KEY: "ts-sec",
    RESEND_API_KEY: "re-op",
    NOTIFY_EMAIL: "op@example.com",
  };

  let res = await handleNotifyKeyPost({ request: makePostRequest("{bad json"), env });
  assert.equal(res.status, 400);

  res = await handleNotifyKeyPost({
    request: makePostRequest({ website: "bot", buyerId: "B-1", encryptedBlock: validBlock, turnstileToken: "t" }),
    env,
  });
  assert.equal(res.status, 400);

  res = await handleNotifyKeyPost({
    request: makePostRequest({ buyerId: "", encryptedBlock: validBlock, turnstileToken: "t" }),
    env,
  });
  assert.equal(res.status, 400);

  res = await handleNotifyKeyPost({
    request: makePostRequest({ buyerId: "B-1", encryptedBlock: "not encrypted", turnstileToken: "t" }),
    env,
  });
  assert.equal(res.status, 400);

  res = await handleNotifyKeyPost({
    request: makePostRequest({ buyerId: "B-1", encryptedBlock: validBlock, turnstileToken: "" }),
    env,
  });
  assert.equal(res.status, 400);
});

test("handleNotifyKeyPost enforces Turnstile and missing delivery env vars", async () => {
  const kp = generateTestKeyPair();
  const validBlock = await encryptLikeBrowser(
    { buyerId: "B-1", notifyEmail: "a@b.jp", resendApiKey: "re_valid_test_key_1234" },
    kp.publicKeyB64
  );

  // Turnstile fails
  let res = await handleNotifyKeyPost({
    request: makePostRequest({ buyerId: "B-1", encryptedBlock: validBlock, turnstileToken: "bad-tok" }),
    env: { TURNSTILE_SECRET_KEY: "ts-sec", RESEND_API_KEY: "re-op", NOTIFY_EMAIL: "op@example.com" },
    fetchImpl: async () => new Response(JSON.stringify({ success: false }), { status: 200 }),
  });
  assert.equal(res.status, 403);

  // Missing RESEND_API_KEY / NOTIFY_EMAIL
  res = await handleNotifyKeyPost({
    request: makePostRequest({ buyerId: "B-1", encryptedBlock: validBlock, turnstileToken: "good-tok" }),
    env: { TURNSTILE_SECRET_KEY: "ts-sec" },
    fetchImpl: async () => new Response(JSON.stringify({ success: true }), { status: 200 }),
  });
  assert.equal(res.status, 503);
});

test("handleNotifyKeyPost sends encrypted block only (zero plaintext key) on success", async () => {
  const kp = generateTestKeyPair();
  const secretKey = "re_plaintext_must_not_leak_99999";
  const customerEmail = "secret.client@example.jp";
  const validBlock = await encryptLikeBrowser(
    {
      v: 1,
      buyerId: "ココナラ #123456",
      notifyEmail: customerEmail,
      resendApiKey: secretKey,
      submittedAt: "2026-12-19T09:00:00.000Z",
    },
    kp.publicKeyB64
  );

  const calls = [];
  const res = await handleNotifyKeyPost({
    request: makePostRequest(
      { buyerId: "ココナラ #123456", encryptedBlock: validBlock, turnstileToken: "good-tok" },
      { "CF-Connecting-IP": "203.0.113.5" }
    ),
    env: {
      TURNSTILE_SECRET_KEY: "ts-sec",
      RESEND_API_KEY: "re-op-key",
      NOTIFY_EMAIL: "operator@example.com",
    },
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      if (url.includes("turnstile")) {
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }
      return new Response(JSON.stringify({ id: "email_001" }), { status: 200 });
    },
  });

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(calls.length, 2);

  const sentEmail = JSON.parse(calls[1].init.body);
  assert.equal(sentEmail.from, "onboarding@resend.dev");
  assert.deepEqual(sentEmail.to, ["operator@example.com"]);
  assert.ok(sentEmail.subject.includes("ココナラ #123456"));
  assert.ok(sentEmail.text.includes(validBlock));
  assert.equal(sentEmail.text.includes(secretKey), false);
  assert.equal(sentEmail.text.includes(customerEmail), false);
});

test("middleware computes and verifies HMAC-SHA256 signatures accurately", async () => {
  const secret = "test-signing-secret-123456";
  const sig = await computeOrderSignature("20261219-01", secret);
  assert.equal(sig.length, 24);
  assert.equal(await verifyOrderSignature("20261219-01", sig, secret), true);
  assert.equal(await verifyOrderSignature("20261219-02", sig, secret), false);
  assert.equal(await verifyOrderSignature("20261219-01", sig + "x", secret), false);
  assert.equal(await verifyOrderSignature("20261219-01", sig, "wrong-secret"), false);
  assert.equal(await verifyOrderSignature("bad/order", sig, secret), false);
});

test("handleAccessControl blocks unsigned and forged requests with 403", async () => {
  const env = { GUIDE_URL_SIGNING_SECRET: "test-signing-secret-abcdef" };
  const nextOk = async () => new Response("<html>secret guide</html>", { status: 200, headers: { "Content-Type": "text/html" } });

  for (const url of [
    "https://kito2718-lp-guide.pages.dev/",
    "https://kito2718-lp-guide.pages.dev/gas-setup.html",
    "https://kito2718-lp-guide.pages.dev/images/01_cloudflare_signup.png",
    "https://kito2718-lp-guide.pages.dev/?order=123",
    "https://kito2718-lp-guide.pages.dev/?order=123&sig=forgedsig",
  ]) {
    const res = await handleAccessControl({ request: new Request(url), env, next: nextOk });
    assert.equal(res.status, 403, `Expected 403 for ${url}`);
    const txt = await res.text();
    assert.equal(txt.includes("secret guide"), false);
    assert.ok(txt.includes("ご購入者様専用"));
  }

  const apiRes = await handleAccessControl({
    request: new Request("https://kito2718-lp-guide.pages.dev/api/notify-key", { method: "POST" }),
    env,
    next: nextOk,
  });
  assert.equal(apiRes.status, 403);
  const apiJson = await apiRes.json();
  assert.equal(apiJson.ok, false);
});

test("handleAccessControl allows valid signed URL and sets HttpOnly Secure cookie", async () => {
  const secret = "test-signing-secret-abcdef";
  const env = { GUIDE_URL_SIGNING_SECRET: secret };
  const order = "ORD-2026-777";
  const sig = await computeOrderSignature(order, secret);

  const res = await handleAccessControl({
    request: new Request(`https://kito2718-lp-guide.pages.dev/?order=${order}&sig=${sig}`),
    env,
    next: async () => new Response("<html>ok guide</html>", { status: 200, headers: { "Content-Type": "text/html" } }),
  });
  assert.equal(res.status, 200);
  const setCookie = res.headers.get("Set-Cookie") || "";
  assert.ok(setCookie.includes(`${AUTH_COOKIE_NAME}=`));
  assert.ok(setCookie.includes("HttpOnly"));
  assert.ok(setCookie.includes("Secure"));
  assert.ok(setCookie.includes("SameSite=Lax"));
  assert.equal(res.headers.get("X-Robots-Tag"), "noindex, nofollow");

  // Subsequent image & API requests with that valid cookie should pass
  const cookiePair = setCookie.split(";")[0];
  const imgRes = await handleAccessControl({
    request: new Request("https://kito2718-lp-guide.pages.dev/images/01_cloudflare_signup.png", {
      headers: { Cookie: cookiePair },
    }),
    env,
    next: async () => new Response("PNG", { status: 200, headers: { "Content-Type": "image/png" } }),
  });
  assert.equal(imgRes.status, 200);

  const apiRes = await handleAccessControl({
    request: new Request("https://kito2718-lp-guide.pages.dev/api/notify-key", {
      method: "POST",
      headers: { Cookie: cookiePair },
    }),
    env,
    next: async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
  });
  assert.equal(apiRes.status, 200);
});
