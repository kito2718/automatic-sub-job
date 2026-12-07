/**
 * PJ-005 Zero-Fixed-Cost Shop PoC (Cloudflare Pages + Stripe Payment Links)
 */

export const PLACEHOLDER_PAYMENT_LINK = "REPLACE_WITH_STRIPE_PAYMENT_LINK";

export const SAMPLE_PRODUCTS = [
  {
    id: "prod-digital-kit",
    category: "デジタル商品 (即時配布)",
    name: "業務自動化スターターテンプレート集",
    priceJpy: 3000,
    taxNote: "税込",
    description:
      "Googleスプレッドシート + GAS の基本テンプレートと導入マニュアルのセット販売サンプルです。",
    paymentLink: PLACEHOLDER_PAYMENT_LINK,
  },
  {
    id: "prod-consult",
    category: "オンライン相談・単発役務",
    name: "0円Webサイト設計 60分スポット相談",
    priceJpy: 5000,
    taxNote: "税込",
    description:
      "LP構成や決済手段 (Stripe / Square / BASE / STORES) の選定を整理するオンライン相談枠サンプルです。",
    paymentLink: PLACEHOLDER_PAYMENT_LINK,
  },
  {
    id: "prod-physical-item",
    category: "単品物販 (送料込み設定向け)",
    name: "オリジナル限定グッズ (単品サンプル)",
    priceJpy: 8500,
    taxNote: "税込・送料込",
    description:
      "商品点数が少ないブランド向けの単品販売サンプル。Stripe Payment Links 側で配送先住所の収集を有効化できます。",
    paymentLink: PLACEHOLDER_PAYMENT_LINK,
  },
];

export const PLATFORM_SPECS = [
  {
    id: "stripe",
    name: "Stripe Payment Links (ルート1)",
    monthlyFeeJpy: 0,
    rate: 0.036,
    fixedFeeJpy: 0,
    formulaLabel: "3.6%",
    bestFor: "単品販売 / デジタル商材 / LP一体型",
  },
  {
    id: "square",
    name: "Square オンライン (フリー / ルート2)",
    monthlyFeeJpy: 0,
    rate: 0.036,
    fixedFeeJpy: 0,
    formulaLabel: "3.6% (振込無料 / 独自ドメイン不可)",
    bestFor: "実店舗連携 / カート必要な低手数料ショップ",
  },
  {
    id: "stores",
    name: "STORES (フリー / ルート2)",
    monthlyFeeJpy: 0,
    rate: 0.055,
    fixedFeeJpy: 40,
    formulaLabel: "5.5% + 40円 (振込275円)",
    bestFor: "複数商品のカート販売 / 雑貨・アパレル",
  },
  {
    id: "base",
    name: "BASE (スタンダード / ルート2)",
    monthlyFeeJpy: 0,
    rate: 0.066,
    fixedFeeJpy: 40,
    formulaLabel: "6.6% + 40円 (振込250円〜)",
    bestFor: "初心者向け機能網羅 / 国内知名度重視",
  },
];

/**
 * Formats integer JPY price cleanly.
 * @param {number} amount
 */
export function formatJpy(amount) {
  const num = Math.round(Number(amount));
  if (!Number.isFinite(num)) {
    return "0円";
  }
  return `${num.toLocaleString("ja-JP")}円`;
}

/**
 * Calculates per-order fee and seller net proceeds across 4 zero-monthly-fee platforms.
 * @param {number} priceJpy
 */
export function calculatePlatformFees(priceJpy) {
  const price = Number(priceJpy);
  if (!Number.isFinite(price) || price <= 0) {
    throw new RangeError("priceJpy must be a positive number.");
  }

  return PLATFORM_SPECS.map((spec) => {
    const feeJpy = Math.round(price * spec.rate + spec.fixedFeeJpy);
    const netJpy = price - feeJpy;
    return {
      ...spec,
      priceJpy: price,
      feeJpy,
      netJpy,
    };
  });
}

/**
 * Checks if a configured payment link URL is a live/test Stripe Payment Link.
 * Rejects placeholders and non-HTTPS or non-Stripe hosts.
 * @param {string} urlStr
 */
export function isValidStripePaymentLink(urlStr) {
  const raw = String(urlStr ?? "").trim();
  if (!raw || raw === PLACEHOLDER_PAYMENT_LINK) {
    return false;
  }

  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" && parsed.hostname === "buy.stripe.com" && parsed.pathname.length > 1;
  } catch {
    return false;
  }
}

function initShopPage() {
  const grid = document.getElementById("product-grid");
  const feeBody = document.getElementById("fee-table-body");
  const priceInput = document.getElementById("sim-price-input");
  const modal = document.getElementById("demo-modal");
  const modalBody = document.getElementById("modal-body");
  const modalCloseBtn = document.getElementById("modal-close-btn");
  const modalBackdrop = document.getElementById("modal-backdrop");

  const closeModal = () => {
    if (modal) modal.hidden = true;
  };

  const openModal = (product) => {
    if (!modal || !modalBody) return;
    modalBody.textContent = `「${product.name} (${formatJpy(product.priceJpy)})」の Payment Link は現在プレースホルダーです。Stripe テストモードで発行した https://buy.stripe.com/test_... を poc/public/shop.js に設定すると、本番同様のテスト決済画面へ遷移します。`;
    modal.hidden = false;
  };

  if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeModal);
  if (modalBackdrop) modalBackdrop.addEventListener("click", closeModal);

  if (grid) {
    grid.innerHTML = "";
    for (const product of SAMPLE_PRODUCTS) {
      const card = document.createElement("article");
      card.className = "product-card";

      const isLiveLink = isValidStripePaymentLink(product.paymentLink);
      card.innerHTML = `
        <span class="product-tag">${product.category}</span>
        <h3>${product.name}</h3>
        <div class="product-price">${formatJpy(product.priceJpy)} <span>(${product.taxNote})</span></div>
        <p class="product-desc">${product.description}</p>
        <div class="product-meta">リンク状態: ${isLiveLink ? "Stripe接続済み" : "テスト未接続 (デモ表示)"}</div>
      `;

      if (isLiveLink) {
        const link = document.createElement("a");
        link.className = "btn btn-primary btn-block";
        link.href = product.paymentLink;
        link.rel = "noopener noreferrer";
        link.textContent = "購入する (Stripe決済へ)";
        card.appendChild(link);
      } else {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-primary btn-block";
        btn.textContent = "購入する (テストプレビュー)";
        btn.addEventListener("click", () => openModal(product));
        card.appendChild(btn);
      }

      grid.appendChild(card);
    }
  }

  const renderFees = (priceValue) => {
    if (!feeBody) return;
    const safePrice = Number(priceValue) > 0 ? Number(priceValue) : 1000;
    const rows = calculatePlatformFees(safePrice);
    feeBody.innerHTML = rows
      .map(
        (r) => `
          <tr>
            <td><strong>${r.name}</strong></td>
            <td>${formatJpy(r.monthlyFeeJpy)}</td>
            <td>${r.formulaLabel}</td>
            <td>${formatJpy(r.feeJpy)}</td>
            <td><strong>${formatJpy(r.netJpy)}</strong></td>
            <td>${r.bestFor}</td>
          </tr>
        `
      )
      .join("");
  };

  if (priceInput) {
    renderFees(priceInput.value);
    priceInput.addEventListener("input", () => renderFees(priceInput.value));
    document.querySelectorAll(".btn-chip[data-price]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.getAttribute("data-price") || "5000";
        priceInput.value = val;
        renderFees(val);
      });
    });
  }
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initShopPage);
  } else {
    initShopPage();
  }
}
