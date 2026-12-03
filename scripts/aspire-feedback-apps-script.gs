/**
 * PulseKey Aspire demo: feedback receiver (Google Apps Script web app).
 *
 * Paste this into a Google Sheet's Apps Script editor (Extensions > Apps Script),
 * signed in as saber@mentaimage.com, then deploy as a web app. See
 * docs/ASPIRE_FEEDBACK_SETUP.md for step-by-step instructions.
 *
 * What it does with each submission from the demo's "Share feedback" form:
 *   1. Emails the feedback to NOTIFY_EMAIL.
 *   2. Adds a row to the "Feedback" tab of this Sheet.
 * Nothing else is stored, and nothing is sent anywhere else.
 */

const NOTIFY_EMAIL = 'saber@mentaimage.com';
const SHEET_NAME = 'Feedback';
const MAX_REQUEST_CHARS = 20000; // reject anything larger
const MAX_PER_HOUR = 30;         // simple protection against spam

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) || '';
    if (!raw || raw.length > MAX_REQUEST_CHARS) return json_({ ok: false, error: 'invalid_size' });

    const data = JSON.parse(raw);
    if (data.website) return json_({ ok: true }); // hidden "honeypot" field: only bots fill it

    const text = clip_(data.text, 15000);
    if (!text.trim()) return json_({ ok: false, error: 'empty' });
    const name = clip_(data.name, 200);
    const role = clip_(data.role, 200);
    const interest = clip_(data.interest, 50);
    const page = clip_(data.page, 300);

    // Rate limit across all senders
    const cache = CacheService.getScriptCache();
    const count = Number(cache.get('count') || 0);
    if (count >= MAX_PER_HOUR) return json_({ ok: false, error: 'rate_limited' });
    cache.put('count', String(count + 1), 3600);

    // 1. Save to the Sheet
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Received', 'Name', 'Role', 'Interested in pilot', 'Page', 'Feedback']);
      sheet.setFrozenRows(1);
    }
    sheet.appendRow([new Date(), cell_(name), cell_(role), cell_(interest), cell_(page), cell_(text)]);

    // 2. Email it
    const who = [name, role].filter(String).join(', ');
    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      subject: 'PulseKey Aspire demo feedback' + (who ? ' from ' + who : ''),
      body: text + '\n\n---\nPage: ' + page + '\nSent automatically from the Aspire demo feedback form. Also saved in the "' + SHEET_NAME + '" tab of the feedback Sheet.',
    });

    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server_error' });
  }
}

/** Opening the web app URL in a browser shows this, which confirms the deployment works. */
function doGet() {
  return json_({ ok: true, service: 'pulsekey-aspire-feedback' });
}

/** Run once from the editor to grant permissions and send yourself a test email. */
function testSetup() {
  const fake = { postData: { contents: JSON.stringify({ text: 'Test feedback from the setup step.', name: 'Setup test', page: '/aspire' }) } };
  Logger.log(doPost(fake).getContent());
}

function clip_(value, max) {
  return String(value == null ? '' : value).slice(0, max);
}

/** Stop the Sheet from treating text that starts with = + - @ as a formula. */
function cell_(value) {
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
