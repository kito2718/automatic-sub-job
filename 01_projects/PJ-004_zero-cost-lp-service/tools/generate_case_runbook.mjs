#!/usr/bin/env node
/**
 * PJ-004 Case-Specific Runbook Generator (Pattern 1)
 *
 * Reads SERVICE_OPERATIONS_RUNBOOK.md (including the variable definition table
 * under "## 定義"), decrypts an encrypted notification email locally using
 * secrets/notify_key_private.pem, and outputs a 100% offline, interactive HTML
 * runbook into %TEMP%\kito2718-case-runbooks\ (outside the Git repository).
 *
 * Usage:
 *   node tools/generate_case_runbook.mjs [filePath] [--demo] [--no-open] [--out-dir <dir>]
 *
 * Exported functions are designed to be reusable as-is when adding an automated
 * Gmail IMAP / API watcher later.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { decryptEncryptedBlock } from "./decrypt_client_key.mjs";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, "..");
const DEFAULT_RUNBOOK_PATH = path.join(PROJECT_ROOT, "SERVICE_OPERATIONS_RUNBOOK.md");
const DEFAULT_PRIVATE_KEY_PATH = path.join(PROJECT_ROOT, "secrets", "notify_key_private.pem");
const DEFAULT_OUTPUT_DIR = path.join(os.tmpdir(), "kito2718-case-runbooks");

function escapeHtml(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatJstParts(date = new Date()) {
  const jst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const y = String(jst.getUTCFullYear());
  const m = String(jst.getUTCMonth() + 1).padStart(2, "0");
  const d = String(jst.getUTCDate()).padStart(2, "0");
  const hh = String(jst.getUTCHours()).padStart(2, "0");
  const mm = String(jst.getUTCMinutes()).padStart(2, "0");
  const ss = String(jst.getUTCSeconds()).padStart(2, "0");
  return {
    ymd: `${y}${m}${d}`,
    display: `${y}-${m}-${d} ${hh}:${mm}:${ss} JST`,
  };
}

function sanitizeFileSegment(raw, fallback = "case") {
  const cleaned = String(raw || "")
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[._-]+|[._-]+$/g, "")
    .slice(0, 48);
  return cleaned || fallback;
}

function stripBackticks(str) {
  return String(str || "").trim().replace(/^`+|`+$/g, "").trim();
}

/**
 * Parses the variable definition table inside "## 定義" of SERVICE_OPERATIONS_RUNBOOK.md.
 * Returns [{ name, placeholders: string[], source, description }].
 */
export function parseVariableDefinitions(markdownText) {
  const lines = String(markdownText || "").replace(/\r\n/g, "\n").split("\n");
  let inDefSection = false;
  const rows = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^##\s+/.test(line)) {
      if (/^##\s+●?(定義|可変変数)(\s|$)/.test(line.trim())) {
        inDefSection = true;
        continue;
      }
      if (inDefSection) {
        break;
      }
    }
    if (!inDefSection) continue;

    const trimmed = line.trim();
    if (!trimmed.startsWith("|") || !trimmed.endsWith("|")) {
      continue;
    }

    const cells = trimmed
      .slice(1, -1)
      .split(/(?<!\\)\|/)
      .map((c) => c.replace(/\\\|/g, "|").trim());
    if (cells.length < 4) continue;

    // Skip header and separator rows
    if (cells[0] === "変数名" || /^:?-+:?$/.test(cells[0])) continue;

    const name = stripBackticks(cells[0]);
    if (!/^[A-Z][A-Z0-9_]*$/.test(name)) continue;

    // Split multiple placeholders by comma (outside backticks or comma-separated backtick tokens)
    const rawPlaceholders = cells[1];
    const backtickMatches = [...rawPlaceholders.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim());
    const placeholders = backtickMatches.length > 0
      ? backtickMatches.filter(Boolean)
      : rawPlaceholders
          .split(",")
          .map((p) => stripBackticks(p))
          .filter(Boolean);

    rows.push({
      name,
      placeholders,
      source: cells[2].trim(),
      description: cells[3].trim(),
    });
  }

  return rows;
}

/**
 * Splits SERVICE_OPERATIONS_RUNBOOK.md by "## " headings and categorizes them
 * into primary execution sections and collapsible reference sections.
 */
export function extractRunbookExecutionSections(markdownText) {
  const lines = String(markdownText || "").replace(/\r\n/g, "\n").split("\n");
  const sections = [];
  let current = null;

  for (const line of lines) {
    if (/^##\s+/.test(line)) {
      if (current) sections.push(current);
      current = {
        title: line.replace(/^##\s+/, "").trim(),
        lines: [],
      };
      continue;
    }
    if (current) {
      current.lines.push(line);
    }
  }
  if (current) sections.push(current);

  const primary = [];
  const references = [];

  for (const sec of sections) {
    const t = sec.title;
    // Strip trailing horizontal rules inside the section body
    const bodyLines = [...sec.lines];
    while (bodyLines.length > 0 && (bodyLines[bodyLines.length - 1].trim() === "" || bodyLines[bodyLines.length - 1].trim() === "---")) {
      bodyLines.pop();
    }
    const content = bodyLines.join("\n").trim();
    if (!content) continue;

    if (t.includes("Basicプランの手順")) {
      primary.push({ key: "basic", title: t, content });
    } else if (t.includes("+500円プランの手順")) {
      primary.push({ key: "plus500", title: t, content });
    } else if (t.includes("事前準備") || t.includes("Bitwarden管理ルール")) {
      references.push({ key: t.includes("Bitwarden") ? "bitwarden" : "prep", title: t, content });
    }
  }

  return { primary, references };
}

function buildPlaceholderReplacer(varDefs, initialValues) {
  const pairs = [];
  for (const def of varDefs || []) {
    for (const ph of def.placeholders || []) {
      if (!ph) continue;
      pairs.push({
        varName: def.name,
        rawPlaceholder: ph,
        escapedPlaceholder: escapeHtml(ph),
      });
    }
  }

  // Sort longest first so "re_xxxxxxxx..." matches before "re_xxxxx"
  // and "Cyyyymmdd_依頼様[管理者]名" matches before "Cyyyymmdd_管理者名".
  pairs.sort((a, b) => b.escapedPlaceholder.length - a.escapedPlaceholder.length);

  const lookup = new Map();
  for (const pair of pairs) {
    if (!lookup.has(pair.escapedPlaceholder)) {
      lookup.set(pair.escapedPlaceholder, pair);
    }
  }

  const orderedPatterns = [...lookup.keys()].map((k) => escapeRegExp(k));
  const combinedRegex = orderedPatterns.length > 0 ? new RegExp(orderedPatterns.join("|"), "g") : null;

  return function applyVarsToEscaped(escapedText) {
    if (!combinedRegex) return escapedText;
    return escapedText.replace(combinedRegex, (match) => {
      const pair = lookup.get(match);
      if (!pair) return match;
      const val = String(initialValues?.[pair.varName] ?? "");
      const hasVal = val.length > 0;
      const displayText = hasVal ? escapeHtml(val) : pair.escapedPlaceholder;
      const cls = hasVal ? "var-token is-filled" : "var-token is-empty";
      return `<span class="${cls}" data-var="${escapeHtml(pair.varName)}" data-placeholder="${pair.escapedPlaceholder}">${displayText}</span>`;
    });
  };
}

function sanitizeSafeUrl(rawUrl) {
  const u = String(rawUrl || "").trim();
  if (/^https?:\/\//i.test(u) || /^#[A-Za-z0-9._-]+$/.test(u)) {
    return u;
  }
  return "";
}

function renderInlineMarkdown(rawText, applyVarsToEscaped) {
  // Extract inline code spans and markdown links first so their inner chars aren't mangled.
  const tokens = [];
  let text = String(rawText ?? "");

  // Normalize literal <br/> / <br> tags before escaping
  text = text.replace(/<br\s*\/?>/gi, () => {
    const idx = tokens.length;
    tokens.push("<br>");
    return `\u0000TOK${idx}\u0000`;
  });

  // Inline code: `...`
  text = text.replace(/`([^`]+)`/g, (_, code) => {
    const idx = tokens.length;
    const html = `<code>${applyVarsToEscaped(escapeHtml(code))}</code>`;
    tokens.push(html);
    return `\u0000TOK${idx}\u0000`;
  });

  // Links: [label](url)
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (full, label, href) => {
    const safeHref = sanitizeSafeUrl(href);
    if (!safeHref) return full;
    const idx = tokens.length;
    const isAnchor = safeHref.startsWith("#");
    const targetAttr = isAnchor ? "" : ` target="_blank" rel="noopener noreferrer"`;
    const renderedLabel = renderInlineSimple(label, applyVarsToEscaped);
    tokens.push(`<a href="${escapeHtml(safeHref)}"${targetAttr}>${renderedLabel}</a>`);
    return `\u0000TOK${idx}\u0000`;
  });

  let escaped = renderInlineSimple(text, applyVarsToEscaped);
  escaped = escaped.replace(/\u0000TOK(\d+)\u0000/g, (_, idxStr) => tokens[Number(idxStr)] ?? "");
  return escaped;
}

function renderInlineSimple(rawText, applyVarsToEscaped) {
  // Handle **bold** and *italic* on escaped text carefully
  let html = applyVarsToEscaped(escapeHtml(rawText));
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,;:]|$)/g, "$1<em>$2</em>");
  return html;
}

/**
 * Converts a Markdown subset (headings, anchors, fenced code blocks, tables,
 * blockquotes, lists, inline styles) into safe HTML with live variable tokens
 * and per-section completion checkboxes.
 */
export function renderMarkdownWithVariables(mdText, varDefs, initialValues = {}, sectionKeyPrefix = "sec") {
  const applyVarsToEscaped = buildPlaceholderReplacer(varDefs, initialValues);
  const lines = String(mdText || "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let checkIdx = 0;

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Standalone safe HTML anchor: <a id="..."></a>
    const anchorMatch = trimmed.match(/^<a\s+id="([A-Za-z0-9_-]+)"><\/a>$/);
    if (anchorMatch) {
      out.push(`<a id="${escapeHtml(anchorMatch[1])}"></a>`);
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      out.push("<hr>");
      i += 1;
      continue;
    }

    // Fenced code block (supports indentation inside lists)
    const fenceOpen = line.match(/^(\s*)```([A-Za-z0-9_-]*)\s*$/);
    if (fenceOpen) {
      const baseIndent = fenceOpen[1].length;
      const lang = fenceOpen[2] || "text";
      const codeLines = [];
      i += 1;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        const rawCodeLine = lines[i];
        const stripped = baseIndent > 0 && rawCodeLine.startsWith(" ".repeat(baseIndent))
          ? rawCodeLine.slice(baseIndent)
          : rawCodeLine.replace(/^\s{0,6}/, (ws) => (ws.length >= baseIndent ? ws.slice(baseIndent) : ws));
        codeLines.push(stripped);
        i += 1;
      }
      if (i < lines.length) i += 1; // skip closing fence
      const renderedCode = codeLines
        .map((cl) => {
          const esc = escapeHtml(cl);
          if (cl.trimStart().startsWith("&gt; ") || cl.trimStart().startsWith("> ")) {
            return `<span class="code-sample">${esc}</span>`;
          }
          return applyVarsToEscaped(esc);
        })
        .join("\n");
      const btnLabel = lang === "text" ? "コピー" : "コマンドをコピー";
      out.push(
        `<div class="code-block">` +
          `<div class="code-block-head">` +
            `<span class="code-lang">${escapeHtml(lang)}</span>` +
            `<button type="button" class="btn btn-sm copy-code-btn">${btnLabel}</button>` +
          `</div>` +
          `<pre><code>${renderedCode}</code></pre>` +
        `</div>`
      );
      continue;
    }

    // Headings (## .. #####)
    const headingMatch = line.match(/^(#{2,5})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const titleHtml = renderInlineMarkdown(headingMatch[2].trim(), applyVarsToEscaped);
      if (level === 3 || level === 4) {
        checkIdx += 1;
        const cbId = `${sectionKeyPrefix}_chk_${checkIdx}`;
        out.push(
          `<h${level} class="checkable-heading" data-level="${level}">` +
            `<label class="step-check-label">` +
              `<input type="checkbox" class="step-check" data-check-id="${escapeHtml(cbId)}">` +
              `<span>${titleHtml}</span>` +
            `</label>` +
          `</h${level}>`
        );
      } else {
        out.push(`<h${level}>${titleHtml}</h${level}>`);
      }
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      const quoteText = quoteLines.join("\n");
      const isDanger = quoteText.includes("絶対NG") || quoteText.includes("❌");
      const isWarn = !isDanger && (quoteText.includes("⚠") || quoteText.includes("必須チェック"));
      const qClass = isDanger ? "callout callout-danger" : isWarn ? "callout callout-warn" : "callout callout-info";
      const innerHtml = quoteLines
        .map((ql) => (ql.trim() ? renderInlineMarkdown(ql, applyVarsToEscaped) : ""))
        .filter(Boolean)
        .join("<br>");
      out.push(`<div class="${qClass}">${innerHtml}</div>`);
      continue;
    }

    // GFM Table
    if (
      trimmed.startsWith("|") &&
      trimmed.endsWith("|") &&
      i + 1 < lines.length &&
      /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])
    ) {
      const parseRow = (rowLine) =>
        rowLine
          .trim()
          .slice(1, -1)
          .split(/(?<!\\)\|/)
          .map((c) => c.replace(/\\\|/g, "|").trim());
      const headers = parseRow(line);
      i += 2; // skip header + delimiter
      const bodyRows = [];
      while (i < lines.length && lines[i].trim().startsWith("|") && lines[i].trim().endsWith("|")) {
        bodyRows.push(parseRow(lines[i]));
        i += 1;
      }
      const thead = headers.map((h) => `<th>${renderInlineMarkdown(h, applyVarsToEscaped)}</th>`).join("");
      const tbody = bodyRows
        .map(
          (cols) =>
            `<tr>${cols
              .map((c) => `<td>${renderInlineMarkdown(c, applyVarsToEscaped)}</td>`)
              .join("")}</tr>`
        )
        .join("");
      out.push(`<div class="table-wrap"><table><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table></div>`);
      continue;
    }

    // Ordered or Unordered list (collect contiguous list lines and nest by indent)
    const listLineMatch = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    if (listLineMatch) {
      const listItems = [];
      while (i < lines.length) {
        const cur = lines[i];
        const m = cur.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
        if (m) {
          listItems.push({
            indent: m[1].length,
            ordered: /^\d+\./.test(m[2]),
            text: m[3],
            extras: [],
          });
          i += 1;
          continue;
        }
        // Attach indented plain continuation lines (excluding fences/headings/tables/blockquotes)
        if (
          cur.trim() &&
          !/^\s*```/.test(cur) &&
          !/^#{2,5}\s+/.test(cur.trim()) &&
          !cur.trim().startsWith(">") &&
          !cur.trim().startsWith("|") &&
          cur.match(/^(\s+)/) &&
          listItems.length > 0 &&
          cur.match(/^(\s+)/)[1].length > listItems[listItems.length - 1].indent
        ) {
          listItems[listItems.length - 1].extras.push(cur.trim());
          i += 1;
          continue;
        }
        break;
      }
      out.push(renderNestedList(listItems, applyVarsToEscaped));
      continue;
    }

    // Paragraph (collect until blank line or block starter)
    const pLines = [];
    while (i < lines.length) {
      const cur = lines[i];
      const ct = cur.trim();
      if (
        !ct ||
        /^---+$/.test(ct) ||
        /^\s*```/.test(cur) ||
        /^#{2,5}\s+/.test(ct) ||
        ct.startsWith(">") ||
        (ct.startsWith("|") && ct.endsWith("|")) ||
        /^(\s*)([-*]|\d+\.)\s+/.test(cur) ||
        /^<a\s+id="[A-Za-z0-9_-]+"><\/a>$/.test(ct)
      ) {
        break;
      }
      pLines.push(ct);
      i += 1;
    }
    if (pLines.length > 0) {
      out.push(`<p>${pLines.map((pl) => renderInlineMarkdown(pl, applyVarsToEscaped)).join("<br>")}</p>`);
    }
  }

  return out.join("\n");
}

function renderNestedList(items, applyVarsToEscaped) {
  let html = "";
  const stack = []; // [{ tag: 'ul'|'ol', indent: number }]

  for (let idx = 0; idx < items.length; idx += 1) {
    const item = items[idx];
    const tag = item.ordered ? "ol" : "ul";

    while (stack.length > 0 && item.indent < stack[stack.length - 1].indent) {
      html += `</li></${stack.pop().tag}>`;
    }

    if (stack.length === 0) {
      html += `<${tag}>`;
      stack.push({ tag, indent: item.indent });
    } else if (item.indent > stack[stack.length - 1].indent) {
      html += `<${tag}>`;
      stack.push({ tag, indent: item.indent });
    } else {
      html += "</li>";
      if (stack[stack.length - 1].tag !== tag) {
        html += `</${stack.pop().tag}><${tag}>`;
        stack.push({ tag, indent: item.indent });
      }
    }

    const extraHtml = item.extras.length > 0
      ? `<br>${item.extras.map((e) => renderInlineMarkdown(e, applyVarsToEscaped)).join("<br>")}`
      : "";
    html += `<li>${renderInlineMarkdown(item.text, applyVarsToEscaped)}${extraHtml}`;
  }

  while (stack.length > 0) {
    html += `</li></${stack.pop().tag}>`;
  }

  return html;
}

function isSecretVar(varName) {
  return varName === "RESEND_API_KEY" || varName === "TURNSTILE_SECRET_KEY";
}

function buildInitialValues(decryptedData) {
  const orderId = String(decryptedData?.buyerId || "").trim();
  return {
    ORDER_ID: orderId,
    CLIENT_EMAIL: String(decryptedData?.notifyEmail || "").trim(),
    RESEND_API_KEY: String(decryptedData?.resendApiKey || "").trim(),
    CLOUDFLARE_ACCOUNT_ID: "",
    PROJECT_NAME: "",
    LOCAL_PROJECT_DIR: "",
    TURNSTILE_WIDGET_NAME: "",
    TURNSTILE_SITE_KEY: "",
    TURNSTILE_SECRET_KEY: "",
    GAS_WEBAPP_URL: "",
    FROM_EMAIL: "",
  };
}

function renderVariableCard(def, initialValues) {
  const val = String(initialValues?.[def.name] ?? "");
  const secret = isSecretVar(def.name);
  const inputType = secret ? "password" : "text";
  const placeholdersHint = def.placeholders.join(" / ");
  const hasAutoVal = val.length > 0;
  const toggleBtn = secret
    ? `<button type="button" class="btn btn-sm var-toggle-btn" data-target="var_${escapeHtml(def.name)}">表示</button>`
    : "";

  return (
    `<div class="var-item${hasAutoVal ? " is-filled" : ""}" data-var-card="${escapeHtml(def.name)}">` +
      `<div class="var-item-head">` +
        `<label for="var_${escapeHtml(def.name)}"><code>${escapeHtml(def.name)}</code></label>` +
        `<span class="var-badge ${def.source.includes("復号") || def.source.includes("自動") ? "var-badge--auto" : "var-badge--manual"}">${escapeHtml(def.source)}</span>` +
      `</div>` +
      `<div class="var-input-row">` +
        `<input type="${inputType}" id="var_${escapeHtml(def.name)}" class="var-input${secret ? " is-mono" : ""}" data-var-input="${escapeHtml(def.name)}" value="${escapeHtml(val)}" placeholder="${escapeHtml(placeholdersHint)}" autocomplete="off" spellcheck="false">` +
        toggleBtn +
        `<button type="button" class="btn btn-sm var-copy-btn" data-target="var_${escapeHtml(def.name)}">コピー</button>` +
      `</div>` +
      `<div class="var-meta">${escapeHtml(def.description)} <span class="var-ph">(置換元: ${escapeHtml(placeholdersHint)})</span></div>` +
    `</div>`
  );
}

/**
 * Builds a complete, self-contained, offline interactive HTML runbook.
 */
export function buildCaseRunbookHtml({ markdownText, decryptedData = {}, outputPath = "", generatedAt = new Date() }) {
  const varDefs = parseVariableDefinitions(markdownText);
  const { primary, references } = extractRunbookExecutionSections(markdownText);
  const { ymd, display: generatedDisplay } = formatJstParts(generatedAt);
  const initialValues = buildInitialValues(decryptedData);
  const orderId = initialValues.ORDER_ID || "(未指定)";
  const submittedAt = String(decryptedData?.submittedAt || "(なし)");

  const autoDefs = varDefs.filter((d) => d.source.includes("自動"));
  const manualDefs = varDefs.filter((d) => !d.source.includes("自動"));

  const autoCardsHtml = autoDefs.map((d) => renderVariableCard(d, initialValues)).join("\n");
  const manualCardsHtml = manualDefs.map((d) => renderVariableCard(d, initialValues)).join("\n");

  const primarySectionsHtml = primary
    .map((sec) => {
      const rendered = renderMarkdownWithVariables(sec.content, varDefs, initialValues, sec.key);
      return (
        `<section class="card runbook-section" data-plan-section="${escapeHtml(sec.key)}">` +
          `<div class="section-head">` +
            `<h2>${escapeHtml(sec.title)}</h2>` +
            `<span class="section-plan-tag">${sec.key === "plus500" ? "+500円プラン" : "Basic / +独自ドメイン"}</span>` +
          `</div>` +
          `<div class="md-body">${rendered}</div>` +
        `</section>`
      );
    })
    .join("\n");

  const refSectionsHtml = references
    .map((sec) => {
      const rendered = renderMarkdownWithVariables(sec.content, varDefs, initialValues, `ref_${sec.key}`);
      return (
        `<details class="card ref-details">` +
          `<summary>${escapeHtml(sec.title)} (参照用 / クリックで開閉)</summary>` +
          `<div class="md-body">${rendered}</div>` +
        `</details>`
      );
    })
    .join("\n");

  const cleanupCmd = outputPath ? `del /f /q "${outputPath}"` : "";
  const sessionKey = `kito2718_case_runbook_${sanitizeFileSegment(initialValues.ORDER_ID || "case")}_${ymd}`;

  // Safely embed JSON into inline <script> (escape "<" to prevent "</script>" breakouts)
  const safeInitJson = JSON.stringify({
    sessionKey,
    initialValues,
    varNames: varDefs.map((d) => d.name),
  }).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <meta name="color-scheme" content="light dark">
  <title>案件専用 作業手順書 | ${escapeHtml(orderId)}</title>
  <style>
    :root {
      color-scheme: light dark;
      --bg: #f6f8fb;
      --surface: #ffffff;
      --surface-muted: #f1f5f9;
      --text: #0f172a;
      --text-muted: #475569;
      --border: #cbd5e1;
      --primary: #0f4c81;
      --primary-light: #e0f2fe;
      --accent: #0284c7;
      --ok-bg: #ecfdf5;
      --ok-text: #065f46;
      --ok-border: #86efac;
      --warn-bg: #fffbeb;
      --warn-text: #92400e;
      --warn-border: #fcd34d;
      --danger-bg: #fef2f2;
      --danger-text: #991b1b;
      --danger-border: #fca5a5;
      --code-bg: #0f172a;
      --code-fg: #f8fafc;
      --token-filled-bg: #dcfce7;
      --token-filled-fg: #14532d;
      --token-empty-bg: #fef3c7;
      --token-empty-fg: #92400e;
      --radius: 12px;
      --shadow: 0 2px 10px rgba(15, 23, 42, 0.06);
    }

    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) {
        --bg: #0b1120;
        --surface: #1e293b;
        --surface-muted: #0f172a;
        --text: #f1f5f9;
        --text-muted: #94a3b8;
        --border: #334155;
        --primary: #38bdf8;
        --primary-light: #0c4a6e;
        --accent: #7dd3fc;
        --ok-bg: #052e16;
        --ok-text: #86efac;
        --ok-border: #166534;
        --warn-bg: #451a03;
        --warn-text: #fde68a;
        --warn-border: #92400e;
        --danger-bg: #450a0a;
        --danger-text: #fca5a5;
        --danger-border: #991b1b;
        --code-bg: #020617;
        --code-fg: #e2e8f0;
        --token-filled-bg: #14532d;
        --token-filled-fg: #bbf7d0;
        --token-empty-bg: #78350f;
        --token-empty-fg: #fde68a;
      }
    }

    html[data-theme="dark"] {
      --bg: #0b1120;
      --surface: #1e293b;
      --surface-muted: #0f172a;
      --text: #f1f5f9;
      --text-muted: #94a3b8;
      --border: #334155;
      --primary: #38bdf8;
      --primary-light: #0c4a6e;
      --accent: #7dd3fc;
      --ok-bg: #052e16;
      --ok-text: #86efac;
      --ok-border: #166534;
      --warn-bg: #451a03;
      --warn-text: #fde68a;
      --warn-border: #92400e;
      --danger-bg: #450a0a;
      --danger-text: #fca5a5;
      --danger-border: #991b1b;
      --code-bg: #020617;
      --code-fg: #e2e8f0;
      --token-filled-bg: #14532d;
      --token-filled-fg: #bbf7d0;
      --token-empty-bg: #78350f;
      --token-empty-fg: #fde68a;
    }

    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Kaku Gothic ProN", "Hiragino Sans", Meiryo, sans-serif;
      line-height: 1.65;
      font-size: 15px;
    }
    .container {
      max-width: 1020px;
      margin: 0 auto;
      padding: 20px 16px 64px;
    }
    .hero {
      background: linear-gradient(135deg, #0f4c81 0%, #0284c7 100%);
      color: #ffffff;
      border-radius: var(--radius);
      padding: 22px 24px;
      box-shadow: var(--shadow);
      margin-bottom: 14px;
    }
    .hero-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 8px;
    }
    .brand {
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      background: rgba(255, 255, 255, 0.18);
      padding: 3px 10px;
      border-radius: 999px;
    }
    .hero h1 {
      margin: 4px 0 8px;
      font-size: 1.45rem;
    }
    .hero-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 10px 18px;
      font-size: 0.88rem;
      opacity: 0.95;
    }
    .security-banner {
      background: var(--danger-bg);
      color: var(--danger-text);
      border: 1px solid var(--danger-border);
      border-radius: var(--radius);
      padding: 12px 16px;
      margin-bottom: 14px;
      font-size: 0.88rem;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .cleanup-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .cleanup-row code {
      background: rgba(0, 0, 0, 0.08);
      padding: 4px 8px;
      border-radius: 6px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.82rem;
      word-break: break-all;
    }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 20;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 10px 14px;
      margin-bottom: 16px;
      box-shadow: var(--shadow);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .progress-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      flex: 1;
      min-width: 180px;
    }
    .progress-bar {
      flex: 1;
      height: 10px;
      background: var(--surface-muted);
      border-radius: 999px;
      overflow: hidden;
      border: 1px solid var(--border);
    }
    .progress-fill {
      height: 100%;
      width: 0%;
      background: #16a34a;
      transition: width 0.2s ease;
    }
    .progress-text {
      font-size: 0.84rem;
      font-weight: 700;
      white-space: nowrap;
    }
    .plan-pills {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .pill {
      border: 1px solid var(--border);
      background: var(--surface-muted);
      color: var(--text);
      border-radius: 999px;
      padding: 5px 12px;
      font-size: 0.82rem;
      font-weight: 700;
      cursor: pointer;
    }
    .pill.is-active {
      background: #0f4c81;
      color: #ffffff;
      border-color: #0f4c81;
    }
    .toolbar-actions {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .btn {
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      border-radius: 8px;
      padding: 6px 12px;
      font-size: 0.84rem;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
    }
    .btn:hover { background: var(--surface-muted); }
    .btn-sm { padding: 4px 10px; font-size: 0.78rem; }
    .btn-primary {
      background: #0f4c81;
      color: #ffffff;
      border-color: #0f4c81;
    }
    .btn-primary:hover { opacity: 0.92; background: #0f4c81; }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 20px 22px;
      margin-bottom: 16px;
      box-shadow: var(--shadow);
    }
    .card h2 {
      margin: 0 0 12px;
      font-size: 1.2rem;
      color: var(--primary);
    }
    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      border-bottom: 2px solid var(--border);
      padding-bottom: 8px;
      margin-bottom: 14px;
    }
    .section-head h2 { margin: 0; }
    .section-plan-tag {
      font-size: 0.76rem;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 999px;
      background: var(--primary-light);
      color: var(--primary);
    }
    .runbook-section { transition: opacity 0.2s ease; }
    .runbook-section.is-dimmed { opacity: 0.48; }
    .plan-notice {
      display: none;
      margin-bottom: 14px;
      padding: 10px 14px;
      border-radius: 8px;
      background: var(--primary-light);
      color: var(--text);
      font-size: 0.88rem;
      border: 1px solid var(--accent);
    }
    .plan-notice.is-visible { display: block; }
    .var-group-title {
      margin: 14px 0 8px;
      font-size: 0.92rem;
      color: var(--text-muted);
      border-left: 4px solid var(--accent);
      padding-left: 8px;
    }
    .var-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 10px;
    }
    .var-item {
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 12px;
      background: var(--surface-muted);
    }
    .var-item.is-filled { border-color: var(--ok-border); }
    .var-item-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 6px;
    }
    .var-item-head code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.84rem;
      font-weight: 700;
    }
    .var-badge {
      font-size: 0.72rem;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
    }
    .var-badge--auto { background: var(--ok-bg); color: var(--ok-text); }
    .var-badge--manual { background: var(--warn-bg); color: var(--warn-text); }
    .var-input-row {
      display: flex;
      gap: 6px;
      align-items: center;
    }
    .var-input {
      flex: 1;
      min-width: 0;
      padding: 6px 9px;
      border: 1px solid var(--border);
      border-radius: 7px;
      background: var(--surface);
      color: var(--text);
      font-size: 0.86rem;
    }
    .var-input.is-mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }
    .var-meta {
      margin-top: 5px;
      font-size: 0.76rem;
      color: var(--text-muted);
      line-height: 1.45;
    }
    .var-ph { opacity: 0.85; }
    .var-token {
      padding: 1px 5px;
      border-radius: 4px;
      font-weight: 700;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }
    .var-token.is-filled {
      background: var(--token-filled-bg);
      color: var(--token-filled-fg);
    }
    .var-token.is-empty {
      background: var(--token-empty-bg);
      color: var(--token-empty-fg);
    }
    .code-block .var-token.is-filled {
      background: rgba(34, 197, 94, 0.25);
      color: #86efac;
    }
    .code-block .var-token.is-empty {
      background: rgba(251, 191, 36, 0.22);
      color: #fde68a;
    }
    .md-body h3, .md-body h4, .md-body h5 {
      margin: 20px 0 8px;
      line-height: 1.4;
    }
    .md-body h3 {
      font-size: 1.08rem;
      padding: 8px 12px;
      background: var(--surface-muted);
      border-left: 4px solid #0f4c81;
      border-radius: 6px;
    }
    .md-body h4 { font-size: 0.98rem; color: var(--primary); }
    .step-check-label {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      cursor: pointer;
    }
    .step-check-label input[type="checkbox"] {
      width: 17px;
      height: 17px;
      margin-top: 3px;
      flex-shrink: 0;
    }
    .checkable-heading.is-done {
      opacity: 0.68;
      text-decoration: line-through;
    }
    .md-body p { margin: 8px 0; }
    .md-body ul, .md-body ol {
      margin: 6px 0 10px;
      padding-left: 22px;
    }
    .md-body li { margin: 4px 0; }
    .md-body code {
      background: var(--surface-muted);
      border: 1px solid var(--border);
      border-radius: 4px;
      padding: 1px 5px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.88em;
      word-break: break-all;
    }
    .md-body a { color: var(--accent); word-break: break-all; }
    .code-block {
      margin: 10px 0 14px;
      border-radius: 10px;
      overflow: hidden;
      border: 1px solid var(--border);
      background: var(--code-bg);
    }
    .code-block-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 12px;
      background: rgba(255, 255, 255, 0.08);
      color: #cbd5e1;
      font-size: 0.78rem;
    }
    .code-block-head .btn {
      background: #1e293b;
      color: #f8fafc;
      border-color: #475569;
    }
    .code-block-head .btn:hover { background: #334155; }
    .code-block pre {
      margin: 0;
      padding: 12px 14px;
      overflow-x: auto;
      color: var(--code-fg);
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.84rem;
      line-height: 1.55;
    }
    .code-block pre code {
      background: none;
      border: none;
      padding: 0;
      color: inherit;
      font-size: inherit;
      word-break: normal;
    }
    .code-sample {
      color: #94a3b8;
      user-select: none;
    }
    .table-wrap {
      overflow-x: auto;
      margin: 10px 0 14px;
    }
    .md-body table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.88rem;
    }
    .md-body th, .md-body td {
      border: 1px solid var(--border);
      padding: 8px 10px;
      text-align: left;
      vertical-align: top;
    }
    .md-body th {
      background: var(--surface-muted);
      font-weight: 700;
    }
    .callout {
      margin: 10px 0 14px;
      padding: 12px 14px;
      border-radius: 8px;
      font-size: 0.9rem;
      border: 1px solid var(--border);
    }
    .callout-info { background: var(--primary-light); border-color: var(--accent); }
    .callout-warn { background: var(--warn-bg); color: var(--warn-text); border-color: var(--warn-border); }
    .callout-danger { background: var(--danger-bg); color: var(--danger-text); border-color: var(--danger-border); }
    details.ref-details summary {
      cursor: pointer;
      font-weight: 700;
      color: var(--primary);
      font-size: 1rem;
    }
    details.ref-details[open] summary {
      margin-bottom: 12px;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--border);
    }
    footer {
      text-align: center;
      color: var(--text-muted);
      font-size: 0.82rem;
      margin-top: 24px;
    }
    @media print {
      .toolbar, .copy-code-btn, .var-copy-btn, .var-toggle-btn, .cleanup-row button { display: none !important; }
      .runbook-section.is-dimmed { opacity: 1 !important; }
      .card { box-shadow: none; page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <main class="container">
    <header class="hero">
      <div class="hero-top">
        <span class="brand">kito2718 Lab / ローカル生成 (外部通信ゼロ)</span>
        <span class="brand">生成: ${escapeHtml(generatedDisplay)}</span>
      </div>
      <h1>案件専用 作業手順書: ${escapeHtml(orderId)}</h1>
      <div class="hero-meta">
        <span>注文番号 / 識別ID: <strong>${escapeHtml(orderId)}</strong></span>
        <span>ブラウザ送信日時(UTC): ${escapeHtml(submittedAt)}</span>
        <span>元テンプレート: SERVICE_OPERATIONS_RUNBOOK.md</span>
      </div>
    </header>

    <section class="security-banner" aria-label="一時ファイルの削除案内">
      <div><strong>取り扱い注意 (平文の秘密情報を含みます / 画面共有・スクショ NG):</strong> このファイルは Git リポジトリ外の <code>%TEMP%</code> に保存されています。納品・Bitwarden 整理が終わったら必ず削除してください。</div>
      ${cleanupCmd ? `<div class="cleanup-row"><code id="cleanupCmdText">${escapeHtml(cleanupCmd)}</code><button type="button" class="btn btn-sm" id="copyCleanupBtn">削除コマンドをコピー</button></div>` : ""}
    </section>

    <section class="toolbar" aria-label="操作バー">
      <div class="progress-wrap">
        <div class="progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <div class="progress-fill" id="progressFill"></div>
        </div>
        <span class="progress-text" id="progressText">進捗: 0 / 0 完了</span>
      </div>
      <div class="plan-pills" role="group" aria-label="対象プラン切替">
        <button type="button" class="pill is-active" data-plan="basic">Basicプラン</button>
        <button type="button" class="pill" data-plan="plus500">+500円プラン</button>
        <button type="button" class="pill" data-plan="domain">+独自ドメインプラン</button>
      </div>
      <div class="toolbar-actions">
        <button type="button" class="btn btn-sm" id="themeBtn">表示: 自動</button>
        <button type="button" class="btn btn-sm" id="resetChecksBtn">チェックリセット</button>
        <button type="button" class="btn btn-sm btn-primary" id="printBtn">印刷</button>
      </div>
    </section>

    <section class="card" id="varDashboard">
      <div class="section-head">
        <h2>案件変数ダッシュボード (入力すると本文・コマンドがリアルタイム置換されます)</h2>
        <span class="section-plan-tag">## 定義 から自動生成</span>
      </div>
      <div class="plan-notice" id="planNotice"></div>
      <div class="var-group-title">メール自動復号 / 自動生成</div>
      <div class="var-grid">${autoCardsHtml}</div>
      <div class="var-group-title">作業中に入力 (リアルタイム反映 / sessionStorage にのみ一時保持)</div>
      <div class="var-grid">${manualCardsHtml}</div>
    </section>

    ${primarySectionsHtml}
    ${refSectionsHtml}

    <footer>
      <p>Generated locally by tools/generate_case_runbook.mjs — offline mode (no external network requests).</p>
    </footer>
  </main>

  <script>
    (function () {
      var INIT = ${safeInitJson};
      var values = Object.assign({}, INIT.initialValues);
      var widgetManuallyEdited = false;

      // Restore edits within the same browser tab session only
      try {
        var saved = sessionStorage.getItem(INIT.sessionKey);
        if (saved) {
          var parsed = JSON.parse(saved);
          if (parsed && parsed.values) {
            Object.keys(parsed.values).forEach(function (k) {
              if (typeof parsed.values[k] === "string" && parsed.values[k].length > 0) {
                values[k] = parsed.values[k];
              }
            });
          }
          if (parsed && parsed.widgetManuallyEdited) widgetManuallyEdited = true;
        }
      } catch (err) {}

      function saveSession() {
        try {
          sessionStorage.setItem(INIT.sessionKey, JSON.stringify({
            values: values,
            widgetManuallyEdited: widgetManuallyEdited
          }));
        } catch (err) {}
      }

      function updateTokens(varName) {
        var val = String(values[varName] || "");
        var nodes = document.querySelectorAll('.var-token[data-var="' + varName + '"]');
        nodes.forEach(function (el) {
          var ph = el.getAttribute("data-placeholder") || "";
          if (val.length > 0) {
            el.textContent = val;
            el.classList.add("is-filled");
            el.classList.remove("is-empty");
          } else {
            el.textContent = ph;
            el.classList.remove("is-filled");
            el.classList.add("is-empty");
          }
        });
        var card = document.querySelector('.var-item[data-var-card="' + varName + '"]');
        if (card) {
          if (val.length > 0) card.classList.add("is-filled");
          else card.classList.remove("is-filled");
        }
      }

      INIT.varNames.forEach(function (name) {
        var input = document.querySelector('[data-var-input="' + name + '"]');
        if (!input) return;
        input.value = values[name] || "";
        updateTokens(name);

        input.addEventListener("input", function () {
          values[name] = input.value.trim();
          if (name === "TURNSTILE_WIDGET_NAME") {
            widgetManuallyEdited = input.value.trim().length > 0;
          }
          if (name === "PROJECT_NAME" && !widgetManuallyEdited) {
            var suggested = values.PROJECT_NAME ? values.PROJECT_NAME + "-turnstile" : "";
            values.TURNSTILE_WIDGET_NAME = suggested;
            var wInput = document.querySelector('[data-var-input="TURNSTILE_WIDGET_NAME"]');
            if (wInput) wInput.value = suggested;
            updateTokens("TURNSTILE_WIDGET_NAME");
          }
          updateTokens(name);
          saveSession();
        });
      });

      function copyText(text, btn) {
        var original = btn ? btn.textContent : "";
        function flash() {
          if (!btn) return;
          btn.textContent = "コピー済";
          setTimeout(function () { btn.textContent = original; }, 1600);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(flash).catch(function () {});
        } else {
          var ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          try {
            document.execCommand("copy");
            flash();
          } catch (err) {}
          document.body.removeChild(ta);
        }
      }

      document.querySelectorAll(".var-toggle-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var el = document.getElementById(btn.getAttribute("data-target"));
          if (!el) return;
          var isPwd = el.type === "password";
          el.type = isPwd ? "text" : "password";
          btn.textContent = isPwd ? "隠す" : "表示";
        });
      });

      document.querySelectorAll(".var-copy-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var el = document.getElementById(btn.getAttribute("data-target"));
          if (!el) return;
          copyText(el.value || "", btn);
        });
      });

      document.querySelectorAll(".copy-code-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var block = btn.closest(".code-block");
          var codeEl = block ? block.querySelector("pre code") : null;
          if (!codeEl) return;
          var rawLines = (codeEl.textContent || "").split(/\r?\n/);
          // Strip sample output lines starting with "> " so only executable commands are copied
          var cmdLines = rawLines.filter(function (ln) {
            return !ln.trimStart().startsWith("> ");
          });
          copyText(cmdLines.join("\n").trim(), btn);
        });
      });

      var copyCleanupBtn = document.getElementById("copyCleanupBtn");
      var cleanupCmdText = document.getElementById("cleanupCmdText");
      if (copyCleanupBtn && cleanupCmdText) {
        copyCleanupBtn.addEventListener("click", function () {
          copyText(cleanupCmdText.textContent || "", copyCleanupBtn);
        });
      }

      // Plan switcher
      var pills = Array.prototype.slice.call(document.querySelectorAll(".pill[data-plan]"));
      var planNotice = document.getElementById("planNotice");
      var PLAN_MESSAGES = {
        basic: "",
        plus500: "+500円プラン選択中: Basic手順の 3-1 と 3-5 を実施し、3-2〜3-4 の代わりに下の「+500円プランの手順 (手順 A〜C)」を実施します(RESEND_API_KEY の登録は不要です)。",
        domain: "+独自ドメインプラン選択中: Basic手順に加え、Resend の Domains で DNS 認証を完了し、環境変数 FROM_EMAIL (noreply@独自ドメイン) を追加します。"
      };
      function applyPlan(plan) {
        pills.forEach(function (p) {
          p.classList.toggle("is-active", p.getAttribute("data-plan") === plan);
        });
        document.querySelectorAll(".runbook-section").forEach(function (sec) {
          var key = sec.getAttribute("data-plan-section");
          if (plan === "plus500") {
            sec.classList.toggle("is-dimmed", key === "basic");
          } else {
            sec.classList.toggle("is-dimmed", key === "plus500");
          }
        });
        if (planNotice) {
          var msg = PLAN_MESSAGES[plan] || "";
          planNotice.textContent = msg;
          planNotice.classList.toggle("is-visible", msg.length > 0);
        }
      }
      pills.forEach(function (p) {
        p.addEventListener("click", function () { applyPlan(p.getAttribute("data-plan")); });
      });
      applyPlan("basic");

      // Checkboxes & progress bar (sessionStorage only)
      var CHECK_KEY = INIT.sessionKey + "_checks";
      var checkboxes = Array.prototype.slice.call(document.querySelectorAll(".step-check"));
      var progressFill = document.getElementById("progressFill");
      var progressText = document.getElementById("progressText");

      function renderProgress() {
        var total = checkboxes.length;
        var done = 0;
        var state = {};
        checkboxes.forEach(function (cb) {
          var id = cb.getAttribute("data-check-id");
          state[id] = cb.checked;
          if (cb.checked) done += 1;
          var h = cb.closest(".checkable-heading");
          if (h) h.classList.toggle("is-done", cb.checked);
        });
        var pct = total > 0 ? Math.round((done / total) * 100) : 0;
        if (progressFill) progressFill.style.width = pct + "%";
        if (progressText) progressText.textContent = "進捗: " + done + " / " + total + " 完了";
        try { sessionStorage.setItem(CHECK_KEY, JSON.stringify(state)); } catch (err) {}
      }

      try {
        var savedChecks = JSON.parse(sessionStorage.getItem(CHECK_KEY) || "{}");
        checkboxes.forEach(function (cb) {
          if (savedChecks[cb.getAttribute("data-check-id")]) cb.checked = true;
        });
      } catch (err) {}
      checkboxes.forEach(function (cb) { cb.addEventListener("change", renderProgress); });
      renderProgress();

      var resetChecksBtn = document.getElementById("resetChecksBtn");
      if (resetChecksBtn) {
        resetChecksBtn.addEventListener("click", function () {
          checkboxes.forEach(function (cb) { cb.checked = false; });
          renderProgress();
        });
      }

      // Theme toggle
      var themeBtn = document.getElementById("themeBtn");
      var modes = ["auto", "light", "dark"];
      var labels = { auto: "表示: 自動", light: "表示: ライト", dark: "表示: ダーク" };
      var curTheme = "auto";
      if (themeBtn) {
        themeBtn.addEventListener("click", function () {
          curTheme = modes[(modes.indexOf(curTheme) + 1) % modes.length];
          if (curTheme === "auto") document.documentElement.removeAttribute("data-theme");
          else document.documentElement.setAttribute("data-theme", curTheme);
          themeBtn.textContent = labels[curTheme];
        });
      }

      var printBtn = document.getElementById("printBtn");
      if (printBtn) {
        printBtn.addEventListener("click", function () { window.print(); });
      }
    })();
  </script>
</body>
</html>`;
}

/**
 * Decrypts raw email/block text locally and writes the interactive case runbook HTML.
 */
export function generateCaseRunbookFromText({
  rawText,
  privateKeyPem,
  runbookPath = DEFAULT_RUNBOOK_PATH,
  outputDir = DEFAULT_OUTPUT_DIR,
  generatedAt = new Date(),
  decryptedDataOverride = null,
}) {
  const decryptedData = decryptedDataOverride || decryptEncryptedBlock(rawText, privateKeyPem);
  const markdownText = fs.readFileSync(runbookPath, "utf8");
  const { ymd } = formatJstParts(generatedAt);
  const safeOrder = sanitizeFileSegment(decryptedData?.buyerId || "case", "case");

  fs.mkdirSync(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, `runbook_${ymd}_${safeOrder}.html`);
  const html = buildCaseRunbookHtml({ markdownText, decryptedData, outputPath, generatedAt });
  fs.writeFileSync(outputPath, html, "utf8");

  return { outputPath, decryptedData, html };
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

function parseCliArgs(argv) {
  const out = { fileArg: "", demo: false, noOpen: false, outDir: DEFAULT_OUTPUT_DIR };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--demo") out.demo = true;
    else if (arg === "--no-open") out.noOpen = true;
    else if (arg === "--out-dir" && i + 1 < argv.length) {
      out.outDir = path.resolve(argv[i + 1]);
      i += 1;
    } else if (!arg.startsWith("--") && !out.fileArg) {
      out.fileArg = arg;
    }
  }
  return out;
}

function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  let result;

  if (opts.demo) {
    const demoData = {
      v: 1,
      buyerId: "HG-20261219-001",
      notifyEmail: "demo.client@example.com",
      resendApiKey: "re_demo_dummy_key_0123456789",
      submittedAt: new Date().toISOString(),
    };
    result = generateCaseRunbookFromText({
      rawText: "",
      privateKeyPem: "",
      runbookPath: DEFAULT_RUNBOOK_PATH,
      outputDir: opts.outDir,
      decryptedDataOverride: demoData,
    });
  } else {
    const privPath = process.env.KITO2718_PRIVATE_KEY_PATH
      ? path.resolve(process.env.KITO2718_PRIVATE_KEY_PATH)
      : DEFAULT_PRIVATE_KEY_PATH;

    if (!fs.existsSync(privPath)) {
      console.error(`秘密鍵が見つかりません: ${privPath}`);
      console.error("secrets/notify_key_private.pem を配置するか、環境変数 KITO2718_PRIVATE_KEY_PATH を指定してください。");
      process.exit(1);
    }

    const rawText = readInputText(opts.fileArg);
    const privateKeyPem = fs.readFileSync(privPath, "utf8");
    result = generateCaseRunbookFromText({
      rawText,
      privateKeyPem,
      runbookPath: DEFAULT_RUNBOOK_PATH,
      outputDir: opts.outDir,
    });
  }

  console.log("=== 案件専用 作業手順書 生成完了 ===");
  console.log(`注文番号 / 識別ID : ${result.decryptedData.buyerId || "(未指定)"}`);
  console.log(`出力ファイル      : ${result.outputPath}`);
  console.log("※納品完了後は上記ファイルを削除してください。");
  console.log("====================================");

  if (!opts.noOpen) {
    openInDefaultBrowser(result.outputPath);
    console.log("ブラウザで手順書を開きました。");
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isDirectRun) {
  try {
    main();
  } catch (err) {
    console.error("手順書生成エラー:", err && err.message ? err.message : err);
    console.error("ヒント: 通知メールを開いて Ctrl+A → Ctrl+C で全文コピーしてから実行してください。");
    console.error("(見た目だけ確認する場合: generate_case_runbook.bat --demo)");
    process.exit(1);
  }
}
