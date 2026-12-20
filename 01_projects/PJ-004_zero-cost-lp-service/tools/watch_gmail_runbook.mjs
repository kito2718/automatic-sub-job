#!/usr/bin/env node
/**
 * PJ-004 Local Gmail Auto-Watcher (Item 3 / Zero External Dependencies)
 *
 * Monitors higash2026@gmail.com over IMAP-over-TLS (imap.gmail.com:993),
 * finds encrypted notification emails containing KITO2718 ENCRYPTED KEY,
 * decrypts them LOCALLY with secrets/notify_key_private.pem (the private key
 * never leaves this PC), and generates an interactive HTML case runbook into
 * %TEMP%\kito2718-case-runbooks\.
 *
 * Credentials (never commit):
 *   1. Env vars: KITO2718_GMAIL_USER and KITO2718_GMAIL_APP_PASSWORD
 *   2. Or file : secrets/gmail_imap.json
 *      { "user": "higash2026@gmail.com", "appPassword": "xxxx xxxx xxxx xxxx" }
 *
 * Usage:
 *   node tools/watch_gmail_runbook.mjs [--once] [--interval <sec>] [--mark-existing] [--no-open] [--out-dir <dir>]
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import tls from "node:tls";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { BEGIN_MARKER, END_MARKER } from "./decrypt_client_key.mjs";
import { generateCaseRunbookFromText } from "./generate_case_runbook.mjs";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, "..");
const DEFAULT_RUNBOOK_PATH = path.join(PROJECT_ROOT, "SERVICE_OPERATIONS_RUNBOOK.md");
const DEFAULT_PRIVATE_KEY_PATH = path.join(PROJECT_ROOT, "secrets", "notify_key_private.pem");
const DEFAULT_CONFIG_PATH = path.join(PROJECT_ROOT, "secrets", "gmail_imap.json");
const DEFAULT_STATE_PATH = path.join(PROJECT_ROOT, "secrets", "gmail_watcher_state.json");
const DEFAULT_OUTPUT_DIR = path.join(os.tmpdir(), "kito2718-case-runbooks");

const IMAP_HOST = "imap.gmail.com";
const IMAP_PORT = 993;
const SEARCH_TEXT = "BEGIN KITO2718 ENCRYPTED KEY";

function quoteImapString(str) {
  const escaped = String(str ?? "").replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `"${escaped}"`;
}

/**
 * Decodes RFC 2045 quoted-printable text into UTF-8.
 */
export function decodeQuotedPrintable(input) {
  const joined = String(input || "").replace(/=\r?\n/g, "");
  const bytes = [];
  for (let i = 0; i < joined.length; i += 1) {
    if (joined[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(joined.slice(i + 1, i + 3))) {
      bytes.push(parseInt(joined.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      const chBuf = Buffer.from(joined[i], "utf8");
      for (const b of chBuf) bytes.push(b);
    }
  }
  return Buffer.from(bytes).toString("utf8");
}

function splitHeaderAndBody(rawPart) {
  const match = rawPart.match(/\r?\n\r?\n/);
  if (!match) {
    return { headers: {}, body: rawPart };
  }
  const headerText = rawPart.slice(0, match.index);
  const body = rawPart.slice(match.index + match[0].length);
  const unfolded = headerText.replace(/\r?\n[ \t]+/g, " ");
  const headers = {};
  for (const line of unfolded.split(/\r?\n/)) {
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();
    headers[key] = val;
  }
  return { headers, body };
}

function extractBoundary(contentType) {
  const m = String(contentType || "").match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  return m ? (m[1] || m[2] || "").trim() : "";
}

function findBlockInText(text) {
  const s = String(text || "");
  const start = s.indexOf(BEGIN_MARKER);
  if (start === -1) return "";
  const end = s.indexOf(END_MARKER, start);
  if (end === -1) return "";
  return s.slice(start, end + END_MARKER.length);
}

/**
 * Extracts the encrypted key block from a raw RFC822 MIME email
 * (handles 7bit/8bit, quoted-printable, base64, and multipart/*).
 */
export function extractEncryptedBlockFromRawMime(rawEmail) {
  const raw = String(rawEmail || "");
  const { headers, body } = splitHeaderAndBody(raw);
  const contentType = headers["content-type"] || "text/plain";

  if (/^multipart\//i.test(contentType)) {
    const boundary = extractBoundary(contentType);
    if (boundary) {
      const marker = `--${boundary}`;
      const parts = body.split(marker);
      for (let i = 1; i < parts.length; i += 1) {
        let part = parts[i];
        if (part.startsWith("--")) break;
        part = part.replace(/^\r?\n/, "");
        const found = extractEncryptedBlockFromRawMime(part);
        if (found) return found;
      }
    }
  } else {
    const cte = String(headers["content-transfer-encoding"] || "").trim().toLowerCase();
    let decoded = body;
    if (cte === "base64") {
      try {
        decoded = Buffer.from(body.replace(/\s+/g, ""), "base64").toString("utf8");
      } catch {
        decoded = body;
      }
    } else if (cte === "quoted-printable") {
      decoded = decodeQuotedPrintable(body);
    }
    const found = findBlockInText(decoded);
    if (found) return found;
  }

  return findBlockInText(raw);
}

/**
 * Minimal RFC 3501 IMAP client supporting {N}\r\n literals over any duplex stream.
 */
export class ImapClient {
  constructor(socket) {
    this.socket = socket;
    this.buf = Buffer.alloc(0);
    this.tagSeq = 0;
    this.closed = false;
    this.pending = null;
    this.greetingResolve = null;
    this.greetingReject = null;
    this.greeted = false;
    this.literalRemaining = 0;
    this.activeLiterals = [];
    this.activeLines = [];

    this.onData = (chunk) => this._handleData(chunk);
    this.onError = (err) => this._failAll(err);
    this.onClose = () => {
      this.closed = true;
      this._failAll(new Error("IMAP connection closed unexpectedly."));
    };

    this.socket.on("data", this.onData);
    this.socket.on("error", this.onError);
    this.socket.on("close", this.onClose);
  }

  waitForGreeting() {
    if (this.greeted) return Promise.resolve();
    return new Promise((resolve, reject) => {
      this.greetingResolve = resolve;
      this.greetingReject = reject;
      this._drain();
    });
  }

  _failAll(err) {
    if (this.greetingReject) {
      const rej = this.greetingReject;
      this.greetingResolve = null;
      this.greetingReject = null;
      rej(err);
    }
    if (this.pending) {
      const rej = this.pending.reject;
      this.pending = null;
      rej(err);
    }
  }

  _handleData(chunk) {
    const bufChunk = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    this.buf = Buffer.concat([this.buf, bufChunk]);
    this._drain();
  }

  _drain() {
    while (true) {
      if (this.literalRemaining > 0) {
        if (this.buf.length < this.literalRemaining) {
          return;
        }
        const lit = this.buf.subarray(0, this.literalRemaining);
        this.buf = this.buf.subarray(this.literalRemaining);
        this.literalRemaining = 0;
        this.activeLiterals.push(lit);
        continue;
      }

      const idx = this.buf.indexOf("\r\n");
      if (idx === -1) return;

      const lineBytes = this.buf.subarray(0, idx);
      this.buf = this.buf.subarray(idx + 2);
      const lineStr = lineBytes.toString("latin1");

      if (!this.greeted) {
        this.greeted = true;
        if (this.greetingResolve) {
          const res = this.greetingResolve;
          this.greetingResolve = null;
          this.greetingReject = null;
          res(lineStr);
        }
        continue;
      }

      if (!this.pending) continue;

      const litMatch = lineStr.match(/\{(\d+)\}$/);
      if (litMatch) {
        this.activeLines.push(lineStr);
        this.literalRemaining = Number(litMatch[1]);
        continue;
      }

      this.activeLines.push(lineStr);
      if (lineStr.startsWith(`${this.pending.tag} `)) {
        const current = this.pending;
        const lines = this.activeLines;
        const literals = this.activeLiterals;
        this.pending = null;
        this.activeLines = [];
        this.activeLiterals = [];

        const statusLine = lineStr.slice(current.tag.length + 1);
        if (/^OK\b/i.test(statusLine)) {
          current.resolve({ statusLine, lines, literals });
        } else {
          current.reject(new Error(`IMAP command failed (${current.label}): ${statusLine}`));
        }
      }
    }
  }

  command(cmdText, label = cmdText.split(" ")[0]) {
    if (this.closed) {
      return Promise.reject(new Error("IMAP connection is already closed."));
    }
    this.tagSeq += 1;
    const tag = `A${String(this.tagSeq).padStart(4, "0")}`;
    return new Promise((resolve, reject) => {
      this.pending = { tag, label, resolve, reject };
      this.activeLines = [];
      this.activeLiterals = [];
      this.literalRemaining = 0;
      this.socket.write(`${tag} ${cmdText}\r\n`);
      this._drain();
    });
  }

  async login(user, appPassword) {
    const cleanPwd = String(appPassword || "").replace(/\s+/g, "");
    await this.command(`LOGIN ${quoteImapString(user)} ${quoteImapString(cleanPwd)}`, "LOGIN");
  }

  async select(mailbox = "INBOX") {
    await this.command(`SELECT ${quoteImapString(mailbox)}`, "SELECT");
  }

  async uidSearchText(text) {
    const res = await this.command(`UID SEARCH TEXT ${quoteImapString(text)}`, "UID SEARCH");
    const uids = [];
    for (const line of res.lines) {
      if (/^\*\s+SEARCH\b/i.test(line)) {
        const rest = line.replace(/^\*\s+SEARCH\s*/i, "").trim();
        if (!rest) continue;
        for (const tok of rest.split(/\s+/)) {
          if (/^\d+$/.test(tok)) uids.push(tok);
        }
      }
    }
    return uids;
  }

  async uidFetchRaw(uid) {
    const res = await this.command(`UID FETCH ${uid} (BODY.PEEK[])`, "UID FETCH");
    if (res.literals.length === 0) {
      throw new Error(`IMAP UID FETCH returned no message body for UID ${uid}.`);
    }
    return Buffer.concat(res.literals).toString("utf8");
  }

  async logout() {
    if (this.closed) return;
    try {
      await this.command("LOGOUT", "LOGOUT");
    } catch {
      // Ignore logout errors on close
    } finally {
      this.socket.end();
    }
  }
}

function loadState(statePath) {
  if (!fs.existsSync(statePath)) {
    return { processedUids: {} };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(statePath, "utf8"));
    return {
      processedUids: parsed && typeof parsed.processedUids === "object" && parsed.processedUids
        ? parsed.processedUids
        : {},
    };
  } catch {
    return { processedUids: {} };
  }
}

function saveState(statePath, state) {
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2), "utf8");
}

function openInDefaultBrowser(filePath) {
  if (process.platform === "win32") {
    const child = spawn("cmd.exe", ["/c", "start", "", filePath], {
      detached: true,
      stdio: "ignore",
    });
    child.unref();
    return;
  }
  const opener = process.platform === "darwin" ? "open" : "xdg-open";
  const child = spawn(opener, [filePath], { detached: true, stdio: "ignore" });
  child.unref();
}

function defaultConnectTls({ host, port }) {
  return new Promise((resolve, reject) => {
    const socket = tls.connect({ host, port, servername: host }, () => resolve(socket));
    socket.once("error", reject);
  });
}

/**
 * Executes a single IMAP poll cycle. Designed to work identically with real TLS
 * sockets or injected mock streams in unit tests.
 */
export async function pollGmailOnce({
  config,
  privateKeyPem,
  statePath = DEFAULT_STATE_PATH,
  outputDir = DEFAULT_OUTPUT_DIR,
  runbookPath = DEFAULT_RUNBOOK_PATH,
  openBrowser = true,
  markExistingOnly = false,
  connectImpl = defaultConnectTls,
  openImpl = openInDefaultBrowser,
}) {
  if (!config || !config.user || !config.appPassword) {
    throw new Error("Gmail credentials (user / appPassword) are required.");
  }

  const socket = await connectImpl({
    host: config.host || IMAP_HOST,
    port: config.port || IMAP_PORT,
  });
  const client = new ImapClient(socket);
  const state = loadState(statePath);
  const generated = [];
  const skipped = [];
  const errors = [];

  try {
    await client.waitForGreeting();
    await client.login(config.user, config.appPassword);
    await client.select(config.mailbox || "INBOX");
    const uids = await client.uidSearchText(SEARCH_TEXT);

    for (const uid of uids) {
      if (state.processedUids[uid]) {
        skipped.push(uid);
        continue;
      }

      if (markExistingOnly) {
        state.processedUids[uid] = {
          buyerId: "(marked-existing)",
          processedAt: new Date().toISOString(),
        };
        skipped.push(uid);
        continue;
      }

      try {
        const rawEmail = await client.uidFetchRaw(uid);
        const encryptedBlock = extractEncryptedBlockFromRawMime(rawEmail);
        if (!encryptedBlock) {
          throw new Error(`No encrypted block found in UID ${uid}.`);
        }
        const res = generateCaseRunbookFromText({
          rawText: encryptedBlock,
          privateKeyPem,
          runbookPath,
          outputDir,
        });
        state.processedUids[uid] = {
          buyerId: res.decryptedData.buyerId || "",
          outputPath: res.outputPath,
          processedAt: new Date().toISOString(),
        };
        generated.push({ uid, buyerId: res.decryptedData.buyerId || "", outputPath: res.outputPath });
        if (openBrowser) {
          openImpl(res.outputPath);
        }
      } catch (err) {
        errors.push({ uid, message: err && err.message ? err.message : String(err) });
      }
    }

    saveState(statePath, state);
  } finally {
    await client.logout();
  }

  return { generated, skipped, errors };
}

function loadCredentials() {
  const envUser = String(process.env.KITO2718_GMAIL_USER || "").trim();
  const envPass = String(process.env.KITO2718_GMAIL_APP_PASSWORD || "").trim();
  if (envUser && envPass) {
    return { user: envUser, appPassword: envPass };
  }
  const cfgPath = process.env.KITO2718_GMAIL_CONFIG_PATH
    ? path.resolve(process.env.KITO2718_GMAIL_CONFIG_PATH)
    : DEFAULT_CONFIG_PATH;
  if (!fs.existsSync(cfgPath)) {
    return null;
  }
  const parsed = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
  if (!parsed || !parsed.user || !parsed.appPassword) {
    return null;
  }
  return {
    user: String(parsed.user).trim(),
    appPassword: String(parsed.appPassword).trim(),
    mailbox: parsed.mailbox ? String(parsed.mailbox).trim() : "INBOX",
  };
}

function printSetupGuide() {
  console.log("=== Gmail 自動監視 初回セットアップ案内 ===");
  console.log(`設定ファイルがまだありません: ${DEFAULT_CONFIG_PATH}`);
  console.log("");
  console.log("1. higash2026@gmail.com の Google アカウントで「2段階認証」を ON にする");
  console.log("2. Google アカウント -> セキュリティ -> 「アプリ パスワード」を開く");
  console.log("   (アプリ名例: PJ-004 Runbook Watcher) で16桁のアプリパスワードを発行");
  console.log(`3. ${DEFAULT_CONFIG_PATH} を作成して以下を保存 (.gitignore 対象 / コミット禁止):`);
  console.log('   {');
  console.log('     "user": "higash2026@gmail.com",');
  console.log('     "appPassword": "xxxx xxxx xxxx xxxx"');
  console.log('   }');
  console.log("4. 既存テストメールをスキップして以降の新着だけ監視したい場合:");
  console.log("   node tools/watch_gmail_runbook.mjs --once --mark-existing");
  console.log("5. 通常起動 (60秒おき監視):");
  console.log("   tools\\watch_gmail_runbook.bat");
  console.log("=============================================");
}

function parseCliArgs(argv) {
  const out = {
    once: false,
    intervalSec: 60,
    markExisting: false,
    noOpen: false,
    outDir: DEFAULT_OUTPUT_DIR,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--once") out.once = true;
    else if (arg === "--mark-existing") out.markExisting = true;
    else if (arg === "--no-open") out.noOpen = true;
    else if (arg === "--interval" && i + 1 < argv.length) {
      const n = parseInt(argv[i + 1], 10);
      if (!isNaN(n) && n >= 10) out.intervalSec = n;
      i += 1;
    } else if (arg === "--out-dir" && i + 1 < argv.length) {
      out.outDir = path.resolve(argv[i + 1]);
      i += 1;
    }
  }
  return out;
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const config = loadCredentials();
  if (!config) {
    printSetupGuide();
    return;
  }

  const privPath = process.env.KITO2718_PRIVATE_KEY_PATH
    ? path.resolve(process.env.KITO2718_PRIVATE_KEY_PATH)
    : DEFAULT_PRIVATE_KEY_PATH;
  if (!fs.existsSync(privPath)) {
    throw new Error(`復号用秘密鍵が見つかりません: ${privPath}`);
  }
  const privateKeyPem = fs.readFileSync(privPath, "utf8");

  let stopping = false;
  process.on("SIGINT", () => {
    stopping = true;
    console.log("\n監視を停止します...");
  });

  const runCycle = async () => {
    const ts = new Date().toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" });
    try {
      const res = await pollGmailOnce({
        config,
        privateKeyPem,
        outputDir: opts.outDir,
        openBrowser: !opts.noOpen,
        markExistingOnly: opts.markExisting,
      });
      if (opts.markExisting) {
        console.log(`[${ts}] 既存メール ${res.skipped.length} 件を処理済みとして記録しました。`);
      } else if (res.generated.length > 0) {
        for (const item of res.generated) {
          console.log(`[${ts}] 手順書を生成しました: ${item.buyerId} -> ${item.outputPath}`);
        }
      } else {
        console.log(`[${ts}] 新着の暗号化通知メールはありません (既処理: ${res.skipped.length} 件)。`);
      }
      for (const e of res.errors) {
        console.error(`[${ts}] UID ${e.uid} の処理に失敗: ${e.message}`);
      }
    } catch (err) {
      console.error(`[${ts}] 監視エラー: ${err && err.message ? err.message : err}`);
      if (opts.once) throw err;
    }
  };

  if (opts.once || opts.markExisting) {
    await runCycle();
    return;
  }

  console.log(`Gmail 自動監視を開始しました (${config.user} / ${opts.intervalSec}秒おき / Ctrl+C で停止)`);
  while (!stopping) {
    await runCycle();
    if (stopping) break;
    await new Promise((resolve) => setTimeout(resolve, opts.intervalSec * 1000));
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isDirectRun) {
  main().catch((err) => {
    console.error("Gmail 監視エラー:", err && err.message ? err.message : err);
    process.exit(1);
  });
}
