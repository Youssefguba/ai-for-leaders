// Google Sheets mirror of the Supabase `applications` table.
//
// The `notify-application` Edge Function POSTs here on every new application:
//   { "secret": "...", "record": { ...row } }      one row
//   { "secret": "...", "records": [ {...}, ... ] } many rows (backfill)
// Rows are upserted by `id`, so re-sending a row updates it instead of duplicating.
// Supabase stays the source of truth; treat this sheet as a read-only copy.

const SHEET_NAME = "Applications";
const COLUMNS = [
  "created_at", "full_name", "phone", "email", "job_title", "company",
  "role_type", "ai_experience", "pain_point", "company_size", "source",
  "lang", "status", "notes", "id",
];

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: "bad json" });
  }
  if (!body || body.secret !== WEBHOOK_SECRET) return json_({ ok: false, error: "unauthorized" });

  const records = body.records || (body.record ? [body.record] : []);
  if (!records.length) return json_({ ok: false, error: "no records" });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const n = upsert_(records);
    return json_({ ok: true, written: n });
  } finally {
    lock.releaseLock();
  }
}

// Run once from the editor: creates the sheet + header and grants permissions.
function setup() {
  sheet_();
}

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.getSheets()[0];
    sh.setName(SHEET_NAME);
  }
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, COLUMNS.length).setValues([COLUMNS]).setFontWeight("bold");
    sh.setFrozenRows(1);
    // Keep phone numbers like +2010... as text, not numbers.
    sh.getRange("C:C").setNumberFormat("@");
  }
  return sh;
}

function upsert_(records) {
  const sh = sheet_();
  const idCol = COLUMNS.indexOf("id") + 1;
  const last = sh.getLastRow();
  const ids = last > 1 ? sh.getRange(2, idCol, last - 1, 1).getValues().map((r) => String(r[0])) : [];

  const toAppend = [];
  records.forEach((r) => {
    const row = COLUMNS.map((c) => (r[c] === null || r[c] === undefined ? "" : String(r[c])));
    const at = ids.indexOf(String(r.id));
    if (at >= 0) {
      sh.getRange(at + 2, 1, 1, COLUMNS.length).setValues([row]);
    } else {
      toAppend.push(row);
      ids.push(String(r.id));
    }
  });

  if (toAppend.length) {
    const start = sh.getLastRow() + 1;
    sh.getRange(start, 3, toAppend.length, 1).setNumberFormat("@");
    sh.getRange(start, 1, toAppend.length, COLUMNS.length).setValues(toAppend);
  }
  return records.length;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
