import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  PLACEHOLDER_ENDPOINT,
  detectBackendType,
  validateInquiry,
  buildSubmissionPayload,
  isConfiguredEndpoint,
  submitInquiry,
} from "../public/form.js";
import { handleContactPost } from "../functions/api/contact.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const POC_ROOT = path.resolve(__dirname, "..");

test("validateInquiry accepts valid input and trims fields", () => {
  const res = validateInquiry({
    name: "  山田 太郎 ",
    email: " yamada@example.com ",
    company: "  山田商店 ",
    message: " LP制作の相談です。 ",
    website: "",
    privacyAgree: true,
    turnstileToken: "tok_123",
  }, { requireTurnstile: true });

  assert.equal(res.ok, true);
  assert.deepEqual(res.errors, []);
  assert.equal(res.data.name, "山田 太郎");
  assert.equal(res.data.email, "yamada@example.com");
  assert.equal(res.data.company, "山田商店");
});

test("validateInquiry rejects missing required fields, bad email, and honeypot", () => {
  const res = validateInquiry({
    name: "",
    email: "invalid-email",
    message: "",
    website: "http://spam.example",
    privacyAgree: false,
    turnstileToken: "",
  }, { requireTurnstile: true });

  assert.equal(res.ok, false);
  assert.ok(res.errors.length >= 5);
});

test("isConfiguredEndpoint and detectBackendType recognize demo, GAS, and Pages Function endpoints", () => {
  assert.equal(detectBackendType(PLACEHOLDER_ENDPOINT), "demo");
  assert.equal(detectBackendType("https://example.com/hook"), "demo");
  assert.equal(detectBackendType("https://script.google.com/macros/s/AKfycbx12345/exec"), "gas");
  assert.equal(detectBackendType("/api/contact"), "pages_function");

  assert.equal(isConfiguredEndpoint(PLACEHOLDER_ENDPOINT), false);
  assert.equal(isConfiguredEndpoint("https://example.com/hook"), false);
  assert.equal(
    isConfiguredEndpoint("https://script.google.com/macros/s/AKfycbx12345/exec"),
    true
  );
  assert.equal(isConfiguredEndpoint("/api/contact"), true);
});

test("submitInquiry runs in demo mode when endpoint is unconfigured", async () => {
  const outcome = await submitInquiry({
    endpoint: PLACEHOLDER_ENDPOINT,
    input: {
      name: "テスト太郎",
      email: "test@example.com",
      message: "テスト送信です。",
      privacyAgree: true,
    },
  });

  assert.equal(outcome.ok, true);
  assert.equal(outcome.mode, "demo");
  assert.equal(outcome.payload.name, "テスト太郎");
  assert.ok(outcome.payload.submittedAt);
});

test("submitInquiry posts text/plain JSON to configured GAS endpoint", async () => {
  let capturedUrl = "";
  let capturedOptions = null;

  const mockFetch = async (url, options) => {
    capturedUrl = url;
    capturedOptions = options;
    return {
      ok: true,
      status: 200,
      async json() {
        return { ok: true, recorded: true, mailSent: true };
      },
    };
  };

  const gasUrl = "https://script.google.com/macros/s/AKfycbxTestDeploymentId/exec";
  const outcome = await submitInquiry({
    endpoint: gasUrl,
    source: "UNIT-TEST",
    requireTurnstile: true,
    fetchImpl: mockFetch,
    input: {
      name: "佐藤 花子",
      email: "sato@example.com",
      company: "テスト社",
      message: "見積りをお願いします。",
      privacyAgree: true,
      turnstileToken: "cf_token_ok",
    },
  });

  assert.equal(outcome.ok, true);
  assert.equal(outcome.mode, "live");
  assert.equal(capturedUrl, gasUrl);
  assert.equal(capturedOptions.method, "POST");
  assert.equal(capturedOptions.headers["Content-Type"], "text/plain;charset=utf-8");

  const parsed = JSON.parse(capturedOptions.body);
  assert.equal(parsed.source, "UNIT-TEST");
  assert.equal(parsed.turnstileToken, "cf_token_ok");
});

test("buildSubmissionPayload preserves expected keys", () => {
  const payload = buildSubmissionPayload({
    name: "A",
    email: "a@example.com",
    company: "",
    message: "Hello",
    website: "",
    turnstileToken: "",
  });

  assert.equal(payload.name, "A");
  assert.equal(payload.email, "a@example.com");
  assert.equal(payload.source, "PJ-004-LP-POC");
});

test("index.html and contact_form_handler.gs contain essential integration markers", () => {
  const html = fs.readFileSync(path.join(POC_ROOT, "public", "index.html"), "utf8");
  const gs = fs.readFileSync(path.join(POC_ROOT, "gas", "contact_form_handler.gs"), "utf8");

  assert.match(html, /challenges\.cloudflare\.com\/turnstile\/v0\/api\.js/);
  assert.match(html, /id="lp-contact-form"/);
  assert.match(html, /type="module" src="\.\/form\.js"/);

  assert.match(gs, /function doPost\(e\)/);
  assert.match(gs, /verifyTurnstile/);
  assert.match(gs, /MailApp\.getRemainingDailyQuota/);
  assert.match(gs, /sendAutoReplySafely/);
  assert.match(gs, /AUTO_REPLY_ENABLED/);
  assert.match(gs, /getActiveSpreadsheet/);
});

test("submitInquiry posts application/json to Pages Function endpoint", async () => {
  let capturedUrl = "";
  let capturedOptions = null;

  const mockFetch = async (url, options) => {
    capturedUrl = url;
    capturedOptions = options;
    return {
      ok: true,
      status: 200,
      async json() {
        return { ok: true, backend: "pages_function_resend", mailSent: true };
      },
    };
  };

  const outcome = await submitInquiry({
    endpoint: "/api/contact",
    fetchImpl: mockFetch,
    input: {
      name: "鈴木 一郎",
      email: "suzuki@example.com",
      message: "Pages Functions 経由のテストです。",
      privacyAgree: true,
    },
  });

  assert.equal(outcome.ok, true);
  assert.equal(outcome.mode, "live");
  assert.equal(outcome.backend, "pages_function");
  assert.equal(capturedUrl, "/api/contact");
  assert.equal(capturedOptions.headers["Content-Type"], "application/json");
});

test("handleContactPost verifies Turnstile and calls Resend API for admin notification", async () => {
  const fetchCalls = [];
  const mockFetch = async (url, options) => {
    fetchCalls.push({ url, options });
    if (url.includes("turnstile")) {
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }
    return new Response(JSON.stringify({ id: "email_123" }), { status: 200 });
  };

  const request = new Request("https://example.pages.dev/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.10" },
    body: JSON.stringify({
      name: "高橋 テスト",
      email: "client@example.com",
      company: "株式会社テスト",
      message: "問い合わせテスト本文",
      turnstileToken: "cf_valid_token",
    }),
  });

  const response = await handleContactPost({
    request,
    env: {
      TURNSTILE_SECRET_KEY: "secret_turnstile",
      RESEND_API_KEY: "re_test_key",
      NOTIFY_EMAIL: "owner@example.com",
    },
    fetchImpl: mockFetch,
  });

  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.backend, "pages_function_resend");
  assert.equal(body.mailSent, true);
  assert.equal(body.autoReplySent, false);

  assert.equal(fetchCalls.length, 2);
  assert.match(fetchCalls[0].url, /turnstile\/v0\/siteverify/);
  assert.equal(fetchCalls[1].url, "https://api.resend.com/emails");
  assert.equal(fetchCalls[1].options.headers.Authorization, "Bearer re_test_key");

  const resendBody = JSON.parse(fetchCalls[1].options.body);
  assert.equal(resendBody.from, "onboarding@resend.dev");
  assert.deepEqual(resendBody.to, ["owner@example.com"]);
  assert.equal(resendBody.reply_to, "client@example.com");
});

test("handleContactPost rejects invalid input / honeypot (400) and failed Turnstile (403)", async () => {
  const spamReq = new Request("https://example.pages.dev/api/contact", {
    method: "POST",
    body: JSON.stringify({
      name: "Bot",
      email: "bot@example.com",
      message: "Spam",
      website: "https://spam.example",
    }),
  });
  const spamRes = await handleContactPost({ request: spamReq, env: {} });
  assert.equal(spamRes.status, 400);

  const badTurnstileReq = new Request("https://example.pages.dev/api/contact", {
    method: "POST",
    body: JSON.stringify({
      name: "User",
      email: "user@example.com",
      message: "Hello",
      turnstileToken: "bad_tok",
    }),
  });
  const badTurnstileRes = await handleContactPost({
    request: badTurnstileReq,
    env: { TURNSTILE_SECRET_KEY: "secret" },
    fetchImpl: async () => new Response(JSON.stringify({ success: false }), { status: 200 }),
  });
  assert.equal(badTurnstileRes.status, 403);
});

test("handleContactPost guards auto-reply when using onboarding@resend.dev and sends when custom domain is set", async () => {
  const makeRequest = () =>
    new Request("https://example.pages.dev/api/contact", {
      method: "POST",
      body: JSON.stringify({
        name: "テスト顧客",
        email: "customer@example.org",
        message: "自動返信の検証です",
      }),
    });

  // Case 1: onboarding@resend.dev -> auto-reply skipped safely
  let sentCountOnboarding = 0;
  const res1 = await handleContactPost({
    request: makeRequest(),
    env: {
      RESEND_API_KEY: "re_key",
      NOTIFY_EMAIL: "owner@example.com",
      ENABLE_AUTOREPLY: "true",
    },
    fetchImpl: async () => {
      sentCountOnboarding += 1;
      return new Response(JSON.stringify({ id: "mail_1" }), { status: 200 });
    },
  });
  const body1 = await res1.json();
  assert.equal(sentCountOnboarding, 1);
  assert.equal(body1.autoReplySent, false);
  assert.equal(body1.autoReplyNote, "skipped_onboarding_sender_requires_verified_domain");

  // Case 2: verified custom domain -> sends admin + customer auto-reply
  const sentTargets = [];
  const res2 = await handleContactPost({
    request: makeRequest(),
    env: {
      RESEND_API_KEY: "re_key",
      NOTIFY_EMAIL: "owner@example.com",
      RESEND_FROM_EMAIL: "noreply@my-verified-domain.com",
      ENABLE_AUTOREPLY: "true",
    },
    fetchImpl: async (_url, opts) => {
      sentTargets.push(JSON.parse(opts.body).to[0]);
      return new Response(JSON.stringify({ id: "mail_2" }), { status: 200 });
    },
  });
  const body2 = await res2.json();
  assert.equal(res2.status, 200);
  assert.equal(body2.autoReplySent, true);
  assert.deepEqual(sentTargets, ["owner@example.com", "customer@example.org"]);
});
