import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  PLACEHOLDER_PAYMENT_LINK,
  SAMPLE_PRODUCTS,
  calculatePlatformFees,
  isValidStripePaymentLink,
  formatJpy,
} from "../public/shop.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");

test("calculatePlatformFees computes accurate 2026 fees and net proceeds", () => {
  const results = calculatePlatformFees(10000);
  const byId = Object.fromEntries(results.map((r) => [r.id, r]));

  // Stripe Payment Links: 3.6% => 360 yen fee, 9640 yen net
  assert.equal(byId.stripe.monthlyFeeJpy, 0);
  assert.equal(byId.stripe.feeJpy, 360);
  assert.equal(byId.stripe.netJpy, 9640);

  // Square Online Free: 3.6% => 360 yen fee, 9640 yen net
  assert.equal(byId.square.monthlyFeeJpy, 0);
  assert.equal(byId.square.feeJpy, 360);
  assert.equal(byId.square.netJpy, 9640);

  // STORES Free: 5.5% + 40 => 550 + 40 = 590 yen fee, 9410 yen net
  assert.equal(byId.stores.monthlyFeeJpy, 0);
  assert.equal(byId.stores.feeJpy, 590);
  assert.equal(byId.stores.netJpy, 9410);

  // BASE Standard: 6.6% + 40 => 660 + 40 = 700 yen fee, 9300 yen net
  assert.equal(byId.base.monthlyFeeJpy, 0);
  assert.equal(byId.base.feeJpy, 700);
  assert.equal(byId.base.netJpy, 9300);
});

test("calculatePlatformFees rejects non-positive inputs", () => {
  assert.throws(() => calculatePlatformFees(0), RangeError);
  assert.throws(() => calculatePlatformFees(-500), RangeError);
  assert.throws(() => calculatePlatformFees(Number.NaN), RangeError);
});

test("isValidStripePaymentLink validates only real buy.stripe.com HTTPS URLs", () => {
  assert.equal(isValidStripePaymentLink(PLACEHOLDER_PAYMENT_LINK), false);
  assert.equal(isValidStripePaymentLink(""), false);
  assert.equal(isValidStripePaymentLink("http://buy.stripe.com/test_abc123"), false);
  assert.equal(isValidStripePaymentLink("https://evil.example/test_abc123"), false);
  assert.equal(isValidStripePaymentLink("https://buy.stripe.com/"), false);
  assert.equal(isValidStripePaymentLink("https://buy.stripe.com/test_abc123"), true);
});

test("formatJpy formats yen amounts cleanly", () => {
  assert.equal(formatJpy(5000), "5,000円");
  assert.equal(formatJpy(0), "0円");
});

test("SAMPLE_PRODUCTS defines 3 sample items with valid positive prices", () => {
  assert.equal(SAMPLE_PRODUCTS.length, 3);
  for (const item of SAMPLE_PRODUCTS) {
    assert.ok(item.id && item.name && item.priceJpy > 0);
  }
});

test("Legal and checkout redirect HTML pages contain required disclosures", () => {
  const indexHtml = fs.readFileSync(path.join(PUBLIC_DIR, "index.html"), "utf8");
  const tokushohoHtml = fs.readFileSync(path.join(PUBLIC_DIR, "tokushoho.html"), "utf8");
  const privacyHtml = fs.readFileSync(path.join(PUBLIC_DIR, "privacy.html"), "utf8");
  const thanksHtml = fs.readFileSync(path.join(PUBLIC_DIR, "thanks.html"), "utf8");

  assert.match(indexHtml, /tokushoho\.html/);
  assert.match(indexHtml, /privacy\.html/);
  assert.match(indexHtml, /type="module" src="\.\/shop\.js"/);

  assert.match(tokushohoHtml, /販売業者名/);
  assert.match(tokushohoHtml, /支払方法/);
  assert.match(tokushohoHtml, /返品・キャンセル/);

  assert.match(privacyHtml, /Stripe/);
  assert.match(privacyHtml, /保持いたしません/);

  assert.match(thanksHtml, /ご購入ありがとうございました/);
});
