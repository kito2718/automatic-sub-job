const test = require("node:test");
const assert = require("node:assert/strict");
const {
  calculateInvoice,
  analyzeText,
  toHalfWidthAscii,
  toFullWidthAscii,
  seirekiToWareki,
  warekiToSeireki,
  formatBytes,
  calcSavingsPercent,
} = require("./logic.js");

test("calculateInvoice: exclusive 10% with withholding under 1,000,000", () => {
  const res = calculateInvoice({
    amount: 100000,
    mode: "exclusive",
    taxRate: 10,
    includeWithholding: true,
  });
  assert.deepEqual(res, {
    subtotal: 100000,
    taxRate: 10,
    tax: 10000,
    totalWithTax: 110000,
    withholding: 10210,
    takeHome: 99790,
  });
});

test("calculateInvoice: inclusive 10% round-trip matches exclusive", () => {
  const res = calculateInvoice({
    amount: 110000,
    mode: "inclusive",
    taxRate: 10,
    includeWithholding: true,
  });
  assert.deepEqual(res, {
    subtotal: 100000,
    taxRate: 10,
    tax: 10000,
    totalWithTax: 110000,
    withholding: 10210,
    takeHome: 99790,
  });
});

test("calculateInvoice: withholding over 1,000,000 boundary (two-tier rate)", () => {
  const res = calculateInvoice({
    amount: 1200000,
    mode: "exclusive",
    taxRate: 10,
    includeWithholding: true,
  });
  // 1,000,000 * 10.21% + 200,000 * 20.42% = 102,100 + 40,840 = 142,940
  assert.equal(res.subtotal, 1200000);
  assert.equal(res.tax, 120000);
  assert.equal(res.totalWithTax, 1320000);
  assert.equal(res.withholding, 142940);
  assert.equal(res.takeHome, 1177060);
});

test("calculateInvoice: 8% reduced tax without withholding", () => {
  const res = calculateInvoice({
    amount: 10000,
    mode: "exclusive",
    taxRate: 8,
    includeWithholding: false,
  });
  assert.equal(res.tax, 800);
  assert.equal(res.totalWithTax, 10800);
  assert.equal(res.withholding, 0);
  assert.equal(res.takeHome, 10800);
});

test("analyzeText: counts multibyte characters, lines, and manuscript pages", () => {
  const empty = analyzeText("");
  assert.deepEqual(empty, {
    totalChars: 0,
    noWhitespaceChars: 0,
    lines: 0,
    manuscriptPages: 0,
  });

  const sample = analyzeText("あいうえお\n123 45");
  assert.deepEqual(sample, {
    totalChars: 12,
    noWhitespaceChars: 10,
    lines: 2,
    manuscriptPages: 1,
  });

  const longText = "あ".repeat(401);
  assert.equal(analyzeText(longText).manuscriptPages, 2);
});

test("toHalfWidthAscii and toFullWidthAscii convert ASCII and spaces cleanly", () => {
  assert.equal(toHalfWidthAscii("ＡＢＣ　１２３！"), "ABC 123!");
  assert.equal(toFullWidthAscii("ABC 123!"), "ＡＢＣ　１２３！");
});

test("seirekiToWareki and warekiToSeireki handle era boundaries and 元年", () => {
  assert.deepEqual(seirekiToWareki(2019), {
    ok: true,
    era: "令和",
    eraYear: 1,
    formatted: "令和元年",
  });
  assert.deepEqual(seirekiToWareki(2026), {
    ok: true,
    era: "令和",
    eraYear: 8,
    formatted: "令和8年",
  });
  assert.deepEqual(seirekiToWareki(1989), {
    ok: true,
    era: "平成",
    eraYear: 1,
    formatted: "平成元年",
  });
  assert.equal(seirekiToWareki(1867).ok, false);

  assert.deepEqual(warekiToSeireki("令和", "元"), {
    ok: true,
    year: 2019,
    formatted: "2019年",
  });
  assert.deepEqual(warekiToSeireki("昭和", 64), {
    ok: true,
    year: 1989,
    formatted: "1989年",
  });
  assert.equal(warekiToSeireki("明治", 0).ok, false);
});

test("formatBytes and calcSavingsPercent format cleanly", () => {
  assert.equal(formatBytes(0), "0 B");
  assert.equal(formatBytes(512), "512 B");
  assert.equal(formatBytes(2048), "2.0 KB");
  assert.equal(formatBytes(1048576), "1.00 MB");
  assert.equal(calcSavingsPercent(1000, 400), 60);
  assert.equal(calcSavingsPercent(0, 100), 0);
});
