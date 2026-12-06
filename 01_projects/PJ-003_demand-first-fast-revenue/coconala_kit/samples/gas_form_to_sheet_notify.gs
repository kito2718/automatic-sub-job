/**
 * kito2718 Lab - Sample Google Apps Script (GAS)
 * フォーム/メール受信データの検証・整形・採番・Slack/Discord/Gmail通知テンプレート
 *
 * 設定方法:
 *   Apps Script エディタの「プロジェクトの設定 > スクリプト プロパティ」に
 *   WEBHOOK_URL (Slack または Discord の Incoming Webhook URL) と
 *   NOTIFY_EMAIL (通知先メールアドレス・任意) を登録してください。
 *   ※コード内にシークレットやURLを直書きしない安全設計です。
 */

/**
 * 受付ID (例: REQ-20261206-001) を生成する純粋関数
 * @param {Date} date
 * @param {number} sequenceNumber
 * @returns {string}
 */
function buildRequestId(date, sequenceNumber) {
  var yyyy = String(date.getFullYear());
  var mm = ("0" + String(date.getMonth() + 1)).slice(-2);
  var dd = ("0" + String(date.getDate())).slice(-2);
  var seq = ("000" + String(sequenceNumber)).slice(-3);
  return "REQ-" + yyyy + mm + dd + "-" + seq;
}

/**
 * 受信ペイロードを検証・正規化してシート書き込み用レコードへ変換する
 * @param {{name?: string, email?: string, category?: string, summary?: string}} payload
 * @param {Date} now
 * @param {number} nextSeq
 * @returns {{ok: boolean, error?: string, record?: Array<string>, requestId?: string, message?: string}}
 */
function normalizeInquiryPayload(payload, now, nextSeq) {
  if (!payload || typeof payload !== "object") {
    return { ok: false, error: "入力データが空または不正です。" };
  }

  var name = String(payload.name || "").trim();
  var email = String(payload.email || "").trim();
  var category = String(payload.category || "一般").trim() || "一般";
  var summary = String(payload.summary || "").trim();

  if (!name) {
    return { ok: false, error: "お名前が未入力です。" };
  }
  if (!email || email.indexOf("@") === -1) {
    return { ok: false, error: "メールアドレスの形式が不正です。" };
  }
  if (!summary) {
    return { ok: false, error: "お問い合わせ内容が未入力です。" };
  }

  var requestId = buildRequestId(now, nextSeq);
  var isoTime = now.toISOString();
  var record = [requestId, isoTime, name, email, category, summary, "未対応"];

  var message =
    "[新規受付] " + requestId + "\n" +
    "・お名前: " + name + "\n" +
    "・種別: " + category + "\n" +
    "・内容: " + summary.slice(0, 120);

  return {
    ok: true,
    requestId: requestId,
    record: record,
    message: message
  };
}

/**
 * Googleフォーム送信トリガー用のエントリポイント (GAS実行用)
 * @param {GoogleAppsScript.Events.FormsOnFormSubmit} e
 */
function onFormSubmit(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("受付一覧");
  if (!sheet) {
    throw new Error("シート '受付一覧' が見つかりません。");
  }

  var named = (e && e.namedValues) ? e.namedValues : {};
  var payload = {
    name: (named["お名前"] && named["お名前"][0]) || "",
    email: (named["メールアドレス"] && named["メールアドレス"][0]) || "",
    category: (named["種別"] && named["種別"][0]) || "一般",
    summary: (named["内容"] && named["内容"][0]) || ""
  };

  var nextSeq = Math.max(1, sheet.getLastRow());
  var result = normalizeInquiryPayload(payload, new Date(), nextSeq);
  if (!result.ok) {
    Logger.log("Validation skipped: " + result.error);
    return;
  }

  sheet.appendRow(result.record);
  dispatchNotification(result.requestId, result.message);
}

/**
 * PropertiesService から設定を読み取り Webhook / メールへ通知する
 * @param {string} requestId
 * @param {string} message
 */
function dispatchNotification(requestId, message) {
  var props = PropertiesService.getScriptProperties();
  var webhookUrl = props.getProperty("WEBHOOK_URL");
  var notifyEmail = props.getProperty("NOTIFY_EMAIL");

  if (webhookUrl) {
    UrlFetchApp.fetch(webhookUrl, {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify({ text: message, content: message }),
      muteHttpExceptions: true
    });
  }

  if (notifyEmail) {
    MailApp.sendEmail(notifyEmail, "[自動通知] 新規受付 " + requestId, message);
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    buildRequestId: buildRequestId,
    normalizeInquiryPayload: normalizeInquiryPayload
  };
}
