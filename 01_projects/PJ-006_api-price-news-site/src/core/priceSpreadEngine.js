/**
 * Get the Gap - Core Price Spread Engine
 * Pure, runtime-agnostic ESM module shared by PJ-006 web UI/API and future PJ-007 notification bots.
 */

export const PAIRS = ["BTC_JPY", "ETH_JPY", "XRP_JPY"];

export const PAIR_META = {
  BTC_JPY: {
    pair: "BTC_JPY",
    label: "BTC / JPY",
    nameJa: "ビットコイン",
    symbol: "BTC",
    priceDecimals: 0,
    amountDecimals: 6,
    bitflyerCode: "BTC_JPY",
    bitbankPair: "btc_jpy",
    gmoSpotSymbol: "BTC",
    coincheckPair: "btc_jpy",
  },
  ETH_JPY: {
    pair: "ETH_JPY",
    label: "ETH / JPY",
    nameJa: "イーサリアム",
    symbol: "ETH",
    priceDecimals: 0,
    amountDecimals: 5,
    bitflyerCode: "ETH_JPY",
    bitbankPair: "eth_jpy",
    gmoSpotSymbol: "ETH",
    coincheckPair: "eth_jpy",
  },
  XRP_JPY: {
    pair: "XRP_JPY",
    label: "XRP / JPY",
    nameJa: "リップル",
    symbol: "XRP",
    priceDecimals: 3,
    amountDecimals: 2,
    bitflyerCode: "XRP_JPY",
    bitbankPair: "xrp_jpy",
    gmoSpotSymbol: "XRP",
    coincheckPair: "xrp_jpy",
  },
};

export const EXCHANGES = [
  { id: "bitflyer", name: "bitFlyer" },
  { id: "bitbank", name: "bitbank" },
  { id: "gmo", name: "GMOコイン" },
  { id: "coincheck", name: "Coincheck" },
];

function toPositiveFiniteNumber(val) {
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function toIsoTimestampFromAny(rawTs) {
  if (typeof rawTs === "number" && Number.isFinite(rawTs)) {
    const ms = rawTs < 1e12 ? rawTs * 1000 : rawTs;
    return new Date(ms).toISOString();
  }
  const str = String(rawTs ?? "").trim();
  if (!str) {
    return new Date().toISOString();
  }
  const normalized = /^\d{4}-\d{2}-\d{2}T/.test(str) && !/[Z+-]\d{0,4}$/i.test(str)
    ? `${str}Z`
    : str;
  const parsed = Date.parse(normalized);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : new Date().toISOString();
}

function roundClean(val, decimals = 6) {
  return Number(val.toFixed(decimals));
}

function makeOkQuote({ exchange, pair, ask, bid, last, timestamp }) {
  if (ask === null || bid === null) {
    return makeErrorQuote(exchange, pair, "Invalid price payload");
  }
  const intraSpreadJpy = roundClean(ask - bid);
  const intraSpreadPct = ask > 0 ? roundClean((intraSpreadJpy / ask) * 100, 5) : 0;
  return {
    exchange,
    pair,
    status: "ok",
    ask,
    bid,
    last: last ?? (ask + bid) / 2,
    intraSpreadJpy,
    intraSpreadPct,
    timestamp,
    error: null,
  };
}

export function makeErrorQuote(exchange, pair, errorMessage) {
  return {
    exchange,
    pair,
    status: "error",
    ask: null,
    bid: null,
    last: null,
    intraSpreadJpy: null,
    intraSpreadPct: null,
    timestamp: new Date().toISOString(),
    error: String(errorMessage || "Fetch failed"),
  };
}

/**
 * bitFlyer: { best_ask, best_bid, ltp, timestamp }
 */
export function normalizeBitflyer(raw, pair) {
  if (!raw || typeof raw !== "object") {
    return makeErrorQuote("bitflyer", pair, "Empty bitFlyer response");
  }
  return makeOkQuote({
    exchange: "bitflyer",
    pair,
    ask: toPositiveFiniteNumber(raw.best_ask),
    bid: toPositiveFiniteNumber(raw.best_bid),
    last: toPositiveFiniteNumber(raw.ltp),
    timestamp: toIsoTimestampFromAny(raw.timestamp),
  });
}

/**
 * bitbank: { success: 1, data: { sell, buy, last, timestamp } }
 * Note: In bitbank API, `sell` is lowest Ask (buyer pays) and `buy` is highest Bid (seller receives).
 */
export function normalizeBitbank(raw, pair) {
  if (!raw || raw.success !== 1 || !raw.data) {
    return makeErrorQuote("bitbank", pair, "Invalid bitbank response");
  }
  return makeOkQuote({
    exchange: "bitbank",
    pair,
    ask: toPositiveFiniteNumber(raw.data.sell),
    bid: toPositiveFiniteNumber(raw.data.buy),
    last: toPositiveFiniteNumber(raw.data.last),
    timestamp: toIsoTimestampFromAny(Number(raw.data.timestamp)),
  });
}

/**
 * GMO Coin: { status: 0, data: [{ symbol, ask, bid, last, timestamp }, ...] }
 * Note: Spot symbols are exact "BTC", "ETH", "XRP". Symbols like "BTC_JPY" are leveraged FX and excluded.
 * @returns {Record<string, ReturnType<typeof makeOkQuote>>}
 */
export function normalizeGmoTickerList(raw) {
  const result = {};
  const list = raw && raw.status === 0 && Array.isArray(raw.data) ? raw.data : null;

  for (const pair of PAIRS) {
    const spotSymbol = PAIR_META[pair].gmoSpotSymbol;
    if (!list) {
      result[pair] = makeErrorQuote("gmo", pair, "Invalid GMO response");
      continue;
    }
    const item = list.find((entry) => entry && entry.symbol === spotSymbol);
    if (!item) {
      result[pair] = makeErrorQuote("gmo", pair, `Missing GMO spot symbol: ${spotSymbol}`);
      continue;
    }
    result[pair] = makeOkQuote({
      exchange: "gmo",
      pair,
      ask: toPositiveFiniteNumber(item.ask),
      bid: toPositiveFiniteNumber(item.bid),
      last: toPositiveFiniteNumber(item.last),
      timestamp: toIsoTimestampFromAny(item.timestamp),
    });
  }

  return result;
}

/**
 * Coincheck: { ask, bid, last, timestamp (unix seconds) }
 */
export function normalizeCoincheck(raw, pair) {
  if (!raw || typeof raw !== "object") {
    return makeErrorQuote("coincheck", pair, "Empty Coincheck response");
  }
  return makeOkQuote({
    exchange: "coincheck",
    pair,
    ask: toPositiveFiniteNumber(raw.ask),
    bid: toPositiveFiniteNumber(raw.bid),
    last: toPositiveFiniteNumber(raw.last),
    timestamp: toIsoTimestampFromAny(Number(raw.timestamp)),
  });
}

/**
 * Analyzes normalized quotes across exchanges for one trading pair.
 */
export function analyzePairQuotes(pair, quotes) {
  const meta = PAIR_META[pair];
  if (!meta) {
    throw new Error(`Unsupported pair: ${pair}`);
  }

  const valid = (quotes || []).filter((q) => q && q.status === "ok" && q.ask !== null && q.bid !== null);

  if (valid.length === 0) {
    return {
      pair,
      meta,
      availableCount: 0,
      bestBuy: null,
      worstBuy: null,
      bestSell: null,
      crossSpreadJpy: null,
      crossSpreadPct: null,
      askRangeJpy: null,
      askRangePct: null,
      quotes: quotes || [],
    };
  }

  let bestBuy = valid[0];
  let worstBuy = valid[0];
  let bestSell = valid[0];

  for (const q of valid) {
    if (q.ask < bestBuy.ask) bestBuy = q;
    if (q.ask > worstBuy.ask) worstBuy = q;
    if (q.bid > bestSell.bid) bestSell = q;
  }

  const crossSpreadJpy = roundClean(bestSell.bid - bestBuy.ask);
  const crossSpreadPct = bestBuy.ask > 0 ? roundClean((crossSpreadJpy / bestBuy.ask) * 100, 5) : 0;

  const askRangeJpy = roundClean(worstBuy.ask - bestBuy.ask);
  const askRangePct = worstBuy.ask > 0 ? roundClean((askRangeJpy / worstBuy.ask) * 100, 5) : 0;

  const enrichedQuotes = (quotes || []).map((q) => {
    const exMeta = EXCHANGES.find((ex) => ex.id === q.exchange);
    return {
      ...q,
      exchangeName: exMeta ? exMeta.name : q.exchange,
      isBestBuy: q.status === "ok" && q.exchange === bestBuy.exchange,
      isWorstBuy: q.status === "ok" && valid.length > 1 && q.exchange === worstBuy.exchange,
      isBestSell: q.status === "ok" && q.exchange === bestSell.exchange,
    };
  });

  // Sort valid quotes by lowest Ask first, errors at the bottom
  enrichedQuotes.sort((a, b) => {
    if (a.status !== b.status) return a.status === "ok" ? -1 : 1;
    if (a.ask === null || b.ask === null) return 0;
    return a.ask - b.ask;
  });

  return {
    pair,
    meta,
    availableCount: valid.length,
    bestBuy: {
      exchange: bestBuy.exchange,
      exchangeName: EXCHANGES.find((e) => e.id === bestBuy.exchange)?.name || bestBuy.exchange,
      ask: bestBuy.ask,
    },
    worstBuy: {
      exchange: worstBuy.exchange,
      exchangeName: EXCHANGES.find((e) => e.id === worstBuy.exchange)?.name || worstBuy.exchange,
      ask: worstBuy.ask,
    },
    bestSell: {
      exchange: bestSell.exchange,
      exchangeName: EXCHANGES.find((e) => e.id === bestSell.exchange)?.name || bestSell.exchange,
      bid: bestSell.bid,
    },
    crossSpreadJpy,
    crossSpreadPct,
    askRangeJpy,
    askRangePct,
    quotes: enrichedQuotes,
  };
}

/**
 * Computes simple budget simulation metrics (excluding fees/slippage).
 */
export function simulateBudgetSpread(pairAnalysis, budgetJpy) {
  const budget = Number(budgetJpy);
  if (!pairAnalysis || !pairAnalysis.bestBuy || !pairAnalysis.bestSell || !Number.isFinite(budget) || budget <= 0) {
    return null;
  }

  const quantity = budget / pairAnalysis.bestBuy.ask;
  const sellProceedsAtBest = quantity * pairAnalysis.bestSell.bid;
  const crossDiffJpy = sellProceedsAtBest - budget;
  const buySavingVsWorstJpy = pairAnalysis.worstBuy
    ? quantity * (pairAnalysis.worstBuy.ask - pairAnalysis.bestBuy.ask)
    : 0;

  return {
    pair: pairAnalysis.pair,
    budgetJpy: budget,
    quantity,
    crossDiffJpy,
    buySavingVsWorstJpy,
    bestBuyExchange: pairAnalysis.bestBuy.exchangeName,
    bestSellExchange: pairAnalysis.bestSell.exchangeName,
    worstBuyExchange: pairAnalysis.worstBuy?.exchangeName || null,
  };
}

/**
 * Threshold evaluation helper reserved for future PJ-007 alert/SNS bots.
 */
export function evaluateAlertThreshold(pairAnalysis, minCrossSpreadPct = 0.05) {
  if (!pairAnalysis || pairAnalysis.crossSpreadPct === null) {
    return {
      shouldAlert: false,
      pair: pairAnalysis?.pair || null,
      reason: "insufficient_data",
    };
  }

  const shouldAlert = pairAnalysis.crossSpreadPct >= minCrossSpreadPct;
  return {
    shouldAlert,
    pair: pairAnalysis.pair,
    crossSpreadJpy: pairAnalysis.crossSpreadJpy,
    crossSpreadPct: pairAnalysis.crossSpreadPct,
    bestBuyExchange: pairAnalysis.bestBuy?.exchangeName || null,
    bestSellExchange: pairAnalysis.bestSell?.exchangeName || null,
    reason: shouldAlert ? "threshold_exceeded" : "below_threshold",
  };
}
