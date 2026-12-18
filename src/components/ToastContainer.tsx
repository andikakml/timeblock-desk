import React from 'react';
import { Bell, CheckCircle2, Info, X, AlertCircle } from 'lucide-react';
import type { ToastItem } from '../types';
import { CATEGORIES } from '../utils/categories';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
  onSelectBlock?: (blockId: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onDismiss,
  onSelectBlock,
}) => {
  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
      {toasts.map((toast) => {
        const cat = toast.category ? CATEGORIES[toast.category] : null;
        return (
          <div
            key={toast.id}
            onClick={() => {
              if (toast.blockId && onSelectBlock) {
                onSelectBlock(toast.blockId);
                onDismiss(toast.id);
              }
            }}
            className={`animate-toast-in pointer-events-auto flex items-start gap-3 rounded-xl border border-zinc-200/90 bg-white/95 p-3.5 shadow-lg backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/95 ${
              toast.blockId ? 'cursor-pointer hover:border-zinc-300 dark:hover:border-zinc-700' : ''
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {toast.type === 'reminder' ? (
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
                  <Bell className="h-3.5 w-3.5" />
                </div>
              ) : toast.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              ) : toast.type === 'error' ? (
                <AlertCircle className="h-4 w-4 text-rose-500" />
              ) : (
                <Info className="h-4 w-4 text-zinc-400" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                {cat && <span className={`h-2 w-2 shrink-0 rounded-full ${cat.dotClass}`} />}
                <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {toast.title}
                </p>
              </div>
              {toast.description && (
                <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  {toast.description}
                </p>
              )}
              {toast.action && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toast.action?.onClick();
                    onDismiss(toast.id);
                  }}
                  className="mt-1.5 inline-flex items-center rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-800 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                >
                  {toast.action.label}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDismiss(toast.id);
              }}
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
