/**
 * PJ-004_受注管理台帳 (Google スプレッドシート / Orders シート) 用 GAS
 *
 * 設計方針 (数式ベース + P列のみGAS署名):
 * - A列 (注文番号)        : 数式 =IF(OR(B2="",C2=""),"",C2&"-"&TEXT(B2,"yyyymmdd")&"-"&TEXT(ROW()-1,"000"))
 * - E〜G列 (プラン/OP)    : Basic を必須ベースとし、E(OP:+500円) / F(OP:+独自ドメイン) / G(OP:その他) を OR 結合
 * - J〜L列 (署名付きURL)  : 数式で A列 と P列 (署名 sig) を結合
 * - M列 (初回案内文)      : 数式で C列 (CC / BT / HG)・E〜G列 (オプション)・J〜K列 を参照し自動切替
 * - N列 (連絡先URL)       : 数式で C列・D列 (元注文番号) からトークルーム / BOOTH 注文詳細 URL を生成
 * - P列 (署名 sig)        : GAS がスクリプト プロパティ GUIDE_URL_SIGNING_SECRET から計算してセット
 *   ※Google スプレッドシートの仕様上、セル内のカスタム関数 (@customfunction) は
 *     PropertiesService.getScriptProperties() を読めない制限 (AuthMode.NONE) があるため、
 *     秘密鍵をシートへ露出させず安全に保つ目的で P列 のみ GAS で記入します。
 *
 * 初回セットアップ (Google スプレッドシート「PJ-004_受注管理台帳」):
 * 1. 拡張機能 -> Apps Script を開き、このコードを貼り付けて保存
 * 2. プロジェクトの設定 -> スクリプト プロパティ に以下を登録:
 *    - GUIDE_URL_SIGNING_SECRET : secrets/guide_signing_secret.txt の中身 (必須)
 *    - OPERATOR_INVITE_EMAIL    : higash2026@gmail.com (任意 / 既定値あり)
 *    - PROCESSED_LABEL          : PJ-004_受注登録済 (任意 / 既定値あり)
 * 3. スプレッドシートを再読み込み -> メニュー「PJ-004 受注台帳」->「1. Ordersシート初期セットアップ」
 * 4. 購入通知メール届いたら、メニュー「PJ-004 受注台帳」->「2. Gmailから購入メールを手動取込み」を実行
 * 5. (任意) 手入力時に P列 を即時自動計算したい場合はメニュー「4. 入力時の自動署名トリガーを有効化」を実行
 *
 * 注意:
 * - RESEND_API_KEY や各種秘密鍵は絶対にこのシートへ記録しないこと。
 * - 実メール受信後に必要なら CHANNEL_RULES の検索条件・正規表現を微調整すること。
 */

var SHEET_NAME = "Orders";
var GUIDE_BASE_URL = "https://kito2718-lp-guide.pages.dev";
var ORDER_ID_REGEX = /^[A-Za-z0-9._-]{1,64}$/;
var SETUP_MAX_ROW = 200;

var DEFAULT_INVITE_EMAIL = "higash2026@gmail.com";
var DEFAULT_PROCESSED_LABEL = "PJ-004_受注登録済";

var HEADERS = [
  "注文番号",             // A (数式: C-YYYYMMDD-ROW)
  "受注日",               // B (入力 / 第1段階メール)
  "チャネルコード",       // C (CC / BT / HG)
  "元注文番号",           // D (第1段階メールから抽出 / 手入力)
  "OP:+500円",            // E (チェックボックス / BasicにOR結合)
  "OP:+独自ドメイン",     // F (チェックボックス / BasicにOR結合)
  "OP:その他",            // G (自由入力 / BasicにOR結合)
  "依頼様[管理者]名",     // H (第1段階メールから抽出 / 手入力)
  "ステータス",           // I (プルダウン)
  "Basic準備ガイドURL",            // J (数式: A列+P列)
  "+500円GASガイドURL",            // K (数式: A列+P列)
  "納品時Step4 URL",               // L (数式: A列+P列)
  "初回案内メッセージ",            // M (数式: C/E/F/G/J/K参照)
  "連絡先URL (トークルーム/BOOTH)", // N (数式: C/D参照)
  "備考",                          // O (自由入力)
  "署名 sig (自動)",               // P (GASが秘密鍵から計算)
];

var STATUS_LIST = [
  "1.ガイド送付待",
  "2.準備完了待",
  "3.制作・設置中",
  "4.納品・解除待",
  "5.完了",
  "キャンセル",
];

// 初回実メール受信後に件名/差出人フィルタを微調整可能
var CHANNEL_RULES = [
  {
    channel: "CC",
    query: "(from:coconala.com OR subject:ココナラ) (購入 OR 取引)",
    externalIdUrlRegex: /https?:\/\/coconala\.com\/talkrooms\/([A-Za-z0-9_-]+)/i,
    externalIdRegex: /(?:トークルーム|注文|取引|ID)[：:\s#]*([A-Za-z0-9_-]{4,32})/i,
    buyerNameRegex: /(?:購入者|依頼者|お名前)[：:\s]*([^\r\n]{1,40})/,
  },
  {
    channel: "BT",
    query: "(from:booth.pm OR subject:BOOTH) (注文 OR 購入)",
    externalIdUrlRegex: /https?:\/\/manage\.booth\.pm\/orders\/([0-9]+)/i,
    externalIdRegex: /(?:注文番号|オーダー番号)[：:\s#]*([0-9]{4,20})/,
    buyerNameRegex: /(?:購入者|お客様|お名前)[：:\s]*([^\r\n]{1,40})/,
  },
  {
    channel: "HG",
    query: "subject:PJ-004-ORDER",
    externalIdRegex: /(?:決済ID|注文ID|ORDER_REF)[：:\s#]*([A-Za-z0-9_-]{4,40})/i,
    buyerNameRegex: /(?:お名前|依頼者|氏名)[：:\s]*([^\r\n]{1,40})/,
  },
];

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("PJ-004 受注台帳")
    .addItem("1. Ordersシート初期セットアップ", "initializeOrdersSheet")
    .addItem("2. Gmailから購入メールを手動取込み", "importPurchaseEmailsManually")
    .addItem("3. 未計算の署名(P列)を一括計算", "fillMissingSignatures")
    .addItem("4. 入力時の自動署名トリガーを有効化 (任意)", "installEditTrigger")
    .addItem("5. 数式を再適用 (2〜200行目)", "reapplyOrderFormulas")
    .addToUi();
}

/**
 * Cloudflare Pages Functions (_middleware.js) とバイト完全一致の HMAC-SHA256 署名
 */
function computeOrderSignature_(orderId, secret) {
  var cleanOrder = String(orderId || "").trim();
  if (!ORDER_ID_REGEX.test(cleanOrder) || !secret) {
    return "";
  }
  var rawBytes = Utilities.computeHmacSha256Signature(
    "order:" + cleanOrder,
    String(secret).trim(),
    Utilities.Charset.UTF_8
  );
  return Utilities.base64EncodeWebSafe(rawBytes).replace(/=+$/g, "").slice(0, 24);
}

function getInviteEmail_() {
  var props = PropertiesService.getScriptProperties();
  return String(props.getProperty("OPERATOR_INVITE_EMAIL") || DEFAULT_INVITE_EMAIL).trim();
}

function getConfig_() {
  var props = PropertiesService.getScriptProperties();
  var secret = String(props.getProperty("GUIDE_URL_SIGNING_SECRET") || "").trim();
  if (!secret) {
    throw new Error("スクリプト プロパティ GUIDE_URL_SIGNING_SECRET が未設定です。");
  }
  return {
    signingSecret: secret,
    inviteEmail: String(props.getProperty("OPERATOR_INVITE_EMAIL") || DEFAULT_INVITE_EMAIL).trim(),
    processedLabel: String(props.getProperty("PROCESSED_LABEL") || DEFAULT_PROCESSED_LABEL).trim(),
  };
}

function getOrCreateOrdersSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  return sheet;
}

function buildRow2MessageFormula_(inviteEmail) {
  var safeEmail = String(inviteEmail || DEFAULT_INVITE_EMAIL).replace(/"/g, '""');
  return (
    '=IF(OR(A2="",J2=""),"",' +
    '"注文番号: "&A2&CHAR(10)&' +
    '"ご購入ありがとうございます。"&CHAR(10)&' +
    '"サイト設置のために、お客様の事前作業が必要です。下記手順をお願いいたします。"&CHAR(10)&CHAR(10)&' +
    '"【Basicプラン 準備】"&CHAR(10)&' +
    '"・Basicプラン準備ガイド: "&J2&CHAR(10)&' +
    '"・ご希望のサイト英語名(例: tanaka-salon-lp)"&CHAR(10)&' +
    '"・お客様メールアドレス(Cloudflare / Resend 登録用です)"&CHAR(10)&' +
    '"・弊社メールアドレス: ' + safeEmail + '(Step 2で使用します)"&CHAR(10)&' +
    'IF(C2="CC",' +
      '"※連絡はすべて本トークルーム内で行います。"&CHAR(10)&"※Step 3 完了時は、ガイド下部の「弊社への返信テンプレート」を本トークルームへ貼ってお送りください。",' +
      '"※Step 3 完了時は、ガイド内の「APIキーを暗号化して通知する」ボタンからお送りください。"' +
    ')&' +
    'IF(E2=TRUE,' +
      'CHAR(10)&CHAR(10)&"【+500円プラン 準備】"&CHAR(10)&' +
      '"・ご自身の Google アカウント(パスワードの共有は不要です)"&CHAR(10)&' +
      '"・別途 Turnstile Secret Key と原本シート /copy URL をお送りします:"&CHAR(10)&K2,' +
      '""' +
    ')&' +
    'IF(F2=TRUE,' +
      'CHAR(10)&CHAR(10)&"【+独自ドメインプラン 準備】"&CHAR(10)&' +
      '"・使用する独自ドメイン名をお知らせください。"&CHAR(10)&' +
      '"・DNS レコード設定のため、ドメイン管理画面へログインできる環境をご準備ください(パスワードの共有は不要です)。",' +
      '""' +
    ')&' +
    'IF(G2<>"",' +
      'CHAR(10)&CHAR(10)&"【その他オプション】"&CHAR(10)&"・"&G2&" (詳細は別途ご案内いたします)",' +
      '""' +
    '))'
  );
}

/**
 * A列 (注文番号) / J〜L列 (署名付きURL) / M列 (初回案内文) / N列 (連絡先URL) に数式を展開
 */
function applyFormulasToRows_(sheet, startRow, endRow) {
  var inviteEmail = getInviteEmail_();
  var fA = '=IF(OR(B2="",C2=""),"",C2&"-"&TEXT(B2,"yyyymmdd")&"-"&TEXT(ROW()-1,"000"))';
  var fJ = '=IF(OR(A2="",P2=""),"","' + GUIDE_BASE_URL + '/?order="&A2&"&sig="&P2)';
  var fK = '=IF(OR(A2="",P2=""),"","' + GUIDE_BASE_URL + '/gas-setup.html?order="&A2&"&sig="&P2)';
  var fL = '=IF(OR(A2="",P2=""),"","' + GUIDE_BASE_URL + '/?order="&A2&"&sig="&P2&"#step4")';
  var fM = buildRow2MessageFormula_(inviteEmail);
  var fN = '=IF(D2="","",IF(C2="CC","https://coconala.com/talkrooms/"&D2,IF(C2="BT","https://manage.booth.pm/orders/"&D2,"")))';

  sheet.getRange(2, 1).setFormula(fA);
  sheet.getRange(2, 10, 1, 5).setFormulas([[fJ, fK, fL, fM, fN]]);

  if (endRow > 2) {
    var srcA = sheet.getRange(2, 1);
    var dstA = sheet.getRange(Math.max(startRow, 3), 1, endRow - Math.max(startRow, 3) + 1, 1);
    srcA.copyTo(dstA, SpreadsheetApp.CopyPasteType.PASTE_FORMULA, false);

    var srcJKLMN = sheet.getRange(2, 10, 1, 5);
    var dstJKLMN = sheet.getRange(Math.max(startRow, 3), 10, endRow - Math.max(startRow, 3) + 1, 5);
    srcJKLMN.copyTo(dstJKLMN, SpreadsheetApp.CopyPasteType.PASTE_FORMULA, false);
  }
}

/**
 * Orders シートのヘッダー・入力規則・チェックボックス・数式を初期設定
 */
function initializeOrdersSheet() {
  var sheet = getOrCreateOrdersSheet_();
  if (sheet.getMaxColumns() < HEADERS.length) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), HEADERS.length - sheet.getMaxColumns());
  }
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold").setBackground("#e0f2fe");
  sheet.setFrozenRows(1);

  var rowCount = SETUP_MAX_ROW - 1;
  var channelRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(["CC", "BT", "HG"], true)
    .setAllowInvalid(false)
    .build();
  var statusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(STATUS_LIST, true)
    .setAllowInvalid(false)
    .build();

  sheet.getRange(2, 2, rowCount, 1).setNumberFormat("yyyy/mm/dd");
  sheet.getRange(2, 3, rowCount, 1).setDataValidation(channelRule);
  sheet.getRange(2, 5, rowCount, 2).insertCheckboxes();
  sheet.getRange(2, 9, rowCount, 1).setDataValidation(statusRule);

  applyFormulasToRows_(sheet, 2, SETUP_MAX_ROW);
  fillMissingSignatures();
  SpreadsheetApp.getUi().alert("Orders シート (A〜P列 / 数式ベース) の初期セットアップが完了しました。");
}

function reapplyOrderFormulas() {
  var sheet = getOrCreateOrdersSheet_();
  applyFormulasToRows_(sheet, 2, SETUP_MAX_ROW);
  SpreadsheetApp.getUi().alert("A列・J〜N列の数式を 2〜" + SETUP_MAX_ROW + " 行目へ再適用しました。");
}

/**
 * A列 (注文番号) が入っていて P列 (署名 sig) が空または不一致の行へ sig をセット
 */
function fillMissingSignatures() {
  var config = getConfig_();
  var sheet = getOrCreateOrdersSheet_();
  SpreadsheetApp.flush();
  var orderVals = sheet.getRange(2, 1, SETUP_MAX_ROW - 1, 1).getValues();
  var sigVals = sheet.getRange(2, 16, SETUP_MAX_ROW - 1, 1).getValues();
  var updated = 0;

  for (var i = 0; i < orderVals.length; i += 1) {
    var orderId = String(orderVals[i][0] || "").trim();
    var currentSig = String(sigVals[i][0] || "").trim();
    var expectedSig = orderId ? computeOrderSignature_(orderId, config.signingSecret) : "";
    if (currentSig !== expectedSig) {
      sigVals[i][0] = expectedSig;
      updated += 1;
    }
  }
  sheet.getRange(2, 16, SETUP_MAX_ROW - 1, 1).setValues(sigVals);
  return updated;
}

/**
 * インストール型 onEdit トリガー用:
 * B列 (受注日) または C列 (チャネルコード) を編集した瞬間に P列 (署名 sig) を自動更新
 */
function onOrdersEdit(e) {
  if (!e || !e.range) return;
  var sheet = e.range.getSheet();
  if (sheet.getName() !== SHEET_NAME) return;

  var startCol = e.range.getColumn();
  var endCol = startCol + e.range.getNumColumns() - 1;
  // B列(2) または C列(3) が変更された場合のみ計算
  if (endCol < 2 || startCol > 3) return;

  var startRow = Math.max(2, e.range.getRow());
  var endRow = e.range.getRow() + e.range.getNumRows() - 1;
  if (endRow < 2) return;

  var config = getConfig_();
  SpreadsheetApp.flush();
  for (var r = startRow; r <= endRow; r += 1) {
    var orderId = String(sheet.getRange(r, 1).getValue() || "").trim();
    var sig = orderId ? computeOrderSignature_(orderId, config.signingSecret) : "";
    sheet.getRange(r, 16).setValue(sig);
  }
}

/**
 * onOrdersEdit のインストール型トリガーを重複なく作成
 */
function installEditTrigger() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i += 1) {
    if (triggers[i].getHandlerFunction() === "onOrdersEdit") {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  ScriptApp.newTrigger("onOrdersEdit")
    .forSpreadsheet(ss)
    .onEdit()
    .create();
  SpreadsheetApp.getUi().alert("自動署名トリガーを有効化しました。\nB列・C列を入力すると自動で P列 (sig) → J〜M列 が更新されます。");
}

function getOrCreateLabel_(name) {
  var label = GmailApp.getUserLabelByName(name);
  if (!label) {
    label = GmailApp.createLabel(name);
  }
  return label;
}

function detectOptions_(text) {
  var s = String(text || "");
  return {
    plus500: s.indexOf("+500円") !== -1 || s.indexOf("500円プラン") !== -1 || s.indexOf("GAS") !== -1,
    customDomain: s.indexOf("独自ドメイン") !== -1,
    other: "",
  };
}

function extractFirstMatch_(regex, text) {
  if (!regex) return "";
  var m = String(text || "").match(regex);
  return m && m[1] ? String(m[1]).trim() : "";
}

/**
 * B列 (受注日) が最初に空になっている行番号を返す (数式入りの A列 は見ない)
 */
function findNextEmptyRow_(sheet) {
  var bVals = sheet.getRange(2, 2, SETUP_MAX_ROW - 1, 1).getValues();
  for (var i = 0; i < bVals.length; i += 1) {
    if (!bVals[i][0]) {
      return i + 2;
    }
  }
  return sheet.getLastRow() + 1;
}

/**
 * メニュー実行 (手動トリガー): Gmail から未取込の第1段階メール (過去30日) を検知し、
 * Orders シートの入力列のみ記入して A列採番・P列署名・J〜N列URL/案内文を自動反映する。
 * (取込済みメールにはラベル PJ-004_受注登録済 を付けて二重登録を防止する)
 */
function importPurchaseEmailsManually() {
  var config = getConfig_();
  var sheet = getOrCreateOrdersSheet_();
  var label = getOrCreateLabel_(config.processedLabel);
  var importedLines = [];

  for (var i = 0; i < CHANNEL_RULES.length; i += 1) {
    var rule = CHANNEL_RULES[i];
    var fullQuery = rule.query + " -label:" + config.processedLabel + " newer_than:30d";
    var threads = GmailApp.search(fullQuery, 0, 20);

    for (var t = 0; t < threads.length; t += 1) {
      var thread = threads[t];
      var firstMsg = thread.getMessages()[0];
      var bodyText = firstMsg.getPlainBody() || "";
      var subject = firstMsg.getSubject() || "";
      var combined = subject + "\n" + bodyText;

      var extOrderId = extractFirstMatch_(rule.externalIdUrlRegex, combined) || extractFirstMatch_(rule.externalIdRegex, combined);
      var buyerName = extractFirstMatch_(rule.buyerNameRegex, combined);
      var opts = detectOptions_(combined);
      var orderDate = firstMsg.getDate();

      var targetRow = findNextEmptyRow_(sheet);
      // 入力列 B〜I のみ書込 (A / J〜N の数式を保持)
      sheet.getRange(targetRow, 2, 1, 8).setValues([[
        orderDate,
        rule.channel,
        extOrderId,
        opts.plus500,
        opts.customDomain,
        opts.other,
        buyerName,
        "1.ガイド送付待",
      ]]);
      sheet.getRange(targetRow, 15).setValue("手動取込: " + subject.slice(0, 60));

      SpreadsheetApp.flush();
      var orderId = String(sheet.getRange(targetRow, 1).getValue() || "").trim();
      if (orderId) {
        sheet.getRange(targetRow, 16).setValue(computeOrderSignature_(orderId, config.signingSecret));
      }

      thread.addLabel(label);
      importedLines.push("・" + (orderId || "(行" + targetRow + ")") + " [" + rule.channel + "] " + subject.slice(0, 40));
    }
  }

  var ui = SpreadsheetApp.getUi();
  if (importedLines.length > 0) {
    ui.alert(
      importedLines.length + " 件の購入メールを取り込みました:\n\n" + importedLines.join("\n")
    );
  } else {
    ui.alert("過去30日以内に、未取込の購入通知メールはありませんでした。");
  }
  return importedLines.length;
}
