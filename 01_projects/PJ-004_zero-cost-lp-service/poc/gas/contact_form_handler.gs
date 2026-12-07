/**
 * PJ-004 Zero-Cost LP Contact Form Handler (Google Apps Script)
 *
 * Script Properties required:
 * - SPREADSHEET_ID: Target Google Spreadsheet ID
 * - NOTIFY_EMAIL: Recipient email address for admin notification (optional if logging only)
 * - TURNSTILE_SECRET_KEY: Cloudflare Turnstile secret key (optional; verifies token when set)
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
    if (!spreadsheetId) {
      return jsonResponse({ ok: false, error: 'SPREADSHEET_ID is not configured.' });
    }

    const timestamp = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm:ss');
    appendInquiryRow(spreadsheetId, [timestamp, name, email, company, message, source]);

    const notifyEmail = props.getProperty('NOTIFY_EMAIL');
    const mailResult = sendNotificationSafely(notifyEmail, {
      timestamp,
      name,
      email,
      company,
      message,
      source,
    });

    return jsonResponse({
      ok: true,
      recorded: true,
      mailSent: mailResult.sent,
      mailNote: mailResult.note,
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

function appendInquiryRow(spreadsheetId, rowValues) {
  const ss = SpreadsheetApp.openById(spreadsheetId);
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

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
