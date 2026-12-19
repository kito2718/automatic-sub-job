#!/usr/bin/env node
/**
 * PJ-004 Signed Guide URL Generator
 *
 * Usage:
 *   node tools/make_guide_url.mjs <注文番号> [--no-clip]
 *
 * Example:
 *   node tools/make_guide_url.mjs 20261219-01
 *
 * Secret path defaults to:
 *   secrets/guide_signing_secret.txt (override with KITO2718_SIGNING_SECRET_PATH)
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ORDER_ID_REGEX, computeOrderSignature } from "../src/client-guide/functions/_middleware.js";

const BASE_URL = "https://kito2718-lp-guide.pages.dev";

function copyToClipboard(text) {
  if (process.platform !== "win32") return false;
  try {
    execFileSync("powershell.exe", ["-NoProfile", "-Command", "Set-Clipboard -Value ([Console]::In.ReadToEnd())"], {
      input: text,
      encoding: "utf8",
    });
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const noClip = args.includes("--no-clip");
  const order = (args.find((a) => !a.startsWith("--")) || "").trim();

  if (!order || !ORDER_ID_REGEX.test(order)) {
    console.error("使い方: node tools/make_guide_url.mjs <注文番号> [--no-clip]");
    console.error("注文番号は半角英数字・ドット・ハイフン・アンダースコア (1〜64文字) で指定してください。");
    process.exit(1);
  }

  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const defaultSecretPath = path.resolve(scriptDir, "../secrets/guide_signing_secret.txt");
  const secretPath = process.env.KITO2718_SIGNING_SECRET_PATH
    ? path.resolve(process.env.KITO2718_SIGNING_SECRET_PATH)
    : defaultSecretPath;

  if (!fs.existsSync(secretPath)) {
    console.error(`署名鍵が見つかりません: ${secretPath}`);
    console.error("secrets/guide_signing_secret.txt を配置するか、環境変数 KITO2718_SIGNING_SECRET_PATH を指定してください。");
    process.exit(1);
  }

  const secret = fs.readFileSync(secretPath, "utf8").trim();
  const sig = await computeOrderSignature(order, secret);
  const qs = `order=${encodeURIComponent(order)}&sig=${encodeURIComponent(sig)}`;

  const basicUrl = `${BASE_URL}/?${qs}`;
  const step4Url = `${BASE_URL}/?${qs}#step4`;
  const gasUrl = `${BASE_URL}/gas-setup.html?${qs}`;

  console.log("=== 署名付き専用ガイド URL ===");
  console.log(`注文番号                  : ${order}`);
  console.log(`Basic準備ガイド           : ${basicUrl}`);
  console.log(`納品時 招待解除 (Step 4)  : ${step4Url}`);
  console.log(`+500円プラン GAS設定ガイド: ${gasUrl}`);
  console.log("==============================");

  if (!noClip && copyToClipboard(basicUrl)) {
    console.log("※ Basic準備ガイド URL をクリップボードへコピーしました。");
  }
}

main().catch((err) => {
  console.error("URL発行エラー:", err && err.message ? err.message : err);
  process.exit(1);
});
