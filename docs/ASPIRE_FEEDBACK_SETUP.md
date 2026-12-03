---
title: "Aspire demo: automatic feedback emails"
subtitle: "Setup instructions for Saber. About 5 minutes, one time."
---

# What this does

When someone presses **Send feedback** in the Aspire demo, their answers are emailed to saber@mentaimage.com right away and added as a row in a Google Sheet. Everything stays in your mentAImage Google account. Nothing is sent to any other service.

Until you finish these steps, the demo keeps working as it does now: the button opens an email that the reviewer sends themselves.

# Step 1. Create the feedback Sheet

1. In Chrome, make sure you are signed in as **saber@mentaimage.com**.
2. Go to **sheets.new**. A blank Google Sheet opens.
3. Click "Untitled spreadsheet" at the top left and rename it **PulseKey Aspire demo feedback**.

# Step 2. Add the script

1. In the Sheet, open the menu **Extensions > Apps Script**. A new tab opens with a code editor.
2. Select everything in the editor and delete it.
3. Paste the full script from the appendix at the end of this document. It is also saved in the demo repository as `scripts/aspire-feedback-apps-script.gs`.
4. Click the **Save** icon (the floppy disk) or press Ctrl+S.

# Step 3. Test it and grant permission

1. In the toolbar, choose the function **testSetup** from the drop-down next to "Debug", then click **Run**.
2. Google asks for permission. Click **Review permissions** and choose saber@mentaimage.com.
3. You will probably see "Google hasn't verified this app". This is normal for your own scripts. Click **Advanced**, then **Go to (project name) (unsafe)**, then **Allow**. The script can only send email from your account and edit this Sheet.
4. Check that:
   - an email titled "PulseKey Aspire demo feedback from Setup test" arrived at saber@mentaimage.com, and
   - the Sheet now has a **Feedback** tab with a header row and one test row.

You can delete the test row afterwards.

# Step 4. Publish it as a web app

1. At the top right of the Apps Script editor, click **Deploy > New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Fill in:
   - Description: **Aspire demo feedback**
   - Execute as: **Me (saber@mentaimage.com)**
   - Who has access: **Anyone**
4. Click **Deploy**, then copy the **Web app URL**. It starts with `https://script.google.com/macros/s/` and ends with `/exec`.
5. Optional check: paste the URL into a new browser tab. You should see `{"ok":true,"service":"pulsekey-aspire-feedback"}`.

If "Anyone" is not offered in step 3, the mentAImage Google Workspace settings block public web apps. In that case, tell me and we will either change that setting in the Workspace admin console or use a different approach.

# Step 5. Send me the URL

Paste the Web app URL into our chat. I will add it to the demo (`FEEDBACK_ENDPOINT` in `src/editions/aspire/config.ts`), redeploy, and send a test submission to confirm the email arrives.

# Good to know

- **Who can send:** "Anyone" means anyone who has the URL can post feedback to it. The URL is only inside the demo. The script also rejects large or empty submissions, ignores a hidden field that only spam bots fill in, and accepts at most 30 submissions per hour.
- **Changing the script later:** after editing, use **Deploy > Manage deployments**, click the pencil icon, choose **New version**, and click **Deploy**. The URL stays the same.
- **Turning it off:** **Deploy > Manage deployments > Archive**. The demo then shows reviewers the email option instead.
- **Where to find feedback:** your inbox (subject starts with "PulseKey Aspire demo feedback") and the Feedback tab of the Sheet.

# Appendix: the script

```javascript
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
```
