import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  CornerDownLeft,
  Download,
  Keyboard,
  ListTodo,
  Moon,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Undo2,
} from 'lucide-react';
import type { CategoryId, ThemeMode, TimeBlock, ViewMode } from '../types';
import { CATEGORIES } from '../utils/categories';
import {
  addDays,
  clamp,
  formatDateKey,
  formatMinutes,
  getNowMinutes,
  getTodayKey,
  snapMinutes,
} from '../utils/date';

interface CommandPaletteProps {
  open: boolean;
  blocks: TimeBlock[];
  theme: ThemeMode;
  viewMode: ViewMode;
  canUndo: boolean;
  canRedo: boolean;
  onClose: () => void;
  onQuickCreate: (input: {
    title: string;
    category: CategoryId;
    date: string;
    startMinutes: number;
  }) => void;
  onNewBlockModal: () => void;
  onSelectBlock: (block: TimeBlock) => void;
  onStartFocus: () => void;
  onOpenInsights: () => void;
  onChangeView: (view: ViewMode) => void;
  onToday: () => void;
  onToggleTheme: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onExport: () => void;
  onResetDemo: () => void;
  onOpenShortcuts: () => void;
}

interface PaletteItem {
  id: string;
  group: 'Quick Create' | 'Actions' | 'Scheduled Blocks';
  label: string;
  subtitle?: string;
  icon: React.ReactNode;
  shortcut?: string;
  onSelect: () => void;
}

function parseQuickCommand(raw: string): {
  title: string;
  category: CategoryId;
  date: string;
  startMinutes: number;
} {
  let text = raw.trim();
  let date = getTodayKey();
  let startMinutes = clamp(snapMinutes(getNowMinutes() + 15, 30), 0, 23 * 60);
  let category: CategoryId = 'deep-work';

  // Detect "tomorrow"
  if (/\btomorrow\b/i.test(text)) {
    date = formatDateKey(addDays(new Date(), 1));
    text = text.replace(/\btomorrow\b/gi, '').trim();
  }

  // Detect time like 14:30 or 9:00
  const timeMatch = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (timeMatch) {
    startMinutes = Number(timeMatch[1]) * 60 + Number(timeMatch[2]);
    text = text.replace(timeMatch[0], '').trim();
  }

  // Detect category keywords
  const lower = text.toLowerCase();
  if (lower.includes('meeting') || lower.includes('sync') || lower.includes('call')) {
    category = 'meeting';
  } else if (lower.includes('learn') || lower.includes('study') || lower.includes('read')) {
    category = 'learning';
  } else if (lower.includes('break') || lower.includes('lunch') || lower.includes('coffee')) {
    category = 'break';
  } else if (lower.includes('gym') || lower.includes('run') || lower.includes('personal')) {
    category = 'personal';
  }

  const cleanTitle = text.replace(/^new\s+/i, '').trim() || raw.trim();
  return { title: cleanTitle, category, date, startMinutes };
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  blocks,
  theme,
  viewMode,
  canUndo,
  canRedo,
  onClose,
  onQuickCreate,
  onNewBlockModal,
  onSelectBlock,
  onStartFocus,
  onOpenInsights,
  onChangeView,
  onToday,
  onToggleTheme,
  onUndo,
  onRedo,
  onExport,
  onResetDemo,
  onOpenShortcuts,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(t);
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteItem[] = [];

    // Smart natural-language quick create when user types >= 2 chars
    if (q.length >= 2) {
      const parsed = parseQuickCommand(query);
      list.push({
        id: 'quick-create',
        group: 'Quick Create',
        label: `Create "${parsed.title}"`,
        subtitle: `${CATEGORIES[parsed.category].label} · ${parsed.date} at ${formatMinutes(parsed.startMinutes)}`,
        icon: <Sparkles className="h-4 w-4 text-indigo-500" />,
        onSelect: () => {
          onQuickCreate(parsed);
          onClose();
        },
      });
    }

    const actions: PaletteItem[] = [
      {
        id: 'new-block',
        group: 'Actions',
        label: 'New Time Block',
        subtitle: 'Open full block creator',
        icon: <Plus className="h-4 w-4" />,
        shortcut: 'N',
        onSelect: () => {
          onClose();
          onNewBlockModal();
        },
      },
      {
        id: 'start-focus',
        group: 'Actions',
        label: 'Start Focus Session',
        subtitle: 'Launch countdown timer for active or next block',
        icon: <Play className="h-4 w-4 text-indigo-500" />,
        onSelect: () => {
          onClose();
          onStartFocus();
        },
      },
      {
        id: 'insights',
        group: 'Actions',
        label: 'Open Weekly Insights',
        subtitle: 'View focus ratio, streak & category analytics',
        icon: <BarChart3 className="h-4 w-4" />,
        shortcut: 'I',
        onSelect: () => {
          onClose();
          onOpenInsights();
        },
      },
      {
        id: 'switch-view',
        group: 'Actions',
        label: viewMode === 'weekly' ? 'Switch to Agenda View' : 'Switch to Weekly Grid',
        icon:
          viewMode === 'weekly' ? (
            <ListTodo className="h-4 w-4" />
          ) : (
            <CalendarDays className="h-4 w-4" />
          ),
        shortcut: viewMode === 'weekly' ? 'A' : 'W',
        onSelect: () => {
          onChangeView(viewMode === 'weekly' ? 'agenda' : 'weekly');
          onClose();
        },
      },
      {
        id: 'jump-today',
        group: 'Actions',
        label: 'Jump to Today',
        icon: <CalendarDays className="h-4 w-4" />,
        shortcut: 'T',
        onSelect: () => {
          onToday();
          onClose();
        },
      },
      {
        id: 'toggle-theme',
        group: 'Actions',
        label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        icon: theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />,
        onSelect: () => {
          onToggleTheme();
          onClose();
        },
      },
      ...(canUndo
        ? [
            {
              id: 'undo',
              group: 'Actions' as const,
              label: 'Undo Last Change',
              icon: <Undo2 className="h-4 w-4" />,
              shortcut: 'Ctrl+Z',
              onSelect: () => {
                onUndo();
                onClose();
              },
            },
          ]
        : []),
      ...(canRedo
        ? [
            {
              id: 'redo',
              group: 'Actions' as const,
              label: 'Redo Change',
              icon: <Redo2 className="h-4 w-4" />,
              shortcut: 'Ctrl+Shift+Z',
              onSelect: () => {
                onRedo();
                onClose();
              },
            },
          ]
        : []),
      {
        id: 'export',
        group: 'Actions',
        label: 'Export JSON Backup',
        icon: <Download className="h-4 w-4" />,
        onSelect: () => {
          onExport();
          onClose();
        },
      },
      {
        id: 'reset-demo',
        group: 'Actions',
        label: 'Reset Demo Data',
        icon: <RotateCcw className="h-4 w-4" />,
        onSelect: () => {
          onResetDemo();
          onClose();
        },
      },
      {
        id: 'shortcuts',
        group: 'Actions',
        label: 'Keyboard Shortcuts',
        icon: <Keyboard className="h-4 w-4" />,
        shortcut: '?',
        onSelect: () => {
          onClose();
          onOpenShortcuts();
        },
      },
    ];

    const filteredActions = q
      ? actions.filter(
          (a) =>
            a.label.toLowerCase().includes(q) || (a.subtitle?.toLowerCase().includes(q) ?? false)
        )
      : actions;

    list.push(...filteredActions);

    // Search scheduled blocks
    const matchedBlocks = blocks
      .filter((b) =>
        q
          ? b.title.toLowerCase().includes(q) ||
            b.notes.toLowerCase().includes(q) ||
            CATEGORIES[b.category].label.toLowerCase().includes(q)
          : true
      )
      .slice(0, q ? 6 : 4);

    for (const block of matchedBlocks) {
      const cat = CATEGORIES[block.category];
      list.push({
        id: `block-${block.id}`,
        group: 'Scheduled Blocks',
        label: block.title,
        subtitle: `${block.date} · ${formatMinutes(block.startMinutes)} · ${cat.shortLabel}`,
        icon: <span className={`h-2.5 w-2.5 rounded-full ${cat.dotClass}`} />,
        onSelect: () => {
          onClose();
          onSelectBlock(block);
        },
      });
    }

    return list;
  }, [
    query,
    blocks,
    theme,
    viewMode,
    canUndo,
    canRedo,
    onClose,
    onQuickCreate,
    onNewBlockModal,
    onSelectBlock,
    onStartFocus,
    onOpenInsights,
    onChangeView,
    onToday,
    onToggleTheme,
    onUndo,
    onRedo,
    onExport,
    onResetDemo,
    onOpenShortcuts,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[activeIndex]) {
      e.preventDefault();
      items[activeIndex].onSelect();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  let lastGroup = '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-zinc-950/50 px-4 pt-[12vh] backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        onKeyDown={handleKeyDown}
        className="animate-modal-in w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-200/90 bg-white/95 shadow-2xl backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-900/95"
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-zinc-200/80 px-4 py-3 dark:border-zinc-800">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Type a command or e.g. "Deep Work tomorrow 09:00"...'
            className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
          <kbd className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono-num text-[10px] text-zinc-400 dark:border-zinc-700 dark:bg-zinc-800">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto p-2">
          {items.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-400">No matching commands</p>
          ) : (
            items.map((item, idx) => {
              const showGroup = item.group !== lastGroup;
              lastGroup = item.group;
              const active = idx === activeIndex;

              return (
                <React.Fragment key={item.id}>
                  {showGroup && (
                    <p className="mt-2 mb-1 px-2.5 text-[10px] font-semibold tracking-wider text-zinc-400 uppercase first:mt-0.5 dark:text-zinc-500">
                      {item.group}
                    </p>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={item.onSelect}
                    className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition ${
                      active
                        ? 'bg-zinc-100 text-zinc-950 dark:bg-zinc-800 dark:text-white'
                        : 'text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center text-zinc-500 dark:text-zinc-400">
                      {item.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium">{item.label}</p>
                      {item.subtitle && (
                        <p className="truncate text-[11px] text-zinc-400 dark:text-zinc-500">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                    {item.shortcut ? (
                      <kbd className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono-num text-[10px] text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
                        {item.shortcut}
                      </kbd>
                    ) : active ? (
                      <CornerDownLeft className="h-3.5 w-3.5 text-zinc-400" />
                    ) : null}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-200/75 bg-zinc-50/70 px-4 py-2 text-[10px] text-zinc-400 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-500">
          <span>↑↓ Navigate · ↵ Select</span>
          <span>Tip: Include a time like 14:30 or &quot;tomorrow&quot; to quick-create</span>
        </div>
      </div>
    </div>
  );
};
