/**
 * PJ-004 Zero-Cost LP Contact Form Client
 * - Pattern A (GAS Web App): Sends POST as text/plain;charset=utf-8 to avoid CORS preflight (OPTIONS) errors.
 * - Pattern B (Cloudflare Pages Functions + Resend): Sends POST as application/json to /api/contact.
 * - Supports local demo mode automatically when endpoint placeholder is not replaced yet.
 */

export const PLACEHOLDER_ENDPOINT = "REPLACE_WITH_GAS_WEBAPP_URL";
export const PLACEHOLDER_SITEKEY = "REPLACE_WITH_TURNSTILE_SITE_KEY";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates inquiry fields and returns normalized data or validation errors.
 * @param {Record<string, unknown>} rawInput
 * @param {{ requireTurnstile?: boolean }} [options]
 * @returns {{ ok: boolean, errors: string[], data: Record<string, string> }}
 */
export function validateInquiry(rawInput, options = {}) {
  const input = rawInput ?? {};
  const name = String(input.name ?? "").trim();
  const email = String(input.email ?? "").trim();
  const company = String(input.company ?? "").trim();
  const message = String(input.message ?? "").trim();
  const website = String(input.website ?? "").trim();
  const turnstileToken = String(input.turnstileToken ?? "").trim();
  const privacyAgree = Boolean(input.privacyAgree);

  const errors = [];

  if (website.length > 0) {
    errors.push("不正な送信が検出されました。");
  }
  if (!name) {
    errors.push("お名前を入力してください。");
  } else if (name.length > 80) {
    errors.push("お名前は80文字以内で入力してください。");
  }

  if (!email) {
    errors.push("メールアドレスを入力してください。");
  } else if (email.length > 120 || !EMAIL_REGEX.test(email)) {
    errors.push("メールアドレスの形式が正しくありません。");
  }

  if (company.length > 100) {
    errors.push("屋号・会社名は100文字以内で入力してください。");
  }

  if (!message) {
    errors.push("ご相談内容を入力してください。");
  } else if (message.length > 2000) {
    errors.push("ご相談内容は2000文字以内で入力してください。");
  }

  if (!privacyAgree) {
    errors.push("プライバシーポリシーへの同意が必要です。");
  }

  if (options.requireTurnstile && !turnstileToken) {
    errors.push("スパム対策の確認を完了してから送信してください。");
  }

  return {
    ok: errors.length === 0,
    errors,
    data: {
      name,
      email,
      company,
      message,
      website,
      turnstileToken,
    },
  };
}

/**
 * Builds the JSON payload expected by contact_form_handler.gs.
 * @param {Record<string, string>} validatedData
 * @param {string} [source]
 */
export function buildSubmissionPayload(validatedData, source = "PJ-004-LP-POC") {
  return {
    name: validatedData.name,
    email: validatedData.email,
    company: validatedData.company,
    message: validatedData.message,
    website: validatedData.website ?? "",
    turnstileToken: validatedData.turnstileToken ?? "",
    source: String(source || "PJ-004-LP-POC"),
    submittedAt: new Date().toISOString(),
  };
}

/**
 * Detects which backend mode the configured endpoint targets.
 * @param {string} endpoint
 * @returns {"gas" | "pages_function" | "demo"}
 */
export function detectBackendType(endpoint) {
  const value = String(endpoint ?? "").trim();
  if (!value || value === PLACEHOLDER_ENDPOINT) {
    return "demo";
  }
  if (/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(value)) {
    return "gas";
  }
  if (/^\/[a-zA-Z0-9/_-]+$/.test(value)) {
    return "pages_function";
  }
  return "demo";
}

/**
 * Checks whether the configured endpoint is live (GAS or Pages Function).
 * @param {string} endpoint
 */
export function isConfiguredEndpoint(endpoint) {
  return detectBackendType(endpoint) !== "demo";
}

/**
 * Submits inquiry payload to GAS Web App or Pages Function (or returns demo result if unconfigured).
 * @param {{
 *   endpoint: string,
 *   input: Record<string, unknown>,
 *   source?: string,
 *   requireTurnstile?: boolean,
 *   fetchImpl?: typeof fetch,
 * }} params
 */
export async function submitInquiry(params) {
  const {
    endpoint,
    input,
    source = "PJ-004-LP-POC",
    requireTurnstile = false,
    fetchImpl = globalThis.fetch,
  } = params;

  const validation = validateInquiry(input, { requireTurnstile });
  if (!validation.ok) {
    return {
      ok: false,
      mode: "validation_error",
      message: validation.errors.join(" "),
      errors: validation.errors,
    };
  }

  const payload = buildSubmissionPayload(validation.data, source);
  const backendType = detectBackendType(endpoint);

  if (backendType === "demo") {
    return {
      ok: true,
      mode: "demo",
      backend: "demo",
      message: "デモモード: 入力チェックに合格しました (GAS WebアプリURL または /api/contact 設定後に実送信へ切り替わります)。",
      payload,
    };
  }

  if (typeof fetchImpl !== "function") {
    throw new Error("fetch implementation is not available.");
  }

  // Pattern A (GAS) uses text/plain to prevent CORS preflight OPTIONS requests.
  // Pattern B (Pages Functions) uses standard application/json on the same origin.
  const contentType =
    backendType === "pages_function"
      ? "application/json"
      : "text/plain;charset=utf-8";

  const response = await fetchImpl(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": contentType,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    return {
      ok: false,
      mode: "http_error",
      backend: backendType,
      message: `送信に失敗しました (HTTP ${response.status})。時間をおいて再度お試しください。`,
    };
  }

  const result = await response.json();
  if (!result || result.ok !== true) {
    return {
      ok: false,
      mode: "backend_error",
      backend: backendType,
      message: result?.error || "サーバー側でエラーが発生しました。",
    };
  }

  return {
    ok: true,
    mode: "live",
    backend: backendType,
    message: "お問い合わせを受け付けました。確認メールまたは担当者からのご連絡をお待ちください。",
    result,
  };
}

function initContactForm() {
  const form = document.getElementById("lp-contact-form");
  if (!form) {
    return;
  }

  const submitBtn = document.getElementById("submit-btn");
  const statusEl = document.getElementById("form-status");
  const turnstileEl = form.querySelector(".cf-turnstile");
  const turnstileHintEl = document.getElementById("turnstile-hint");
  const siteKey = turnstileEl?.getAttribute("data-sitekey") ?? "";
  const isTurnstileActive = Boolean(siteKey && siteKey !== PLACEHOLDER_SITEKEY);

  if (isTurnstileActive && turnstileHintEl) {
    turnstileHintEl.style.display = "none";
  }

  const showStatus = (kind, text) => {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className = `form-status is-visible ${kind === "ok" ? "is-success" : "is-error"}`;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const turnstileToken = String(formData.get("cf-turnstile-response") ?? "");
    const endpoint = form.getAttribute("data-gas-endpoint") ?? "";
    const source = form.getAttribute("data-source") ?? "PJ-004-LP-POC";

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "送信中...";
    }

    try {
      const outcome = await submitInquiry({
        endpoint,
        source,
        requireTurnstile: isTurnstileActive,
        input: {
          name: formData.get("name"),
          email: formData.get("email"),
          company: formData.get("company"),
          message: formData.get("message"),
          website: formData.get("website"),
          privacyAgree: Boolean(formData.get("privacyAgree")),
          turnstileToken,
        },
      });

      if (outcome.ok) {
        showStatus("ok", outcome.message);
        form.reset();
        if (globalThis.turnstile && typeof globalThis.turnstile.reset === "function") {
          globalThis.turnstile.reset();
        }
      } else {
        showStatus("error", outcome.message);
      }
    } catch (err) {
      showStatus("error", `通信エラーが発生しました: ${err instanceof Error ? err.message : String(err)}`);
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
    document.addEventListener("DOMContentLoaded", initContactForm);
  } else {
    initContactForm();
  }
}
