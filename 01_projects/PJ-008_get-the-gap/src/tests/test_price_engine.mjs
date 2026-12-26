import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  PAIRS,
  normalizeBitflyer,
  normalizeBitbank,
  normalizeGmoTickerList,
  normalizeCoincheck,
  makeErrorQuote,
  analyzePairQuotes,
  simulateBudgetSpread,
  evaluateAlertThreshold,
} from "../core/priceSpreadEngine.js";
import { handlePricesGet, resetPriceCache } from "../functions/api/prices.js";
import { handleContactPost } from "../functions/api/contact.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_ROOT = path.resolve(__dirname, "..");

test("Normalizers handle bitFlyer, bitbank (sell=ask, buy=bid), GMO spot-only, and Coincheck seconds", () => {
  const bf = normalizeBitflyer(
    { best_ask: 7623654, best_bid: 7618242, ltp: 7621000, timestamp: "2026-12-08T13:08:15.64" },
    "BTC_JPY"
  );
  assert.equal(bf.status, "ok");
  assert.equal(bf.ask, 7623654);
  assert.equal(bf.bid, 7618242);
  assert.equal(bf.intraSpreadJpy, 5412);

  const bb = normalizeBitbank(
    {
      success: 1,
      data: { sell: "7630000", buy: "7629999", last: "7630000", timestamp: 1796735295496 },
    },
    "BTC_JPY"
  );
  assert.equal(bb.status, "ok");
  assert.equal(bb.ask, 7630000);
  assert.equal(bb.bid, 7629999);

  // GMO must pick spot "BTC"/"ETH"/"XRP" and ignore leveraged "BTC_JPY"
  const gmo = normalizeGmoTickerList({
    status: 0,
    data: [
      { symbol: "BTC_JPY", ask: "9999999", bid: "9990000", last: "9995000", timestamp: "2026-12-08T13:08:34Z" },
      { symbol: "BTC", ask: "7626487", bid: "7624414", last: "7625000", timestamp: "2026-12-08T13:08:34Z" },
      { symbol: "ETH", ask: "232460", bid: "232398", last: "232400", timestamp: "2026-12-08T13:08:34Z" },
      { symbol: "XRP", ask: "128.609", bid: "128.569", last: "128.6", timestamp: "2026-12-08T13:08:34Z" },
    ],
  });
  assert.equal(gmo.BTC_JPY.ask, 7626487);
  assert.equal(gmo.ETH_JPY.ask, 232460);
  assert.equal(gmo.XRP_JPY.ask, 128.609);

  const cc = normalizeCoincheck(
    { ask: 7629273, bid: 7627736, last: 7628427, timestamp: 1796735290 },
    "BTC_JPY"
  );
  assert.equal(cc.status, "ok");
  assert.equal(cc.timestamp, new Date(1796735290 * 1000).toISOString());
});

test("analyzePairQuotes calculates crossSpread, askRange, and handles partial exchange errors", () => {
  const quotes = [
    normalizeBitflyer({ best_ask: 7620000, best_bid: 7615000, ltp: 7618000 }, "BTC_JPY"),
    normalizeBitbank({ success: 1, data: { sell: "7635000", buy: "7630000", last: "7630000", timestamp: 1796735295000 } }, "BTC_JPY"),
    makeErrorQuote("gmo", "BTC_JPY", "Timeout"),
    normalizeCoincheck({ ask: 7628000, bid: 7625000, last: 7626000, timestamp: 1796735290 }, "BTC_JPY"),
  ];

  const analysis = analyzePairQuotes("BTC_JPY", quotes);
  assert.equal(analysis.availableCount, 3);
  assert.equal(analysis.bestBuy.exchange, "bitflyer");
  assert.equal(analysis.bestBuy.ask, 7620000);
  assert.equal(analysis.worstBuy.exchange, "bitbank");
  assert.equal(analysis.bestSell.exchange, "bitbank");
  assert.equal(analysis.bestSell.bid, 7630000);
  assert.equal(analysis.crossSpreadJpy, 10000);
  assert.equal(analysis.askRangeJpy, 15000);
  assert.equal(analysis.quotes[analysis.quotes.length - 1].status, "error");
});

test("simulateBudgetSpread and evaluateAlertThreshold compute accurate figures", () => {
  const analysis = analyzePairQuotes("ETH_JPY", [
    normalizeBitflyer({ best_ask: 200000, best_bid: 199000 }, "ETH_JPY"),
    normalizeBitbank({ success: 1, data: { sell: "202000", buy: "201000", timestamp: 1796735295000 } }, "ETH_JPY"),
  ]);

  const sim = simulateBudgetSpread(analysis, 100000);
  assert.equal(sim.quantity, 0.5);
  assert.equal(sim.crossDiffJpy, 500);
  assert.equal(sim.buySavingVsWorstJpy, 1000);

  const alertHit = evaluateAlertThreshold(analysis, 0.4);
  assert.equal(alertHit.shouldAlert, true);
  assert.equal(alertHit.reason, "threshold_exceeded");

  const alertMiss = evaluateAlertThreshold(analysis, 1.0);
  assert.equal(alertMiss.shouldAlert, false);
  assert.equal(alertMiss.reason, "below_threshold");
});

test("handlePricesGet aggregates all 3 pairs and isolates failing exchange", async () => {
  const mockFetch = async (url) => {
    if (url.includes("api.bitflyer.com")) {
      const code = new URL(url).searchParams.get("product_code");
      const map = {
        BTC_JPY: { best_ask: 7600000, best_bid: 7590000, ltp: 7595000 },
        ETH_JPY: { best_ask: 230000, best_bid: 229000, ltp: 229500 },
        XRP_JPY: { best_ask: 128.0, best_bid: 127.8, ltp: 127.9 },
      };
      return new Response(JSON.stringify(map[code]), { status: 200 });
    }
    if (url.includes("public.bitbank.cc")) {
      const pairKey = url.includes("btc_jpy") ? "BTC_JPY" : url.includes("eth_jpy") ? "ETH_JPY" : "XRP_JPY";
      const map = {
        BTC_JPY: { sell: "7610000", buy: "7605000", last: "7608000", timestamp: 1796735295000 },
        ETH_JPY: { sell: "231000", buy: "230500", last: "230800", timestamp: 1796735295000 },
        XRP_JPY: { sell: "128.5", buy: "128.2", last: "128.3", timestamp: 1796735295000 },
      };
      return new Response(JSON.stringify({ success: 1, data: map[pairKey] }), { status: 200 });
    }
    if (url.includes("api.coin.z.com")) {
      return new Response(
        JSON.stringify({
          status: 0,
          data: [
            { symbol: "BTC", ask: "7602000", bid: "7599000", last: "7600000" },
            { symbol: "ETH", ask: "230200", bid: "229900", last: "230000" },
            { symbol: "XRP", ask: "128.1", bid: "127.95", last: "128.0" },
          ],
        }),
        { status: 200 }
      );
    }
    // Simulate Coincheck HTTP 503 failure
    return new Response("Service Unavailable", { status: 503 });
  };

  const res = await handlePricesGet({ fetchImpl: mockFetch });
  assert.equal(res.status, 200);
  assert.match(res.headers.get("Cache-Control") || "", /max-age=8/);

  const json = await res.json();
  assert.equal(json.ok, true);
  assert.equal(json.site, "Get the Gap");
  assert.deepEqual(json.pairOrder, PAIRS);

  assert.equal(json.pairs.BTC_JPY.availableCount, 3);
  assert.equal(json.pairs.BTC_JPY.crossSpreadJpy, 5000);
  assert.equal(json.pairs.ETH_JPY.availableCount, 3);
  assert.equal(json.pairs.XRP_JPY.availableCount, 3);
});

test("handleContactPost sends notification via Resend and guards onboarding auto-reply", async () => {
  let resendBody = null;
  const res = await handleContactPost({
    request: new Request("https://get-the-gap.pages.dev/api/contact", {
      method: "POST",
      body: JSON.stringify({
        name: "テストユーザー",
        email: "user@example.com",
        message: "SOL_JPY も追加してほしいです。",
        turnstileToken: "ok_tok",
      }),
    }),
    env: {
      TURNSTILE_SECRET_KEY: "ts_secret",
      RESEND_API_KEY: "re_key",
      NOTIFY_EMAIL: "owner@example.com",
      ENABLE_AUTOREPLY: "true",
    },
    fetchImpl: async (url, opts) => {
      if (url.includes("turnstile")) {
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }
      resendBody = JSON.parse(opts.body);
      return new Response(JSON.stringify({ id: "mail_ok" }), { status: 200 });
    },
  });

  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.ok, true);
  assert.equal(data.autoReplySent, false);
  assert.match(resendBody.subject, /Get the Gap/);
});

test("UI files meet DESIGN.md branding, light+OS dark mode, and simultaneous 3-pair requirements", () => {
  const html = fs.readFileSync(path.join(SRC_ROOT, "public", "index.html"), "utf8");
  const css = fs.readFileSync(path.join(SRC_ROOT, "public", "styles.css"), "utf8");
  const appJs = fs.readFileSync(path.join(SRC_ROOT, "public", "app.js"), "utf8");

  assert.match(html, /Get the Gap/);
  assert.match(html, /暗号資産.*価格差モニター/);
  assert.match(html, /data-theme="dark"/);
  assert.match(html, /<option value="dark" selected>/);
  assert.match(html, /applyTheme/);
  assert.match(html, /国内4取引所の価格差をリアルタイム比較/);
  assert.match(html, /story-affiliate-slot/);
  assert.match(html, /https:\/\/zenn\.dev\/rg687076\/articles\/8f5eae87955745/);
  assert.match(html, /id="story-steps"/);
  assert.match(html, /id="summary-grid"/);
  assert.match(html, /id="pair-tables-container"/);
  assert.match(html, /id="contact-form"/);
  assert.match(html, /prefers-color-scheme|color-scheme/);

  assert.match(css, /@media \(prefers-color-scheme: dark\)/);
  assert.match(css, /:root\[data-theme="light"\]/);
  assert.match(css, /color-scheme: light;/);
  assert.match(css, /color-scheme: dark;/);
  assert.match(css, /tabular-nums/);
  assert.match(css, /\.zero-cost-link/);
  assert.match(css, /\.story-grid/);
  assert.match(css, /\.story-affiliate-slot/);
  assert.match(css, /\.pill-pr/);
  assert.match(css, /\.exchange-row/);
  assert.match(appJs, /pair-diff-formula/);
  assert.match(appJs, /EXCHANGE_LINKS/);
  assert.match(appJs, /isPr/);
  assert.match(appJs, /pill-pr/);
  assert.match(appJs, /https:\/\/bitflyer\.com\/ja-jp\//);
  assert.match(appJs, /https:\/\/bitbank\.cc\//);
  assert.match(appJs, /https:\/\/coin\.z\.com\/jp\//);
  assert.match(appJs, /https:\/\/coincheck\.com\/ja\//);
  assert.match(appJs, /exchange-row/);
  assert.match(css, /\.pair-diff-chip/);
  assert.match(css, /\.pair-diff-result/);
});

test("handlePricesGet deduplicates repeated requests within 8-second shared cache", async () => {
  resetPriceCache();
  let fetchCalls = 0;
  const mockFetch = async () => {
    fetchCalls += 1;
    return new Response(
      JSON.stringify({
        status: 0,
        data: [
          { symbol: "BTC", ask: "7602000", bid: "7599000", last: "7600000" },
          { symbol: "ETH", ask: "230200", bid: "229900", last: "230000" },
          { symbol: "XRP", ask: "128.1", bid: "127.95", last: "128.0" },
        ],
        best_ask: 7600000,
        best_bid: 7590000,
        ltp: 7595000,
        ask: 7601000,
        bid: 7598000,
        last: 7599000,
        success: 1,
      }),
      { status: 200 }
    );
  };

  try {
    const first = await handlePricesGet({ fetchImpl: mockFetch, useCache: true, cacheTtlMs: 8000 });
    assert.equal(first.headers.get("X-Cache"), "MISS");
    const callsAfterFirst = fetchCalls;
    assert.equal(callsAfterFirst, 10);

    const second = await handlePricesGet({ fetchImpl: mockFetch, useCache: true, cacheTtlMs: 8000 });
    assert.equal(second.headers.get("X-Cache"), "HIT-MEMORY");
    assert.equal(fetchCalls, callsAfterFirst);
  } finally {
    resetPriceCache();
  }
});

test("Separate monetization/guide pages link cleanly and comply with PR/theme/halfwidth rules", () => {
  const indexHtml = fs.readFileSync(path.join(SRC_ROOT, "public", "index.html"), "utf8");
  const guideHtml = fs.readFileSync(path.join(SRC_ROOT, "public", "guide.html"), "utf8");
  const booksHtml = fs.readFileSync(path.join(SRC_ROOT, "public", "books.html"), "utf8");
  const privacyHtml = fs.readFileSync(path.join(SRC_ROOT, "public", "privacy.html"), "utf8");
  const css = fs.readFileSync(path.join(SRC_ROOT, "public", "styles.css"), "utf8");

  assert.match(indexHtml, /href="\.\/guide\.html"/);
  assert.match(indexHtml, /href="\.\/books\.html"/);
  assert.match(indexHtml, /Get-the-Gap-PJ008/);
  assert.match(guideHtml, /このサイトの見方/);
  assert.match(guideHtml, /bitFlyer/);
  assert.match(guideHtml, /GMOコイン/);
  assert.match(guideHtml, /PR表記/);
  assert.match(booksHtml, /おすすめ書籍・セキュリティ対策グッズ/);
  assert.match(booksHtml, /PR・広告表記/);
  assert.match(booksHtml, /moshimo-slot/);
  for (const id of ["E3YlX", "8wG4Y", "gLmAY", "MWryu", "ibttu", "DpFcx", "NwvAR"]) {
    assert.match(booksHtml, new RegExp(`msmaflink-${id}`), `books.html includes msmaflink-${id}`);
  }
  assert.match(privacyHtml, /アフィリエイトプログラム/);
  assert.match(privacyHtml, /もしもアフィリエイト/);
  assert.match(privacyHtml, /紹介料/);
  assert.match(css, /\.easyLink-box/);
  assert.match(css, /\.easyLink-img/);
  assert.match(css, /\.easyLink-info-name/);

  for (const [name, content] of [
    ["index.html", indexHtml],
    ["guide.html", guideHtml],
    ["books.html", booksHtml],
    ["privacy.html", privacyHtml],
  ]) {
    assert.match(content, /get-the-gap-theme/, `${name} preserves shared theme logic`);
    assert.doesNotMatch(content, /[（）]/, `${name} avoids full-width parentheses`);
  }
});

test("Column index and 5 independent articles meet media review quality and halfwidth rules", () => {
  const columnFiles = [
    "column-01-spread-basics.html",
    "column-02-why-price-gap-happens.html",
    "column-03-transfer-and-travel-rule.html",
    "column-04-crypto-tax-basics.html",
    "column-05-security-basics.html",
  ];

  const publicDir = path.join(SRC_ROOT, "public");
  const columnsIndexPath = path.join(publicDir, "columns.html");
  assert.equal(fs.existsSync(columnsIndexPath), true, "columns.html exists");
  const columnsIndex = fs.readFileSync(columnsIndexPath, "utf8");
  assert.match(columnsIndex, /get-the-gap-theme/);
  assert.doesNotMatch(columnsIndex, /[（）]/);

  for (const name of ["index.html", "guide.html", "books.html", "privacy.html"]) {
    const content = fs.readFileSync(path.join(publicDir, name), "utf8");
    assert.match(content, /href="\.\/columns\.html"/, `${name} links to columns.html`);
  }

  for (const file of columnFiles) {
    const filePath = path.join(publicDir, file);
    assert.equal(fs.existsSync(filePath), true, `${file} exists`);
    assert.match(columnsIndex, new RegExp(`href="\\./${file}"`), `columns.html links to ${file}`);

    const html = fs.readFileSync(filePath, "utf8");
    assert.ok(html.length >= 4000, `${file} has substantial original content (got ${html.length})`);
    assert.match(html, /get-the-gap-theme/, `${file} preserves shared theme logic`);
    assert.match(html, /免責事項/, `${file} includes disclaimer`);
    assert.match(html, /2026-12-26/, `${file} includes publication date`);
    assert.doesNotMatch(html, /[（）]/, `${file} avoids full-width parentheses`);
    assert.doesNotMatch(html, /必ず儲かる|ノーリスクで儲かる/, `${file} avoids investment advice claims`);
  }
});
