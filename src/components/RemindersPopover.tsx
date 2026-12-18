import React, { useEffect, useMemo, useRef } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Check,
  Clock,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { NotificationSettings, TimeBlock } from '../types';
import { CATEGORIES } from '../utils/categories';
import {
  formatMinutes,
  formatRelativeTime,
  getBlockStartTimestamp,
  parseDateKey,
} from '../utils/date';

interface RemindersPopoverProps {
  open: boolean;
  blocks: TimeBlock[];
  settings: NotificationSettings;
  onClose: () => void;
  onSelectBlock: (block: TimeBlock) => void;
  onToggleComplete: (id: string) => void;
  onDismissReminder: (id: string) => void;
  onToggleSound: () => void;
  onToggleBrowser: () => void;
  onTestReminder: () => void;
}

export const RemindersPopover: React.FC<RemindersPopoverProps> = ({
  open,
  blocks,
  settings,
  onClose,
  onSelectBlock,
  onToggleComplete,
  onDismissReminder,
  onToggleSound,
  onToggleBrowser,
  onTestReminder,
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open, onClose]);

  const { missed, upcoming } = useMemo(() => {
    const now = Date.now();
    const pastWindowMs = 24 * 60 * 60 * 1000;
    const futureWindowMs = 7 * 24 * 60 * 60 * 1000;

    const missedList: { block: TimeBlock; triggerTs: number; startTs: number }[] = [];
    const upcomingList: { block: TimeBlock; triggerTs: number; startTs: number }[] = [];

    for (const block of blocks) {
      if (block.completed || block.reminderMinutes === null || block.reminderDismissed) {
        continue;
      }
      const startTs = getBlockStartTimestamp(block.date, block.startMinutes);
      const triggerTs = startTs - block.reminderMinutes * 60_000;

      if (triggerTs <= now && now - triggerTs <= pastWindowMs) {
        missedList.push({ block, triggerTs, startTs });
      } else if (triggerTs > now && triggerTs - now <= futureWindowMs) {
        upcomingList.push({ block, triggerTs, startTs });
      }
    }

    missedList.sort((a, b) => b.triggerTs - a.triggerTs);
    upcomingList.sort((a, b) => a.triggerTs - b.triggerTs);

    return { missed: missedList, upcoming: upcomingList.slice(0, 8) };
  }, [blocks]);

  if (!open) return null;

  const now = Date.now();

  return (
    <div
      ref={ref}
      className="animate-popover-in absolute right-0 mt-2 w-80 origin-top-right overflow-hidden rounded-2xl border border-zinc-200/90 bg-white/95 shadow-2xl backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/95 sm:w-96"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-200/80 px-4 py-3 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-indigo-500" />
          <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            Reminders &amp; Focus Alerts
          </h3>
        </div>
        <button
          type="button"
          onClick={onTestReminder}
          className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-[10px] font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
        >
          <Sparkles className="h-2.5 w-2.5" />
          Test Alert
        </button>
      </div>

      {/* Quick Notification Settings */}
      <div className="border-b border-zinc-200/70 bg-zinc-50/70 px-4 py-2.5 dark:border-zinc-800/80 dark:bg-zinc-950/50">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onToggleBrowser}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
              settings.browserEnabled
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-950/60 dark:text-indigo-300'
                : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400'
            }`}
          >
            {settings.browserEnabled ? (
              <BellRing className="h-3.5 w-3.5" />
            ) : (
              <BellOff className="h-3.5 w-3.5" />
            )}
            Desktop {settings.browserEnabled ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
              settings.soundEnabled
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-950/60 dark:text-indigo-300'
                : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400'
            }`}
          >
            {settings.soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            Chime {settings.soundEnabled ? 'On' : 'Off'}
          </button>
        </div>
        <p className="mt-1.5 text-[10px] leading-snug text-zinc-500 dark:text-zinc-400">
          {settings.browserEnabled
            ? 'System-wide OS alerts active — notifies across any tab or app while this tab stays open.'
            : 'Enable Desktop alerts to receive OS notifications over any open tab or app.'}
        </p>
      </div>

      {/* Lists */}
      <div className="max-h-80 overflow-y-auto p-3 space-y-4">
        {missed.length === 0 && upcoming.length === 0 ? (
          <div className="py-8 text-center">
            <Clock className="mx-auto mb-2 h-5 w-5 text-zinc-300 dark:text-zinc-600" />
            <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              No active reminders
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-400 dark:text-zinc-500">
              Add a reminder to any time block to stay on track.
            </p>
          </div>
        ) : (
          <>
            {missed.length > 0 && (
              <div>
                <p className="mb-1.5 px-1 text-[10px] font-semibold tracking-wider text-rose-500 uppercase">
                  Missed / Past Due ({missed.length})
                </p>
                <div className="space-y-1.5">
                  {missed.map(({ block, startTs }) => {
                    const cat = CATEGORIES[block.category];
                    return (
                      <div
                        key={block.id}
                        onClick={() => {
                          onSelectBlock(block);
                          onClose();
                        }}
                        className="group flex cursor-pointer items-center gap-2.5 rounded-xl border border-rose-200/70 bg-rose-50/40 p-2.5 transition hover:bg-rose-50/80 dark:border-rose-900/40 dark:bg-rose-950/20 dark:hover:bg-rose-950/35"
                      >
                        <span className={`h-2 w-2 shrink-0 rounded-full ${cat.dotClass}`} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                            {block.title}
                          </p>
                          <p className="mt-0.5 font-mono-num text-[10px] text-zinc-500 dark:text-zinc-400">
                            {formatMinutes(block.startMinutes)} · {formatRelativeTime(startTs - now)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleComplete(block.id);
                            }}
                            title="Mark completed"
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-zinc-400 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-400"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDismissReminder(block.id);
                            }}
                            title="Dismiss reminder"
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {upcoming.length > 0 && (
              <div>
                <p className="mb-1.5 px-1 text-[10px] font-semibold tracking-wider text-zinc-400 uppercase dark:text-zinc-500">
                  Upcoming ({upcoming.length})
                </p>
                <div className="space-y-1">
                  {upcoming.map(({ block, startTs }) => {
                    const cat = CATEGORIES[block.category];
                    const dateLabel = parseDateKey(block.date).toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    });
                    return (
                      <div
                        key={block.id}
                        onClick={() => {
                          onSelectBlock(block);
                          onClose();
                        }}
                        className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 transition hover:bg-zinc-100/80 dark:hover:bg-zinc-800/70"
                      >
                        <span className={`h-2 w-2 shrink-0 rounded-full ${cat.dotClass}`} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-zinc-800 dark:text-zinc-200">
                            {block.title}
                          </p>
                          <p className="mt-0.5 font-mono-num text-[10px] text-zinc-500 dark:text-zinc-400">
                            {dateLabel} · {formatMinutes(block.startMinutes)} (
                            {block.reminderMinutes === 0
                              ? 'at start'
                              : `${block.reminderMinutes}m prior`}
                            )
                          </p>
                        </div>
                        <span className="shrink-0 rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono-num text-[10px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                          {formatRelativeTime(startTs - now)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
