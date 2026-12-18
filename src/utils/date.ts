export const GRID_START_HOUR = 0; // 00:00
export const GRID_END_HOUR = 24; // 24:00
export const GRID_START_MINUTES = GRID_START_HOUR * 60; // 0
export const GRID_END_MINUTES = GRID_END_HOUR * 60; // 1440
export const TOTAL_GRID_MINUTES = GRID_END_MINUTES - GRID_START_MINUTES; // 1440
export const HOUR_HEIGHT_PX = 64; // 64px per hour -> 32px per 30m, 16px per 15m
export const SNAP_MINUTES = 15;

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function getTodayKey(): string {
  return formatDateKey(new Date());
}

export function getNowMinutes(): number {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  return next;
}

export function getMondayOfWeek(date: Date): Date {
  const day = date.getDay(); // 0 = Sun, 1 = Mon, ...
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(date, diff);
}

export function getWeekDays(weekStart: Date): Date[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
}

export function formatMinutes(totalMinutes: number): string {
  const clamped = clamp(Math.round(totalMinutes), 0, 24 * 60);
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

export function parseTimeInput(value: string): number {
  const [hStr, mStr] = value.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 9 * 60;
  return clamp(h * 60 + m, 0, 23 * 60 + 59);
}

export function formatTimeRange(startMinutes: number, durationMinutes: number): string {
  return `${formatMinutes(startMinutes)} – ${formatMinutes(startMinutes + durationMinutes)}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatWeekRangeLabel(weekStart: Date): string {
  const weekEnd = addDays(weekStart, 6);
  const sameMonth = weekStart.getMonth() === weekEnd.getMonth();
  const sameYear = weekStart.getFullYear() === weekEnd.getFullYear();

  const startMonth = weekStart.toLocaleDateString('en-US', { month: 'short' });
  const endMonth = weekEnd.toLocaleDateString('en-US', { month: 'short' });

  if (sameMonth) {
    return `${startMonth} ${weekStart.getDate()} – ${weekEnd.getDate()}, ${weekEnd.getFullYear()}`;
  }
  if (sameYear) {
    return `${startMonth} ${weekStart.getDate()} – ${endMonth} ${weekEnd.getDate()}, ${weekEnd.getFullYear()}`;
  }
  return `${startMonth} ${weekStart.getDate()}, ${weekStart.getFullYear()} – ${endMonth} ${weekEnd.getDate()}, ${weekEnd.getFullYear()}`;
}

export function formatDayHeading(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortWeekday(date: Date): string {
  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

export function snapMinutes(minutes: number, step = SNAP_MINUTES): number {
  return Math.round(minutes / step) * step;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getBlockStartTimestamp(dateKey: string, startMinutes: number): number {
  const base = parseDateKey(dateKey);
  base.setHours(Math.floor(startMinutes / 60), startMinutes % 60, 0, 0);
  return base.getTime();
}

export function formatRelativeTime(diffMs: number): string {
  const absMin = Math.round(Math.abs(diffMs) / 60000);
  if (absMin < 1) return diffMs >= 0 ? 'now' : 'just now';
  if (absMin < 60) {
    return diffMs >= 0 ? `in ${absMin}m` : `${absMin}m ago`;
  }
  const h = Math.floor(absMin / 60);
  const m = absMin % 60;
  const label = m > 0 ? `${h}h ${m}m` : `${h}h`;
  return diffMs >= 0 ? `in ${label}` : `${label} ago`;
}
