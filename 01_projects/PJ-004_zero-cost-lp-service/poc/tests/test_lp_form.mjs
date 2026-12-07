import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  PLACEHOLDER_ENDPOINT,
  validateInquiry,
  buildSubmissionPayload,
  isConfiguredEndpoint,
  submitInquiry,
} from "../public/form.js";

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

test("isConfiguredEndpoint distinguishes placeholder from real GAS URL", () => {
  assert.equal(isConfiguredEndpoint(PLACEHOLDER_ENDPOINT), false);
  assert.equal(isConfiguredEndpoint("https://example.com/hook"), false);
  assert.equal(
    isConfiguredEndpoint("https://script.google.com/macros/s/AKfycbx12345/exec"),
    true
  );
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
});
