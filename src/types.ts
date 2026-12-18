export type CategoryId = 'deep-work' | 'meeting' | 'learning' | 'personal' | 'break';

export type ReminderOffset = null | 0 | 5 | 15 | 30;

export type RecurrenceRule = 'none' | 'daily' | 'weekdays' | 'weekly';

export interface TimeBlock {
  id: string;
  title: string;
  category: CategoryId;
  /** Local date string formatted as YYYY-MM-DD */
  date: string;
  /** Minutes from 00:00 (e.g., 540 = 09:00) */
  startMinutes: number;
  /** Duration in minutes (minimum 15) */
  durationMinutes: number;
  notes: string;
  completed: boolean;
  /** Minutes before start time to remind; null means no reminder */
  reminderMinutes: ReminderOffset;
  reminderDismissed?: boolean;
  recurrence?: RecurrenceRule;
  seriesId?: string;
  createdAt: string;
}

export interface BacklogTask {
  id: string;
  title: string;
  category: CategoryId;
  durationMinutes: number;
  notes?: string;
  createdAt: string;
}

export type ViewMode = 'weekly' | 'agenda';
export type ThemeMode = 'light' | 'dark';

export interface NotificationSettings {
  browserEnabled: boolean;
  soundEnabled: boolean;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  category?: CategoryId;
  type: 'info' | 'reminder' | 'success' | 'error';
  blockId?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export interface ExportPayload {
  version: 1;
  exportedAt: string;
  blocks: TimeBlock[];
  backlog: BacklogTask[];
}
