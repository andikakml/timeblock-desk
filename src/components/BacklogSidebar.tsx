import React, { useMemo, useState } from 'react';
import { CalendarPlus, GripVertical, Plus, Sparkles, Trash2, X } from 'lucide-react';
import type { BacklogTask, CategoryId, TimeBlock } from '../types';
import { CATEGORIES, CATEGORY_LIST } from '../utils/categories';
import { formatDateKey, formatDuration, getWeekDays } from '../utils/date';

interface BacklogSidebarProps {
  open: boolean;
  tasks: BacklogTask[];
  blocks: TimeBlock[];
  weekStart: Date;
  onCloseMobile: () => void;
  onAddTask: (title: string, category: CategoryId, durationMinutes: number) => void;
  onDeleteTask: (id: string) => void;
  onQuickSchedule: (task: BacklogTask) => void;
  onDragStartTask: (task: BacklogTask) => void;
  onDragEndTask: () => void;
}

const DURATION_PRESETS = [30, 45, 60, 90];

export const BacklogSidebar: React.FC<BacklogSidebarProps> = ({
  open,
  tasks,
  blocks,
  weekStart,
  onCloseMobile,
  onAddTask,
  onDeleteTask,
  onQuickSchedule,
  onDragStartTask,
  onDragEndTask,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryId>('deep-work');
  const [duration, setDuration] = useState<number>(45);

  const weekSummary = useMemo(() => {
    const weekKeys = new Set(getWeekDays(weekStart).map(formatDateKey));
    const weekBlocks = blocks.filter((b) => weekKeys.has(b.date));
    const totalMinutes = weekBlocks.reduce((acc, b) => acc + b.durationMinutes, 0);
    const completedCount = weekBlocks.filter((b) => b.completed).length;

    const byCategory = CATEGORY_LIST.map((cat) => {
      const mins = weekBlocks
        .filter((b) => b.category === cat.id)
        .reduce((acc, b) => acc + b.durationMinutes, 0);
      return { ...cat, minutes: mins };
    }).filter((c) => c.minutes > 0);

    return {
      totalMinutes,
      totalCount: weekBlocks.length,
      completedCount,
      byCategory,
    };
  }, [blocks, weekStart]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddTask(title, category, duration);
    setTitle('');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-zinc-50/70 dark:bg-zinc-950/90">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-zinc-200/75 px-4 py-3 dark:border-zinc-800/80">
        <div>
          <h2 className="text-xs font-semibold tracking-wide text-zinc-900 uppercase dark:text-zinc-100">
            Task Backlog
          </h2>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {tasks.length} unscheduled {tasks.length === 1 ? 'task' : 'tasks'}
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-200/60 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Quick Add Form */}
      <form
        onSubmit={handleSubmit}
        className="border-b border-zinc-200/75 p-3 dark:border-zinc-800/80"
      >
        <div className="rounded-xl border border-zinc-200/90 bg-white p-2.5 shadow-2xs transition focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-500/15 dark:border-zinc-800 dark:bg-zinc-900 dark:focus-within:border-indigo-500/60">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add unscheduled task..."
            className="w-full bg-transparent text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
          <div className="mt-2.5 flex items-center justify-between gap-2">
            {/* Category Dots */}
            <div className="flex items-center gap-1">
              {CATEGORY_LIST.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  title={cat.label}
                  className={`flex h-5 w-5 items-center justify-center rounded-full transition ${
                    category === cat.id
                      ? 'ring-2 ring-zinc-900 ring-offset-1 dark:ring-zinc-100 dark:ring-offset-zinc-900'
                      : 'opacity-55 hover:opacity-100'
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${cat.dotClass}`} />
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                aria-label="Estimated duration"
                className="rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono-num text-[11px] text-zinc-700 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
              >
                {DURATION_PRESETS.map((m) => (
                  <option key={m} value={m}>
                    {formatDuration(m)}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={!title.trim()}
                title="Add to backlog"
                className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-zinc-900 text-white transition hover:bg-zinc-700 disabled:opacity-35 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Draggable Backlog List */}
      <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
        {tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-200 px-4 py-8 text-center dark:border-zinc-800">
            <Sparkles className="mb-2 h-5 w-5 text-zinc-300 dark:text-zinc-600" />
            <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Backlog clear</p>
            <p className="mt-0.5 text-[11px] text-zinc-400 dark:text-zinc-500">
              Add a task above, then drag it onto the calendar.
            </p>
          </div>
        ) : (
          tasks.map((task) => {
            const cat = CATEGORIES[task.category];
            return (
              <div
                key={task.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-timeblock-task', JSON.stringify(task));
                  e.dataTransfer.effectAllowed = 'move';
                  onDragStartTask(task);
                }}
                onDragEnd={onDragEndTask}
                className="group relative flex cursor-grab items-start gap-2 rounded-xl border border-zinc-200/80 bg-white p-2.5 shadow-2xs transition hover:-translate-y-px hover:border-zinc-300 hover:shadow-sm active:cursor-grabbing dark:border-zinc-800/90 dark:bg-zinc-900/90 dark:hover:border-zinc-700"
              >
                <GripVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-300 transition group-hover:text-zinc-500 dark:text-zinc-600 dark:group-hover:text-zinc-400" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs leading-snug font-medium text-zinc-800 dark:text-zinc-200">
                    {task.title}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                      <span className={`h-1.5 w-1.5 rounded-full ${cat.dotClass}`} />
                      {cat.shortLabel}
                    </span>
                    <span className="font-mono-num text-[10px] text-zinc-400 dark:text-zinc-500">
                      {formatDuration(task.durationMinutes)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => onQuickSchedule(task)}
                    title="Schedule onto today"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-md text-zinc-400 transition hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-400"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    title="Remove task"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-md text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer: Weekly Balance Summary */}
      <div className="border-t border-zinc-200/75 p-3.5 dark:border-zinc-800/80">
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            This Week Planned
          </span>
          <span className="font-mono-num text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            {formatDuration(weekSummary.totalMinutes)}
          </span>
        </div>

        {/* Category distribution bar */}
        <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
          {weekSummary.totalMinutes > 0 &&
            weekSummary.byCategory.map((cat) => (
              <div
                key={cat.id}
                style={{ width: `${(cat.minutes / weekSummary.totalMinutes) * 100}%` }}
                className={`${cat.dotClass} transition-all duration-300`}
                title={`${cat.label}: ${formatDuration(cat.minutes)}`}
              />
            ))}
        </div>

        {/* Compact Category Breakdown */}
        {weekSummary.byCategory.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-x-2.5 gap-y-1">
            {weekSummary.byCategory.slice(0, 4).map((cat) => (
              <span
                key={cat.id}
                className="inline-flex items-center gap-1 text-[10px] text-zinc-500 dark:text-zinc-400"
              >
                <span className={`h-1.5 w-1.5 rounded-full ${cat.dotClass}`} />
                <span>{cat.shortLabel}</span>
                <span className="font-mono-num text-zinc-400 dark:text-zinc-500">
                  {formatDuration(cat.minutes)}
                </span>
              </span>
            ))}
          </div>
        )}

        <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-400 dark:text-zinc-500">
          <span>
            {weekSummary.completedCount}/{weekSummary.totalCount} blocks done
          </span>
          <span className="hidden lg:inline">Drag tasks to grid →</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop docked sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-zinc-200/80 transition-[width] duration-200 dark:border-zinc-800/80 lg:block ${
          open ? 'w-72' : 'w-0 overflow-hidden border-r-0'
        }`}
      >
        <div className="h-full w-72">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {open && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-80 max-w-[85vw] border-r border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-zinc-950">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
