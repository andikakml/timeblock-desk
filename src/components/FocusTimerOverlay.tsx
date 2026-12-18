import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import type { TimeBlock } from '../types';
import { CATEGORIES } from '../utils/categories';
import { formatTimeRange } from '../utils/date';

interface FocusTimerOverlayProps {
  block: TimeBlock | null;
  onClose: () => void;
  onCompleteBlock: (id: string) => void;
  onTimerFinished: (blockTitle: string) => void;
}

type TimerMode = 'block' | 'pomodoro' | 'break';

function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const FocusTimerOverlay: React.FC<FocusTimerOverlayProps> = ({
  block,
  onClose,
  onCompleteBlock,
  onTimerFinished,
}) => {
  const [mode, setMode] = useState<TimerMode>('block');
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(true);
  const [minimized, setMinimized] = useState(false);

  // Reset whenever a new block starts focus
  useEffect(() => {
    if (!block) return;
    const secs = Math.max(60, block.durationMinutes * 60);
    setMode('block');
    setTotalSeconds(secs);
    setRemainingSeconds(secs);
    setRunning(true);
    setMinimized(false);
  }, [block?.id]);

  // Countdown tick
  useEffect(() => {
    if (!block || !running) return;
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onTimerFinished(block.title);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [block, running, onTimerFinished]);

  if (!block) return null;

  const cat = CATEGORIES[block.category];
  const progress = totalSeconds > 0 ? (totalSeconds - remainingSeconds) / totalSeconds : 1;
  const radius = 86;
  const circumference = 2 * Math.PI * radius;

  const switchMode = (nextMode: TimerMode) => {
    setMode(nextMode);
    const secs =
      nextMode === 'block'
        ? Math.max(60, block.durationMinutes * 60)
        : nextMode === 'pomodoro'
        ? 25 * 60
        : 5 * 60;
    setTotalSeconds(secs);
    setRemainingSeconds(secs);
    setRunning(true);
  };

  const addFiveMinutes = () => {
    setTotalSeconds((t) => t + 300);
    setRemainingSeconds((r) => r + 300);
  };

  const resetTimer = () => {
    setRemainingSeconds(totalSeconds);
    setRunning(false);
  };

  // Minimized floating focus pill bar
  if (minimized) {
    return (
      <div className="animate-toast-in fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-zinc-200/90 bg-white/95 py-2 pr-2.5 pl-3.5 shadow-xl backdrop-blur-md dark:border-zinc-700/90 dark:bg-zinc-900/95">
        <span className={`h-2 w-2 rounded-full ${running ? 'animate-pulse' : ''} ${cat.dotClass}`} />
        <span className="max-w-36 truncate text-xs font-medium text-zinc-800 dark:text-zinc-200 sm:max-w-52">
          {block.title}
        </span>
        <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono-num text-xs font-semibold text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
          {formatCountdown(remainingSeconds)}
        </span>
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          title={running ? 'Pause timer' : 'Resume timer'}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-zinc-900 text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
        >
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
        </button>
        <button
          type="button"
          onClick={() => setMinimized(false)}
          title="Expand Focus Mode"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onClose}
          title="End Focus Mode"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setMinimized(true);
      }}
    >
      <div className="animate-modal-in relative w-full max-w-md overflow-hidden rounded-3xl border border-zinc-200/90 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        {/* Top Accent Strip */}
        <div className={`h-1.5 w-full ${cat.accentBarClass}`} />

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${cat.pillClass}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${cat.dotClass}`} />
            {cat.label}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMinimized(true)}
              title="Minimize to floating bar"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <Minimize2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close Focus Mode"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-col items-center px-6 pt-4 pb-6 text-center">
          <h2 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {block.title}
          </h2>
          <p className="mt-0.5 font-mono-num text-xs text-zinc-500 dark:text-zinc-400">
            {formatTimeRange(block.startMinutes, block.durationMinutes)}
          </p>

          {/* Mode Switcher */}
          <div className="mt-4 inline-flex rounded-xl border border-zinc-200/80 bg-zinc-100/80 p-0.5 dark:border-zinc-800 dark:bg-zinc-950/70">
            {(
              [
                { id: 'block', label: 'Block' },
                { id: 'pomodoro', label: 'Pomodoro 25m' },
                { id: 'break', label: 'Break 5m' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => switchMode(item.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  mode === item.id
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Circular Countdown Ring */}
          <div className="relative mt-6 flex h-52 w-52 items-center justify-center">
            <svg className="h-52 w-52 -rotate-90" viewBox="0 0 200 200">
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                strokeWidth="7"
                className="stroke-zinc-100 dark:stroke-zinc-800"
              />
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                strokeWidth="7"
                strokeLinecap="round"
                stroke={cat.hex}
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress)}
                className="transition-[stroke-dashoffset] duration-700 ease-linear"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="font-mono-num text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                {formatCountdown(remainingSeconds)}
              </span>
              <span className="mt-1 text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
                {remainingSeconds === 0 ? 'Session complete' : running ? 'In focus' : 'Paused'}
              </span>
            </div>
          </div>

          {block.notes && (
            <p className="mt-3 line-clamp-2 max-w-xs text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              {block.notes}
            </p>
          )}

          {/* Controls */}
          <div className="mt-6 flex items-center gap-2.5">
            <button
              type="button"
              onClick={resetTimer}
              title="Reset timer"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 text-zinc-600 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-zinc-900 px-6 text-xs font-semibold text-white shadow-sm transition hover:bg-zinc-800 active:scale-[0.98] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
            >
              {running ? (
                <>
                  <Pause className="h-4 w-4" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  {remainingSeconds === 0 ? 'Restart' : 'Resume'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={addFiveMinutes}
              title="Add 5 minutes"
              className="inline-flex h-10 items-center gap-0.5 rounded-xl border border-zinc-200 px-2.5 font-mono-num text-xs font-medium text-zinc-600 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <Plus className="h-3 w-3" />
              5m
            </button>
          </div>

          {/* Complete Block CTA */}
          <button
            type="button"
            onClick={() => {
              onCompleteBlock(block.id);
              onClose();
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-emerald-600 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Mark Block Complete &amp; Finish
          </button>
        </div>
      </div>
    </div>
  );
};
