import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BEGIN_MARKER, END_MARKER } from "../../../tools/decrypt_client_key.mjs";
import {
  parseVariableDefinitions,
  extractRunbookExecutionSections,
  generateCaseRunbookFromText,
} from "../../../tools/generate_case_runbook.mjs";

const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const RUNBOOK_PATH = path.resolve(TEST_DIR, "../../../SERVICE_OPERATIONS_RUNBOOK.md");

function generateTestKeyPair() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "der" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
  return {
    publicKeyB64: publicKey.toString("base64"),
    privateKeyPem: privateKey,
  };
}

async function encryptLikeBrowser(payloadObj, publicKeyB64) {
  const subtle = globalThis.crypto.subtle;
  const spki = Buffer.from(publicKeyB64, "base64");
  const rsaKey = await subtle.importKey(
    "spki",
    spki,
    { name: "RSA-OAEP", hash: "SHA-256" },
    false,
    ["encrypt"]
  );
  const aesKey = await subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const plainBytes = new TextEncoder().encode(JSON.stringify(payloadObj));
  const ctBuf = await subtle.encrypt({ name: "AES-GCM", iv }, aesKey, plainBytes);
  const rawAesKey = await subtle.exportKey("raw", aesKey);
  const ekBuf = await subtle.encrypt({ name: "RSA-OAEP" }, rsaKey, rawAesKey);

  const envelope = {
    v: 1,
    ek: Buffer.from(ekBuf).toString("base64"),
    iv: Buffer.from(iv).toString("base64"),
    ct: Buffer.from(ctBuf).toString("base64"),
  };
  const b64 = Buffer.from(JSON.stringify(envelope), "utf8").toString("base64");
  const wrapped = b64.match(/.{1,64}/g).join("\n");
  return `${BEGIN_MARKER}\n${wrapped}\n${END_MARKER}`;
}

test("parseVariableDefinitions parses all 11 variables including escaped pipes and multi-placeholder rows", () => {
  const md = fs.readFileSync(RUNBOOK_PATH, "utf8");
  const defs = parseVariableDefinitions(md);
  assert.equal(defs.length, 11);

  const byName = new Map(defs.map((d) => [d.name, d]));
  assert.equal(byName.has("BITWARDEN_FOLDER"), false);
  assert.ok(byName.get("ORDER_ID").description.includes("[CC|BT|HG]-YYYYMMDD-NNN"));
  assert.deepEqual(byName.get("RESEND_API_KEY").placeholders, ["re_xxxxxxxx...", "re_xxxxx"]);
  assert.deepEqual(byName.get("FROM_EMAIL").placeholders, ["noreply@独自ドメイン"]);
  assert.deepEqual(byName.get("PROJECT_NAME").placeholders, ["<案件プロジェクト名>"]);
  assert.deepEqual(byName.get("CLOUDFLARE_ACCOUNT_ID").placeholders, ["<コピーしたAccount ID>"]);
});

test("extractRunbookExecutionSections splits primary and reference sections cleanly", () => {
  const md = fs.readFileSync(RUNBOOK_PATH, "utf8");
  const { primary, references } = extractRunbookExecutionSections(md);
  assert.deepEqual(
    primary.map((s) => s.key),
    ["basic", "plus500"]
  );
  assert.equal(references.length, 2);
  assert.ok(references.some((s) => s.key === "prep"));
  assert.ok(references.some((s) => s.key === "bitwarden"));
});

test("generateCaseRunbookFromText decrypts, escapes XSS, substitutes variables, and stays offline", async () => {
  const kp = generateTestKeyPair();
  const xssBuyerId = `ORD-XSS-<script>alert(1)</script>`;
  const dummyEmail = "safe.client@example.jp";
  const dummyKey = "re_test_case_runbook_key_98765";
  const block = await encryptLikeBrowser(
    {
      v: 1,
      buyerId: xssBuyerId,
      notifyEmail: dummyEmail,
      resendApiKey: dummyKey,
      submittedAt: "2026-12-19T13:00:00.000Z",
    },
    kp.publicKeyB64
  );

  const rawEmail = `件名: 暗号化キー通知\n本文テキスト\n\n${block}\n\nフッター`;
  const tempOutDir = fs.mkdtempSync(path.join(os.tmpdir(), "kito2718-runbook-test-"));

  try {
    const result = generateCaseRunbookFromText({
      rawText: rawEmail,
      privateKeyPem: kp.privateKeyPem,
      runbookPath: RUNBOOK_PATH,
      outputDir: tempOutDir,
      generatedAt: new Date("2026-12-19T13:00:00.000Z"),
    });

    assert.ok(fs.existsSync(result.outputPath));
    assert.ok(result.outputPath.startsWith(tempOutDir));

    const html = fs.readFileSync(result.outputPath, "utf8");
    // Escaped buyerId, no raw <script> injection
    assert.equal(html.includes("<script>alert(1)</script>"), false);
    assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));

    // Decrypted email and key present as filled variable tokens
    assert.ok(html.includes(dummyEmail));
    assert.ok(html.includes(dummyKey));
    assert.ok(html.includes('data-var="PROJECT_NAME"'));
    assert.ok(html.includes('data-var="CLOUDFLARE_ACCOUNT_ID"'));
    assert.ok(html.includes('data-var="RESEND_API_KEY"'));

    // Ensure "独自ドメインなし" was NOT turned into a FROM_EMAIL variable token
    assert.equal(
      html.includes('data-var="FROM_EMAIL" data-placeholder="独自ドメイン"'),
      false
    );
    assert.ok(html.includes("独自ドメインなし"));

    // Ensure no external CDN / script / stylesheet references
    assert.equal(/<script[^>]+src=/i.test(html), false);
    assert.equal(/<link[^>]+href=["']https?:\/\//i.test(html), false);
    assert.equal(/url\(["']?https?:\/\//i.test(html), false);

    // Ensure cleanup command references the generated file path
    assert.ok(html.includes("del /f /q"));
  } finally {
    fs.rmSync(tempOutDir, { recursive: true, force: true });
  }
});
