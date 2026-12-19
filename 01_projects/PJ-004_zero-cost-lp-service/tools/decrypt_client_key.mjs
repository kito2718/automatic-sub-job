#!/usr/bin/env node
/**
 * PJ-004 Local Decrypter for Encrypted Client API Key Notifications
 *
 * Usage:
 *   1. Copy the entire -----BEGIN KITO2718 ENCRYPTED KEY----- ... END block from the email
 *   2. Run: node tools/decrypt_client_key.mjs
 *
 *   Or pass a file path containing the encrypted block:
 *   node tools/decrypt_client_key.mjs path/to/encrypted.txt
 *
 * Private key path defaults to:
 *   secrets/notify_key_private.pem (override with KITO2718_PRIVATE_KEY_PATH)
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const BEGIN_MARKER = "-----BEGIN KITO2718 ENCRYPTED KEY-----";
export const END_MARKER = "-----END KITO2718 ENCRYPTED KEY-----";

export function extractEnvelopeBase64(blockText) {
  const text = String(blockText || "");
  const startIdx = text.indexOf(BEGIN_MARKER);
  const endIdx = text.indexOf(END_MARKER);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    throw new Error("暗号化ブロックのマーカー (BEGIN / END) が見つかりませんでした。");
  }
  const inner = text.slice(startIdx + BEGIN_MARKER.length, endIdx).replace(/\s+/g, "");
  if (!inner) {
    throw new Error("暗号化ブロックの中身が空です。");
  }
  return inner;
}

export function decryptEncryptedBlock(blockText, privateKeyPem) {
  const envelopeB64 = extractEnvelopeBase64(blockText);
  let envelope;
  try {
    envelope = JSON.parse(Buffer.from(envelopeB64, "base64").toString("utf8"));
  } catch {
    throw new Error("暗号化エンベロープの JSON 解析に失敗しました。");
  }

  if (!envelope || envelope.v !== 1 || !envelope.ek || !envelope.iv || !envelope.ct) {
    throw new Error("暗号化エンベロープの形式・バージョンが不正です。");
  }

  const encryptedAesKey = Buffer.from(envelope.ek, "base64");
  const iv = Buffer.from(envelope.iv, "base64");
  const ciphertextWithTag = Buffer.from(envelope.ct, "base64");
  if (iv.length !== 12 || ciphertextWithTag.length < 17) {
    throw new Error("IV または暗号文の長さが不正です。");
  }

  const aesKey = crypto.privateDecrypt(
    {
      key: privateKeyPem,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: "sha256",
    },
    encryptedAesKey
  );

  const authTag = ciphertextWithTag.subarray(ciphertextWithTag.length - 16);
  const ciphertext = ciphertextWithTag.subarray(0, ciphertextWithTag.length - 16);
  const decipher = crypto.createDecipheriv("aes-256-gcm", aesKey, iv);
  decipher.setAuthTag(authTag);

  const plainBytes = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return JSON.parse(plainBytes.toString("utf8"));
}

function readInputText(fileArg) {
  if (fileArg) {
    return fs.readFileSync(path.resolve(fileArg), "utf8");
  }
  if (process.platform === "win32") {
    return execFileSync(
      "powershell.exe",
      ["-NoProfile", "-Command", "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; Get-Clipboard -Raw"],
      { encoding: "utf8" }
    );
  }
  return fs.readFileSync(0, "utf8");
}

function main() {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const defaultPrivPath = path.resolve(scriptDir, "../secrets/notify_key_private.pem");
  const privPath = process.env.KITO2718_PRIVATE_KEY_PATH
    ? path.resolve(process.env.KITO2718_PRIVATE_KEY_PATH)
    : defaultPrivPath;

  if (!fs.existsSync(privPath)) {
    console.error(`秘密鍵が見つかりません: ${privPath}`);
    console.error("secrets/notify_key_private.pem を配置するか、環境変数 KITO2718_PRIVATE_KEY_PATH を指定してください。");
    process.exit(1);
  }

  const fileArg = process.argv[2];
  const blockText = readInputText(fileArg);
  const privateKeyPem = fs.readFileSync(privPath, "utf8");
  const data = decryptEncryptedBlock(blockText, privateKeyPem);

  console.log("=== 復号結果 (取り扱い注意 / 画面共有NG) ===");
  console.log(`ご購入者名 / 注文番号 : ${data.buyerId || "(未入力)"}`);
  console.log(`通知先メールアドレス  : ${data.notifyEmail || "(未入力)"}`);
  console.log(`RESEND_API_KEY        : ${data.resendApiKey || "(未入力)"}`);
  console.log(`ブラウザ送信日時(UTC) : ${data.submittedAt || "(なし)"}`);
  console.log("=============================================");
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isDirectRun) {
  try {
    main();
  } catch (err) {
    console.error("復号エラー:", err && err.message ? err.message : err);
    process.exit(1);
  }
}
