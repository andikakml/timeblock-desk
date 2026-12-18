import React, { useMemo } from 'react';
import { BarChart3, CheckCircle2, Flame, Layers, X } from 'lucide-react';
import type { TimeBlock } from '../types';
import { CATEGORY_LIST } from '../utils/categories';
import {
  addDays,
  formatDateKey,
  formatDuration,
  formatShortWeekday,
  formatWeekRangeLabel,
  getWeekDays,
} from '../utils/date';

interface InsightsDrawerProps {
  open: boolean;
  weekStart: Date;
  blocks: TimeBlock[];
  onClose: () => void;
}

export const InsightsDrawer: React.FC<InsightsDrawerProps> = ({
  open,
  weekStart,
  blocks,
  onClose,
}) => {
  const analytics = useMemo(() => {
    const weekDays = getWeekDays(weekStart);
    const weekKeys = new Set(weekDays.map(formatDateKey));
    const weekBlocks = blocks.filter((b) => weekKeys.has(b.date));

    const totalMinutes = weekBlocks.reduce((acc, b) => acc + b.durationMinutes, 0);
    const completedMinutes = weekBlocks
      .filter((b) => b.completed)
      .reduce((acc, b) => acc + b.durationMinutes, 0);
    const completedCount = weekBlocks.filter((b) => b.completed).length;
    const completionPct =
      weekBlocks.length > 0 ? Math.round((completedCount / weekBlocks.length) * 100) : 0;

    const deepWorkMinutes = weekBlocks
      .filter((b) => b.category === 'deep-work')
      .reduce((acc, b) => acc + b.durationMinutes, 0);
    const meetingMinutes = weekBlocks
      .filter((b) => b.category === 'meeting')
      .reduce((acc, b) => acc + b.durationMinutes, 0);

    const deepVsMeetingTotal = deepWorkMinutes + meetingMinutes;
    const deepRatioPct =
      deepVsMeetingTotal > 0 ? Math.round((deepWorkMinutes / deepVsMeetingTotal) * 100) : 0;

    // Daily breakdown
    const daily = weekDays.map((day) => {
      const key = formatDateKey(day);
      const dayBlocks = weekBlocks.filter((b) => b.date === key);
      const planned = dayBlocks.reduce((acc, b) => acc + b.durationMinutes, 0);
      const done = dayBlocks
        .filter((b) => b.completed)
        .reduce((acc, b) => acc + b.durationMinutes, 0);
      return {
        key,
        label: formatShortWeekday(day),
        dateNum: day.getDate(),
        planned,
        done,
      };
    });

    const maxDaily = Math.max(60, ...daily.map((d) => d.planned));

    // Category breakdown
    const categories = CATEGORY_LIST.map((cat) => {
      const mins = weekBlocks
        .filter((b) => b.category === cat.id)
        .reduce((acc, b) => acc + b.durationMinutes, 0);
      const pct = totalMinutes > 0 ? Math.round((mins / totalMinutes) * 100) : 0;
      return { ...cat, minutes: mins, pct };
    }).sort((a, b) => b.minutes - a.minutes);

    // Compute Focus Streak (consecutive days ending today or yesterday with >=1 completed block)
    const completedDates = new Set(blocks.filter((b) => b.completed).map((b) => b.date));
    let streak = 0;
    let cursor = new Date();
    if (!completedDates.has(formatDateKey(cursor))) {
      cursor = addDays(cursor, -1);
    }
    while (completedDates.has(formatDateKey(cursor))) {
      streak++;
      cursor = addDays(cursor, -1);
    }

    return {
      totalMinutes,
      completedMinutes,
      completedCount,
      totalCount: weekBlocks.length,
      completionPct,
      deepWorkMinutes,
      meetingMinutes,
      deepRatioPct,
      daily,
      maxDaily,
      categories,
      streak,
    };
  }, [weekStart, blocks]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-zinc-950/45 backdrop-blur-[2px]">
      <div className="fixed inset-0" onClick={onClose} />
      <aside className="animate-modal-in relative z-10 flex h-full w-full max-w-md flex-col border-l border-zinc-200/90 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200/80 px-5 py-4 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Weekly Insights
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {formatWeekRangeLabel(weekStart)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Top KPI Grid */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="flex items-center gap-1 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                <Layers className="h-3 w-3" />
                Planned
              </div>
              <p className="mt-1.5 font-mono-num text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                {formatDuration(analytics.totalMinutes)}
              </p>
              <p className="mt-0.5 text-[10px] text-zinc-400">{analytics.totalCount} blocks</p>
            </div>

            <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="flex items-center gap-1 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                Done
              </div>
              <p className="mt-1.5 font-mono-num text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                {analytics.completionPct}%
              </p>
              <p className="mt-0.5 text-[10px] text-zinc-400">
                {analytics.completedCount}/{analytics.totalCount} done
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="flex items-center gap-1 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                <Flame className="h-3 w-3 text-amber-500" />
                Streak
              </div>
              <p className="mt-1.5 font-mono-num text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                {analytics.streak}d
              </p>
              <p className="mt-0.5 text-[10px] text-zinc-400">active days</p>
            </div>
          </div>

          {/* Deep Work vs Meeting Balance */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Deep Work vs Meeting Ratio
              </span>
              <span className="font-mono-num text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                {analytics.deepRatioPct}% Focus
              </span>
            </div>
            <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              {analytics.deepWorkMinutes + analytics.meetingMinutes > 0 && (
                <>
                  <div
                    style={{ width: `${analytics.deepRatioPct}%` }}
                    className="bg-indigo-500 transition-all duration-500"
                  />
                  <div
                    style={{ width: `${100 - analytics.deepRatioPct}%` }}
                    className="bg-amber-400 transition-all duration-500"
                  />
                </>
              )}
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-indigo-500" />
                Deep Work:{' '}
                <strong className="font-mono-num text-zinc-800 dark:text-zinc-200">
                  {formatDuration(analytics.deepWorkMinutes)}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                Meetings:{' '}
                <strong className="font-mono-num text-zinc-800 dark:text-zinc-200">
                  {formatDuration(analytics.meetingMinutes)}
                </strong>
              </span>
            </div>
          </div>

          {/* Mon–Sun Daily Volume Chart */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Daily Hours (Planned vs Done)
              </span>
              <div className="flex items-center gap-3 text-[10px] text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-xs bg-zinc-200 dark:bg-zinc-700" />
                  Planned
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-xs bg-indigo-500" />
                  Done
                </span>
              </div>
            </div>

            <div className="mt-4 grid h-36 grid-cols-7 items-end gap-2">
              {analytics.daily.map((d) => {
                const plannedPct = (d.planned / analytics.maxDaily) * 100;
                const donePct = d.planned > 0 ? (d.done / d.planned) * 100 : 0;
                return (
                  <div key={d.key} className="flex h-full flex-col items-center justify-end gap-1.5">
                    <span className="font-mono-num text-[9px] text-zinc-400">
                      {d.planned > 0 ? formatDuration(d.planned) : ''}
                    </span>
                    <div className="relative flex w-full max-w-7 flex-1 items-end">
                      <div
                        style={{ height: `${Math.max(d.planned > 0 ? 8 : 3, plannedPct)}%` }}
                        className="relative w-full overflow-hidden rounded-t-md bg-zinc-200/80 transition-all duration-500 dark:bg-zinc-800"
                      >
                        <div
                          style={{ height: `${donePct}%` }}
                          className="absolute inset-x-0 bottom-0 rounded-t-md bg-indigo-500 transition-all duration-500"
                        />
                      </div>
                    </div>
                    <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                      {d.label.slice(0, 2)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Category Distribution */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
            <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              Time by Category
            </h3>
            <div className="mt-3 space-y-3">
              {analytics.categories.map((cat) => (
                <div key={cat.id}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-zinc-700 dark:text-zinc-300">
                      <span className={`h-2 w-2 rounded-full ${cat.dotClass}`} />
                      {cat.label}
                    </span>
                    <span className="font-mono-num text-[11px] text-zinc-500 dark:text-zinc-400">
                      {formatDuration(cat.minutes)}{' '}
                      <span className="text-zinc-400 dark:text-zinc-600">({cat.pct}%)</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div
                      style={{ width: `${cat.pct}%` }}
                      className={`h-full rounded-full ${cat.dotClass} transition-all duration-500`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};
