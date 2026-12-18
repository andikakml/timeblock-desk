import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCircle2, Circle, Copy, Play, Repeat, Trash2, X } from 'lucide-react';
import type { CategoryId, RecurrenceRule, ReminderOffset, TimeBlock } from '../types';
import { CATEGORIES, CATEGORY_LIST, REMINDER_OPTIONS } from '../utils/categories';
import { formatDuration, formatMinutes, parseTimeInput } from '../utils/date';
import type { CreateBlockInput } from '../hooks/useTimeblockStore';

interface BlockModalProps {
  open: boolean;
  editingBlock: TimeBlock | null;
  defaultDate: string;
  defaultStartMinutes: number;
  defaultDurationMinutes?: number;
  onClose: () => void;
  onSave: (input: CreateBlockInput, existingId?: string) => void;
  onDelete?: (id: string) => void;
  onDeleteSeries?: (seriesId: string) => void;
  onDuplicate?: (id: string) => void;
  onToggleComplete?: (id: string) => void;
  onStartFocus?: (block: TimeBlock) => void;
}

const DURATION_PILLS = [30, 45, 60, 90, 120];

const RECURRENCE_OPTIONS: { value: RecurrenceRule; label: string }[] = [
  { value: 'none', label: 'Does not repeat' },
  { value: 'daily', label: 'Daily (next 14 days)' },
  { value: 'weekdays', label: 'Weekdays (Mon – Fri)' },
  { value: 'weekly', label: 'Weekly (next 6 weeks)' },
];

export const BlockModal: React.FC<BlockModalProps> = ({
  open,
  editingBlock,
  defaultDate,
  defaultStartMinutes,
  defaultDurationMinutes = 60,
  onClose,
  onSave,
  onDelete,
  onDeleteSeries,
  onDuplicate,
  onToggleComplete,
  onStartFocus,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryId>('deep-work');
  const [date, setDate] = useState(defaultDate);
  const [startTime, setStartTime] = useState(formatMinutes(defaultStartMinutes));
  const [durationMinutes, setDurationMinutes] = useState(defaultDurationMinutes);
  const [reminderMinutes, setReminderMinutes] = useState<ReminderOffset>(15);
  const [recurrence, setRecurrence] = useState<RecurrenceRule>('none');
  const [notes, setNotes] = useState('');
  const [completed, setCompleted] = useState(false);

  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (editingBlock) {
      setTitle(editingBlock.title);
      setCategory(editingBlock.category);
      setDate(editingBlock.date);
      setStartTime(formatMinutes(editingBlock.startMinutes));
      setDurationMinutes(editingBlock.durationMinutes);
      setReminderMinutes(editingBlock.reminderMinutes);
      setRecurrence(editingBlock.recurrence ?? 'none');
      setNotes(editingBlock.notes);
      setCompleted(editingBlock.completed);
    } else {
      setTitle('');
      setCategory('deep-work');
      setDate(defaultDate);
      setStartTime(formatMinutes(defaultStartMinutes));
      setDurationMinutes(defaultDurationMinutes);
      setReminderMinutes(15);
      setRecurrence('none');
      setNotes('');
      setCompleted(false);
    }
    const timer = window.setTimeout(() => titleInputRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [open, editingBlock, defaultDate, defaultStartMinutes, defaultDurationMinutes]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(
      {
        title: title.trim() || 'Untitled Focus Block',
        category,
        date,
        startMinutes: parseTimeInput(startTime),
        durationMinutes: Math.max(15, durationMinutes),
        notes,
        reminderMinutes,
        recurrence: editingBlock ? editingBlock.recurrence : recurrence,
        completed,
      },
      editingBlock?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        {/* Dynamic Category Accent Strip */}
        <div className={`h-1 w-full transition-colors duration-200 ${CATEGORIES[category].accentBarClass}`} />
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-200/80 px-5 py-3.5 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {editingBlock ? 'Edit Time Block' : 'New Time Block'}
            </h2>
            {editingBlock && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  completed
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                }`}
              >
                {completed ? 'Completed' : 'Planned'}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Title */}
          <div>
            <input
              ref={titleInputRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What are you focusing on?"
              className="w-full rounded-xl border border-zinc-200/90 bg-zinc-50/60 px-3.5 py-2.5 text-sm font-medium text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-500/15 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-indigo-500/60 dark:focus:bg-zinc-950"
            />
          </div>

          {/* Category */}
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Category
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_LIST.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? cat.pillActiveClass
                        : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        active ? 'bg-current opacity-85' : cat.dotClass
                      }`}
                    />
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Start Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-xl border border-zinc-200/90 bg-white px-3 py-2 font-mono-num text-xs text-zinc-800 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Start Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="w-full rounded-xl border border-zinc-200/90 bg-white px-3 py-2 font-mono-num text-xs text-zinc-800 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
              />
            </div>
          </div>

          {/* Duration */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Duration
              </label>
              <span className="font-mono-num text-[11px] text-zinc-500 dark:text-zinc-400">
                {formatDuration(durationMinutes)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {DURATION_PILLS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDurationMinutes(mins)}
                  className={`rounded-lg border px-2.5 py-1.5 font-mono-num text-xs font-medium transition ${
                    durationMinutes === mins
                      ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`}
                >
                  {formatDuration(mins)}
                </button>
              ))}
              <div className="ml-auto flex items-center gap-1">
                <input
                  type="number"
                  min={15}
                  max={480}
                  step={15}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Math.max(15, Number(e.target.value) || 15))}
                  className="w-16 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-right font-mono-num text-xs text-zinc-800 focus:border-indigo-400 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
                />
                <span className="text-[11px] text-zinc-400">min</span>
              </div>
            </div>
          </div>

          {/* Reminder & Repeat */}
          <div className={`grid gap-3 ${editingBlock ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                <Bell className="h-3 w-3" />
                Reminder
              </label>
              <select
                value={reminderMinutes === null ? 'none' : String(reminderMinutes)}
                onChange={(e) => {
                  const v = e.target.value;
                  setReminderMinutes(v === 'none' ? null : (Number(v) as ReminderOffset));
                }}
                className="w-full rounded-xl border border-zinc-200/90 bg-white px-3 py-2 text-xs text-zinc-800 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
              >
                {REMINDER_OPTIONS.map((opt) => (
                  <option
                    key={String(opt.value)}
                    value={opt.value === null ? 'none' : String(opt.value)}
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {!editingBlock && (
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  <Repeat className="h-3 w-3" />
                  Repeat
                </label>
                <select
                  value={recurrence}
                  onChange={(e) => setRecurrence(e.target.value as RecurrenceRule)}
                  className="w-full rounded-xl border border-zinc-200/90 bg-white px-3 py-2 text-xs text-zinc-800 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
                >
                  {RECURRENCE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="mb-1.5 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional checklist, links, or session intention..."
              className="w-full resize-none rounded-xl border border-zinc-200/90 bg-white px-3 py-2 text-xs text-zinc-800 placeholder:text-zinc-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:placeholder:text-zinc-500"
            />
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/80 pt-3.5 dark:border-zinc-800">
            {editingBlock ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setCompleted((c) => !c);
                    onToggleComplete?.(editingBlock.id);
                  }}
                  title={completed ? 'Mark as incomplete' : 'Mark as completed'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  {completed ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-zinc-400" />
                  )}
                  <span className="hidden sm:inline">{completed ? 'Done' : 'Complete'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDuplicate?.(editingBlock.id);
                    onClose();
                  }}
                  title="Duplicate block"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                {onStartFocus && !completed && (
                  <button
                    type="button"
                    onClick={() => {
                      onStartFocus(editingBlock);
                      onClose();
                    }}
                    title="Start Focus Timer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span className="hidden sm:inline">Focus</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onDelete?.(editingBlock.id);
                    onClose();
                  }}
                  title="Delete block"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-rose-600 transition hover:border-rose-200 hover:bg-rose-50 dark:border-zinc-700 dark:text-rose-400 dark:hover:border-rose-900 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
                {editingBlock.seriesId && onDeleteSeries && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteSeries(editingBlock.seriesId!);
                      onClose();
                    }}
                    title="Delete entire recurring series"
                    className="rounded-lg border border-rose-200 px-2 py-1.5 text-[11px] font-medium text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    Series
                  </button>
                )}
              </div>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-zinc-900 px-4 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
              >
                {editingBlock ? 'Save Changes' : 'Create Block'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
