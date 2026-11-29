/**
 * Time Tracker → Google Sheets bridge.
 *
 * This is a standalone script (not bound to any particular spreadsheet): it
 * opens whichever spreadsheet the request names by `spreadsheetId`, so one
 * deployment can serve any sheet the script's owner can edit.
 *
 * Deploy once as a Web App (script.google.com → New project → paste this in
 * as Code.gs → Deploy > New deployment > Web app, "Execute as: Me", "Who has
 * access: Anyone"). Paste the resulting URL into the app's Settings screen
 * as "Web アプリ URL", and the target spreadsheet's ID (the long id in its
 * URL, between /d/ and /edit) as "シートID".
 *
 * Expected sheet layout: one tab per month, named so it contains "<n>月"
 * (e.g. "1月" … "12月"). Each tab has data starting at FIRST_DATA_ROW, in a
 * fixed-size block of ROW_COUNT rows (already formatted/formula'd by hand):
 *
 *   B  日付       (day-of-month, e.g. 6)
 *   C  作業詳細   (work entries: project name, or title if no project; race entries: event name)
 *   D  作業時間（分）
 *   E  レース作業（日）  — day count for race-work entries
 *   G  経費       — expense category (科目)
 *   H  経費詳細   — expense free-text detail
 *   I  経費料金   — expense amount
 *
 * New entries go into the first still-empty row of that block; rows are
 * never inserted (so existing formulas below the block are never shifted).
 * When the block fills up, writes fail with a clear error asking the sheet
 * owner to extend ROW_COUNT (and the formatted range) in the spreadsheet.
 *
 * Work entries tagged with a project (`aggregate: true` in the payload) are
 * the one exception: instead of appending a new row per session, they
 * update that project's existing row for the month (matched by the project
 * name already written in column C) with the project's new running total,
 * so repeated work on the same project collapses into a single row.
 */

// ---- Configuration -------------------------------------------------------

// Shared secret required in each request's `secret` field. Set this to a
// random string and keep it in sync with the app's Settings screen. Leave
// blank to disable the check (not recommended for a public Web App URL).
const SHARED_SECRET = '';

const FIRST_DATA_ROW = 3;
// How many rows (starting at FIRST_DATA_ROW) are formatted for entries on
// each month's tab. Raise this (and extend the sheet's own formatting/
// formulas) once a month's tab starts running low.
const ROW_COUNT = 22;

const DATE_COL = 'B';
const DETAIL_COL = 'C';
const MINUTES_COL = 'D';
const RACE_DAYS_COL = 'E';
const EXPENSE_CATEGORY_COL = 'G';
const EXPENSE_DETAIL_COL = 'H';
const EXPENSE_AMOUNT_COL = 'I';

// All columns checked when deciding whether a row is still empty.
const TRACKED_COLS = [DATE_COL, DETAIL_COL, MINUTES_COL, RACE_DAYS_COL, EXPENSE_CATEGORY_COL, EXPENSE_DETAIL_COL, EXPENSE_AMOUNT_COL];

// ---------------------------------------------------------------------------

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    if (SHARED_SECRET && payload.secret !== SHARED_SECRET) {
      return jsonResponse({ ok: false, error: 'unauthorized' });
    }
    if (!payload.spreadsheetId) {
      return jsonResponse({ ok: false, error: 'spreadsheetId is required' });
    }
    const date = payload.date; // "YYYY-MM-DD"
    if (!date) {
      return jsonResponse({ ok: false, error: 'date is required' });
    }

    const ss = SpreadsheetApp.openById(payload.spreadsheetId);
    const sheet = resolveSheet(ss, date);

    if (payload.action === 'status') {
      return jsonResponse({ ok: true, sheet: sheet.getName(), remainingRows: countRemainingRows(sheet) });
    }

    const type = payload.type || 'work';

    let targetRow = null;
    let isExistingRow = false;
    if (type === 'work' && payload.aggregate) {
      targetRow = findRowByDetail(sheet, payload.title);
      isExistingRow = targetRow !== null;
    }
    if (targetRow === null) {
      targetRow = findNextEmptyRow(sheet);
    }
    if (targetRow === null) {
      return jsonResponse({
        ok: false,
        error: `「${sheet.getName()}」シートの空き行がありません。行数を増やしてください。`,
      });
    }

    if (!isExistingRow) {
      const dayOfMonth = Number(date.split('-')[2]);
      sheet.getRange(`${DATE_COL}${targetRow}`).setValue(dayOfMonth);
    }

    if (type === 'expense') {
      sheet.getRange(`${EXPENSE_CATEGORY_COL}${targetRow}`).setValue(payload.category || '');
      sheet.getRange(`${EXPENSE_DETAIL_COL}${targetRow}`).setValue(payload.detail || '');
      sheet.getRange(`${EXPENSE_AMOUNT_COL}${targetRow}`).setValue(Number(payload.amount) || 0);
    } else if (type === 'race') {
      sheet.getRange(`${DETAIL_COL}${targetRow}`).setValue(payload.eventName || '');
      sheet.getRange(`${RACE_DAYS_COL}${targetRow}`).setValue(Number(payload.days) || 0);
    } else {
      sheet.getRange(`${DETAIL_COL}${targetRow}`).setValue(payload.title || '');
      sheet.getRange(`${MINUTES_COL}${targetRow}`).setValue(Number(payload.minutes) || 0);
    }

    return jsonResponse({
      ok: true,
      sheet: sheet.getName(),
      row: targetRow,
      remainingRows: countRemainingRows(sheet),
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doGet() {
  return jsonResponse({ ok: true, message: 'Time Tracker sync endpoint is running.' });
}

function resolveSheet(ss, dateStr) {
  const month = Number(dateStr.split('-')[1]);
  const candidates = ss.getSheets().filter((s) => s.getName().indexOf(`${month}月`) !== -1);
  return candidates.length > 0 ? candidates[0] : ss.getActiveSheet();
}

function isRowEmpty(sheet, row) {
  return TRACKED_COLS.every((col) => {
    const value = sheet.getRange(`${col}${row}`).getValue();
    return value === '' || value === null;
  });
}

function findNextEmptyRow(sheet) {
  for (let row = FIRST_DATA_ROW; row < FIRST_DATA_ROW + ROW_COUNT; row++) {
    if (isRowEmpty(sheet, row)) return row;
  }
  return null;
}

/** Finds a row whose DETAIL_COL exactly matches detailText (trimmed), or null. */
function findRowByDetail(sheet, detailText) {
  const text = String(detailText || '').trim();
  if (!text) return null;
  for (let row = FIRST_DATA_ROW; row < FIRST_DATA_ROW + ROW_COUNT; row++) {
    const value = sheet.getRange(`${DETAIL_COL}${row}`).getValue();
    if (String(value).trim() === text) return row;
  }
  return null;
}

function countRemainingRows(sheet) {
  let count = 0;
  for (let row = FIRST_DATA_ROW; row < FIRST_DATA_ROW + ROW_COUNT; row++) {
    if (isRowEmpty(sheet, row)) count++;
  }
  return count;
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
