import type {
  BacklogTask,
  CategoryId,
  ExportPayload,
  NotificationSettings,
  ThemeMode,
  TimeBlock,
} from '../types';
import { createSampleData } from './sampleData';

const KEYS = {
  BLOCKS: 'timeblock.v1.blocks',
  BACKLOG: 'timeblock.v1.backlog',
  THEME: 'timeblock.v1.theme',
  NOTIFICATIONS: 'timeblock.v1.notifications',
  INITIALIZED: 'timeblock.v1.initialized',
} as const;

const VALID_CATEGORIES = new Set<CategoryId>([
  'deep-work',
  'meeting',
  'learning',
  'personal',
  'break',
]);

export function loadInitialData(): { blocks: TimeBlock[]; backlog: BacklogTask[] } {
  try {
    const initialized = localStorage.getItem(KEYS.INITIALIZED);
    if (!initialized) {
      const sample = createSampleData();
      saveBlocks(sample.blocks);
      saveBacklog(sample.backlog);
      localStorage.setItem(KEYS.INITIALIZED, 'true');
      return sample;
    }

    const rawBlocks = localStorage.getItem(KEYS.BLOCKS);
    const rawBacklog = localStorage.getItem(KEYS.BACKLOG);

    const blocks = rawBlocks ? (JSON.parse(rawBlocks) as TimeBlock[]) : [];
    const backlog = rawBacklog ? (JSON.parse(rawBacklog) as BacklogTask[]) : [];
    return {
      blocks: Array.isArray(blocks) ? blocks : [],
      backlog: Array.isArray(backlog) ? backlog : [],
    };
  } catch {
    return createSampleData();
  }
}

export function saveBlocks(blocks: TimeBlock[]): void {
  try {
    localStorage.setItem(KEYS.BLOCKS, JSON.stringify(blocks));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveBacklog(backlog: BacklogTask[]): void {
  try {
    localStorage.setItem(KEYS.BACKLOG, JSON.stringify(backlog));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(KEYS.THEME);
    if (saved === 'light' || saved === 'dark') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // ignore
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(KEYS.THEME, theme);
  } catch {
    // ignore
  }
}

export function loadNotificationSettings(): NotificationSettings {
  try {
    const raw = localStorage.getItem(KEYS.NOTIFICATIONS);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<NotificationSettings>;
      return {
        browserEnabled: Boolean(parsed.browserEnabled),
        soundEnabled: parsed.soundEnabled !== false,
      };
    }
  } catch {
    // ignore
  }
  return { browserEnabled: false, soundEnabled: true };
}

export function saveNotificationSettings(settings: NotificationSettings): void {
  try {
    localStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function buildExportJson(blocks: TimeBlock[], backlog: BacklogTask[]): string {
  const payload: ExportPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    blocks,
    backlog,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportJson(raw: string): { blocks: TimeBlock[]; backlog: BacklogTask[] } {
  const parsed = JSON.parse(raw) as Partial<ExportPayload>;
  if (!parsed || !Array.isArray(parsed.blocks) || !Array.isArray(parsed.backlog)) {
    throw new Error('Invalid Timeblock JSON format. Expected "blocks" and "backlog" arrays.');
  }

  const cleanBlocks: TimeBlock[] = parsed.blocks
    .filter((b): b is TimeBlock => Boolean(b && typeof b.title === 'string' && typeof b.date === 'string'))
    .map((b) => ({
      id: typeof b.id === 'string' && b.id ? b.id : crypto.randomUUID(),
      title: b.title.trim() || 'Untitled Block',
      category: VALID_CATEGORIES.has(b.category) ? b.category : 'deep-work',
      date: b.date,
      startMinutes: typeof b.startMinutes === 'number' ? b.startMinutes : 540,
      durationMinutes: typeof b.durationMinutes === 'number' ? Math.max(15, b.durationMinutes) : 60,
      notes: typeof b.notes === 'string' ? b.notes : '',
      completed: Boolean(b.completed),
      reminderMinutes:
        b.reminderMinutes === 0 ||
        b.reminderMinutes === 5 ||
        b.reminderMinutes === 15 ||
        b.reminderMinutes === 30
          ? b.reminderMinutes
          : null,
      reminderDismissed: Boolean(b.reminderDismissed),
      createdAt: typeof b.createdAt === 'string' ? b.createdAt : new Date().toISOString(),
    }));

  const cleanBacklog: BacklogTask[] = parsed.backlog
    .filter((t): t is BacklogTask => Boolean(t && typeof t.title === 'string'))
    .map((t) => ({
      id: typeof t.id === 'string' && t.id ? t.id : crypto.randomUUID(),
      title: t.title.trim() || 'Untitled Task',
      category: VALID_CATEGORIES.has(t.category) ? t.category : 'deep-work',
      durationMinutes: typeof t.durationMinutes === 'number' ? Math.max(15, t.durationMinutes) : 45,
      notes: typeof t.notes === 'string' ? t.notes : undefined,
      createdAt: typeof t.createdAt === 'string' ? t.createdAt : new Date().toISOString(),
    }));

  return { blocks: cleanBlocks, backlog: cleanBacklog };
}
