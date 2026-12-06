const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// Load the .gs file directly in a VM sandbox so the exact GAS code is tested without duplication.
const gsPath = path.join(__dirname, "gas_form_to_sheet_notify.gs");
const gsSource = fs.readFileSync(gsPath, "utf8");
const sandbox = { module: { exports: {} }, exports: {} };
vm.runInNewContext(gsSource, sandbox);
const { buildRequestId, normalizeInquiryPayload } = sandbox.module.exports;

test("buildRequestId formats zero-padded date and sequence", () => {
  const dt = new Date(2026, 11, 6, 10, 0, 0); // 2026-12-06 local
  assert.equal(buildRequestId(dt, 1), "REQ-20261206-001");
  assert.equal(buildRequestId(dt, 42), "REQ-20261206-042");
});

test("normalizeInquiryPayload validates and formats valid payload", () => {
  const dt = new Date("2026-12-06T03:00:00.000Z");
  const res = normalizeInquiryPayload(
    {
      name: "  山田太郎 ",
      email: "taro@example.com",
      category: "  見積依頼 ",
      summary: "スプレッドシート自動化希望"
    },
    dt,
    7
  );

  assert.equal(res.ok, true);
  assert.equal(res.record[2], "山田太郎");
  assert.equal(res.record[3], "taro@example.com");
  assert.equal(res.record[4], "見積依頼");
  assert.equal(res.record[6], "未対応");
  assert.match(res.message, /\[新規受付\]/);
  assert.match(res.message, /山田太郎/);
});

test("normalizeInquiryPayload rejects missing required fields", () => {
  const dt = new Date("2026-12-06T03:00:00.000Z");

  assert.equal(normalizeInquiryPayload(null, dt, 1).ok, false);
  assert.equal(
    normalizeInquiryPayload({ name: "", email: "a@b.jp", summary: "ok" }, dt, 1).ok,
    false
  );
  assert.equal(
    normalizeInquiryPayload({ name: "A", email: "invalid-email", summary: "ok" }, dt, 1).ok,
    false
  );
  assert.equal(
    normalizeInquiryPayload({ name: "A", email: "a@b.jp", summary: "   " }, dt, 1).ok,
    false
  );
});
