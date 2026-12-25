/**
 * Get the Gap - Cloudflare Pages Function: GET /api/prices
 * Fetches live ticker quotes across 4 Japanese crypto exchanges (spot pairs: BTC_JPY, ETH_JPY, XRP_JPY)
 * using zero-auth public APIs with parallel requests and per-exchange fault isolation.
 */

import {
  PAIRS,
  PAIR_META,
  normalizeBitflyer,
  normalizeBitbank,
  normalizeGmoTickerList,
  normalizeCoincheck,
  makeErrorQuote,
  analyzePairQuotes,
} from "../../core/priceSpreadEngine.js";

const DEFAULT_TIMEOUT_MS = 5000;
const CACHE_TTL_SECONDS = 8;
const DEFAULT_CACHE_TTL_MS = CACHE_TTL_SECONDS * 1000;

const memoryCache = {
  bodyText: null,
  fetchedAtMs: 0,
};
let inFlightPromise = null;

export function resetPriceCache() {
  memoryCache.bodyText = null;
  memoryCache.fetchedAtMs = 0;
  inFlightPromise = null;
}

function buildJsonResponse(bodyText, cacheStatus) {
  return new Response(bodyText, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}, s-maxage=${CACHE_TTL_SECONDS}`,
      "X-Cache": cacheStatus,
    },
  });
}

async function fetchJsonWithTimeout(url, fetchImpl, timeoutMs) {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const res = await fetchImpl(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "GetTheGap/1.0 (+https://github.com/kito2718)",
      },
      signal: controller ? controller.signal : undefined,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchAllPricesPayload(fetchImpl, timeoutMs) {
  const bitflyerPromises = PAIRS.map((pair) =>
    fetchJsonWithTimeout(
      `https://api.bitflyer.com/v1/ticker?product_code=${PAIR_META[pair].bitflyerCode}`,
      fetchImpl,
      timeoutMs
    ).then((json) => normalizeBitflyer(json, pair))
  );

  const bitbankPromises = PAIRS.map((pair) =>
    fetchJsonWithTimeout(
      `https://public.bitbank.cc/${PAIR_META[pair].bitbankPair}/ticker`,
      fetchImpl,
      timeoutMs
    ).then((json) => normalizeBitbank(json, pair))
  );

  const gmoPromise = fetchJsonWithTimeout(
    "https://api.coin.z.com/public/v1/ticker",
    fetchImpl,
    timeoutMs
  ).then((json) => normalizeGmoTickerList(json));

  const coincheckPromises = PAIRS.map((pair) =>
    fetchJsonWithTimeout(
      `https://coincheck.com/api/ticker?pair=${PAIR_META[pair].coincheckPair}`,
      fetchImpl,
      timeoutMs
    ).then((json) => normalizeCoincheck(json, pair))
  );

  const [bfSettled, bbSettled, gmoSettled, ccSettled] = await Promise.all([
    Promise.allSettled(bitflyerPromises),
    Promise.allSettled(bitbankPromises),
    gmoPromise.then(
      (value) => ({ status: "fulfilled", value }),
      (reason) => ({ status: "rejected", reason })
    ),
    Promise.allSettled(coincheckPromises),
  ]);

  const gmoQuotes =
    gmoSettled.status === "fulfilled"
      ? gmoSettled.value
      : Object.fromEntries(
          PAIRS.map((pair) => [
            pair,
            makeErrorQuote("gmo", pair, gmoSettled.reason?.message || "GMO fetch failed"),
          ])
        );

  const pairs = {};
  for (let i = 0; i < PAIRS.length; i += 1) {
    const pair = PAIRS[i];
    const bfQuote =
      bfSettled[i].status === "fulfilled"
        ? bfSettled[i].value
        : makeErrorQuote("bitflyer", pair, bfSettled[i].reason?.message || "bitFlyer fetch failed");

    const bbQuote =
      bbSettled[i].status === "fulfilled"
        ? bbSettled[i].value
        : makeErrorQuote("bitbank", pair, bbSettled[i].reason?.message || "bitbank fetch failed");

    const ccQuote =
      ccSettled[i].status === "fulfilled"
        ? ccSettled[i].value
        : makeErrorQuote("coincheck", pair, ccSettled[i].reason?.message || "Coincheck fetch failed");

    pairs[pair] = analyzePairQuotes(pair, [bfQuote, bbQuote, gmoQuotes[pair], ccQuote]);
  }

  return JSON.stringify({
    ok: true,
    site: "Get the Gap",
    fetchedAt: new Date().toISOString(),
    pairOrder: PAIRS,
    pairs,
  });
}

/**
 * Fetches all 3 pairs across 4 exchanges and returns structured comparison payload.
 * Includes an 8-second shared memory + Cloudflare Edge cache when useCache is true.
 * @param {{ request?: Request, fetchImpl?: typeof fetch, timeoutMs?: number, useCache?: boolean, cacheTtlMs?: number, waitUntil?: ((p: Promise<unknown>) => void) | null }} [params]
 */
export async function handlePricesGet(params = {}) {
  const {
    request = null,
    fetchImpl = globalThis.fetch,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    useCache = false,
    cacheTtlMs = DEFAULT_CACHE_TTL_MS,
    waitUntil = null,
  } = params;

  if (!useCache) {
    const bodyText = await fetchAllPricesPayload(fetchImpl, timeoutMs);
    return buildJsonResponse(bodyText, "BYPASS");
  }

  if (memoryCache.bodyText && Date.now() - memoryCache.fetchedAtMs < cacheTtlMs) {
    return buildJsonResponse(memoryCache.bodyText, "HIT-MEMORY");
  }

  const edgeCache = globalThis.caches?.default;
  let edgeCacheKey = null;
  if (edgeCache && request?.url) {
    try {
      edgeCacheKey = new Request(new URL("/api/prices", request.url).toString(), { method: "GET" });
      const cachedRes = await edgeCache.match(edgeCacheKey);
      if (cachedRes) {
        const cachedBody = await cachedRes.text();
        memoryCache.bodyText = cachedBody;
        memoryCache.fetchedAtMs = Date.now();
        return buildJsonResponse(cachedBody, "HIT-EDGE");
      }
    } catch {}
  }

  if (inFlightPromise) {
    const sharedBody = await inFlightPromise;
    return buildJsonResponse(sharedBody, "HIT-COALESCED");
  }

  inFlightPromise = fetchAllPricesPayload(fetchImpl, timeoutMs);
  let bodyText;
  try {
    bodyText = await inFlightPromise;
  } finally {
    inFlightPromise = null;
  }

  memoryCache.bodyText = bodyText;
  memoryCache.fetchedAtMs = Date.now();

  if (edgeCache && edgeCacheKey) {
    try {
      const putPromise = edgeCache.put(edgeCacheKey, buildJsonResponse(bodyText, "HIT-EDGE"));
      if (typeof waitUntil === "function") {
        waitUntil(putPromise);
      } else {
        await putPromise;
      }
    } catch {}
  }

  return buildJsonResponse(bodyText, "MISS");
}

export async function onRequestGet(context) {
  return handlePricesGet({
    request: context.request,
    useCache: true,
    waitUntil: typeof context.waitUntil === "function" ? context.waitUntil.bind(context) : null,
  });
}
