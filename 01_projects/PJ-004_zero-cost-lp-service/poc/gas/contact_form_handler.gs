/**
 * PJ-004 Zero-Cost LP Contact Form Handler (Google Apps Script)
 *
 * Script Properties:
 * - SPREADSHEET_ID: Target Google Spreadsheet ID (optional if bound to a Spreadsheet)
 * - NOTIFY_EMAIL: Recipient email address for admin notification (optional if logging only)
 * - TURNSTILE_SECRET_KEY: Cloudflare Turnstile secret key (optional; verifies token when set)
 * - AUTO_REPLY_ENABLED: Set 'false' to disable sender thank-you auto-reply (default: enabled)
 * - BRAND_NAME: Sender display name / subject label for thank-you auto-reply
 * - REPLY_TO_EMAIL: Reply-To address for auto-reply (falls back to NOTIFY_EMAIL)
 */

const SHEET_NAME = 'Inquiries';
const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Empty request body.' });
    }

    const payload = JSON.parse(e.postData.contents);

    // Honeypot check
    if (String(payload.website || '').trim() !== '') {
      return jsonResponse({ ok: false, error: 'Invalid submission.' });
    }

    const name = String(payload.name || '').trim();
    const email = String(payload.email || '').trim();
    const company = String(payload.company || '').trim();
    const message = String(payload.message || '').trim();
    const source = String(payload.source || 'PJ-004-LP-POC').trim();
    const turnstileToken = String(payload.turnstileToken || '').trim();

    if (!name || name.length > 80) {
      return jsonResponse({ ok: false, error: 'お名前が未入力または文字数超過です。' });
    }
    if (!email || email.length > 120 || email.indexOf('@') === -1) {
      return jsonResponse({ ok: false, error: 'メールアドレスの形式が正しくありません。' });
    }
    if (company.length > 100) {
      return jsonResponse({ ok: false, error: '屋号・会社名が文字数超過です。' });
    }
    if (!message || message.length > 2000) {
      return jsonResponse({ ok: false, error: 'ご相談内容が未入力または文字数超過です。' });
    }

    const props = PropertiesService.getScriptProperties();
    const turnstileSecret = props.getProperty('TURNSTILE_SECRET_KEY');

    if (turnstileSecret) {
      const verified = verifyTurnstile(turnstileSecret, turnstileToken);
      if (!verified) {
        return jsonResponse({ ok: false, error: 'スパム検証に失敗しました。ページを再読み込みしてください。' });
      }
    }

    const spreadsheetId = props.getProperty('SPREADSHEET_ID');
    const ss = resolveSpreadsheet(spreadsheetId);
    if (!ss) {
      return jsonResponse({ ok: false, error: 'SPREADSHEET_ID is not configured.' });
    }

    const timestamp = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm:ss');
    appendInquiryRow(ss, [timestamp, name, email, company, message, source]);

    const notifyEmail = props.getProperty('NOTIFY_EMAIL');
    const mailResult = sendNotificationSafely(notifyEmail, {
      timestamp,
      name,
      email,
      company,
      message,
      source,
    });

    const autoReplyResult = sendAutoReplySafely(
      {
        timestamp,
        name,
        email,
        company,
        message,
        source,
      },
      {
        enabled: String(props.getProperty('AUTO_REPLY_ENABLED') || 'true').toLowerCase() !== 'false',
        brandName: String(props.getProperty('BRAND_NAME') || 'お問い合わせ窓口').trim(),
        replyTo: String(props.getProperty('REPLY_TO_EMAIL') || notifyEmail || '').trim(),
      }
    );

    return jsonResponse({
      ok: true,
      recorded: true,
      mailSent: mailResult.sent,
      mailNote: mailResult.note,
      autoReplySent: autoReplyResult.sent,
      autoReplyNote: autoReplyResult.note,
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : 'Unexpected server error.',
    });
  }
}

function verifyTurnstile(secret, token) {
  if (!token) {
    return false;
  }

  const res = UrlFetchApp.fetch(TURNSTILE_VERIFY_URL, {
    method: 'post',
    payload: {
      secret: secret,
      response: token,
    },
    muteHttpExceptions: true,
  });

  if (res.getResponseCode() !== 200) {
    return false;
  }

  const body = JSON.parse(res.getContentText());
  return Boolean(body && body.success === true);
}

function resolveSpreadsheet(spreadsheetId) {
  if (spreadsheetId) {
    return SpreadsheetApp.openById(spreadsheetId);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function appendInquiryRow(ss, rowValues) {
  let sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(['受付日時', 'お名前', 'メールアドレス', '屋号・会社名', 'ご相談内容', '送信元']);
  }

  sheet.appendRow(rowValues);
}

function sendNotificationSafely(notifyEmail, data) {
  if (!notifyEmail) {
    return { sent: false, note: 'NOTIFY_EMAIL not configured' };
  }

  try {
    const remainingQuota = MailApp.getRemainingDailyQuota();
    if (remainingQuota <= 0) {
      return { sent: false, note: 'Daily MailApp quota exhausted (recorded in sheet)' };
    }

    const subject = '[LP問い合わせ] ' + data.name + ' 様より';
    const body = [
      'Webサイトから新しいお問い合わせが届きました。',
      '',
      '受付日時: ' + data.timestamp,
      'お名前: ' + data.name,
      'メール: ' + data.email,
      '屋号・会社名: ' + (data.company || '(未入力)'),
      '送信元: ' + data.source,
      '',
      '--- ご相談内容 ---',
      data.message,
    ].join('\n');

    MailApp.sendEmail({
      to: notifyEmail,
      replyTo: data.email,
      subject: subject,
      body: body,
    });

    return { sent: true, note: 'sent' };
  } catch (mailErr) {
    // Keep spreadsheet write successful even if email fails.
    return {
      sent: false,
      note: mailErr && mailErr.message ? mailErr.message : 'Mail send failed',
    };
  }
}

function sendAutoReplySafely(data, config) {
  if (!config || config.enabled === false) {
    return { sent: false, note: 'AUTO_REPLY_ENABLED is false' };
  }

  try {
    const remainingQuota = MailApp.getRemainingDailyQuota();
    if (remainingQuota <= 0) {
      return { sent: false, note: 'Daily MailApp quota exhausted (auto-reply skipped)' };
    }

    const brandName = config.brandName || 'お問い合わせ窓口';
    const subject = '【自動返信】お問い合わせありがとうございます (' + brandName + ')';
    const body = [
      data.name + ' 様',
      '',
      'このたびはお問い合わせいただきありがとうございます。',
      '以下の内容で受け付けいたしました。担当者より改めてご連絡いたします。',
      '',
      '----------------------------------------',
      '受付日時: ' + data.timestamp,
      'お名前: ' + data.name,
      '屋号・会社名: ' + (data.company || '(未入力)'),
      'ご相談内容:',
      data.message,
      '----------------------------------------',
      '',
      '※本メールは送信専用システムからの自動返信です。',
      brandName,
    ].join('\n');

    const mailOptions = {
      to: data.email,
      name: brandName,
      subject: subject,
      body: body,
    };
    if (config.replyTo) {
      mailOptions.replyTo = config.replyTo;
    }

    MailApp.sendEmail(mailOptions);
    return { sent: true, note: 'sent' };
  } catch (replyErr) {
    return {
      sent: false,
      note: replyErr && replyErr.message ? replyErr.message : 'Auto-reply send failed',
    };
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
