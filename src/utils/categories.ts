import type { CategoryId } from '../types';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  /** Dot & solid indicator color */
  dotClass: string;
  /** Left accent bar */
  accentBarClass: string;
  /** Block surface background & border */
  blockClass: string;
  /** Pill badge styling */
  pillClass: string;
  /** Active filter pill styling */
  pillActiveClass: string;
  /** Hex for subtle ring / canvas usage */
  hex: string;
}

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  'deep-work': {
    id: 'deep-work',
    label: 'Deep Work',
    shortLabel: 'Deep Work',
    dotClass: 'bg-indigo-500 dark:bg-indigo-400',
    accentBarClass: 'bg-indigo-500 dark:bg-indigo-400',
    blockClass:
      'bg-gradient-to-b from-indigo-50/95 to-indigo-100/55 hover:from-indigo-100/95 hover:to-indigo-100/75 border-indigo-200/85 text-indigo-950 dark:from-indigo-950/70 dark:to-indigo-950/45 dark:hover:from-indigo-950/85 dark:hover:to-indigo-950/65 dark:border-indigo-500/35 dark:text-indigo-100',
    pillClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200/70 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-500/25',
    pillActiveClass:
      'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500 dark:text-white dark:border-indigo-500',
    hex: '#6366f1',
  },
  meeting: {
    id: 'meeting',
    label: 'Meeting',
    shortLabel: 'Meeting',
    dotClass: 'bg-amber-500 dark:bg-amber-400',
    accentBarClass: 'bg-amber-500 dark:bg-amber-400',
    blockClass:
      'bg-gradient-to-b from-amber-50/95 to-amber-100/55 hover:from-amber-100/95 hover:to-amber-100/75 border-amber-200/85 text-amber-950 dark:from-amber-950/60 dark:to-amber-950/35 dark:hover:from-amber-950/75 dark:hover:to-amber-950/55 dark:border-amber-500/35 dark:text-amber-100',
    pillClass:
      'bg-amber-50 text-amber-800 border-amber-200/70 dark:bg-amber-950/45 dark:text-amber-300 dark:border-amber-500/25',
    pillActiveClass:
      'bg-amber-500 text-white border-amber-500 dark:bg-amber-500 dark:text-zinc-950 dark:border-amber-500',
    hex: '#f59e0b',
  },
  learning: {
    id: 'learning',
    label: 'Learning',
    shortLabel: 'Learning',
    dotClass: 'bg-emerald-500 dark:bg-emerald-400',
    accentBarClass: 'bg-emerald-500 dark:bg-emerald-400',
    blockClass:
      'bg-gradient-to-b from-emerald-50/95 to-emerald-100/55 hover:from-emerald-100/95 hover:to-emerald-100/75 border-emerald-200/85 text-emerald-950 dark:from-emerald-950/60 dark:to-emerald-950/35 dark:hover:from-emerald-950/75 dark:hover:to-emerald-950/55 dark:border-emerald-500/35 dark:text-emerald-100',
    pillClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200/70 dark:bg-emerald-950/45 dark:text-emerald-300 dark:border-emerald-500/25',
    pillActiveClass:
      'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:text-zinc-950 dark:border-emerald-500',
    hex: '#10b981',
  },
  personal: {
    id: 'personal',
    label: 'Personal',
    shortLabel: 'Personal',
    dotClass: 'bg-rose-500 dark:bg-rose-400',
    accentBarClass: 'bg-rose-500 dark:bg-rose-400',
    blockClass:
      'bg-gradient-to-b from-rose-50/95 to-rose-100/55 hover:from-rose-100/95 hover:to-rose-100/75 border-rose-200/85 text-rose-950 dark:from-rose-950/60 dark:to-rose-950/35 dark:hover:from-rose-950/75 dark:hover:to-rose-950/55 dark:border-rose-500/35 dark:text-rose-100',
    pillClass:
      'bg-rose-50 text-rose-800 border-rose-200/70 dark:bg-rose-950/45 dark:text-rose-300 dark:border-rose-500/25',
    pillActiveClass:
      'bg-rose-600 text-white border-rose-600 dark:bg-rose-500 dark:text-white dark:border-rose-500',
    hex: '#f43f5e',
  },
  break: {
    id: 'break',
    label: 'Break',
    shortLabel: 'Break',
    dotClass: 'bg-sky-500 dark:bg-sky-400',
    accentBarClass: 'bg-sky-500 dark:bg-sky-400',
    blockClass:
      'bg-gradient-to-b from-sky-50/95 to-sky-100/55 hover:from-sky-100/95 hover:to-sky-100/75 border-sky-200/85 text-sky-950 dark:from-sky-950/60 dark:to-sky-950/35 dark:hover:from-sky-950/75 dark:hover:to-sky-950/55 dark:border-sky-500/35 dark:text-sky-100',
    pillClass:
      'bg-sky-50 text-sky-800 border-sky-200/70 dark:bg-sky-950/45 dark:text-sky-300 dark:border-sky-500/25',
    pillActiveClass:
      'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:text-zinc-950 dark:border-sky-500',
    hex: '#0ea5e9',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = Object.values(CATEGORIES);

export const REMINDER_OPTIONS: { value: null | 0 | 5 | 15 | 30; label: string }[] = [
  { value: null, label: 'No reminder' },
  { value: 0, label: 'At start time' },
  { value: 5, label: '5 minutes before' },
  { value: 15, label: '15 minutes before' },
  { value: 30, label: '30 minutes before' },
];
