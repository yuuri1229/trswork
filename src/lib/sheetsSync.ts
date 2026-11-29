import type { ExpenseEntry, Project, RaceWorkEntry, Settings, TimeEntry } from '../types/entry';

export interface SyncResult {
  ok: boolean;
  error?: string;
  /** Empty rows left in the current month's tab, if the script reported one. */
  remainingRows?: number;
}

type SyncPayload =
  | { action: 'sync'; type: 'work'; date: string; title: string; minutes: number; aggregate?: boolean }
  | { action: 'sync'; type: 'expense'; date: string; category: string; detail: string; amount: number }
  | { action: 'sync'; type: 'race'; date: string; eventName: string; days: number }
  | { action: 'status'; date: string };

/**
 * Posts to the configured Google Apps Script Web App, which opens the
 * spreadsheet by `spreadsheetId` and appends/reads a row. The endpoint is a
 * no-CORS-friendly POST accepting a JSON body; see google-apps-script/Code.gs.
 */
async function callSheetsScript(payload: SyncPayload, settings: Settings): Promise<SyncResult> {
  if (!settings.sheetsWebAppUrl || !settings.spreadsheetId) {
    return { ok: false, error: 'Google スプレッドシートの連携先が未設定です。' };
  }

  try {
    const response = await fetch(settings.sheetsWebAppUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        secret: settings.sheetsSharedSecret,
        spreadsheetId: settings.spreadsheetId,
        ...payload,
      }),
    });

    if (!response.ok) {
      return { ok: false, error: `HTTP ${response.status}` };
    }
    const rawText = await response.text();
    let data: { ok?: boolean; error?: string; remainingRows?: number } | null = null;
    try {
      data = JSON.parse(rawText);
    } catch {
      // Not JSON — most likely Google's sign-in/authorization page instead of our script's output.
      return {
        ok: false,
        error: 'スクリプトからの応答が想定外でした（URLの権限設定、または再承認が必要な可能性があります）。',
      };
    }
    if (data && data.ok === false) {
      return { ok: false, error: data.error ?? '書き込みに失敗しました。' };
    }
    return { ok: true, remainingRows: data?.remainingRows };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Syncs a time entry to the sheet. When the entry belongs to a project,
 * `projectTotalMinutes` (the project's running total for that entry's month,
 * including this entry) is written in place of the entry's own title/minutes,
 * and the write updates that project's existing row for the month instead of
 * appending a new one.
 */
export function syncEntryToSheets(
  entry: TimeEntry,
  projects: Project[],
  settings: Settings,
  projectTotalMinutes?: number,
): Promise<SyncResult> {
  const project = entry.projectId ? projects.find((p) => p.id === entry.projectId) : undefined;
  if (project) {
    return callSheetsScript(
      {
        action: 'sync',
        type: 'work',
        date: entry.date,
        title: project.name,
        minutes: projectTotalMinutes ?? entry.minutes,
        aggregate: true,
      },
      settings,
    );
  }
  return callSheetsScript(
    { action: 'sync', type: 'work', date: entry.date, title: entry.title, minutes: entry.minutes },
    settings,
  );
}

export function syncExpenseToSheets(entry: ExpenseEntry, settings: Settings): Promise<SyncResult> {
  return callSheetsScript(
    { action: 'sync', type: 'expense', date: entry.date, category: entry.category, detail: entry.detail, amount: entry.amount },
    settings,
  );
}

export function syncRaceWorkToSheets(entry: RaceWorkEntry, settings: Settings): Promise<SyncResult> {
  return callSheetsScript(
    { action: 'sync', type: 'race', date: entry.date, eventName: entry.eventName, days: entry.days },
    settings,
  );
}

/** Checks how many empty rows are left in the current month's tab, without writing anything. */
export function checkSheetStatus(settings: Settings): Promise<SyncResult> {
  const today = new Date();
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`;
  return callSheetsScript({ action: 'status', date }, settings);
}
