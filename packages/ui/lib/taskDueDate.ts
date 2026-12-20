/** Date-only UI values use local calendar days; persisted deadlines are ISO instants. */
export function parseTaskCalendarDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(12, 0, 0, 0);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

export function taskCalendarDateKey(date: Date): string {
  if (!Number.isFinite(date.getTime())) return "";
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function taskDateFromDueAt(value: string | null | undefined): string {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return parseTaskCalendarDate(raw) ? raw : "";
  const date = new Date(raw);
  return Number.isFinite(date.getTime()) ? taskCalendarDateKey(date) : "";
}

/** Match the existing new-task behavior: selected date ends at local 23:59:59. */
export function taskDueAtFromDate(value: string): string | null {
  const date = parseTaskCalendarDate(value);
  if (!date) return null;
  date.setHours(23, 59, 59, 0);
  return date.toISOString();
}

export function shiftTaskCalendarMonth(date: Date, delta: number): Date {
  const next = new Date(date);
  const day = next.getDate();
  next.setDate(1);
  next.setMonth(next.getMonth() + delta);
  const last = new Date(next);
  last.setMonth(last.getMonth() + 1, 0);
  next.setDate(Math.min(day, last.getDate()));
  return next;
}
