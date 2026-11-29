import { useEffect, useState } from 'react';
import type { Settings } from '../types/entry';

export interface UnsyncedItem {
  id: string;
  label: string;
  status?: 'pending' | 'ok' | 'error';
  onRetry: () => void;
}

interface SettingsPanelProps {
  settings: Settings;
  onChange: (settings: Settings) => Promise<void>;
  unsyncedItems: UnsyncedItem[];
  remainingRows: number | null;
  statusError: string | null;
  onCheckStatus: () => Promise<void>;
}

const LOW_ROWS_THRESHOLD = 5;

export default function SettingsPanel({
  settings,
  onChange,
  unsyncedItems,
  remainingRows,
  statusError,
  onCheckStatus,
}: SettingsPanelProps) {
  const [draft, setDraft] = useState(settings);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);

  useEffect(() => setDraft(settings), [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onChange(draft);
    setSaving(false);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1500);
  };

  const handleCheckStatus = async () => {
    setCheckingStatus(true);
    await onCheckStatus();
    setCheckingStatus(false);
  };

  const sheetsConfigured = !!(draft.sheetsWebAppUrl && draft.spreadsheetId);

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6 dark:bg-neutral-900 dark:ring-neutral-800">
      <h2 className="text-lg font-semibold text-slate-800 dark:text-neutral-100">設定</h2>
      <form onSubmit={handleSave} className="mt-4 flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-600 dark:text-neutral-300">氏名</span>
          <input
            value={draft.workerName}
            onChange={(e) => setDraft({ ...draft, workerName: e.target.value })}
            placeholder="山田 太郎"
            className="rounded-lg border border-slate-300 px-3 py-2 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100 dark:border-neutral-700 dark:bg-black dark:text-neutral-100 dark:placeholder-neutral-500 dark:focus:ring-emerald-900"
          />
        </label>

        <div className="rounded-xl border border-slate-200 p-3.5 dark:border-neutral-800">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-neutral-200">Google スプレッドシート連携</h3>
          <p className="mt-1 text-xs text-slate-400 dark:text-neutral-500">
            Apps Script をウェブアプリとしてデプロイし、URL とシートID を入力してください（README 参照）。
          </p>

          <label className="mt-3 flex flex-col gap-1 text-sm">
            <span className="font-medium text-slate-600 dark:text-neutral-300">Web アプリ URL</span>
            <input
              value={draft.sheetsWebAppUrl}
              onChange={(e) => setDraft({ ...draft, sheetsWebAppUrl: e.target.value })}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100 dark:border-neutral-700 dark:bg-black dark:text-neutral-100 dark:placeholder-neutral-500 dark:focus:ring-emerald-900"
            />
          </label>

          <label className="mt-3 flex flex-col gap-1 text-sm">
            <span className="font-medium text-slate-600 dark:text-neutral-300">シートID</span>
            <input
              value={draft.spreadsheetId}
              onChange={(e) => setDraft({ ...draft, spreadsheetId: e.target.value })}
              placeholder="スプレッドシートのURLの /d/ と /edit の間の文字列"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100 dark:border-neutral-700 dark:bg-black dark:text-neutral-100 dark:placeholder-neutral-500 dark:focus:ring-emerald-900"
            />
          </label>

          <label className="mt-3 flex flex-col gap-1 text-sm">
            <span className="font-medium text-slate-600 dark:text-neutral-300">共有シークレット（任意）</span>
            <input
              value={draft.sheetsSharedSecret}
              onChange={(e) => setDraft({ ...draft, sheetsSharedSecret: e.target.value })}
              placeholder="Code.gs の SHARED_SECRET と同じ値"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100 dark:border-neutral-700 dark:bg-black dark:text-neutral-100 dark:placeholder-neutral-500 dark:focus:ring-emerald-900"
            />
          </label>

          <label className="mt-3 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={draft.autoSync}
              onChange={(e) => setDraft({ ...draft, autoSync: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-400 dark:border-neutral-600"
            />
            <span className="text-slate-600 dark:text-neutral-300">記録時に自動でスプレッドシートへ反映する</span>
          </label>

          {sheetsConfigured && (
            <div className="mt-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleCheckStatus}
                disabled={checkingStatus}
                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200 disabled:opacity-60 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
              >
                {checkingStatus ? '確認中…' : '今月の残り行数を確認'}
              </button>
              {remainingRows !== null && (
                <span
                  className={`text-xs font-semibold ${
                    remainingRows <= LOW_ROWS_THRESHOLD
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-500 dark:text-neutral-400'
                  }`}
                >
                  残り {remainingRows} 行
                </span>
              )}
            </div>
          )}
          {remainingRows !== null && remainingRows <= LOW_ROWS_THRESHOLD && (
            <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950 dark:text-rose-300">
              ⚠ 今月のシートの空き行があと{remainingRows}行です。シート側で行数を増やしてください。
            </p>
          )}
          {statusError && (
            <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950 dark:text-rose-300">
              ⚠ 確認に失敗しました：{statusError}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            {saving ? '保存中…' : '保存'}
          </button>
          {saved && <span className="text-xs text-emerald-600 dark:text-emerald-400">保存しました</span>}
        </div>
      </form>

      {unsyncedItems.length > 0 && (
        <div className="mt-5 border-t border-slate-100 pt-4 dark:border-neutral-800">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-neutral-200">
            未同期の記録 ({unsyncedItems.length})
          </h3>
          <ul className="mt-2 flex flex-col gap-1.5">
            {unsyncedItems.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate text-slate-500 dark:text-neutral-400">{item.label}</span>
                <button
                  onClick={item.onRetry}
                  disabled={item.status === 'pending'}
                  className="shrink-0 rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-600 hover:bg-slate-200 disabled:opacity-50 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
                >
                  {item.status === 'pending' ? '同期中…' : item.status === 'error' ? '再試行' : '同期する'}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
