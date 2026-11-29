export interface TimeEntry {
  id: string;
  /** Date the work started, formatted YYYY-MM-DD (local time). */
  date: string;
  /** ISO timestamp of when work started. */
  startedAt: string;
  /** ISO timestamp of when work ended. */
  endedAt: string;
  /** Duration in whole minutes (paused time excluded). */
  minutes: number;
  /** Total time spent paused during this entry, in whole minutes. */
  pausedMinutes?: number;
  /** Work content entered by the user when stopping the timer. */
  title: string;
  /** Project this session belongs to, if any (id of a Project doc). */
  projectId?: string;
  /** Whether this entry has been synced to Google Sheets. */
  synced?: boolean;
}

export interface RunningTimer {
  startedAt: string;
  /** ISO timestamp of when the current pause began; null/absent while running. */
  pausedAt?: string | null;
  /** Total milliseconds spent in pauses that have already been resumed. */
  pausedMs?: number;
}

export interface Settings {
  workerName: string;
  sheetsWebAppUrl: string;
  spreadsheetId: string;
  sheetsSharedSecret: string;
  autoSync: boolean;
}

export const defaultSettings: Settings = {
  workerName: '',
  sheetsWebAppUrl: '',
  spreadsheetId: '',
  sheetsSharedSecret: '',
  autoSync: false,
};

export interface ExpenseEntry {
  id: string;
  /** Date the expense was incurred, formatted YYYY-MM-DD. */
  date: string;
  /** 科目 (account category). */
  category: string;
  /** 詳細 (free-text detail). */
  detail: string;
  /** 料金 (amount in yen). */
  amount: number;
  /** Whether this entry has been synced to Google Sheets. */
  synced?: boolean;
}

export const EXPENSE_CATEGORIES = [
  '旅費交通費',
  '通信費',
  '消耗品費',
  '会議費',
  '交際費',
  '宿泊費',
  '会費',
  '雑費',
  'その他',
] as const;

/** Yen paid per day of race-day work. */
export const RACE_WORK_DAILY_RATE = 16000;

export interface RaceWorkEntry {
  id: string;
  /** Date of the race/event, formatted YYYY-MM-DD. */
  date: string;
  /** 大会名 (event/competition name). */
  eventName: string;
  /** 日数 (number of days worked). */
  days: number;
  /** days * RACE_WORK_DAILY_RATE, stored for easy display. */
  amount: number;
  /** Whether this entry has been synced to Google Sheets. */
  synced?: boolean;
}

export interface Project {
  id: string;
  name: string;
  /** One of PROJECT_COLORS. */
  color: string;
  createdAt: string;
}

export const PROJECT_COLORS = [
  '#059669', // emerald
  '#2563eb', // blue
  '#d97706', // amber
  '#db2777', // pink
  '#7c3aed', // violet
  '#0891b2', // cyan
] as const;
