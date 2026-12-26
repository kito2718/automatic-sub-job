/**
 * Get the Gap - Frontend UI Controller
 * Note: Browser-only DOM logic is guarded so helper functions can also be imported in Node tests.
 */

export const PLACEHOLDER_SITEKEY = "REPLACE_WITH_TURNSTILE_SITE_KEY";
export const THEME_STORAGE_KEY = "get-the-gap-theme";

export const EXCHANGE_LINKS = {
  bitflyer: { url: "https://bitflyer.com/ja-jp/", label: "bitFlyer 公式サイト", isPr: false },
  bitbank: { url: "https://bitbank.cc/", label: "bitbank 公式サイト", isPr: false },
  gmo: { url: "https://coin.z.com/jp/", label: "GMOコイン 公式サイト", isPr: false },
  coincheck: { url: "https://coincheck.com/ja/", label: "Coincheck 公式サイト", isPr: false },
};

export const SAMPLE_SNAPSHOT = {
  ok: true,
  site: "Get the Gap",
  fetchedAt: new Date().toISOString(),
  pairOrder: ["BTC_JPY", "ETH_JPY", "XRP_JPY"],
  pairs: {
    BTC_JPY: {
      pair: "BTC_JPY",
      meta: { label: "BTC / JPY", nameJa: "ビットコイン", symbol: "BTC", priceDecimals: 0, amountDecimals: 6 },
      availableCount: 4,
      bestBuy: { exchange: "bitflyer", exchangeName: "bitFlyer", ask: 7623654 },
      worstBuy: { exchange: "bitbank", exchangeName: "bitbank", ask: 7630000 },
      bestSell: { exchange: "bitbank", exchangeName: "bitbank", bid: 7629999 },
      crossSpreadJpy: 6345,
      crossSpreadPct: 0.0832,
      askRangeJpy: 6346,
      askRangePct: 0.0832,
      quotes: [
        { exchange: "bitflyer", exchangeName: "bitFlyer", status: "ok", ask: 7623654, bid: 7618242, intraSpreadJpy: 5412, intraSpreadPct: 0.071, isBestBuy: true, isBestSell: false },
        { exchange: "gmo", exchangeName: "GMOコイン", status: "ok", ask: 7626487, bid: 7624414, intraSpreadJpy: 2073, intraSpreadPct: 0.0272, isBestBuy: false, isBestSell: false },
        { exchange: "coincheck", exchangeName: "Coincheck", status: "ok", ask: 7629273, bid: 7627736, intraSpreadJpy: 1537, intraSpreadPct: 0.0201, isBestBuy: false, isBestSell: false },
        { exchange: "bitbank", exchangeName: "bitbank", status: "ok", ask: 7630000, bid: 7629999, intraSpreadJpy: 1, intraSpreadPct: 0.00001, isBestBuy: false, isBestSell: true },
      ],
    },
    ETH_JPY: {
      pair: "ETH_JPY",
      meta: { label: "ETH / JPY", nameJa: "イーサリアム", symbol: "ETH", priceDecimals: 0, amountDecimals: 5 },
      availableCount: 4,
      bestBuy: { exchange: "gmo", exchangeName: "GMOコイン", ask: 232460 },
      worstBuy: { exchange: "bitbank", exchangeName: "bitbank", ask: 232589 },
      bestSell: { exchange: "bitbank", exchangeName: "bitbank", bid: 232588 },
      crossSpreadJpy: 128,
      crossSpreadPct: 0.0551,
      askRangeJpy: 129,
      askRangePct: 0.0555,
      quotes: [
        { exchange: "gmo", exchangeName: "GMOコイン", status: "ok", ask: 232460, bid: 232398, intraSpreadJpy: 62, intraSpreadPct: 0.0267, isBestBuy: true, isBestSell: false },
        { exchange: "bitflyer", exchangeName: "bitFlyer", status: "ok", ask: 232469, bid: 232216, intraSpreadJpy: 253, intraSpreadPct: 0.1088, isBestBuy: false, isBestSell: false },
        { exchange: "coincheck", exchangeName: "Coincheck", status: "ok", ask: 232497, bid: 232300, intraSpreadJpy: 197, intraSpreadPct: 0.0847, isBestBuy: false, isBestSell: false },
        { exchange: "bitbank", exchangeName: "bitbank", status: "ok", ask: 232589, bid: 232588, intraSpreadJpy: 1, intraSpreadPct: 0.0004, isBestBuy: false, isBestSell: true },
      ],
    },
    XRP_JPY: {
      pair: "XRP_JPY",
      meta: { label: "XRP / JPY", nameJa: "リップル", symbol: "XRP", priceDecimals: 3, amountDecimals: 2 },
      availableCount: 4,
      bestBuy: { exchange: "bitflyer", exchangeName: "bitFlyer", ask: 128.59 },
      worstBuy: { exchange: "bitbank", exchangeName: "bitbank", ask: 128.652 },
      bestSell: { exchange: "bitbank", exchangeName: "bitbank", bid: 128.651 },
      crossSpreadJpy: 0.061,
      crossSpreadPct: 0.0474,
      askRangeJpy: 0.062,
      askRangePct: 0.0482,
      quotes: [
        { exchange: "bitflyer", exchangeName: "bitFlyer", status: "ok", ask: 128.59, bid: 128.4, intraSpreadJpy: 0.19, intraSpreadPct: 0.1478, isBestBuy: true, isBestSell: false },
        { exchange: "gmo", exchangeName: "GMOコイン", status: "ok", ask: 128.609, bid: 128.569, intraSpreadJpy: 0.04, intraSpreadPct: 0.0311, isBestBuy: false, isBestSell: false },
        { exchange: "coincheck", exchangeName: "Coincheck", status: "ok", ask: 128.625, bid: 128.504, intraSpreadJpy: 0.121, intraSpreadPct: 0.0941, isBestBuy: false, isBestSell: false },
        { exchange: "bitbank", exchangeName: "bitbank", status: "ok", ask: 128.652, bid: 128.651, intraSpreadJpy: 0.001, intraSpreadPct: 0.0008, isBestBuy: false, isBestSell: true },
      ],
    },
  },
};

export function formatJpyValue(value, decimals = 0, showSign = false) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return "-";
  }
  const num = Number(value);
  const sign = showSign && num > 0 ? "+" : "";
  return `${sign}${num.toLocaleString("ja-JP", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} 円`;
}

export function formatPercent(value, showSign = false) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return "-";
  }
  const num = Number(value);
  const sign = showSign && num > 0 ? "+" : "";
  return `${sign}${num.toFixed(3)}%`;
}

function formatTimeJst(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }
  return date.toLocaleTimeString("ja-JP", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function computeBudgetSimulationClient(pairData, budgetJpy) {
  const budget = Number(budgetJpy);
  if (!pairData || !pairData.bestBuy || !pairData.bestSell || !Number.isFinite(budget) || budget <= 0) {
    return null;
  }
  const qty = budget / pairData.bestBuy.ask;
  const crossDiff = qty * pairData.bestSell.bid - budget;
  const savingVsWorst = pairData.worstBuy
    ? qty * (pairData.worstBuy.ask - pairData.bestBuy.ask)
    : 0;
  return {
    qty,
    crossDiff,
    savingVsWorst,
  };
}

function renderSummaryCards(snapshot) {
  const grid = document.getElementById("summary-grid");
  if (!grid) return;

  grid.innerHTML = "";
  for (const pair of snapshot.pairOrder || []) {
    const data = snapshot.pairs?.[pair];
    if (!data) continue;

    const decimals = data.meta?.priceDecimals ?? 0;
    const isPositiveCross = Number(data.crossSpreadJpy) > 0;

    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div class="summary-card-head">
        <div>
          <span class="summary-pair">${data.meta?.label || pair}</span>
          <span class="summary-pair-sub">${data.meta?.nameJa || ""}</span>
        </div>
        <span class="pill pill-ok">${data.availableCount}/4社 取得</span>
      </div>
      <div class="gap-box">
        <span class="gap-label">クロス価格差 (最高Bid − 最安Ask)</span>
        <div class="gap-value ${isPositiveCross ? "is-positive" : ""}">
          ${formatJpyValue(data.crossSpreadJpy, decimals, true)}
          <span>(${formatPercent(data.crossSpreadPct, true)})</span>
        </div>
        <div class="gap-subline">
          買値の取引所間差額: ${formatJpyValue(data.askRangeJpy, decimals)} (${formatPercent(data.askRangePct)})
        </div>
      </div>
      <div class="summary-extremes">
        <div class="extreme-box extreme-buy">
          <span class="extreme-tag buy">最安で買える (Ask)</span>
          <div class="extreme-ex">${data.bestBuy ? data.bestBuy.exchangeName : "-"}</div>
          <div class="extreme-price">${data.bestBuy ? formatJpyValue(data.bestBuy.ask, decimals) : "-"}</div>
        </div>
        <div class="extreme-box extreme-sell">
          <span class="extreme-tag sell">最高で売れる (Bid)</span>
          <div class="extreme-ex">${data.bestSell ? data.bestSell.exchangeName : "-"}</div>
          <div class="extreme-price">${data.bestSell ? formatJpyValue(data.bestSell.bid, decimals) : "-"}</div>
        </div>
      </div>
      <a class="summary-jump" href="#table-${pair}">詳細テーブルを見る ↓</a>
    `;
    grid.appendChild(card);
  }
}

function renderPairTables(snapshot) {
  const container = document.getElementById("pair-tables-container");
  if (!container) return;

  container.innerHTML = "";
  for (const pair of snapshot.pairOrder || []) {
    const data = snapshot.pairs?.[pair];
    if (!data) continue;

    const decimals = data.meta?.priceDecimals ?? 0;
    const rowsHtml = (data.quotes || [])
      .map((q) => {
        const badges = [
          q.isBestBuy ? '<span class="pill pill-buy">最安買</span>' : "",
          q.isBestSell ? '<span class="pill pill-sell">最高売</span>' : "",
        ].join("");

        const statusBadge =
          q.status === "ok"
            ? '<span class="pill pill-ok">正常</span>'
            : `<span class="pill pill-err" title="${q.error || ""}">取得エラー</span>`;

        const exLink = EXCHANGE_LINKS[q.exchange];
        const prRel = exLink?.isPr ? "noopener noreferrer sponsored" : "noopener noreferrer";
        const prBadge = exLink?.isPr ? '<span class="pill pill-pr">PR</span>' : "";
        const rowAttrs = exLink
          ? ` class="exchange-row" data-exchange-url="${exLink.url}" title="${exLink.label}を新しいタブで開く"`
          : "";
        const exchangeCell = exLink
          ? `<a class="exchange-link" href="${exLink.url}" target="_blank" rel="${prRel}"><strong>${q.exchangeName}</strong><span class="exchange-ext" aria-hidden="true">↗</span></a>${prBadge}${badges}`
          : `<strong>${q.exchangeName}</strong>${badges}`;

        return `
          <tr${rowAttrs}>
            <td>${exchangeCell}</td>
            <td class="num-cell${q.isBestBuy ? " cell-best-buy" : ""}">${formatJpyValue(q.ask, decimals)}</td>
            <td class="num-cell${q.isBestSell ? " cell-best-sell" : ""}">${formatJpyValue(q.bid, decimals)}</td>
            <td class="num-cell">${
              q.status === "ok"
                ? `${formatJpyValue(q.intraSpreadJpy, decimals)} (${formatPercent(q.intraSpreadPct)})`
                : "-"
            }</td>
            <td>${statusBadge}</td>
          </tr>
        `;
      })
      .join("");

    const crossDiffNum = Number(data.crossSpreadJpy);
    const diffResultClass =
      Number.isFinite(crossDiffNum) && crossDiffNum > 0
        ? "is-positive"
        : Number.isFinite(crossDiffNum) && crossDiffNum < 0
        ? "is-negative"
        : "";
    const diffFormulaHtml =
      data.bestBuy && data.bestSell
        ? `
          <div class="pair-diff-formula" aria-label="最安買値と最高売値の差額">
            <span class="pair-diff-chip is-buy"><span class="pair-diff-tag">最安買</span> ${formatJpyValue(data.bestBuy.ask, decimals)}</span>
            <span class="pair-diff-op" aria-hidden="true">-</span>
            <span class="pair-diff-chip is-sell"><span class="pair-diff-tag">最高売</span> ${formatJpyValue(data.bestSell.bid, decimals)}</span>
            <span class="pair-diff-op" aria-hidden="true">=</span>
            <span class="pair-diff-result ${diffResultClass}">${formatJpyValue(data.crossSpreadJpy, decimals, true)}</span>
          </div>
        `
        : "";

    const card = document.createElement("article");
    card.id = `table-${pair}`;
    card.className = "pair-table-card";
    card.innerHTML = `
      <div class="pair-table-header">
        <h3>${data.meta?.label || pair} (${data.meta?.nameJa || ""})</h3>
        ${diffFormulaHtml}
        <span class="updated-badge">クロス価格差: ${formatJpyValue(data.crossSpreadJpy, decimals, true)}</span>
      </div>
      <div class="table-wrap">
        <table class="compare-table">
          <thead>
            <tr>
              <th>取引所</th>
              <th class="num-cell">買値 (Ask)</th>
              <th class="num-cell">売値 (Bid)</th>
              <th class="num-cell">取引所内スプレッド</th>
              <th>状態</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
    container.appendChild(card);
  }
}

function renderSimulator(snapshot) {
  const pairSelect = document.getElementById("sim-pair-select");
  const budgetInput = document.getElementById("sim-budget-input");
  const resultEl = document.getElementById("sim-result");
  if (!pairSelect || !budgetInput || !resultEl) return;

  const pair = pairSelect.value;
  const data = snapshot?.pairs?.[pair];
  const sim = computeBudgetSimulationClient(data, budgetInput.value);

  if (!sim || !data) {
    resultEl.textContent = "比較できる有効な価格データがありません。";
    return;
  }

  const amountDec = data.meta?.amountDecimals ?? 5;
  const symbol = data.meta?.symbol || "";
  const diffClass =
    sim.crossDiff > 0
      ? "is-positive"
      : sim.crossDiff < 0
      ? "is-negative"
      : "";

  resultEl.innerHTML = `
    <div class="sim-headline">
      <span>購入予算 <strong>${formatJpyValue(budgetInput.value, 0)}</strong> で最安の <strong>${data.bestBuy.exchangeName}</strong> から購入して最高の <strong>${data.bestSell.exchangeName}</strong> で売ると:</span>
      <span class="sim-diff-badge ${diffClass}">差額 ${formatJpyValue(sim.crossDiff, 0, true)}</span>
    </div>
    <ul class="sim-list">
      <li>概算取得数量: <strong>${sim.qty.toFixed(amountDec)} ${symbol}</strong></li>
      <li>最も高い取引所 (${data.worstBuy.exchangeName}) で買う場合との購入差額: <strong>${formatJpyValue(sim.savingVsWorst, 0)}</strong></li>
    </ul>
  `;
}

function initApp() {
  const AUTO_REFRESH_SECONDS = 10;
  const RING_CIRCUMFERENCE = 2 * Math.PI * 15;
  let currentSnapshot = SAMPLE_SNAPSHOT;
  let timerId = null;
  let remainingSec = AUTO_REFRESH_SECONDS;
  let isFetching = false;
  let lastFetchedMs = 0;

  const updatedEl = document.getElementById("last-updated");
  const modeBanner = document.getElementById("mode-banner");
  const refreshBtn = document.getElementById("refresh-btn");
  const autoToggle = document.getElementById("auto-refresh-toggle");
  const countdownRing = document.getElementById("countdown-ring");
  const countdownProgress = document.getElementById("countdown-progress");
  const countdownNum = document.getElementById("countdown-num");
  const themeSelect = document.getElementById("theme-select");
  const simPair = document.getElementById("sim-pair-select");
  const simBudget = document.getElementById("sim-budget-input");

  if (countdownProgress) {
    countdownProgress.style.strokeDasharray = String(RING_CIRCUMFERENCE);
  }

  const isPageHidden = () => typeof document !== "undefined" && document.visibilityState === "hidden";

  const updateCountdownUI = () => {
    const enabled = Boolean(autoToggle && autoToggle.checked);
    const paused = !enabled || isPageHidden();
    if (countdownRing) {
      countdownRing.classList.toggle("is-paused", paused);
    }
    if (!enabled) {
      if (countdownNum) countdownNum.textContent = "--";
      if (countdownProgress) countdownProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
      return;
    }
    if (countdownNum) {
      countdownNum.textContent = String(remainingSec);
    }
    if (countdownProgress) {
      const ratio = Math.max(0, Math.min(1, remainingSec / AUTO_REFRESH_SECONDS));
      countdownProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - ratio));
    }
  };

  if (themeSelect && themeSelect.dataset.themeBound !== "1") {
    themeSelect.dataset.themeBound = "1";
    const initialTheme = document.documentElement.getAttribute("data-theme") || "dark";
    themeSelect.value = initialTheme;
    themeSelect.addEventListener("change", () => {
      const next = themeSelect.value;
      if (typeof window !== "undefined" && typeof window.__getTheGapApplyTheme === "function") {
        window.__getTheGapApplyTheme(next);
      } else {
        document.documentElement.setAttribute("data-theme", next);
      }
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {}
    });
  }

  const pairTablesContainer = document.getElementById("pair-tables-container");
  if (pairTablesContainer) {
    pairTablesContainer.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.closest("a")) return;
      const row = target.closest("tr.exchange-row[data-exchange-url]");
      const url = row?.getAttribute("data-exchange-url");
      if (url) {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    });
  }

  const renderAll = (snapshot, isFallback) => {
    currentSnapshot = snapshot;
    renderSummaryCards(snapshot);
    renderPairTables(snapshot);
    renderSimulator(snapshot);
    if (updatedEl) {
      updatedEl.textContent = `更新: ${formatTimeJst(snapshot.fetchedAt)}`;
    }
    if (modeBanner) {
      if (isFallback) {
        modeBanner.hidden = false;
        modeBanner.textContent =
          "現在はローカル静的プレビュー (サンプル値) を表示しています。サーバーへ公開すると4取引所のリアルタイムデータに切り替わります。";
      } else {
        modeBanner.hidden = true;
      }
    }
  };

  const loadPrices = async () => {
    if (isFetching) return;
    isFetching = true;
    if (refreshBtn) {
      refreshBtn.disabled = true;
      refreshBtn.textContent = "取得中...";
    }
    try {
      const res = await fetch("/api/prices", { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (!data || data.ok !== true || !data.pairs) {
        throw new Error("Invalid API payload");
      }
      renderAll(data, false);
    } catch {
      renderAll(SAMPLE_SNAPSHOT, true);
    } finally {
      isFetching = false;
      lastFetchedMs = Date.now();
      remainingSec = AUTO_REFRESH_SECONDS;
      updateCountdownUI();
      if (refreshBtn) {
        refreshBtn.disabled = false;
        refreshBtn.textContent = "今すぐ更新";
      }
    }
  };

  const resetTimer = () => {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    if (autoToggle && autoToggle.checked) {
      if (remainingSec <= 0) {
        remainingSec = AUTO_REFRESH_SECONDS;
      }
      timerId = setInterval(() => {
        if (isFetching || isPageHidden()) return;
        remainingSec = Math.max(0, remainingSec - 1);
        updateCountdownUI();
        if (remainingSec <= 0) {
          loadPrices();
        }
      }, 1000);
    }
    updateCountdownUI();
  };

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (isPageHidden()) {
        updateCountdownUI();
        return;
      }
      const elapsed = Date.now() - lastFetchedMs;
      if (autoToggle && autoToggle.checked && elapsed >= AUTO_REFRESH_SECONDS * 1000) {
        loadPrices();
      } else {
        updateCountdownUI();
      }
    });
  }

  if (refreshBtn) refreshBtn.addEventListener("click", loadPrices);
  if (autoToggle) autoToggle.addEventListener("change", resetTimer);
  if (simPair) simPair.addEventListener("change", () => renderSimulator(currentSnapshot));
  if (simBudget) simBudget.addEventListener("input", () => renderSimulator(currentSnapshot));

  document.querySelectorAll(".chip-btn[data-budget]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!simBudget) return;
      simBudget.value = btn.getAttribute("data-budget") || "100000";
      renderSimulator(currentSnapshot);
    });
  });

  initContactForm();
  loadPrices();
  resetTimer();
}

function initContactForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;

  const submitBtn = document.getElementById("contact-submit-btn");
  const statusEl = document.getElementById("contact-status");
  const turnstileEl = form.querySelector(".cf-turnstile");
  const hintEl = document.getElementById("turnstile-hint");
  const siteKey = turnstileEl?.getAttribute("data-sitekey") ?? "";
  const isTurnstileActive = Boolean(siteKey && siteKey !== PLACEHOLDER_SITEKEY);

  if (isTurnstileActive && hintEl) {
    hintEl.style.display = "none";
  }

  const showStatus = (ok, text) => {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className = `form-status is-visible ${ok ? "is-success" : "is-error"}`;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const message = String(formData.get("message") || "").trim();
    const website = String(formData.get("website") || "").trim();
    const privacyAgree = Boolean(formData.get("privacyAgree"));
    const turnstileToken = String(formData.get("cf-turnstile-response") || "").trim();

    if (website) {
      showStatus(false, "不正な送信が検出されました。");
      return;
    }
    if (!name || !email || !message) {
      showStatus(false, "お名前・メールアドレス・お問い合わせ内容を入力してください。");
      return;
    }
    if (!privacyAgree) {
      showStatus(false, "プライバシーポリシー・免責事項への同意が必要です。");
      return;
    }
    if (isTurnstileActive && !turnstileToken) {
      showStatus(false, "スパム対策の確認を完了してから送信してください。");
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "送信中...";
    }

    try {
      const endpoint = form.getAttribute("data-endpoint") || "/api/contact";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          message,
          website,
          turnstileToken,
          source: form.getAttribute("data-source") || "Get-the-Gap-PJ008",
        }),
      });
      const result = await res.json();
      if (!res.ok || !result.ok) {
        showStatus(false, result?.error || `送信に失敗しました (HTTP ${res.status})`);
      } else {
        showStatus(true, "お問い合わせを受け付けました。ご入力ありがとうございます。");
        form.reset();
        if (globalThis.turnstile && typeof globalThis.turnstile.reset === "function") {
          globalThis.turnstile.reset();
        }
      }
    } catch {
      showStatus(false, "送信先APIに接続できません (Cloudflare Pages 公開後に動作します)。");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "送信する";
      }
    }
  });
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }
}
