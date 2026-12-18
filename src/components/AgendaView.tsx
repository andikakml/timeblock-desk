import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Check,
  Clock,
  Play,
  Plus,
  Repeat,
  Search,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import type { CategoryId, TimeBlock } from '../types';
import { CATEGORIES, CATEGORY_LIST } from '../utils/categories';
import {
  formatDateKey,
  formatDayHeading,
  formatDuration,
  formatTimeRange,
  getNowMinutes,
  getTodayKey,
  getWeekDays,
} from '../utils/date';

interface AgendaViewProps {
  weekStart: Date;
  blocks: TimeBlock[];
  onSelectBlock: (block: TimeBlock) => void;
  onToggleComplete: (id: string) => void;
  onCreateAtDate: (date: string) => void;
  onStartFocus: (block: TimeBlock) => void;
}

export const AgendaView: React.FC<AgendaViewProps> = ({
  weekStart,
  blocks,
  onSelectBlock,
  onToggleComplete,
  onCreateAtDate,
  onStartFocus,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [nowMinutes, setNowMinutes] = useState<number>(() => getNowMinutes());

  useEffect(() => {
    const interval = window.setInterval(() => setNowMinutes(getNowMinutes()), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  const todayKey = getTodayKey();
  const weekDays = useMemo(() => getWeekDays(weekStart), [weekStart]);

  // Today's summary stats (always computed from today's actual blocks)
  const todayStats = useMemo(() => {
    const todayBlocks = blocks
      .filter((b) => b.date === todayKey)
      .sort((a, b) => a.startMinutes - b.startMinutes);

    const totalMinutes = todayBlocks.reduce((acc, b) => acc + b.durationMinutes, 0);
    const deepWorkMinutes = todayBlocks
      .filter((b) => b.category === 'deep-work')
      .reduce((acc, b) => acc + b.durationMinutes, 0);
    const completedCount = todayBlocks.filter((b) => b.completed).length;
    const totalCount = todayBlocks.length;
    const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    const currentBlock = todayBlocks.find(
      (b) =>
        !b.completed &&
        nowMinutes >= b.startMinutes &&
        nowMinutes < b.startMinutes + b.durationMinutes
    );

    const nextBlock = todayBlocks.find(
      (b) => !b.completed && b.startMinutes > nowMinutes
    );

    return {
      totalMinutes,
      deepWorkMinutes,
      completedCount,
      totalCount,
      progressPct,
      currentBlock,
      nextBlock,
    };
  }, [blocks, todayKey, nowMinutes]);

  // Filtered blocks grouped by week day
  const groupedDays = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return weekDays.map((day) => {
      const dateKey = formatDateKey(day);
      const dayBlocks = blocks
        .filter((b) => b.date === dateKey)
        .filter((b) => (selectedCategory === 'all' ? true : b.category === selectedCategory))
        .filter((b) => {
          if (!q) return true;
          return (
            b.title.toLowerCase().includes(q) ||
            b.notes.toLowerCase().includes(q) ||
            CATEGORIES[b.category].label.toLowerCase().includes(q)
          );
        })
        .sort((a, b) => a.startMinutes - b.startMinutes);

      const totalMinutes = dayBlocks.reduce((acc, b) => acc + b.durationMinutes, 0);

      return {
        day,
        dateKey,
        isToday: dateKey === todayKey,
        blocks: dayBlocks,
        totalMinutes,
      };
    });
  }, [weekDays, blocks, selectedCategory, searchQuery, todayKey]);

  const hasActiveFilter = selectedCategory !== 'all' || searchQuery.trim().length > 0;
  const totalFilteredCount = groupedDays.reduce((acc, d) => acc + d.blocks.length, 0);

  return (
    <div className="h-full overflow-y-auto bg-zinc-50/40 dark:bg-zinc-950">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Today's Overview Summary Cards */}
        <section className="grid gap-3 sm:grid-cols-3">
          {/* Card 1: Focus Hours */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs dark:border-zinc-800/90 dark:bg-zinc-900/70">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Blocked Today
              </span>
              <Clock className="h-3.5 w-3.5 text-zinc-400" />
            </div>
            <p className="mt-2 font-mono-num text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              {todayStats.totalMinutes > 0 ? formatDuration(todayStats.totalMinutes) : '0m'}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              {todayStats.deepWorkMinutes > 0
                ? `${formatDuration(todayStats.deepWorkMinutes)} deep work`
                : 'No deep work scheduled today'}
            </p>
          </div>

          {/* Card 2: Task Progress with Circular Ring */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs dark:border-zinc-800/90 dark:bg-zinc-900/70">
            <div>
              <div className="flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5 text-zinc-400" />
                <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Today&apos;s Progress
                </span>
              </div>
              <p className="mt-2 font-mono-num text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                {todayStats.completedCount}
                <span className="text-sm font-normal text-zinc-400">
                  /{todayStats.totalCount}
                </span>
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                {todayStats.totalCount === 0
                  ? 'No blocks today'
                  : todayStats.progressPct === 100
                  ? 'All blocks completed'
                  : `${todayStats.totalCount - todayStats.completedCount} remaining`}
              </p>
            </div>

            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
              <svg className="h-14 w-14 -rotate-90" viewBox="0 0 48 48">
                <circle
                  cx="24"
                  cy="24"
                  r="19"
                  fill="none"
                  strokeWidth="4"
                  className="stroke-zinc-100 dark:stroke-zinc-800"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="19"
                  fill="none"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 19}
                  strokeDashoffset={2 * Math.PI * 19 * (1 - todayStats.progressPct / 100)}
                  className="stroke-emerald-500 transition-all duration-500"
                />
              </svg>
              <span className="absolute font-mono-num text-[11px] font-semibold text-zinc-800 dark:text-zinc-200">
                {todayStats.progressPct}%
              </span>
            </div>
          </div>

          {/* Card 3: Active / Next Block */}
          <div
            className={`rounded-2xl border p-4 shadow-2xs transition ${
              todayStats.currentBlock
                ? 'border-indigo-200/90 bg-gradient-to-br from-indigo-50/70 via-white to-white dark:border-indigo-500/30 dark:from-indigo-950/40 dark:via-zinc-900/80 dark:to-zinc-900/70'
                : 'border-zinc-200/80 bg-white dark:border-zinc-800/90 dark:bg-zinc-900/70'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {todayStats.currentBlock ? 'In Progress' : 'Up Next Today'}
              </span>
              {todayStats.currentBlock ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-medium text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500" />
                  Live
                </span>
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-zinc-400" />
              )}
            </div>

            {todayStats.currentBlock ? (
              <button
                type="button"
                onClick={() => onSelectBlock(todayStats.currentBlock!)}
                className="mt-2 block w-full text-left"
              >
                <p className="truncate text-sm font-semibold text-zinc-900 hover:text-indigo-600 dark:text-zinc-100 dark:hover:text-indigo-400">
                  {todayStats.currentBlock.title}
                </p>
                <p className="mt-1 font-mono-num text-[11px] text-zinc-500 dark:text-zinc-400">
                  {formatTimeRange(
                    todayStats.currentBlock.startMinutes,
                    todayStats.currentBlock.durationMinutes
                  )}{' '}
                  ·{' '}
                  {formatDuration(
                    todayStats.currentBlock.startMinutes +
                      todayStats.currentBlock.durationMinutes -
                      nowMinutes
                  )}{' '}
                  left
                </p>
              </button>
            ) : todayStats.nextBlock ? (
              <button
                type="button"
                onClick={() => onSelectBlock(todayStats.nextBlock!)}
                className="mt-2 block w-full text-left"
              >
                <p className="truncate text-sm font-semibold text-zinc-900 hover:text-indigo-600 dark:text-zinc-100 dark:hover:text-indigo-400">
                  {todayStats.nextBlock.title}
                </p>
                <p className="mt-1 font-mono-num text-[11px] text-zinc-500 dark:text-zinc-400">
                  {formatTimeRange(
                    todayStats.nextBlock.startMinutes,
                    todayStats.nextBlock.durationMinutes
                  )}{' '}
                  · in {formatDuration(todayStats.nextBlock.startMinutes - nowMinutes)}
                </p>
              </button>
            ) : (
              <div className="mt-2">
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  All clear for today
                </p>
                <p className="mt-1 text-[11px] text-zinc-400 dark:text-zinc-500">
                  Enjoy the calm or block a new session.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Search & Category Filter Bar */}
        <section className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search blocks or notes..."
              className="w-full rounded-xl border border-zinc-200/90 bg-white py-2 pr-8 pl-8.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                selectedCategory === 'all'
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
              }`}
            >
              All
            </button>
            {CATEGORY_LIST.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(active ? 'all' : cat.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? cat.pillActiveClass
                      : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      active ? 'bg-current opacity-85' : cat.dotClass
                    }`}
                  />
                  <span>{cat.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Daily Agenda Sections */}
        <section className="mt-6 space-y-6 pb-10">
          {hasActiveFilter && totalFilteredCount === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 bg-white/60 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900/30">
              <Search className="mb-2 h-5 w-5 text-zinc-300 dark:text-zinc-600" />
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                No matching blocks this week
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="mt-3 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                Reset filters
              </button>
            </div>
          ) : (
            groupedDays
              .filter((d) => (!hasActiveFilter ? true : d.blocks.length > 0))
              .map(({ day, dateKey, isToday, blocks: dayBlocks, totalMinutes }) => (
                <div key={dateKey}>
                  {/* Day Heading */}
                  <div className="mb-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                        {formatDayHeading(day)}
                      </h3>
                      {isToday && (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-300">
                          Today
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {totalMinutes > 0 && (
                        <span className="font-mono-num text-[11px] text-zinc-400 dark:text-zinc-500">
                          {formatDuration(totalMinutes)}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onCreateAtDate(dateKey)}
                        title="Add block on this day"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-zinc-400 transition hover:bg-zinc-200/60 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Day Block Cards with Subtle Timeline Rail */}
                  {dayBlocks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-zinc-200/80 px-4 py-3.5 text-xs text-zinc-400 dark:border-zinc-800/80 dark:text-zinc-500">
                      No blocks scheduled
                    </div>
                  ) : (
                    <div className="relative space-y-2.5 pl-4 before:absolute before:top-3 before:bottom-3 before:left-[5px] before:w-px before:bg-zinc-200/90 dark:before:bg-zinc-800">
                      {dayBlocks.map((block) => {
                        const cat = CATEGORIES[block.category];
                        const isLive =
                          isToday &&
                          !block.completed &&
                          nowMinutes >= block.startMinutes &&
                          nowMinutes < block.startMinutes + block.durationMinutes;

                        return (
                          <div
                            key={block.id}
                            onClick={() => onSelectBlock(block)}
                            className={`group relative flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-200/85 bg-white p-3.5 shadow-2xs transition hover:-translate-y-px hover:border-zinc-300 hover:shadow-sm dark:border-zinc-800/90 dark:bg-zinc-900/75 dark:hover:border-zinc-700 ${
                              block.completed ? 'opacity-60' : ''
                            } ${isLive ? 'ring-1.5 ring-indigo-500/45' : ''}`}
                          >
                            {/* Timeline Node Dot */}
                            <span
                              className={`absolute top-5 -left-[15px] h-2.5 w-2.5 rounded-full ring-3 ring-[#f8f8f7] dark:ring-zinc-950 ${
                                isLive ? 'animate-pulse bg-rose-500' : cat.dotClass
                              }`}
                            />
                            {/* Complete Toggle */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleComplete(block.id);
                              }}
                              title={block.completed ? 'Mark incomplete' : 'Mark completed'}
                              className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition ${
                                block.completed
                                  ? 'border-emerald-500 bg-emerald-500 text-white'
                                  : 'border-zinc-300 text-transparent hover:border-zinc-500 dark:border-zinc-600 dark:hover:border-zinc-400'
                              }`}
                            >
                              <Check className="h-3 w-3 stroke-[3]" />
                            </button>

                            {/* Time Column */}
                            <div className="w-24 shrink-0 sm:w-28">
                              <p className="font-mono-num text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                {formatTimeRange(block.startMinutes, block.durationMinutes)}
                              </p>
                              <p className="mt-0.5 font-mono-num text-[10px] text-zinc-400 dark:text-zinc-500">
                                {formatDuration(block.durationMinutes)}
                              </p>
                            </div>

                            {/* Content */}
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p
                                  className={`text-sm font-medium text-zinc-900 dark:text-zinc-100 ${
                                    block.completed ? 'line-through opacity-75' : ''
                                  }`}
                                >
                                  {block.title}
                                </p>
                                <span
                                  className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${cat.pillClass}`}
                                >
                                  <span className={`h-1.5 w-1.5 rounded-full ${cat.dotClass}`} />
                                  {cat.shortLabel}
                                </span>
                                {isLive && (
                                  <span className="rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-medium text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                                    Now
                                  </span>
                                )}
                              </div>
                              {block.notes && (
                                <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                                  {block.notes}
                                </p>
                              )}
                            </div>

                            {/* Reminder & Focus Action */}
                            <div className="flex shrink-0 items-center gap-1.5">
                              {block.recurrence && block.recurrence !== 'none' && (
                                <span
                                  title={`Repeats ${block.recurrence}`}
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500"
                                >
                                  <Repeat className="h-3 w-3" />
                                </span>
                              )}
                              {block.reminderMinutes !== null && !block.completed && (
                                <div
                                  title={`Reminder: ${
                                    block.reminderMinutes === 0
                                      ? 'At start time'
                                      : `${block.reminderMinutes}m before`
                                  }`}
                                  className="flex items-center gap-1 rounded-md bg-zinc-100 px-1.5 py-1 font-mono-num text-[10px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                                >
                                  <Bell className="h-3 w-3" />
                                  <span className="hidden sm:inline">
                                    {block.reminderMinutes === 0
                                      ? '0m'
                                      : `-${block.reminderMinutes}m`}
                                  </span>
                                </div>
                              )}
                              {!block.completed && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onStartFocus(block);
                                  }}
                                  title="Start Focus Timer"
                                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-zinc-400 opacity-100 transition hover:bg-indigo-50 hover:text-indigo-600 sm:opacity-0 sm:group-hover:opacity-100 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-400"
                                >
                                  <Play className="h-3 w-3 fill-current" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))
          )}
        </section>
      </div>
    </div>
  );
};
