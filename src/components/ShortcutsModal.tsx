import React from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { key: 'Ctrl+K', label: 'Open Command Palette' },
  { key: 'N', label: 'Create a new time block' },
  { key: 'T', label: 'Jump to Today' },
  { key: 'W', label: 'Switch to Weekly Grid view' },
  { key: 'A', label: 'Switch to Agenda view' },
  { key: 'I', label: 'Open Weekly Insights drawer' },
  { key: '← / →', label: 'Navigate previous / next week' },
  { key: 'B', label: 'Toggle Task Backlog sidebar' },
  { key: 'Ctrl+Z', label: 'Undo last change' },
  { key: 'Ctrl+Shift+Z', label: 'Redo change' },
  { key: 'Esc', label: 'Close open modal or panel' },
  { key: '?', label: 'Show this shortcuts reference' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in w-full max-w-sm overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-zinc-200/80 px-5 py-3.5 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-zinc-500" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y divide-zinc-100 px-5 py-2 dark:divide-zinc-800/80">
          {SHORTCUTS.map((item) => (
            <div key={item.key} className="flex items-center justify-between py-2.5">
              <span className="text-xs text-zinc-600 dark:text-zinc-300">{item.label}</span>
              <kbd className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono-num text-[11px] font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                {item.key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
