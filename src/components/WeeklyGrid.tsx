import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Check, Clock, Plus, Repeat } from 'lucide-react';
import type { BacklogTask, TimeBlock } from '../types';
import { CATEGORIES } from '../utils/categories';
import {
  clamp,
  formatDateKey,
  formatDuration,
  formatMinutes,
  formatShortWeekday,
  formatTimeRange,
  getNowMinutes,
  getTodayKey,
  getWeekDays,
  GRID_END_HOUR,
  GRID_END_MINUTES,
  GRID_START_HOUR,
  GRID_START_MINUTES,
  HOUR_HEIGHT_PX,
  SNAP_MINUTES,
  snapMinutes,
  TOTAL_GRID_MINUTES,
} from '../utils/date';
import { computeOverlapLayout } from '../utils/overlap';

interface WeeklyGridProps {
  weekStart: Date;
  blocks: TimeBlock[];
  draggingBacklogTask: BacklogTask | null;
  onCreateAtSlot: (date: string, startMinutes: number, durationMinutes?: number) => void;
  onSelectBlock: (block: TimeBlock) => void;
  onToggleComplete: (id: string) => void;
  onMoveBlock: (id: string, date: string, startMinutes: number) => void;
  onResizeBlock: (id: string, durationMinutes: number) => void;
  onScheduleBacklogTask: (taskId: string, date: string, startMinutes: number) => void;
}

interface ActivePointerDrag {
  mode: 'move' | 'resize';
  block: TimeBlock;
  startClientY: number;
  startClientX: number;
  currentDate: string;
  currentStartMinutes: number;
  currentDurationMinutes: number;
  hasMoved: boolean;
}

interface BacklogDropPreview {
  date: string;
  startMinutes: number;
  durationMinutes: number;
  title: string;
  category: BacklogTask['category'];
}

interface CreateDragState {
  date: string;
  anchorMinutes: number;
  currentMinutes: number;
  startClientY: number;
  colTop: number;
  hasDragged: boolean;
}

const HOURS = Array.from(
  { length: GRID_END_HOUR - GRID_START_HOUR },
  (_, i) => GRID_START_HOUR + i
);

const TOTAL_HEIGHT_PX = (TOTAL_GRID_MINUTES / 60) * HOUR_HEIGHT_PX;

export const WeeklyGrid: React.FC<WeeklyGridProps> = ({
  weekStart,
  blocks,
  draggingBacklogTask,
  onCreateAtSlot,
  onSelectBlock,
  onToggleComplete,
  onMoveBlock,
  onResizeBlock,
  onScheduleBacklogTask,
}) => {
  const weekDays = useMemo(() => getWeekDays(weekStart), [weekStart]);
  const todayKey = getTodayKey();

  // Mobile single-day selector (defaults to today if in current week, else Monday)
  const [mobileDayIndex, setMobileDayIndex] = useState<number>(() => {
    const idx = weekDays.findIndex((d) => formatDateKey(d) === todayKey);
    return idx >= 0 ? idx : 0;
  });

  useEffect(() => {
    const idx = weekDays.findIndex((d) => formatDateKey(d) === todayKey);
    setMobileDayIndex(idx >= 0 ? idx : 0);
  }, [weekDays, todayKey]);

  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const visibleDays = useMemo(
    () => (isMobile ? [weekDays[mobileDayIndex] ?? weekDays[0]] : weekDays),
    [isMobile, weekDays, mobileDayIndex]
  );

  // Live current time indicator
  const [nowMinutes, setNowMinutes] = useState<number>(() => getNowMinutes());
  useEffect(() => {
    const interval = window.setInterval(() => setNowMinutes(getNowMinutes()), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  // Scroll to ~07:30 (or 1 hour before current time if earlier) on initial mount
  const scrollRef = useRef<HTMLDivElement>(null);
  const columnsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      const targetMinutes = clamp(7 * 60 + 30, 0, TOTAL_GRID_MINUTES - 360);
      scrollRef.current.scrollTop = (targetMinutes / 60) * HOUR_HEIGHT_PX;
    }
  }, []);

  // Pointer drag / resize state
  const [activeDrag, setActiveDrag] = useState<ActivePointerDrag | null>(null);
  const activeDragRef = useRef<ActivePointerDrag | null>(null);
  const suppressClickRef = useRef(false);

  // HTML5 backlog drop preview
  const [dropPreview, setDropPreview] = useState<BacklogDropPreview | null>(null);

  // Hover empty-slot preview
  const [hoverSlot, setHoverSlot] = useState<{ date: string; startMinutes: number } | null>(null);

  // Drag-to-create state
  const [createDrag, setCreateDrag] = useState<CreateDragState | null>(null);
  const createDragRef = useRef<CreateDragState | null>(null);

  useEffect(() => {
    createDragRef.current = createDrag;
  }, [createDrag]);

  useEffect(() => {
    if (!createDrag) return;

    const handleMove = (e: PointerEvent) => {
      const cur = createDragRef.current;
      if (!cur) return;
      const moved = cur.hasDragged || Math.abs(e.clientY - cur.startClientY) > 8;
      const y = clamp(e.clientY - cur.colTop, 0, TOTAL_HEIGHT_PX);
      const rawMin = GRID_START_MINUTES + (y / HOUR_HEIGHT_PX) * 60;
      const snapped = clamp(snapMinutes(rawMin, SNAP_MINUTES), GRID_START_MINUTES, GRID_END_MINUTES);
      const next: CreateDragState = {
        ...cur,
        currentMinutes: snapped,
        hasDragged: moved,
      };
      createDragRef.current = next;
      setCreateDrag(next);
    };

    const handleUp = () => {
      const cur = createDragRef.current;
      if (cur) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 120);

        if (cur.hasDragged) {
          const start = Math.min(cur.anchorMinutes, cur.currentMinutes);
          const end = Math.max(cur.anchorMinutes, cur.currentMinutes);
          const duration = Math.max(30, end - start);
          onCreateAtSlot(cur.date, start, duration);
        } else {
          const snapped30 = clamp(
            snapMinutes(cur.anchorMinutes, 30),
            GRID_START_MINUTES,
            GRID_END_MINUTES - 30
          );
          onCreateAtSlot(cur.date, snapped30, 60);
        }
      }
      createDragRef.current = null;
      setCreateDrag(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [Boolean(createDrag), onCreateAtSlot]);

  const scrollToNow = useCallback(() => {
    if (!scrollRef.current) return;
    const target = clamp(nowMinutes - 120, 0, TOTAL_GRID_MINUTES - 360);
    scrollRef.current.scrollTo({
      top: (target / 60) * HOUR_HEIGHT_PX,
      behavior: 'smooth',
    });
  }, [nowMinutes]);

  // Keep ref in sync for window pointer listeners
  useEffect(() => {
    activeDragRef.current = activeDrag;
  }, [activeDrag]);

  useEffect(() => {
    if (!activeDrag) return;

    const handlePointerMove = (e: PointerEvent) => {
      const current = activeDragRef.current;
      if (!current) return;

      const deltaY = e.clientY - current.startClientY;
      const deltaX = e.clientX - current.startClientX;
      const movedEnough = current.hasMoved || Math.hypot(deltaX, deltaY) > 4;

      if (!movedEnough) return;

      const deltaMinutes = (deltaY / HOUR_HEIGHT_PX) * 60;

      if (current.mode === 'move') {
        const nextStart = clamp(
          snapMinutes(current.block.startMinutes + deltaMinutes, SNAP_MINUTES),
          GRID_START_MINUTES,
          GRID_END_MINUTES - current.block.durationMinutes
        );

        let nextDate = current.currentDate;
        if (columnsRef.current) {
          const rect = columnsRef.current.getBoundingClientRect();
          const relX = clamp(e.clientX - rect.left, 0, rect.width - 1);
          const colIdx = clamp(
            Math.floor((relX / rect.width) * visibleDays.length),
            0,
            visibleDays.length - 1
          );
          nextDate = formatDateKey(visibleDays[colIdx]);
        }

        const updated: ActivePointerDrag = {
          ...current,
          hasMoved: true,
          currentDate: nextDate,
          currentStartMinutes: nextStart,
        };
        activeDragRef.current = updated;
        setActiveDrag(updated);
      } else {
        const nextDuration = clamp(
          snapMinutes(current.block.durationMinutes + deltaMinutes, SNAP_MINUTES),
          15,
          GRID_END_MINUTES - current.block.startMinutes
        );
        const updated: ActivePointerDrag = {
          ...current,
          hasMoved: true,
          currentDurationMinutes: nextDuration,
        };
        activeDragRef.current = updated;
        setActiveDrag(updated);
      }
    };

    const handlePointerUp = () => {
      const current = activeDragRef.current;
      if (current && current.hasMoved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 120);

        if (current.mode === 'move') {
          if (
            current.currentDate !== current.block.date ||
            current.currentStartMinutes !== current.block.startMinutes
          ) {
            onMoveBlock(current.block.id, current.currentDate, current.currentStartMinutes);
          }
        } else if (current.currentDurationMinutes !== current.block.durationMinutes) {
          onResizeBlock(current.block.id, current.currentDurationMinutes);
        }
      }
      activeDragRef.current = null;
      setActiveDrag(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [Boolean(activeDrag), visibleDays, onMoveBlock, onResizeBlock]);

  // Apply live drag preview to blocks so overlap & placement update live
  const effectiveBlocks = useMemo(() => {
    if (!activeDrag || !activeDrag.hasMoved) return blocks;
    return blocks.map((b) =>
      b.id === activeDrag.block.id
        ? {
            ...b,
            date: activeDrag.currentDate,
            startMinutes: activeDrag.currentStartMinutes,
            durationMinutes: activeDrag.currentDurationMinutes,
          }
        : b
    );
  }, [blocks, activeDrag]);

  const blocksByDate = useMemo(() => {
    const map = new Map<string, TimeBlock[]>();
    for (const day of weekDays) {
      map.set(formatDateKey(day), []);
    }
    for (const block of effectiveBlocks) {
      const list = map.get(block.date);
      if (list) list.push(block);
    }
    return map;
  }, [effectiveBlocks, weekDays]);

  const minutesFromClientY = (colEl: HTMLElement, clientY: number, step = SNAP_MINUTES): number => {
    const rect = colEl.getBoundingClientRect();
    const y = clamp(clientY - rect.top, 0, TOTAL_HEIGHT_PX);
    const raw = GRID_START_MINUTES + (y / HOUR_HEIGHT_PX) * 60;
    return clamp(snapMinutes(raw, step), GRID_START_MINUTES, GRID_END_MINUTES - 15);
  };

  const showCurrentTimeLine =
    nowMinutes >= GRID_START_MINUTES && nowMinutes <= GRID_END_MINUTES;
  const currentTimeTopPx = ((nowMinutes - GRID_START_MINUTES) / 60) * HOUR_HEIGHT_PX;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-white dark:bg-zinc-950">
      {/* Mobile Day Strip */}
      {isMobile && (
        <div className="grid grid-cols-7 gap-1 border-b border-zinc-200/80 bg-zinc-50/70 px-2 py-2 dark:border-zinc-800/80 dark:bg-zinc-900/50">
          {weekDays.map((day, idx) => {
            const key = formatDateKey(day);
            const isToday = key === todayKey;
            const selected = idx === mobileDayIndex;
            const count = blocksByDate.get(key)?.length ?? 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setMobileDayIndex(idx)}
                className={`flex flex-col items-center rounded-xl py-1.5 transition ${
                  selected
                    ? 'bg-zinc-900 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-950'
                    : isToday
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
                }`}
              >
                <span className="text-[10px] font-medium uppercase">
                  {formatShortWeekday(day).slice(0, 2)}
                </span>
                <span className="mt-0.5 font-mono-num text-xs font-semibold">
                  {day.getDate()}
                </span>
                <span
                  className={`mt-1 h-1 w-1 rounded-full ${
                    count > 0
                      ? selected
                        ? 'bg-white dark:bg-zinc-950'
                        : 'bg-indigo-500'
                      : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Sticky Day Column Headers */}
      <div className="flex shrink-0 border-b border-zinc-200/80 bg-white/95 dark:border-zinc-800/80 dark:bg-zinc-950/95">
        {/* Time Gutter Spacer */}
        <div className="w-14 shrink-0 border-r border-zinc-200/70 px-2 py-2.5 text-right dark:border-zinc-800/70 sm:w-16">
          <span className="font-mono-num text-[10px] font-medium text-zinc-400 dark:text-zinc-500">
            GMT{new Date().getTimezoneOffset() <= 0 ? '+' : '-'}
            {Math.abs(Math.floor(new Date().getTimezoneOffset() / 60))}
          </span>
        </div>

        <div
          className="grid flex-1"
          style={{ gridTemplateColumns: `repeat(${visibleDays.length}, minmax(0, 1fr))` }}
        >
          {visibleDays.map((day) => {
            const key = formatDateKey(day);
            const isToday = key === todayKey;
            const dayBlocks = blocksByDate.get(key) ?? [];
            const dayTotalMin = dayBlocks.reduce((acc, b) => acc + b.durationMinutes, 0);

            return (
              <div
                key={key}
                className={`flex items-center justify-between border-r border-zinc-200/60 px-2.5 py-2.5 last:border-r-0 dark:border-zinc-800/60 sm:flex-col sm:items-start sm:gap-1 ${
                  isToday
                    ? 'bg-indigo-50/55 dark:bg-indigo-950/25'
                    : day.getDay() === 0 || day.getDay() === 6
                    ? 'bg-zinc-50/60 dark:bg-zinc-900/30'
                    : ''
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider ${
                      isToday
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  >
                    {formatShortWeekday(day)}
                  </span>
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono-num text-xs font-semibold transition ${
                      isToday
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30 dark:bg-indigo-500'
                        : 'text-zinc-800 dark:text-zinc-200'
                    }`}
                  >
                    {day.getDate()}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono-num text-[10px] text-zinc-400 dark:text-zinc-500">
                    {dayTotalMin > 0 ? formatDuration(dayTotalMin) : '—'}
                  </span>
                  {dayBlocks.length > 0 && (
                    <span className="hidden h-1 w-1 rounded-full bg-zinc-300 dark:bg-zinc-700 sm:inline-block" />
                  )}
                  {dayBlocks.length > 0 && (
                    <span className="hidden text-[10px] text-zinc-400 dark:text-zinc-500 sm:inline">
                      {dayBlocks.length}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Scrollable Time Grid */}
      <div ref={scrollRef} className="relative flex-1 overflow-y-auto select-none">
        <div className="relative flex" style={{ height: TOTAL_HEIGHT_PX }}>
          {/* Time Labels Gutter */}
          <div className="relative w-14 shrink-0 border-r border-zinc-200/70 bg-zinc-50/40 dark:border-zinc-800/70 dark:bg-zinc-950 sm:w-16">
            {HOURS.map((hour, idx) => (
              <div
                key={hour}
                style={{ top: idx === 0 ? 3 : idx * HOUR_HEIGHT_PX }}
                className={`absolute right-2 font-mono-num text-[10px] font-medium text-zinc-400 dark:text-zinc-500 ${
                  idx === 0 ? '' : '-translate-y-2'
                }`}
              >
                {`${String(hour).padStart(2, '0')}:00`}
              </div>
            ))}

            {/* Current time badge in gutter */}
            {showCurrentTimeLine && (
              <div
                style={{ top: currentTimeTopPx }}
                className="absolute right-1 z-20 -translate-y-1/2 rounded bg-rose-500 px-1 py-0.5 font-mono-num text-[9px] font-semibold text-white shadow-xs"
              >
                {formatMinutes(nowMinutes)}
              </div>
            )}
          </div>

          {/* Day Columns */}
          <div
            ref={columnsRef}
            className="relative grid flex-1"
            style={{ gridTemplateColumns: `repeat(${visibleDays.length}, minmax(0, 1fr))` }}
          >
            {visibleDays.map((day) => {
              const dateKey = formatDateKey(day);
              const isToday = dateKey === todayKey;
              const isWeekend = day.getDay() === 0 || day.getDay() === 6;
              const dayBlocks = blocksByDate.get(dateKey) ?? [];
              const positioned = computeOverlapLayout(dayBlocks);

              return (
                <div
                  key={dateKey}
                  className={`relative border-r border-zinc-200/60 last:border-r-0 dark:border-zinc-800/60 ${
                    isToday
                      ? 'bg-indigo-50/20 dark:bg-indigo-950/15'
                      : isWeekend
                      ? 'bg-zinc-50/45 dark:bg-zinc-900/20'
                      : ''
                  }`}
                  onMouseMove={(e) => {
                    if (activeDrag || dropPreview) {
                      if (hoverSlot) setHoverSlot(null);
                      return;
                    }
                    if ((e.target as HTMLElement).closest('[data-timeblock-card="true"]')) {
                      if (hoverSlot) setHoverSlot(null);
                      return;
                    }
                    const hoveredMin = minutesFromClientY(e.currentTarget, e.clientY, 30);
                    if (
                      !hoverSlot ||
                      hoverSlot.date !== dateKey ||
                      hoverSlot.startMinutes !== hoveredMin
                    ) {
                      setHoverSlot({ date: dateKey, startMinutes: hoveredMin });
                    }
                  }}
                  onMouseLeave={() => {
                    setHoverSlot((prev) => (prev?.date === dateKey ? null : prev));
                  }}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    if ((e.target as HTMLElement).closest('[data-timeblock-card="true"]')) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const y = clamp(e.clientY - rect.top, 0, TOTAL_HEIGHT_PX);
                    const rawMin = GRID_START_MINUTES + (y / HOUR_HEIGHT_PX) * 60;
                    const anchor = clamp(
                      snapMinutes(rawMin, SNAP_MINUTES),
                      GRID_START_MINUTES,
                      GRID_END_MINUTES - 15
                    );
                    setHoverSlot(null);
                    setCreateDrag({
                      date: dateKey,
                      anchorMinutes: anchor,
                      currentMinutes: anchor + 30,
                      startClientY: e.clientY,
                      colTop: rect.top,
                      hasDragged: false,
                    });
                  }}
                  onClick={(e) => {
                    if (suppressClickRef.current) return;
                    if ((e.target as HTMLElement).closest('[data-timeblock-card="true"]')) return;
                    const clickedMinutes = minutesFromClientY(e.currentTarget, e.clientY, 30);
                    onCreateAtSlot(dateKey, clickedMinutes, 60);
                  }}
                  onDragOver={(e) => {
                    if (
                      !draggingBacklogTask &&
                      !e.dataTransfer.types.includes('application/x-timeblock-task')
                    ) {
                      return;
                    }
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    const duration = draggingBacklogTask?.durationMinutes ?? 45;
                    const rawStart = minutesFromClientY(e.currentTarget, e.clientY, SNAP_MINUTES);
                    const startMinutes = clamp(
                      rawStart,
                      GRID_START_MINUTES,
                      GRID_END_MINUTES - duration
                    );
                    setDropPreview({
                      date: dateKey,
                      startMinutes,
                      durationMinutes: duration,
                      title: draggingBacklogTask?.title ?? 'Scheduled Task',
                      category: draggingBacklogTask?.category ?? 'deep-work',
                    });
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setDropPreview((prev) => (prev?.date === dateKey ? null : prev));
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const rawData = e.dataTransfer.getData('application/x-timeblock-task');
                    let task: BacklogTask | null = draggingBacklogTask;
                    if (!task && rawData) {
                      try {
                        task = JSON.parse(rawData) as BacklogTask;
                      } catch {
                        task = null;
                      }
                    }
                    if (task) {
                      const rawStart = minutesFromClientY(e.currentTarget, e.clientY, SNAP_MINUTES);
                      const startMinutes = clamp(
                        rawStart,
                        GRID_START_MINUTES,
                        GRID_END_MINUTES - task.durationMinutes
                      );
                      onScheduleBacklogTask(task.id, dateKey, startMinutes);
                    }
                    setDropPreview(null);
                  }}
                >
                  {/* Hour & Half-Hour Grid Lines */}
                  {HOURS.map((hour, idx) => (
                    <React.Fragment key={hour}>
                      <div
                        style={{ top: idx * HOUR_HEIGHT_PX }}
                        className="pointer-events-none absolute inset-x-0 border-t border-zinc-200/75 dark:border-zinc-800/75"
                      />
                      <div
                        style={{ top: idx * HOUR_HEIGHT_PX + HOUR_HEIGHT_PX / 2 }}
                        className="pointer-events-none absolute inset-x-0 border-t border-dashed border-zinc-200/45 dark:border-zinc-800/40"
                      />
                    </React.Fragment>
                  ))}

                  {/* Empty Slot Hover Preview */}
                  {hoverSlot &&
                    hoverSlot.date === dateKey &&
                    !activeDrag &&
                    !dropPreview &&
                    !createDrag && (
                      <div
                        style={{
                          top:
                            ((hoverSlot.startMinutes - GRID_START_MINUTES) / 60) * HOUR_HEIGHT_PX +
                            1,
                          height: HOUR_HEIGHT_PX / 2 - 2,
                        }}
                        className="pointer-events-none absolute inset-x-1 z-0 flex items-center gap-1 rounded-md border border-dashed border-zinc-300/80 bg-zinc-100/65 px-2 text-[10px] font-medium text-zinc-500 transition-opacity dark:border-zinc-700/80 dark:bg-zinc-800/45 dark:text-zinc-400"
                      >
                        <Plus className="h-2.5 w-2.5 opacity-70" />
                        <span className="font-mono-num">
                          {formatMinutes(hoverSlot.startMinutes)}
                        </span>
                      </div>
                    )}

                  {/* Drag-to-Create Live Selection Box */}
                  {createDrag && createDrag.hasDragged && createDrag.date === dateKey && (() => {
                    const start = Math.min(createDrag.anchorMinutes, createDrag.currentMinutes);
                    const end = Math.max(createDrag.anchorMinutes, createDrag.currentMinutes);
                    const dur = Math.max(30, end - start);
                    return (
                      <div
                        style={{
                          top: ((start - GRID_START_MINUTES) / 60) * HOUR_HEIGHT_PX + 1,
                          height: Math.max(24, (dur / 60) * HOUR_HEIGHT_PX - 2),
                        }}
                        className="pointer-events-none absolute inset-x-1 z-30 flex flex-col justify-between overflow-hidden rounded-lg border-2 border-indigo-500/80 bg-indigo-500/15 px-2 py-1 text-indigo-800 shadow-sm backdrop-blur-[1px] dark:border-indigo-400/80 dark:bg-indigo-500/20 dark:text-indigo-200"
                      >
                        <span className="truncate text-[11px] font-semibold">New Time Block</span>
                        <span className="font-mono-num text-[10px] font-medium">
                          {formatTimeRange(start, dur)} · {formatDuration(dur)}
                        </span>
                      </div>
                    );
                  })()}

                  {/* Current Time Line for Today */}
                  {isToday && showCurrentTimeLine && (
                    <div
                      style={{ top: currentTimeTopPx }}
                      className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
                    >
                      <span className="-ml-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.65)] ring-2 ring-white dark:ring-zinc-950" />
                      <div className="h-[1.5px] flex-1 bg-gradient-to-r from-rose-500 via-rose-500/80 to-rose-500/30" />
                    </div>
                  )}

                  {/* Backlog Drag-Over Drop Ghost */}
                  {dropPreview && dropPreview.date === dateKey && (
                    <div
                      style={{
                        top: ((dropPreview.startMinutes - GRID_START_MINUTES) / 60) * HOUR_HEIGHT_PX,
                        height: Math.max(
                          24,
                          (dropPreview.durationMinutes / 60) * HOUR_HEIGHT_PX - 2
                        ),
                      }}
                      className="pointer-events-none absolute inset-x-1 z-20 flex flex-col justify-between overflow-hidden rounded-lg border-2 border-dashed border-indigo-400 bg-indigo-50/80 px-2 py-1 text-indigo-800 dark:border-indigo-400/70 dark:bg-indigo-950/60 dark:text-indigo-200"
                    >
                      <span className="truncate text-[11px] font-semibold">
                        {dropPreview.title}
                      </span>
                      <span className="font-mono-num text-[10px] opacity-80">
                        {formatTimeRange(dropPreview.startMinutes, dropPreview.durationMinutes)}
                      </span>
                    </div>
                  )}

                  {/* Scheduled Time Blocks */}
                  {positioned.map(({ block, columnIndex, totalColumns }) => {
                    const cat = CATEGORIES[block.category];
                    const isBeingDragged =
                      activeDrag?.hasMoved && activeDrag.block.id === block.id;
                    const isLiveNow =
                      isToday &&
                      !block.completed &&
                      nowMinutes >= block.startMinutes &&
                      nowMinutes < block.startMinutes + block.durationMinutes;

                    // Clamp visual render within grid window
                    const visibleStart = Math.max(block.startMinutes, GRID_START_MINUTES);
                    const visibleEnd = Math.min(
                      block.startMinutes + block.durationMinutes,
                      GRID_END_MINUTES
                    );
                    if (visibleEnd <= visibleStart) return null;

                    const topPx = ((visibleStart - GRID_START_MINUTES) / 60) * HOUR_HEIGHT_PX;
                    const heightPx = Math.max(
                      22,
                      ((visibleEnd - visibleStart) / 60) * HOUR_HEIGHT_PX - 2
                    );

                    const widthPct = 100 / totalColumns;
                    const leftPct = columnIndex * widthPct;
                    const compact = heightPx < 44;
                    const showNotes = heightPx >= 78 && Boolean(block.notes);

                    return (
                      <div
                        key={block.id}
                        data-timeblock-card="true"
                        style={{
                          top: topPx + 1,
                          height: heightPx,
                          left: `calc(${leftPct}% + 3px)`,
                          width: `calc(${widthPct}% - 6px)`,
                        }}
                        onPointerDown={(e) => {
                          if (e.button !== 0) return;
                          if ((e.target as HTMLElement).closest('button')) return;
                          e.stopPropagation();
                          setActiveDrag({
                            mode: 'move',
                            block,
                            startClientX: e.clientX,
                            startClientY: e.clientY,
                            currentDate: block.date,
                            currentStartMinutes: block.startMinutes,
                            currentDurationMinutes: block.durationMinutes,
                            hasMoved: false,
                          });
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (suppressClickRef.current) return;
                          onSelectBlock(block);
                        }}
                        className={`group absolute flex cursor-grab flex-col overflow-hidden rounded-lg border pl-2.5 pr-1.5 py-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] transition-shadow active:cursor-grabbing dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${
                          cat.blockClass
                        } ${
                          isBeingDragged
                            ? 'z-30 shadow-xl ring-2 ring-indigo-500/50'
                            : isLiveNow
                            ? 'z-20 shadow-md ring-1.5 ring-rose-500/45 dark:ring-rose-400/45'
                            : 'z-10 shadow-2xs hover:z-20 hover:shadow-sm'
                        } ${block.completed ? 'opacity-60 saturate-50' : ''}`}
                      >
                        {/* Left color bar */}
                        <span
                          className={`absolute inset-y-0 left-0 w-1 ${cat.accentBarClass}`}
                        />

                        {/* Live Drag / Resize Floating Pill */}
                        {isBeingDragged && (
                          <div className="pointer-events-none absolute top-1 right-1 z-30 rounded-md bg-zinc-900/90 px-1.5 py-0.5 font-mono-num text-[9px] font-semibold text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-950">
                            {formatTimeRange(block.startMinutes, block.durationMinutes)} ·{' '}
                            {formatDuration(block.durationMinutes)}
                          </div>
                        )}

                        {/* Title Row */}
                        <div className="flex items-start gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleComplete(block.id);
                            }}
                            title={block.completed ? 'Mark incomplete' : 'Mark completed'}
                            className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border transition ${
                              block.completed
                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                : 'border-current/30 opacity-0 hover:border-current/70 group-hover:opacity-100'
                            }`}
                          >
                            {block.completed && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              {isLiveNow && (
                                <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-rose-500" />
                              )}
                              <p
                                className={`truncate text-[11px] leading-tight font-semibold tracking-[-0.01em] ${
                                  block.completed ? 'line-through opacity-80' : ''
                                }`}
                              >
                                {block.title}
                              </p>
                            </div>

                            {!compact && (
                              <div className="mt-0.5 flex items-center gap-1 font-mono-num text-[10px] opacity-75">
                                <span className="truncate">
                                  {formatTimeRange(block.startMinutes, block.durationMinutes)}
                                </span>
                                {block.reminderMinutes !== null && !block.completed && (
                                  <Bell className="h-2.5 w-2.5 shrink-0 opacity-75" />
                                )}
                                {block.recurrence && block.recurrence !== 'none' && (
                                  <Repeat className="h-2.5 w-2.5 shrink-0 opacity-70" />
                                )}
                              </div>
                            )}

                            {showNotes && (
                              <p className="mt-1 line-clamp-2 text-[10px] leading-snug opacity-70">
                                {block.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Bottom Resize Handle */}
                        <div
                          onPointerDown={(e) => {
                            if (e.button !== 0) return;
                            e.stopPropagation();
                            setActiveDrag({
                              mode: 'resize',
                              block,
                              startClientX: e.clientX,
                              startClientY: e.clientY,
                              currentDate: block.date,
                              currentStartMinutes: block.startMinutes,
                              currentDurationMinutes: block.durationMinutes,
                              hasMoved: false,
                            });
                          }}
                          title="Drag bottom edge to resize duration"
                          className="absolute inset-x-0 bottom-0 flex h-2.5 cursor-ns-resize items-center justify-center opacity-0 transition group-hover:opacity-100"
                        >
                          <span className="h-0.5 w-7 rounded-full bg-current/35" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* Floating "Jump to Now" mini pill */}
        <button
          type="button"
          onClick={scrollToNow}
          title="Scroll to current time"
          className="fixed right-5 bottom-5 z-20 inline-flex items-center gap-1.5 rounded-full border border-zinc-200/90 bg-white/90 px-3 py-1.5 text-[11px] font-medium text-zinc-700 shadow-md backdrop-blur-md transition hover:-translate-y-0.5 hover:border-zinc-300 hover:bg-white hover:text-zinc-950 active:scale-95 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white"
        >
          <Clock className="h-3 w-3 text-rose-500" />
          <span className="font-mono-num">{formatMinutes(nowMinutes)}</span>
        </button>
      </div>
    </div>
  );
};
