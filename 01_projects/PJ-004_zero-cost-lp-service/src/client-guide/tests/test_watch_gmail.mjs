import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { EventEmitter } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BEGIN_MARKER, END_MARKER } from "../../../tools/decrypt_client_key.mjs";
import {
  decodeQuotedPrintable,
  extractEncryptedBlockFromRawMime,
  pollGmailOnce,
} from "../../../tools/watch_gmail_runbook.mjs";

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

class MockImapSocket extends EventEmitter {
  constructor(messagesByUid) {
    super();
    this.messagesByUid = messagesByUid;
    this.commands = [];
    setTimeout(() => {
      this.emit("data", Buffer.from("* OK mock IMAP ready\r\n", "latin1"));
    }, 0);
  }

  write(data) {
    const line = String(data).trim();
    this.commands.push(line);
    const spaceIdx = line.indexOf(" ");
    const tag = line.slice(0, spaceIdx);
    const cmd = line.slice(spaceIdx + 1);

    queueMicrotask(() => {
      if (/^LOGIN\s+/i.test(cmd)) {
        this.emit("data", Buffer.from(`${tag} OK LOGIN completed\r\n`, "latin1"));
      } else if (/^SELECT\s+/i.test(cmd)) {
        this.emit("data", Buffer.from(`* 1 EXISTS\r\n${tag} OK [READ-WRITE] SELECT completed\r\n`, "latin1"));
      } else if (/^UID SEARCH\s+/i.test(cmd)) {
        const uids = Object.keys(this.messagesByUid).join(" ");
        this.emit("data", Buffer.from(`* SEARCH ${uids}\r\n${tag} OK SEARCH completed\r\n`, "latin1"));
      } else if (/^UID FETCH\s+(\d+)/i.test(cmd)) {
        const uid = cmd.match(/^UID FETCH\s+(\d+)/i)[1];
        const raw = this.messagesByUid[uid] || "";
        const rawBuf = Buffer.from(raw, "utf8");
        // Intentionally split literal delivery across two chunks to test framing
        const head = Buffer.from(`* 1 FETCH (UID ${uid} BODY[] {${rawBuf.length}}\r\n`, "latin1");
        const mid = Math.floor(rawBuf.length / 2);
        this.emit("data", head);
        this.emit("data", rawBuf.subarray(0, mid));
        this.emit("data", Buffer.concat([rawBuf.subarray(mid), Buffer.from(`\r\n)\r\n${tag} OK FETCH completed\r\n`, "latin1")]));
      } else if (/^LOGOUT/i.test(cmd)) {
        this.emit("data", Buffer.from(`* BYE logout\r\n${tag} OK LOGOUT completed\r\n`, "latin1"));
      } else {
        this.emit("data", Buffer.from(`${tag} BAD Unknown command\r\n`, "latin1"));
      }
    });
  }

  end() {
    this.emit("close");
  }
}

test("extractEncryptedBlockFromRawMime handles plain, quoted-printable, and multipart base64", () => {
  const sampleBlock = `${BEGIN_MARKER}\nAAAA=BBBB==\n${END_MARKER}`;

  // 1. Plain 7bit
  const plainMime = `Subject: test\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nHello\r\n${sampleBlock}\r\nBye`;
  assert.equal(extractEncryptedBlockFromRawMime(plainMime), sampleBlock);

  // 2. Quoted-printable with =3D and soft line break
  const qpBody = `${BEGIN_MARKER}\r\nAAAA=3DBBBB=\r\n=3D=3D\r\n${END_MARKER}`;
  const qpMime = `Subject: test\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n${qpBody}`;
  assert.equal(decodeQuotedPrintable("AAAA=3DBBBB=\r\n=3D=3D"), "AAAA=BBBB==");
  assert.equal(extractEncryptedBlockFromRawMime(qpMime), `${BEGIN_MARKER}\r\nAAAA=BBBB==\r\n${END_MARKER}`);

  // 3. Multipart with base64 text/plain part
  const b64Part = Buffer.from(`header\n${sampleBlock}\nfooter`, "utf8").toString("base64");
  const multiMime = [
    "Subject: test",
    'Content-Type: multipart/alternative; boundary="bnd_123"',
    "",
    "--bnd_123",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64Part,
    "--bnd_123--",
  ].join("\r\n");
  assert.equal(extractEncryptedBlockFromRawMime(multiMime), sampleBlock);
});

test("pollGmailOnce fetches, decrypts, generates HTML runbook, and deduplicates on rerun", async () => {
  const kp = generateTestKeyPair();
  const block = await encryptLikeBrowser(
    {
      v: 1,
      buyerId: "BT-20261220-001",
      notifyEmail: "buyer@example.jp",
      resendApiKey: "re_watch_gmail_test_123456",
      submittedAt: "2026-12-20T09:00:00.000Z",
    },
    kp.publicKeyB64
  );
  const rawEmail = [
    "Subject: [PJ-004 暗号化キー通知] BT-20261220-001",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    "受信テスト",
    block,
  ].join("\r\n");

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "kito2718-watch-test-"));
  const statePath = path.join(tempDir, "state.json");
  const openedPaths = [];

  try {
    const first = await pollGmailOnce({
      config: { user: "higash2026@gmail.com", appPassword: "abcd efgh ijkl mnop" },
      privateKeyPem: kp.privateKeyPem,
      statePath,
      outputDir: tempDir,
      runbookPath: RUNBOOK_PATH,
      openBrowser: true,
      connectImpl: async () => new MockImapSocket({ "101": rawEmail }),
      openImpl: (p) => openedPaths.push(p),
    });

    assert.equal(first.errors.length, 0);
    assert.equal(first.generated.length, 1);
    assert.equal(first.generated[0].uid, "101");
    assert.equal(first.generated[0].buyerId, "BT-20261220-001");
    assert.equal(openedPaths.length, 1);
    assert.ok(fs.existsSync(first.generated[0].outputPath));

    const html = fs.readFileSync(first.generated[0].outputPath, "utf8");
    assert.ok(html.includes("BT-20261220-001"));
    assert.ok(html.includes("re_watch_gmail_test_123456"));

    // Second poll should skip UID 101
    const second = await pollGmailOnce({
      config: { user: "higash2026@gmail.com", appPassword: "abcd efgh ijkl mnop" },
      privateKeyPem: kp.privateKeyPem,
      statePath,
      outputDir: tempDir,
      runbookPath: RUNBOOK_PATH,
      openBrowser: true,
      connectImpl: async () => new MockImapSocket({ "101": rawEmail }),
      openImpl: (p) => openedPaths.push(p),
    });

    assert.equal(second.errors.length, 0);
    assert.equal(second.generated.length, 0);
    assert.deepEqual(second.skipped, ["101"]);
    assert.equal(openedPaths.length, 1);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test("pollGmailOnce markExistingOnly records UIDs without generating runbooks", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "kito2718-watch-mark-"));
  const statePath = path.join(tempDir, "state.json");
  try {
    const res = await pollGmailOnce({
      config: { user: "higash2026@gmail.com", appPassword: "xxxx xxxx xxxx xxxx" },
      privateKeyPem: "unused",
      statePath,
      outputDir: tempDir,
      runbookPath: RUNBOOK_PATH,
      markExistingOnly: true,
      connectImpl: async () => new MockImapSocket({ "55": "ignored", "56": "ignored" }),
    });
    assert.equal(res.generated.length, 0);
    assert.deepEqual(res.skipped, ["55", "56"]);
    const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
    assert.ok(state.processedUids["55"]);
    assert.ok(state.processedUids["56"]);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
