import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { ja } from 'date-fns/locale';
import type { Project, TimeEntry } from '../types/entry';
import { formatMinutes } from '../lib/dateUtils';
import ProjectFormModal from './ProjectFormModal';

interface ProjectsViewProps {
  projects: Project[];
  entries: TimeEntry[];
  onAddProject: (input: { name: string; color: string }) => void;
  onUpdateProject: (id: string, patch: Partial<Pick<Project, 'name' | 'color'>>) => void;
  onDeleteProject: (id: string) => void;
}

export default function ProjectsView({
  projects,
  entries,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
}: ProjectsViewProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [detailProjectId, setDetailProjectId] = useState<string | null>(null);

  const entriesByProject = useMemo(() => {
    const map = new Map<string, TimeEntry[]>();
    for (const entry of entries) {
      if (!entry.projectId) continue;
      const list = map.get(entry.projectId) ?? [];
      list.push(entry);
      map.set(entry.projectId, list);
    }
    return map;
  }, [entries]);

  const assignedTotal = entries.reduce((sum, e) => (e.projectId ? sum + e.minutes : sum), 0);

  const sortedProjects = useMemo(() => {
    return projects
      .slice()
      .sort(
        (a, b) =>
          (entriesByProject.get(b.id) ?? []).reduce((s, e) => s + e.minutes, 0) -
          (entriesByProject.get(a.id) ?? []).reduce((s, e) => s + e.minutes, 0),
      );
  }, [projects, entriesByProject]);

  const detailProject = detailProjectId ? projects.find((p) => p.id === detailProjectId) : null;

  if (detailProject) {
    const sessions = (entriesByProject.get(detailProject.id) ?? [])
      .slice()
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    const total = sessions.reduce((sum, e) => sum + e.minutes, 0);

    const countOnDate = new Map<string, number>();
    for (const s of sessions) countOnDate.set(s.date, (countOnDate.get(s.date) ?? 0) + 1);
    const seenOnDate = new Map<string, number>();

    return (
      <div className="flex flex-col gap-4">
        <button
          onClick={() => setDetailProjectId(null)}
          className="self-start rounded-md px-1 py-2 text-sm font-medium text-slate-500 hover:text-slate-700 dark:text-neutral-400 dark:hover:text-neutral-200"
        >
          ← プロジェクト一覧
        </button>

        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6 dark:bg-neutral-900 dark:ring-neutral-800">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-full"
                style={{ backgroundColor: detailProject.color }}
              />
              <h2 className="text-lg font-semibold text-slate-800 dark:text-neutral-100">{detailProject.name}</h2>
            </div>
            <div className="-mr-2 -mt-2 flex shrink-0 text-xs">
              <button
                onClick={() => setEditingProject(detailProject)}
                className="rounded-md px-3 py-3 text-slate-400 hover:text-slate-600 active:bg-slate-100 dark:text-neutral-500 dark:hover:text-neutral-300 dark:active:bg-neutral-800"
              >
                編集
              </button>
              <button
                onClick={() => {
                  onDeleteProject(detailProject.id);
                  setDetailProjectId(null);
                }}
                className="rounded-md px-3 py-3 text-rose-400 hover:text-rose-600 active:bg-rose-50 dark:text-rose-400 dark:hover:text-rose-300 dark:active:bg-neutral-800"
              >
                削除
              </button>
            </div>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">
            合計 {formatMinutes(total)} ・ {sessions.length}件の作業
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6 dark:bg-neutral-900 dark:ring-neutral-800">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-neutral-200">作業履歴</h3>
          {sessions.length === 0 ? (
            <p className="mt-3 text-sm text-slate-400 dark:text-neutral-500">まだこのプロジェクトの作業記録がありません。</p>
          ) : (
            <ul className="mt-2 flex flex-col">
              {sessions.map((entry) => {
                const seen = (seenOnDate.get(entry.date) ?? 0) + 1;
                seenOnDate.set(entry.date, seen);
                const countForDate = countOnDate.get(entry.date) ?? 1;
                return (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-2 border-b border-slate-100 py-2.5 text-sm last:border-b-0 dark:border-neutral-800"
                  >
                    <span className="shrink-0 text-xs text-slate-500 dark:text-neutral-400">
                      {format(parseISO(entry.date), 'M月d日', { locale: ja })}
                      {countForDate > 1 && (
                        <span className="ml-1 rounded bg-emerald-50 px-1 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                          同日 {seen}/{countForDate}
                        </span>
                      )}
                    </span>
                    <span className="flex-1 truncate px-2 text-slate-700 dark:text-neutral-300">{entry.title}</span>
                    <span className="shrink-0 font-semibold text-slate-800 dark:text-neutral-100">
                      {formatMinutes(entry.minutes)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {editingProject && (
          <ProjectFormModal
            initial={editingProject}
            onClose={() => setEditingProject(null)}
            onSubmit={(input) => {
              onUpdateProject(editingProject.id, input);
              setEditingProject(null);
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6 dark:bg-neutral-900 dark:ring-neutral-800">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-neutral-100">プロジェクト</h2>
        <button
          onClick={() => setShowAddForm(true)}
          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
        >
          ＋ 新規プロジェクト
        </button>
      </div>

      <div className="flex items-baseline justify-between rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-100 dark:bg-emerald-950 dark:ring-emerald-900">
        <span className="text-xs font-medium text-slate-500 dark:text-neutral-400">全プロジェクト合計</span>
        <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">{formatMinutes(assignedTotal)}</span>
      </div>

      {sortedProjects.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-400 shadow-sm ring-1 ring-slate-200 dark:bg-neutral-900 dark:text-neutral-500 dark:ring-neutral-800">
          まだプロジェクトがありません。「＋ 新規プロジェクト」から作成してください。
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {sortedProjects.map((project) => {
            const sessions = entriesByProject.get(project.id) ?? [];
            const total = sessions.reduce((sum, e) => sum + e.minutes, 0);
            const lastDate = sessions.reduce<string | null>(
              (latest, e) => (!latest || e.date > latest ? e.date : latest),
              null,
            );
            return (
              <button
                key={project.id}
                onClick={() => setDetailProjectId(project.id)}
                className="flex items-center gap-3 rounded-2xl bg-white p-3.5 text-left shadow-sm ring-1 ring-slate-200 transition hover:ring-emerald-200 dark:bg-neutral-900 dark:ring-neutral-800 dark:hover:ring-emerald-900"
              >
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: project.color }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-800 dark:text-neutral-100">
                    {project.name}
                  </span>
                  <span className="block text-xs text-slate-400 dark:text-neutral-500">
                    {sessions.length}件の作業
                    {lastDate && ` ・ 直近 ${format(parseISO(lastDate), 'M月d日', { locale: ja })}`}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-bold text-slate-700 dark:text-neutral-200">
                  {formatMinutes(total)}
                </span>
                <span className="shrink-0 text-slate-300 dark:text-neutral-700">›</span>
              </button>
            );
          })}
        </div>
      )}

      {showAddForm && (
        <ProjectFormModal
          onClose={() => setShowAddForm(false)}
          onSubmit={(input) => {
            onAddProject(input);
            setShowAddForm(false);
          }}
        />
      )}
    </div>
  );
}
