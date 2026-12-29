/* PJ-007 Palette Previewer (Zero-build, Zero-external-CDN, 100% browser-local) */
(function () {
  "use strict";

  const GROUP_LABELS = {
    "business-blue": "ビジネス・ブルー系 (P001–P010)",
    "natural-green": "ナチュラル・グリーン系 (P011–P020)",
    "minimal-mono": "ミニマル・モノトーン系 (P021–P030)",
    "warm-earth": "ウォーム・アース系 (P031–P040)",
    "elegant-luxe": "エレガント・ラグジュアリー系 (P041–P050)",
    "pop-vivid": "ポップ・ビビッド系 (P051–P060)",
    "cute-pastel": "キュート・パステル系 (P061–P070)",
    "wa-modern": "和モダン系 (P071–P080)",
    "retro-vintage": "レトロ・ヴィンテージ系 (P081–P090)",
    "creative-bold": "クリエイティブ・ボールド系 (P091–P100)"
  };

  const MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".htm": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
    ".woff": "font/woff",
    ".ttf": "font/ttf",
    ".otf": "font/otf",
    ".xml": "application/xml",
    ".txt": "text/plain; charset=utf-8"
  };

  const data = window.PJ007_PREVIEWER_DATA || { tastes: [], palettes: [], layouts: [], tastesCss: "", layoutsCss: "" };
  const TASTES = Array.isArray(data.tastes) ? data.tastes : [];
  const PALETTES = Array.isArray(data.palettes) ? data.palettes : [];
  const LAYOUTS = Array.isArray(data.layouts) ? data.layouts : [];
  const TASTES_CSS = typeof data.tastesCss === "string" ? data.tastesCss : "";
  const LAYOUTS_CSS = typeof data.layoutsCss === "string" ? data.layoutsCss : "";

  const state = {
    files: new Map(),           // normalized relative path (from detected root) -> Uint8Array
    htmlPages: [],              // sorted list of HTML paths
    currentPage: "",
    activePaletteId: null,      // null = original palette
    activeTasteSlug: "",        // "" = keep original taste
    activeLayoutSlug: "",       // "" = keep original layout
    forceMode: false,
    viewportWidth: "100%",
    blobUrls: [],               // URLs to revoke on reload
    assetBlobMap: new Map(),    // normalized path -> blob URL
    textCache: new Map(),       // normalized path -> decoded UTF-8 string
    sourceLabel: "",
    renderSeq: 0
  };

  const els = {
    dropZone: document.getElementById("drop-zone"),
    zipInput: document.getElementById("zip-input"),
    loadDemoBtn: document.getElementById("load-demo-btn"),
    emptyDemoBtn: document.getElementById("empty-demo-btn"),
    loadedFileInfo: document.getElementById("loaded-file-info"),
    pageSelect: document.getElementById("page-select"),
    groupFilter: document.getElementById("group-filter"),
    paletteSearch: document.getElementById("palette-search"),
    paletteCount: document.getElementById("palette-count"),
    paletteList: document.getElementById("palette-list"),
    resetPaletteBtn: document.getElementById("reset-palette-btn"),
    tasteSelect: document.getElementById("taste-select"),
    layoutSelect: document.getElementById("layout-select"),
    selectionOutput: document.getElementById("selection-output"),
    copyBtn: document.getElementById("copy-btn"),
    copyFeedback: document.getElementById("copy-feedback"),
    viewportBtns: Array.from(document.querySelectorAll(".vp-btn")),
    activeSwatches: document.getElementById("active-swatches"),
    activePaletteLabel: document.getElementById("active-palette-label"),
    forceModeToggle: document.getElementById("force-mode-toggle"),
    statusBanner: document.getElementById("status-banner"),
    emptyState: document.getElementById("empty-state"),
    iframeShell: document.getElementById("iframe-shell"),
    previewFrame: document.getElementById("preview-frame")
  };

  // --- Utilities ---

  function showBanner(message, isInfo) {
    if (!message) {
      els.statusBanner.textContent = "";
      els.statusBanner.classList.add("is-hidden");
      els.statusBanner.classList.remove("is-info");
      return;
    }
    els.statusBanner.textContent = message;
    els.statusBanner.classList.remove("is-hidden");
    els.statusBanner.classList.toggle("is-info", Boolean(isInfo));
  }

  function getExt(path) {
    const idx = path.lastIndexOf(".");
    return idx >= 0 ? path.slice(idx).toLowerCase() : "";
  }

  function getMimeType(path) {
    return MIME_TYPES[getExt(path)] || "application/octet-stream";
  }

  function isExternalOrSpecialUrl(raw) {
    const val = (raw || "").trim();
    if (!val) return true;
    return /^(?:https?:|data:|blob:|mailto:|tel:|javascript:|#|\/\/)/i.test(val);
  }

  function normalizeZipPath(raw) {
    let p = (raw || "").replace(/\\/g, "/").replace(/^\.\/+/, "").replace(/^\/+/, "");
    const parts = [];
    for (const seg of p.split("/")) {
      if (!seg || seg === ".") continue;
      if (seg === "..") {
        parts.pop();
      } else {
        parts.push(seg);
      }
    }
    return parts.join("/");
  }

  function resolveRelativePath(baseFilePath, rawUrl) {
    const trimmed = (rawUrl || "").trim();
    const clean = trimmed.split("#")[0].split("?")[0];
    if (!clean) return "";
    if (clean.startsWith("/")) {
      return normalizeZipPath(clean.slice(1));
    }
    const baseDir = baseFilePath.includes("/")
      ? baseFilePath.slice(0, baseFilePath.lastIndexOf("/") + 1)
      : "";
    return normalizeZipPath(baseDir + clean);
  }

  function decodeBytes(bytes, encoding) {
    try {
      return new TextDecoder(encoding).decode(bytes);
    } catch (_err) {
      return new TextDecoder("utf-8").decode(bytes);
    }
  }

  function revokeAllBlobUrls() {
    for (const url of state.blobUrls) {
      URL.revokeObjectURL(url);
    }
    state.blobUrls = [];
    state.assetBlobMap.clear();
    state.textCache.clear();
  }

  function registerBlobUrl(bytes, mimeType) {
    const blob = new Blob([bytes], { type: mimeType });
    const url = URL.createObjectURL(blob);
    state.blobUrls.push(url);
    return url;
  }

  // --- Pure-JS ZIP Parser (Stored=0, Deflate=8 via DecompressionStream) ---

  async function inflateRawBytes(compressed) {
    if (typeof DecompressionStream !== "function") {
      throw new Error("お使いのブラウザは ZIP 解凍 (DecompressionStream) に対応していません。最新版の Chrome / Edge / Safari / Firefox をご利用ください。");
    }
    const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    const buf = await new Response(stream).arrayBuffer();
    return new Uint8Array(buf);
  }

  function findEocdOffset(view, byteLength) {
    const minOffset = Math.max(0, byteLength - 65557);
    for (let i = byteLength - 22; i >= minOffset; i -= 1) {
      if (view.getUint32(i, true) === 0x06054b50) {
        return i;
      }
    }
    return -1;
  }

  async function unzipArrayBuffer(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    if (bytes.byteLength < 22) {
      throw new Error("ZIPファイルが破損しているか、空のファイルです。");
    }

    const eocdOffset = findEocdOffset(view, bytes.byteLength);
    if (eocdOffset < 0) {
      throw new Error("有効なZIPファイルではありません (EOCDヘッダーが見つかりませんでした)。");
    }

    const totalEntries = view.getUint16(eocdOffset + 10, true);
    const cdSize = view.getUint32(eocdOffset + 12, true);
    const cdOffset = view.getUint32(eocdOffset + 16, true);

    if (totalEntries === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
      throw new Error("ZIP64形式のファイルには対応していません。通常のZIP形式で再圧縮してお試しください。");
    }
    if (cdOffset + cdSize > bytes.byteLength) {
      throw new Error("ZIPファイルのディレクトリ情報が破損しています。");
    }

    const rawEntries = new Map();
    let ptr = cdOffset;

    for (let i = 0; i < totalEntries; i += 1) {
      if (ptr + 46 > bytes.byteLength || view.getUint32(ptr, true) !== 0x02014b50) {
        throw new Error("ZIPファイルの管理ヘッダーを読み取れませんでした (ファイル破損の可能性があります)。");
      }

      const gpFlag = view.getUint16(ptr + 8, true);
      const method = view.getUint16(ptr + 10, true);
      const compSize = view.getUint32(ptr + 20, true);
      const fileNameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localOffset = view.getUint32(ptr + 42, true);

      const nameStart = ptr + 46;
      const nameEnd = nameStart + fileNameLen;
      if (nameEnd > bytes.byteLength) {
        throw new Error("ZIP内のファイル名情報が破損しています。");
      }

      const nameBytes = bytes.subarray(nameStart, nameEnd);
      const isUtf8 = (gpFlag & 0x0800) !== 0;
      const rawName = decodeBytes(nameBytes, isUtf8 ? "utf-8" : "shift_jis");
      const normName = rawName.replace(/\\/g, "/");

      ptr = nameEnd + extraLen + commentLen;

      if (!normName || normName.endsWith("/")) {
        continue;
      }
      if (normName.startsWith("__MACOSX/") || normName.includes("/__MACOSX/") || normName.endsWith(".DS_Store")) {
        continue;
      }
      if ((gpFlag & 0x0001) !== 0) {
        throw new Error("パスワード付きZIPファイルは読み込めません。パスワードを解除してお試しください。");
      }
      if (localOffset + 30 > bytes.byteLength || view.getUint32(localOffset, true) !== 0x04034b50) {
        throw new Error("ZIP内のローカルファイルヘッダーが破損しています。");
      }

      const lfNameLen = view.getUint16(localOffset + 26, true);
      const lfExtraLen = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lfNameLen + lfExtraLen;
      const dataEnd = dataStart + compSize;

      if (dataEnd > bytes.byteLength) {
        throw new Error(`ZIP内のファイル「${normName}」のデータ範囲が破損しています。`);
      }

      const slice = bytes.subarray(dataStart, dataEnd);
      let output;
      if (method === 0) {
        output = slice.slice();
      } else if (method === 8) {
        output = await inflateRawBytes(slice);
      } else {
        throw new Error(`未対応のZIP圧縮方式 (method=${method}) です: ${normName}`);
      }

      const cleanPath = normalizeZipPath(normName);
      if (cleanPath) {
        rawEntries.set(cleanPath, output);
      }
    }

    return rawEntries;
  }

  function detectSiteRoot(rawEntries) {
    const paths = Array.from(rawEntries.keys());
    const htmlPaths = paths.filter((p) => /\.html?$/i.test(p));
    if (htmlPaths.length === 0) {
      return null;
    }

    const indexFiles = htmlPaths.filter((p) => /(?:^|\/)index\.html?$/i.test(p));
    if (indexFiles.length > 0) {
      indexFiles.sort((a, b) => {
        const depthA = a.split("/").length;
        const depthB = b.split("/").length;
        if (depthA !== depthB) return depthA - depthB;
        return a.localeCompare(b);
      });
      const topIndex = indexFiles[0];
      return topIndex.includes("/") ? topIndex.slice(0, topIndex.lastIndexOf("/") + 1) : "";
    }

    htmlPaths.sort((a, b) => a.split("/").length - b.split("/").length || a.localeCompare(b));
    const first = htmlPaths[0];
    return first.includes("/") ? first.slice(0, first.lastIndexOf("/") + 1) : "";
  }

  function buildScopedFileMap(rawEntries, rootPrefix) {
    const scoped = new Map();
    for (const [path, bytes] of rawEntries.entries()) {
      if (rootPrefix && path.startsWith(rootPrefix)) {
        scoped.set(path.slice(rootPrefix.length), bytes);
      } else if (!rootPrefix) {
        scoped.set(path, bytes);
      }
    }
    return scoped;
  }

  // --- CSS & HTML Rewriting ---

  function getTextContent(path) {
    if (state.textCache.has(path)) {
      return state.textCache.get(path);
    }
    const bytes = state.files.get(path);
    if (!bytes) return "";
    const text = decodeBytes(bytes, "utf-8");
    state.textCache.set(path, text);
    return text;
  }

  function rewriteCssUrls(cssText, cssFilePath) {
    return cssText.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (match, quote, rawUrl) => {
      if (isExternalOrSpecialUrl(rawUrl)) return match;
      const targetPath = resolveRelativePath(cssFilePath, rawUrl);
      const blobUrl = ensureAssetBlobUrl(targetPath);
      if (!blobUrl) return match;
      const q = quote || "";
      return `url(${q}${blobUrl}${q})`;
    });
  }

  function ensureAssetBlobUrl(path) {
    if (!path || !state.files.has(path)) return null;
    if (state.assetBlobMap.has(path)) return state.assetBlobMap.get(path);

    const ext = getExt(path);
    let url;
    if (ext === ".css") {
      // Reserve placeholder first to avoid any circular recursion
      const rawCss = getTextContent(path);
      const rewrittenCss = rewriteCssUrls(rawCss, path);
      url = registerBlobUrl(new TextEncoder().encode(rewrittenCss), "text/css; charset=utf-8");
    } else {
      url = registerBlobUrl(state.files.get(path), getMimeType(path));
    }
    state.assetBlobMap.set(path, url);
    return url;
  }

  function rewriteSrcset(srcsetValue, baseFilePath) {
    return srcsetValue
      .split(",")
      .map((part) => {
        const trimmed = part.trim();
        if (!trimmed) return trimmed;
        const pieces = trimmed.split(/\s+/);
        const urlPart = pieces[0];
        if (isExternalOrSpecialUrl(urlPart)) return trimmed;
        const resolved = resolveRelativePath(baseFilePath, urlPart);
        const blobUrl = ensureAssetBlobUrl(resolved);
        if (!blobUrl) return trimmed;
        pieces[0] = blobUrl;
        return pieces.join(" ");
      })
      .join(", ");
  }

  function getActivePalette() {
    if (!state.activePaletteId) return null;
    return PALETTES.find((p) => p.id === state.activePaletteId) || null;
  }

  function getActiveTaste() {
    if (!state.activeTasteSlug) return null;
    return TASTES.find((t) => t.slug === state.activeTasteSlug) || null;
  }

  function getActiveLayout() {
    if (!state.activeLayoutSlug) return null;
    return LAYOUTS.find((l) => l.slug === state.activeLayoutSlug) || null;
  }

  function buildPaletteOverrideCss(palette) {
    if (!palette) return "";
    return [
      `/* Active Preview Palette: ${palette.id} ${palette.name_ja} (${palette.name_en}) */`,
      ":root {",
      `  --bg: ${palette.bg} !important;`,
      `  --bg-muted: ${palette.bg_muted} !important;`,
      `  --surface: ${palette.surface} !important;`,
      `  --text: ${palette.text} !important;`,
      `  --text-muted: ${palette.text_muted} !important;`,
      `  --primary: ${palette.primary} !important;`,
      `  --primary-hover: ${palette.primary_hover} !important;`,
      `  --on-primary: ${palette.on_primary} !important;`,
      `  --accent: ${palette.accent} !important;`,
      `  --border: ${palette.border} !important;`,
      "}"
    ].join("\n");
  }

  function buildForceModeCss(palette) {
    if (!state.forceMode || !palette) return "";
    return [
      "/* Generic HTML forced palette preview */",
      `html, body { background-color: ${palette.bg} !important; color: ${palette.text} !important; }`,
      `header, nav, footer { border-color: ${palette.border} !important; }`,
      `section:nth-of-type(even) { background-color: ${palette.bg_muted} !important; }`,
      `h1, h2, h3, h4 { color: ${palette.text} !important; }`,
      `p, li, dd, td { color: ${palette.text} !important; }`,
      `a { color: ${palette.primary} !important; }`,
      `button, input[type="submit"], .btn, .cta, [class*="btn"], [class*="cta"] { background-color: ${palette.primary} !important; color: ${palette.on_primary} !important; border-color: ${palette.primary} !important; }`,
      `[class*="btn"]:hover, [class*="cta"]:hover { background-color: ${palette.primary_hover} !important; }`,
      `[class*="card"], [class*="box"], article { background-color: ${palette.surface} !important; border-color: ${palette.border} !important; }`,
      `hr, table, th, td { border-color: ${palette.border} !important; }`
    ].join("\n");
  }

  function buildPreviewHelperCss() {
    return ".reveal { opacity: 1 !important; transform: none !important; transition: none !important; }";
  }

  function buildInjectedDocument(htmlFilePath) {
    const rawHtml = getTextContent(htmlFilePath);
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawHtml, "text/html");

    // 1. Rewrite stylesheet and icon links
    for (const link of doc.querySelectorAll("link[href]")) {
      const href = link.getAttribute("href");
      if (isExternalOrSpecialUrl(href)) continue;
      const rel = (link.getAttribute("rel") || "").toLowerCase();
      if (rel.includes("stylesheet") || rel.includes("icon") || rel.includes("apple-touch-icon")) {
        const resolved = resolveRelativePath(htmlFilePath, href);
        const blobUrl = ensureAssetBlobUrl(resolved);
        if (blobUrl) {
          link.setAttribute("href", blobUrl);
        }
      }
    }

    // 2. Rewrite media src & srcset
    for (const el of doc.querySelectorAll("img[src], source[src], video[src], audio[src], video[poster]")) {
      for (const attr of ["src", "poster"]) {
        if (!el.hasAttribute(attr)) continue;
        const val = el.getAttribute(attr);
        if (isExternalOrSpecialUrl(val)) continue;
        const resolved = resolveRelativePath(htmlFilePath, val);
        const blobUrl = ensureAssetBlobUrl(resolved);
        if (blobUrl) {
          el.setAttribute(attr, blobUrl);
        }
      }
    }

    for (const el of doc.querySelectorAll("img[srcset], source[srcset]")) {
      el.setAttribute("srcset", rewriteSrcset(el.getAttribute("srcset"), htmlFilePath));
    }

    // 3. Rewrite script src (leave JSON-LD & inline scripts intact)
    for (const script of doc.querySelectorAll("script[src]")) {
      const src = script.getAttribute("src");
      if (isExternalOrSpecialUrl(src)) continue;
      const resolved = resolveRelativePath(htmlFilePath, src);
      const blobUrl = ensureAssetBlobUrl(resolved);
      if (blobUrl) {
        script.setAttribute("src", blobUrl);
      }
    }

    // 4. Rewrite inline style url(...) and <style> blocks
    for (const el of doc.querySelectorAll("[style]")) {
      const st = el.getAttribute("style");
      if (st && st.includes("url(")) {
        el.setAttribute("style", rewriteCssUrls(st, htmlFilePath));
      }
    }
    for (const styleEl of doc.querySelectorAll("style")) {
      if (styleEl.textContent && styleEl.textContent.includes("url(")) {
        styleEl.textContent = rewriteCssUrls(styleEl.textContent, htmlFilePath);
      }
    }

    // 5. Mark original taste & layout so reset can restore cleanly
    const origTaste = doc.documentElement.getAttribute("data-pj007-orig-taste") || "";
    const origLayout = doc.documentElement.getAttribute("data-layout") || "";
    doc.documentElement.setAttribute("data-pj007-orig-taste", origTaste || doc.documentElement.getAttribute("data-taste") || "");
    doc.documentElement.setAttribute("data-pj007-orig-layout", origLayout);

    const activeTaste = getActiveTaste();
    if (activeTaste) {
      doc.documentElement.setAttribute("data-taste", activeTaste.slug);
    }
    const activeLayout = getActiveLayout();
    if (activeLayout) {
      doc.documentElement.setAttribute("data-layout", activeLayout.slug);
    }

    // 6. Inject preview helper, taste CSS, layout CSS, Google Fonts (only when overriding taste), palette & force CSS
    const head = doc.head || doc.documentElement;

    const helperStyle = doc.createElement("style");
    helperStyle.id = "pj007-preview-helper";
    helperStyle.textContent = buildPreviewHelperCss();
    head.appendChild(helperStyle);

    const tasteFontsLink = doc.createElement("link");
    tasteFontsLink.id = "pj007-taste-fonts";
    tasteFontsLink.rel = "stylesheet";
    if (activeTaste && activeTaste.google_fonts_url) {
      tasteFontsLink.href = activeTaste.google_fonts_url;
      head.appendChild(tasteFontsLink);
    }

    const tasteStyle = doc.createElement("style");
    tasteStyle.id = "pj007-taste-override";
    tasteStyle.textContent = activeTaste ? TASTES_CSS : "";
    head.appendChild(tasteStyle);

    const layoutStyle = doc.createElement("style");
    layoutStyle.id = "pj007-layout-override";
    layoutStyle.textContent = activeLayout ? LAYOUTS_CSS : "";
    head.appendChild(layoutStyle);

    const palette = getActivePalette();
    const paletteStyle = doc.createElement("style");
    paletteStyle.id = "pj007-palette-override";
    paletteStyle.textContent = buildPaletteOverrideCss(palette);
    head.appendChild(paletteStyle);

    const forceStyle = doc.createElement("style");
    forceStyle.id = "pj007-force-override";
    forceStyle.textContent = buildForceModeCss(palette);
    head.appendChild(forceStyle);

    return "<!DOCTYPE html>\n" + doc.documentElement.outerHTML;
  }

  function applyOverridesLive() {
    let doc = null;
    try {
      doc = els.previewFrame.contentDocument;
    } catch (_err) {
      return false;
    }
    if (!doc || !doc.head || !doc.documentElement) return false;

    const palette = getActivePalette();
    const taste = getActiveTaste();
    const layout = getActiveLayout();

    // Update taste attribute
    const origTaste = doc.documentElement.getAttribute("data-pj007-orig-taste") || "";
    if (taste) {
      doc.documentElement.setAttribute("data-taste", taste.slug);
    } else if (origTaste) {
      doc.documentElement.setAttribute("data-taste", origTaste);
    } else {
      doc.documentElement.removeAttribute("data-taste");
    }

    // Update layout attribute
    const origLayout = doc.documentElement.getAttribute("data-pj007-orig-layout") || "";
    if (layout) {
      doc.documentElement.setAttribute("data-layout", layout.slug);
    } else if (origLayout) {
      doc.documentElement.setAttribute("data-layout", origLayout);
    } else {
      doc.documentElement.removeAttribute("data-layout");
    }

    // Update taste Google Fonts link
    let fontsLink = doc.getElementById("pj007-taste-fonts");
    if (taste && taste.google_fonts_url) {
      if (!fontsLink) {
        fontsLink = doc.createElement("link");
        fontsLink.id = "pj007-taste-fonts";
        fontsLink.rel = "stylesheet";
        doc.head.appendChild(fontsLink);
      }
      if (fontsLink.getAttribute("href") !== taste.google_fonts_url) {
        fontsLink.setAttribute("href", taste.google_fonts_url);
      }
    } else if (fontsLink) {
      fontsLink.remove();
    }

    // Update taste CSS
    let tasteStyle = doc.getElementById("pj007-taste-override");
    if (!tasteStyle) {
      tasteStyle = doc.createElement("style");
      tasteStyle.id = "pj007-taste-override";
      doc.head.appendChild(tasteStyle);
    }
    tasteStyle.textContent = taste ? TASTES_CSS : "";

    // Update layout CSS
    let layoutStyle = doc.getElementById("pj007-layout-override");
    if (!layoutStyle) {
      layoutStyle = doc.createElement("style");
      layoutStyle.id = "pj007-layout-override";
      doc.head.appendChild(layoutStyle);
    }
    layoutStyle.textContent = layout ? LAYOUTS_CSS : "";

    // Update palette override CSS (keep at end of <head> for cascade priority)
    let paletteStyle = doc.getElementById("pj007-palette-override");
    if (!paletteStyle) {
      paletteStyle = doc.createElement("style");
      paletteStyle.id = "pj007-palette-override";
    }
    paletteStyle.textContent = buildPaletteOverrideCss(palette);
    doc.head.appendChild(paletteStyle);

    // Update forced mode CSS
    let forceStyle = doc.getElementById("pj007-force-override");
    if (!forceStyle) {
      forceStyle = doc.createElement("style");
      forceStyle.id = "pj007-force-override";
    }
    forceStyle.textContent = buildForceModeCss(palette);
    doc.head.appendChild(forceStyle);

    return true;
  }

  function wireIframeInternalLinks() {
    let doc = null;
    try {
      doc = els.previewFrame.contentDocument;
    } catch (_err) {
      return;
    }
    if (!doc || !state.currentPage) return;

    doc.addEventListener("click", (event) => {
      const anchor = event.target && event.target.closest ? event.target.closest("a[href]") : null;
      if (!anchor) return;
      const href = anchor.getAttribute("href") || "";
      if (!href || href.startsWith("#") || isExternalOrSpecialUrl(href)) return;

      const resolved = resolveRelativePath(state.currentPage, href);
      const candidates = [
        resolved,
        resolved ? `${resolved.replace(/\/$/, "")}/index.html` : "index.html"
      ];
      const match = candidates.find((c) => state.htmlPages.includes(c));
      if (match) {
        event.preventDefault();
        state.currentPage = match;
        els.pageSelect.value = match;
        renderCurrentPage();
      }
    });
  }

  function renderCurrentPage() {
    if (!state.currentPage || !state.files.has(state.currentPage)) {
      els.emptyState.classList.remove("is-hidden");
      els.iframeShell.classList.add("is-hidden");
      return;
    }

    state.renderSeq += 1;
    const html = buildInjectedDocument(state.currentPage);
    els.emptyState.classList.add("is-hidden");
    els.iframeShell.classList.remove("is-hidden");
    applyViewportWidth();
    els.previewFrame.srcdoc = html;
  }

  function applyViewportWidth() {
    els.iframeShell.style.width = state.viewportWidth;
  }

  // --- ZIP Loading ---

  async function loadZipBuffer(arrayBuffer, label) {
    showBanner("ZIPを読み込んでいます...", true);
    try {
      const rawEntries = await unzipArrayBuffer(arrayBuffer);
      const rootPrefix = detectSiteRoot(rawEntries);
      if (rootPrefix === null) {
        throw new Error("ZIP内にHTMLファイルが見つかりませんでした。HTML一式を含むZIPをご選択ください。");
      }

      const scopedFiles = buildScopedFileMap(rawEntries, rootPrefix);
      const htmlPages = Array.from(scopedFiles.keys())
        .filter((p) => /\.html?$/i.test(p))
        .sort((a, b) => {
          if (a === "index.html") return -1;
          if (b === "index.html") return 1;
          if (a === "en/index.html") return -1;
          if (b === "en/index.html") return 1;
          return a.localeCompare(b);
        });

      if (htmlPages.length === 0) {
        throw new Error("ルートディレクトリ内にHTMLファイルが見つかりませんでした。");
      }

      revokeAllBlobUrls();
      state.files = scopedFiles;
      state.htmlPages = htmlPages;
      state.currentPage = htmlPages.includes("index.html") ? "index.html" : htmlPages[0];
      state.sourceLabel = label;

      els.loadedFileInfo.textContent = `読込済: ${label} (${htmlPages.length}ページ / 全${scopedFiles.size}ファイル)`;
      populatePageSelect();
      showBanner("");
      renderCurrentPage();
    } catch (err) {
      showBanner(err instanceof Error ? err.message : "ZIPファイルの読み込みに失敗しました。", false);
    }
  }

  async function loadDemoZip() {
    try {
      showBanner("デモLPを読み込んでいます...", true);
      const res = await fetch("./demo_sample.zip", { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`デモLP (demo_sample.zip) の取得に失敗しました (HTTP ${res.status})。`);
      }
      const buf = await res.arrayBuffer();
      await loadZipBuffer(buf, "demo_sample.zip (茶寮 季の葉)");
    } catch (err) {
      showBanner(
        err instanceof Error
          ? `${err.message} ローカルファイル (file://) から開いている場合は、HTTPサーバー経由で開くかZIPファイルを直接ドロップしてください。`
          : "デモLPの読み込みに失敗しました。",
        false
      );
    }
  }

  // --- UI Rendering ---

  function populatePageSelect() {
    els.pageSelect.innerHTML = "";
    for (const page of state.htmlPages) {
      const opt = document.createElement("option");
      opt.value = page;
      opt.textContent = page;
      els.pageSelect.appendChild(opt);
    }
    els.pageSelect.value = state.currentPage;
    els.pageSelect.disabled = state.htmlPages.length === 0;
  }

  function populateGroupFilter() {
    const groups = Array.from(new Set(PALETTES.map((p) => p.group)));
    for (const g of groups) {
      const opt = document.createElement("option");
      opt.value = g;
      opt.textContent = GROUP_LABELS[g] || g;
      els.groupFilter.appendChild(opt);
    }
  }

  function populateTasteSelect() {
    for (const t of TASTES) {
      const opt = document.createElement("option");
      opt.value = t.slug;
      opt.textContent = `${t.id} ${t.name_ja} (${t.name_en})`;
      els.tasteSelect.appendChild(opt);
    }
  }

  function populateLayoutSelect() {
    if (!els.layoutSelect) return;
    for (const l of LAYOUTS) {
      const opt = document.createElement("option");
      opt.value = l.slug;
      opt.textContent = `${l.id} ${l.name_ja} (${l.name_en})`;
      els.layoutSelect.appendChild(opt);
    }
  }

  function renderPaletteList() {
    const group = els.groupFilter.value;
    const query = (els.paletteSearch.value || "").trim().toLowerCase();

    const filtered = PALETTES.filter((p) => {
      if (group !== "all" && p.group !== group) return false;
      if (!query) return true;
      const haystack = [
        p.id,
        p.name_ja,
        p.name_en,
        p.group,
        GROUP_LABELS[p.group] || "",
        p.primary,
        p.accent
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });

    els.paletteCount.textContent = `${filtered.length} / ${PALETTES.length}件表示中`;
    els.paletteList.innerHTML = "";

    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.className = "palette-empty";
      empty.textContent = "条件に一致する配色が見つかりませんでした。";
      els.paletteList.appendChild(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const p of filtered) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "palette-item" + (state.activePaletteId === p.id ? " is-selected" : "");
      btn.dataset.paletteId = p.id;
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", String(state.activePaletteId === p.id));

      const swatches = document.createElement("span");
      swatches.className = "palette-swatches";
      for (const hex of [p.bg_muted, p.primary, p.accent, p.text]) {
        const cell = document.createElement("span");
        cell.className = "swatch-cell";
        cell.style.backgroundColor = hex;
        swatches.appendChild(cell);
      }

      const meta = document.createElement("span");
      meta.className = "palette-meta";

      const title = document.createElement("span");
      title.className = "palette-title";
      title.textContent = `${p.id} ${p.name_ja}`;

      const sub = document.createElement("span");
      sub.className = "palette-sub";
      sub.textContent = p.name_en;

      meta.appendChild(title);
      meta.appendChild(sub);
      btn.appendChild(swatches);
      btn.appendChild(meta);

      btn.addEventListener("click", () => {
        state.activePaletteId = p.id;
        updateSelectionUi();
        if (state.currentPage) {
          if (!applyOverridesLive()) {
            renderCurrentPage();
          }
        }
      });

      frag.appendChild(btn);
    }
    els.paletteList.appendChild(frag);
  }

  function updateSelectionUi() {
    const palette = getActivePalette();
    const taste = getActiveTaste();
    const layout = getActiveLayout();

    // Highlight active item inside list
    for (const item of els.paletteList.querySelectorAll(".palette-item")) {
      const selected = item.dataset.paletteId === state.activePaletteId;
      item.classList.toggle("is-selected", selected);
      item.setAttribute("aria-selected", String(selected));
    }

    // Active chip in toolbar
    els.activeSwatches.innerHTML = "";
    if (palette) {
      for (const hex of [palette.bg_muted, palette.primary, palette.accent, palette.text]) {
        const s = document.createElement("span");
        s.className = "chip-swatch";
        s.style.backgroundColor = hex;
        els.activeSwatches.appendChild(s);
      }
      els.activePaletteLabel.textContent = `${palette.id} ${palette.name_ja}`;
    } else {
      els.activePaletteLabel.textContent = "元の配色";
    }

    // Copy textarea content
    const paletteText = palette
      ? `${palette.id} ${palette.name_ja} (${palette.name_en})`
      : "元の配色を維持";
    const tasteText = taste ? `${taste.id} ${taste.name_ja}` : "元のスタイルを維持";
    const layoutText = layout ? `${layout.id} ${layout.name_ja}` : "元の配置を維持";
    els.selectionOutput.value = `希望配色: ${paletteText} / 希望スタイル: ${tasteText} / 希望配置: ${layoutText}`;
  }

  async function copySelectionText() {
    const text = els.selectionOutput.value;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        els.selectionOutput.focus();
        els.selectionOutput.select();
        document.execCommand("copy");
      }
      els.copyFeedback.textContent = "コピーしました";
    } catch (_err) {
      els.selectionOutput.focus();
      els.selectionOutput.select();
      els.copyFeedback.textContent = "テキストを選択しました (Ctrl+Cでコピーしてください)";
    }
    window.setTimeout(() => {
      els.copyFeedback.textContent = "";
    }, 2500);
  }

  // --- Event Bindings ---

  function bindEvents() {
    els.dropZone.addEventListener("click", () => els.zipInput.click());
    els.dropZone.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        els.zipInput.click();
      }
    });

    els.dropZone.addEventListener("dragover", (event) => {
      event.preventDefault();
      els.dropZone.classList.add("is-dragover");
    });
    els.dropZone.addEventListener("dragleave", () => {
      els.dropZone.classList.remove("is-dragover");
    });
    els.dropZone.addEventListener("drop", async (event) => {
      event.preventDefault();
      els.dropZone.classList.remove("is-dragover");
      const file = event.dataTransfer && event.dataTransfer.files ? event.dataTransfer.files[0] : null;
      if (!file) return;
      const buf = await file.arrayBuffer();
      await loadZipBuffer(buf, file.name);
    });

    els.zipInput.addEventListener("change", async () => {
      const file = els.zipInput.files ? els.zipInput.files[0] : null;
      if (!file) return;
      const buf = await file.arrayBuffer();
      await loadZipBuffer(buf, file.name);
      els.zipInput.value = "";
    });

    els.loadDemoBtn.addEventListener("click", loadDemoZip);
    els.emptyDemoBtn.addEventListener("click", loadDemoZip);

    els.pageSelect.addEventListener("change", () => {
      state.currentPage = els.pageSelect.value;
      renderCurrentPage();
    });

    els.groupFilter.addEventListener("change", renderPaletteList);
    els.paletteSearch.addEventListener("input", renderPaletteList);

    els.resetPaletteBtn.addEventListener("click", () => {
      state.activePaletteId = null;
      updateSelectionUi();
      if (state.currentPage) {
        if (!applyOverridesLive()) {
          renderCurrentPage();
        }
      }
    });

    els.tasteSelect.addEventListener("change", () => {
      state.activeTasteSlug = els.tasteSelect.value;
      updateSelectionUi();
      if (state.currentPage) {
        if (!applyOverridesLive()) {
          renderCurrentPage();
        }
      }
    });

    if (els.layoutSelect) {
      els.layoutSelect.addEventListener("change", () => {
        state.activeLayoutSlug = els.layoutSelect.value;
        updateSelectionUi();
        if (state.currentPage) {
          if (!applyOverridesLive()) {
            renderCurrentPage();
          }
        }
      });
    }

    els.forceModeToggle.addEventListener("change", () => {
      state.forceMode = els.forceModeToggle.checked;
      if (state.currentPage) {
        if (!applyOverridesLive()) {
          renderCurrentPage();
        }
      }
    });

    for (const btn of els.viewportBtns) {
      btn.addEventListener("click", () => {
        state.viewportWidth = btn.dataset.width || "100%";
        for (const b of els.viewportBtns) {
          b.classList.toggle("is-active", b === btn);
        }
        applyViewportWidth();
      });
    }

    els.copyBtn.addEventListener("click", copySelectionText);

    els.previewFrame.addEventListener("load", () => {
      if (!state.currentPage) return;
      applyOverridesLive();
      wireIframeInternalLinks();
    });
  }

  // --- Init ---

  populateGroupFilter();
  populateTasteSelect();
  populateLayoutSelect();
  renderPaletteList();
  updateSelectionUi();
  bindEvents();
})();
