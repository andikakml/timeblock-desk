import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Keyboard,
  ListTodo,
  Moon,
  MoreHorizontal,
  PanelLeft,
  Plus,
  RotateCcw,
  Search,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ThemeMode, ViewMode } from '../types';
import { formatWeekRangeLabel } from '../utils/date';

interface HeaderProps {
  weekStart: Date;
  viewMode: ViewMode;
  theme: ThemeMode;
  reminderCount: number;
  remindersOpen: boolean;
  sidebarOpen: boolean;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onToday: () => void;
  onChangeView: (view: ViewMode) => void;
  onToggleTheme: () => void;
  onToggleReminders: () => void;
  onToggleSidebar: () => void;
  onNewBlock: () => void;
  onResetDemo: () => void;
  onClearWeek: () => void;
  onExport: () => void;
  onImport: (rawJson: string) => void;
  onOpenShortcuts: () => void;
  onOpenCommandPalette: () => void;
  onOpenInsights: () => void;
  remindersPopover?: React.ReactNode;
}

export const Header: React.FC<HeaderProps> = ({
  weekStart,
  viewMode,
  theme,
  reminderCount,
  remindersOpen,
  sidebarOpen,
  onPrevWeek,
  onNextWeek,
  onToday,
  onChangeView,
  onToggleTheme,
  onToggleReminders,
  onToggleSidebar,
  onNewBlock,
  onResetDemo,
  onClearWeek,
  onExport,
  onImport,
  onOpenShortcuts,
  onOpenCommandPalette,
  onOpenInsights,
  remindersPopover,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [menuOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImport(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-zinc-200/80 bg-white/85 px-3 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/85 sm:px-4">
      {/* Left: Brand & Week Nav */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarOpen ? 'Hide task backlog' : 'Show task backlog'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100"
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 pr-1">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-950">
            <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
              <rect x="2.5" y="3" width="6.5" height="6" rx="1.5" fill="currentColor" />
              <rect x="11" y="3" width="6.5" height="9.5" rx="1.5" fill="currentColor" opacity="0.55" />
              <rect x="2.5" y="11" width="6.5" height="6" rx="1.5" fill="currentColor" opacity="0.35" />
              <rect x="11" y="14.5" width="6.5" height="2.5" rx="1.25" fill="currentColor" />
            </svg>
          </div>
          <span className="hidden text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 sm:inline">
            Timeblock
          </span>
        </div>

        <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800" />

        {/* Week Navigation */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToday}
            title="Jump to Today (T)"
            className="rounded-lg border border-zinc-200/90 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 shadow-2xs transition hover:bg-zinc-50 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
          >
            Today
          </button>
          <div className="flex items-center">
            <button
              type="button"
              onClick={onPrevWeek}
              title="Previous week (←)"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onNextWeek}
              title="Next week (→)"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <h1 className="hidden text-sm font-medium tracking-tight text-zinc-800 dark:text-zinc-200 md:block">
            {formatWeekRangeLabel(weekStart)}
          </h1>
        </div>
      </div>

      {/* Center: View Switcher */}
      <div className="flex items-center rounded-lg border border-zinc-200/80 bg-zinc-100/80 p-0.5 dark:border-zinc-800 dark:bg-zinc-900/90">
        <button
          type="button"
          onClick={() => onChangeView('weekly')}
          title="Weekly Grid View (W)"
          className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
            viewMode === 'weekly'
              ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
              : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
          }`}
        >
          <CalendarDays className="h-3.5 w-3.5" />
          <span>Weekly</span>
        </button>
        <button
          type="button"
          onClick={() => onChangeView('agenda')}
          title="Agenda View (A)"
          className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
            viewMode === 'agenda'
              ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
              : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
          }`}
        >
          <ListTodo className="h-3.5 w-3.5" />
          <span>Agenda</span>
        </button>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          title="Command Palette (Ctrl+K)"
          className="hidden h-8 items-center gap-1.5 rounded-lg border border-zinc-200/90 bg-zinc-50/80 px-2.5 text-xs text-zinc-500 transition hover:border-zinc-300 hover:bg-white hover:text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200 lg:inline-flex"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Search</span>
          <kbd className="rounded border border-zinc-200 bg-white px-1 py-0.5 font-mono-num text-[10px] text-zinc-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
            Ctrl K
          </kbd>
        </button>

        <button
          type="button"
          onClick={onNewBlock}
          title="New Time Block (N)"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-900 px-2.5 text-xs font-medium text-white shadow-xs transition hover:bg-zinc-800 active:scale-[0.98] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white sm:px-3"
        >
          <Plus className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">New Block</span>
          <kbd className="hidden rounded bg-white/15 px-1 py-0.5 font-mono-num text-[10px] text-white/80 dark:bg-zinc-900/15 dark:text-zinc-700 lg:inline">
            N
          </kbd>
        </button>

        {/* Weekly Insights */}
        <button
          type="button"
          onClick={onOpenInsights}
          title="Weekly Insights & Analytics (I)"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100"
        >
          <BarChart3 className="h-4 w-4" />
        </button>

        {/* Reminders trigger */}
        <div className="relative">
          <button
            type="button"
            onClick={onToggleReminders}
            title="Reminders & Notifications"
            className={`relative inline-flex h-8 w-8 items-center justify-center rounded-lg border transition ${
              remindersOpen
                ? 'border-zinc-300 bg-zinc-100 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100'
                : 'border-transparent text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100'
            }`}
          >
            <Bell className="h-4 w-4" />
            {reminderCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 font-mono-num text-[10px] font-semibold text-white ring-2 ring-white dark:bg-indigo-500 dark:ring-zinc-950">
                {reminderCount > 9 ? '9+' : reminderCount}
              </span>
            )}
          </button>
          {remindersPopover}
        </div>

        {/* Theme toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* More Menu */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            title="More options & data tools"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {menuOpen && (
            <div className="animate-popover-in absolute right-0 mt-1.5 w-52 origin-top-right rounded-xl border border-zinc-200/90 bg-white/95 p-1.5 shadow-xl backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/95">
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <RotateCcw className="h-3.5 w-3.5 text-zinc-400" />
                Reset Demo Data
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearWeek();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Current Week
              </button>

              <div className="my-1.5 h-px bg-zinc-200/80 dark:bg-zinc-800" />

              <button
                type="button"
                onClick={() => {
                  onExport();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <Download className="h-3.5 w-3.5 text-zinc-400" />
                Export JSON Backup
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <Upload className="h-3.5 w-3.5 text-zinc-400" />
                Import JSON Backup
              </button>

              <div className="my-1.5 h-px bg-zinc-200/80 dark:bg-zinc-800" />

              <button
                type="button"
                onClick={() => {
                  onOpenShortcuts();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <span className="flex items-center gap-2.5">
                  <Keyboard className="h-3.5 w-3.5 text-zinc-400" />
                  Keyboard Shortcuts
                </span>
                <kbd className="rounded border border-zinc-200 bg-zinc-50 px-1 py-0.5 font-mono-num text-[10px] text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
                  ?
                </kbd>
              </button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>
    </header>
  );
};
