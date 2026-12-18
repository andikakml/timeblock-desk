import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  BacklogTask,
  CategoryId,
  NotificationSettings,
  RecurrenceRule,
  ReminderOffset,
  ThemeMode,
  TimeBlock,
  ToastItem,
} from '../types';
import {
  addDays,
  formatDateKey,
  formatMinutes,
  getBlockStartTimestamp,
  getWeekDays,
  parseDateKey,
} from '../utils/date';
import { createSampleData } from '../utils/sampleData';
import { playGentleChime } from '../utils/sound';
import {
  buildExportJson,
  loadInitialData,
  loadNotificationSettings,
  loadTheme,
  parseImportJson,
  saveBacklog,
  saveBlocks,
  saveNotificationSettings,
  saveTheme,
} from '../utils/storage';

export interface CreateBlockInput {
  title: string;
  category: CategoryId;
  date: string;
  startMinutes: number;
  durationMinutes: number;
  notes?: string;
  reminderMinutes?: ReminderOffset;
  completed?: boolean;
  recurrence?: RecurrenceRule;
}

interface HistorySnapshot {
  blocks: TimeBlock[];
  backlog: BacklogTask[];
}

const MAX_HISTORY = 40;
const DEFAULT_DOC_TITLE = 'Timeblock — Calm Weekly Time-Blocking Planner';

const NOTIFICATION_ICON_DATA_URL =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#18181b"/><rect x="10" y="12" width="20" height="18" rx="4" fill="#ffffff"/><rect x="34" y="12" width="20" height="29" rx="4" fill="#818cf8"/><rect x="10" y="34" width="20" height="18" rx="4" fill="#ffffff" opacity="0.45"/><rect x="34" y="45" width="20" height="7" rx="3.5" fill="#ffffff"/></svg>'
  );

function generateRecurrenceDates(startDateKey: string, rule: RecurrenceRule): string[] {
  if (rule === 'none') return [startDateKey];
  const base = parseDateKey(startDateKey);
  const dates: string[] = [startDateKey];

  if (rule === 'daily') {
    for (let i = 1; i < 14; i++) {
      dates.push(formatDateKey(addDays(base, i)));
    }
  } else if (rule === 'weekdays') {
    let cursor = base;
    let added = 0;
    while (added < 19) {
      cursor = addDays(cursor, 1);
      const d = cursor.getDay();
      if (d !== 0 && d !== 6) {
        dates.push(formatDateKey(cursor));
        added++;
      }
    }
  } else if (rule === 'weekly') {
    for (let i = 1; i < 6; i++) {
      dates.push(formatDateKey(addDays(base, i * 7)));
    }
  }

  return dates;
}

export function useTimeblockStore() {
  const [initial] = useState(() => loadInitialData());
  const [blocks, setBlocks] = useState<TimeBlock[]>(initial.blocks);
  const [backlog, setBacklog] = useState<BacklogTask[]>(initial.backlog);
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>(() =>
    loadNotificationSettings()
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Undo / Redo stacks
  const [past, setPast] = useState<HistorySnapshot[]>([]);
  const [future, setFuture] = useState<HistorySnapshot[]>([]);
  const stateRef = useRef<HistorySnapshot>({ blocks: initial.blocks, backlog: initial.backlog });

  useEffect(() => {
    stateRef.current = { blocks, backlog };
  }, [blocks, backlog]);

  const firedRemindersRef = useRef<Set<string>>(new Set());

  // Sync theme to document root
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Persist blocks & backlog
  useEffect(() => {
    saveBlocks(blocks);
  }, [blocks]);

  useEffect(() => {
    saveBacklog(backlog);
  }, [backlog]);

  useEffect(() => {
    saveNotificationSettings(notificationSettings);
  }, [notificationSettings]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>, autoDismissMs = 5500) => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      if (autoDismissMs > 0) {
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, autoDismissMs);
      }
      return id;
    },
    []
  );

  const commitHistory = useCallback(() => {
    const snap = stateRef.current;
    setPast((prev) => [...prev.slice(-(MAX_HISTORY - 1)), snap]);
    setFuture([]);
  }, []);

  const undo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      const current = stateRef.current;
      setFuture((f) => [current, ...f.slice(0, MAX_HISTORY - 1)]);
      setBlocks(previous.blocks);
      setBacklog(previous.backlog);
      pushToast({ title: 'Undone', type: 'info' }, 2200);
      return prevPast.slice(0, -1);
    });
  }, [pushToast]);

  const redo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      const current = stateRef.current;
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), current]);
      setBlocks(next.blocks);
      setBacklog(next.backlog);
      pushToast({ title: 'Redone', type: 'info' }, 2200);
      return prevFuture.slice(1);
    });
  }, [pushToast]);

  const sendBrowserNotification = useCallback((title: string, body: string, tag?: string) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      try {
        const notif = new Notification(title, {
          body,
          icon: NOTIFICATION_ICON_DATA_URL,
          badge: NOTIFICATION_ICON_DATA_URL,
          tag,
          requireInteraction: true,
        });
        notif.onclick = () => {
          window.focus();
          notif.close();
        };
      } catch {
        // Ignore notification errors in restricted contexts
      }
    }
  }, []);

  // Restore document title when user returns to this tab
  useEffect(() => {
    const restoreTitle = () => {
      if (!document.hidden) {
        document.title = DEFAULT_DOC_TITLE;
      }
    };
    document.addEventListener('visibilitychange', restoreTitle);
    window.addEventListener('focus', restoreTitle);
    return () => {
      document.removeEventListener('visibilitychange', restoreTitle);
      window.removeEventListener('focus', restoreTitle);
    };
  }, []);

  // Reminder polling loop driven by a Web Worker so reminders fire reliably even in background tabs
  useEffect(() => {
    const checkReminders = () => {
      const now = Date.now();
      for (const block of blocks) {
        if (block.completed || block.reminderMinutes === null || block.reminderDismissed) {
          continue;
        }
        const startTs = getBlockStartTimestamp(block.date, block.startMinutes);
        const triggerTs = startTs - block.reminderMinutes * 60_000;
        const fireKey = `${block.id}:${triggerTs}`;

        if (now >= triggerTs && now <= triggerTs + 120_000 && !firedRemindersRef.current.has(fireKey)) {
          firedRemindersRef.current.add(fireKey);

          const leadLabel =
            block.reminderMinutes === 0
              ? 'Starting now'
              : `Starts in ${block.reminderMinutes} min`;
          const desc = `${leadLabel} · ${formatMinutes(block.startMinutes)}`;

          pushToast(
            {
              title: block.title,
              description: desc,
              category: block.category,
              type: 'reminder',
              blockId: block.id,
            },
            8000
          );

          if (document.hidden) {
            document.title = `🔔 ${block.title} · Timeblock`;
          }

          if (notificationSettings.soundEnabled) {
            playGentleChime();
          }
          if (notificationSettings.browserEnabled) {
            sendBrowserNotification(`Timeblock · ${block.title}`, desc, fireKey);
          }
        }
      }
    };

    checkReminders();

    let worker: Worker | null = null;
    let workerUrl: string | null = null;
    let fallbackInterval: number | null = null;

    try {
      const workerCode = `setInterval(() => postMessage('tick'), 5000);`;
      const blob = new Blob([workerCode], { type: 'application/javascript' });
      workerUrl = URL.createObjectURL(blob);
      worker = new Worker(workerUrl);
      worker.onmessage = () => checkReminders();
    } catch {
      fallbackInterval = window.setInterval(checkReminders, 10_000);
    }

    return () => {
      if (worker) worker.terminate();
      if (workerUrl) URL.revokeObjectURL(workerUrl);
      if (fallbackInterval !== null) window.clearInterval(fallbackInterval);
    };
  }, [blocks, notificationSettings, pushToast, sendBrowserNotification]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const toggleSound = useCallback(() => {
    setNotificationSettings((prev) => {
      const next = !prev.soundEnabled;
      if (next) playGentleChime();
      return { ...prev, soundEnabled: next };
    });
  }, []);

  const toggleBrowserNotifications = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      pushToast({
        title: 'Browser notifications unavailable',
        description: 'This browser does not support the Notification API.',
        type: 'error',
      });
      return;
    }

    if (notificationSettings.browserEnabled) {
      setNotificationSettings((prev) => ({ ...prev, browserEnabled: false }));
      return;
    }

    if (Notification.permission === 'granted') {
      setNotificationSettings((prev) => ({ ...prev, browserEnabled: true }));
      pushToast({
        title: 'Browser notifications enabled',
        description: 'You will receive desktop alerts before scheduled blocks.',
        type: 'success',
      });
      return;
    }

    if (Notification.permission === 'denied') {
      pushToast({
        title: 'Permission blocked',
        description: 'Please allow notifications for this site in your browser settings.',
        type: 'error',
      });
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      setNotificationSettings((prev) => ({ ...prev, browserEnabled: true }));
      pushToast({
        title: 'Browser notifications enabled',
        description: 'Desktop reminders are now active.',
        type: 'success',
      });
    } else {
      pushToast({
        title: 'Notification permission declined',
        description: 'In-app reminders will continue to work normally.',
        type: 'info',
      });
    }
  }, [notificationSettings.browserEnabled, pushToast]);

  const triggerTestReminder = useCallback(() => {
    const title = 'Deep Work: Focus Session';
    const desc = 'Starts in 5 min · Focus mode ready';
    pushToast(
      {
        title,
        description: desc,
        category: 'deep-work',
        type: 'reminder',
      },
      6000
    );
    if (notificationSettings.soundEnabled) {
      playGentleChime();
    }
    if (notificationSettings.browserEnabled) {
      sendBrowserNotification(`Timeblock · ${title}`, desc, `test-${Date.now()}`);
    }
  }, [notificationSettings, pushToast, sendBrowserNotification]);

  const notifyFocusComplete = useCallback(
    (blockTitle: string) => {
      pushToast(
        {
          title: 'Focus session complete',
          description: blockTitle,
          type: 'success',
        },
        6000
      );
      if (notificationSettings.soundEnabled) {
        playGentleChime();
      }
      if (notificationSettings.browserEnabled) {
        sendBrowserNotification(
          'Timeblock · Focus Complete',
          `${blockTitle} — great work!`,
          `focus-${Date.now()}`
        );
      }
    },
    [notificationSettings, pushToast, sendBrowserNotification]
  );

  // Block operations
  const addBlock = useCallback(
    (input: CreateBlockInput): TimeBlock => {
      commitHistory();
      const rule: RecurrenceRule = input.recurrence ?? 'none';
      const dates = generateRecurrenceDates(input.date, rule);
      const seriesId = rule !== 'none' ? crypto.randomUUID() : undefined;
      const nowIso = new Date().toISOString();

      const created: TimeBlock[] = dates.map((d, idx) => ({
        id: crypto.randomUUID(),
        title: input.title.trim() || 'Untitled Block',
        category: input.category,
        date: d,
        startMinutes: input.startMinutes,
        durationMinutes: Math.max(15, input.durationMinutes),
        notes: input.notes?.trim() ?? '',
        completed: idx === 0 ? Boolean(input.completed) : false,
        reminderMinutes: input.reminderMinutes !== undefined ? input.reminderMinutes : 15,
        reminderDismissed: false,
        recurrence: rule,
        seriesId,
        createdAt: nowIso,
      }));

      setBlocks((prev) => [...prev, ...created]);
      if (created.length > 1) {
        pushToast({
          title: `Created ${created.length} recurring blocks`,
          description: `${created[0].title} (${rule})`,
          category: created[0].category,
          type: 'success',
          action: { label: 'Undo', onClick: undo },
        });
      }
      return created[0];
    },
    [commitHistory, pushToast, undo]
  );

  const updateBlock = useCallback(
    (id: string, patch: Partial<TimeBlock>) => {
      commitHistory();
      setBlocks((prev) =>
        prev.map((b) =>
          b.id === id
            ? {
                ...b,
                ...patch,
                durationMinutes:
                  patch.durationMinutes !== undefined
                    ? Math.max(15, patch.durationMinutes)
                    : b.durationMinutes,
              }
            : b
        )
      );
    },
    [commitHistory]
  );

  const deleteBlock = useCallback(
    (id: string) => {
      commitHistory();
      setBlocks((prev) => prev.filter((b) => b.id !== id));
      pushToast(
        {
          title: 'Block deleted',
          type: 'info',
          action: { label: 'Undo', onClick: undo },
        },
        4500
      );
    },
    [commitHistory, pushToast, undo]
  );

  const deleteSeries = useCallback(
    (seriesId: string) => {
      commitHistory();
      setBlocks((prev) => prev.filter((b) => b.seriesId !== seriesId));
      pushToast(
        {
          title: 'Recurring series deleted',
          type: 'info',
          action: { label: 'Undo', onClick: undo },
        },
        4500
      );
    },
    [commitHistory, pushToast, undo]
  );

  const toggleBlockComplete = useCallback(
    (id: string) => {
      commitHistory();
      setBlocks((prev) =>
        prev.map((b) => (b.id === id ? { ...b, completed: !b.completed } : b))
      );
    },
    [commitHistory]
  );

  const dismissBlockReminder = useCallback((id: string) => {
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, reminderDismissed: true } : b))
    );
  }, []);

  const duplicateBlock = useCallback(
    (id: string) => {
      const target = blocks.find((b) => b.id === id);
      if (!target) return;

      commitHistory();
      let nextDate = target.date;
      let nextStart = target.startMinutes + target.durationMinutes;
      if (nextStart + target.durationMinutes > 24 * 60) {
        const [y, m, d] = target.date.split('-').map(Number);
        nextDate = formatDateKey(addDays(new Date(y, m - 1, d), 1));
        nextStart = target.startMinutes;
      }

      const copy: TimeBlock = {
        ...target,
        id: crypto.randomUUID(),
        title: `${target.title} (Copy)`,
        date: nextDate,
        startMinutes: nextStart,
        completed: false,
        reminderDismissed: false,
        recurrence: 'none',
        seriesId: undefined,
        createdAt: new Date().toISOString(),
      };
      setBlocks((prev) => [...prev, copy]);
      pushToast({
        title: 'Block duplicated',
        description: `Scheduled at ${formatMinutes(nextStart)}`,
        category: copy.category,
        type: 'success',
        action: { label: 'Undo', onClick: undo },
      });
    },
    [blocks, commitHistory, pushToast, undo]
  );

  // Backlog operations
  const addBacklogTask = useCallback(
    (title: string, category: CategoryId = 'deep-work', durationMinutes = 45) => {
      const clean = title.trim();
      if (!clean) return;
      commitHistory();
      const task: BacklogTask = {
        id: crypto.randomUUID(),
        title: clean,
        category,
        durationMinutes,
        createdAt: new Date().toISOString(),
      };
      setBacklog((prev) => [task, ...prev]);
    },
    [commitHistory]
  );

  const deleteBacklogTask = useCallback(
    (id: string) => {
      commitHistory();
      setBacklog((prev) => prev.filter((t) => t.id !== id));
    },
    [commitHistory]
  );

  const scheduleBacklogTask = useCallback(
    (taskId: string, date: string, startMinutes: number) => {
      const task = backlog.find((t) => t.id === taskId);
      if (!task) return;

      commitHistory();
      const block: TimeBlock = {
        id: crypto.randomUUID(),
        title: task.title,
        category: task.category,
        date,
        startMinutes,
        durationMinutes: Math.max(15, task.durationMinutes),
        notes: task.notes ?? '',
        completed: false,
        reminderMinutes: 15,
        reminderDismissed: false,
        createdAt: new Date().toISOString(),
      };

      setBlocks((prev) => [...prev, block]);
      setBacklog((prev) => prev.filter((t) => t.id !== taskId));
      pushToast({
        title: 'Task scheduled',
        description: `${block.title} · ${formatMinutes(startMinutes)}`,
        category: block.category,
        type: 'success',
        action: { label: 'Undo', onClick: undo },
      });
    },
    [backlog, commitHistory, pushToast, undo]
  );

  // Utility operations
  const resetDemoData = useCallback(() => {
    commitHistory();
    const sample = createSampleData();
    setBlocks(sample.blocks);
    setBacklog(sample.backlog);
    firedRemindersRef.current.clear();
    pushToast({
      title: 'Demo data restored',
      description: 'Sample weekly schedule and backlog tasks loaded.',
      type: 'success',
      action: { label: 'Undo', onClick: undo },
    });
  }, [commitHistory, pushToast, undo]);

  const clearWeek = useCallback(
    (weekStart: Date) => {
      commitHistory();
      const weekKeys = new Set(getWeekDays(weekStart).map(formatDateKey));
      setBlocks((prev) => prev.filter((b) => !weekKeys.has(b.date)));
      pushToast({
        title: 'Week cleared',
        description: 'All time blocks for the current week were removed.',
        type: 'info',
        action: { label: 'Undo', onClick: undo },
      });
    },
    [commitHistory, pushToast, undo]
  );

  const exportSchedule = useCallback(() => {
    const json = buildExportJson(blocks, backlog);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timeblock-backup-${formatDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Schedule exported',
      description: 'Saved backup as JSON file.',
      type: 'success',
    });
  }, [blocks, backlog, pushToast]);

  const importSchedule = useCallback(
    (rawJson: string) => {
      try {
        const imported = parseImportJson(rawJson);
        commitHistory();
        setBlocks(imported.blocks);
        setBacklog(imported.backlog);
        firedRemindersRef.current.clear();
        pushToast({
          title: 'Schedule imported',
          description: `Loaded ${imported.blocks.length} blocks and ${imported.backlog.length} tasks.`,
          type: 'success',
          action: { label: 'Undo', onClick: undo },
        });
      } catch (err) {
        pushToast({
          title: 'Import failed',
          description: err instanceof Error ? err.message : 'Invalid JSON file.',
          type: 'error',
        });
      }
    },
    [commitHistory, pushToast, undo]
  );

  return {
    blocks,
    backlog,
    theme,
    notificationSettings,
    toasts,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    undo,
    redo,
    toggleTheme,
    toggleSound,
    toggleBrowserNotifications,
    triggerTestReminder,
    notifyFocusComplete,
    dismissToast,
    pushToast,
    addBlock,
    updateBlock,
    deleteBlock,
    deleteSeries,
    toggleBlockComplete,
    dismissBlockReminder,
    duplicateBlock,
    addBacklogTask,
    deleteBacklogTask,
    scheduleBacklogTask,
    resetDemoData,
    clearWeek,
    exportSchedule,
    importSchedule,
  };
}
