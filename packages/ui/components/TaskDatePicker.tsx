import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { parseTaskCalendarDate, shiftTaskCalendarMonth, taskCalendarDateKey } from "../lib/taskDueDate";

const monthFormat = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const dayFormat = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const shortFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const controlClass = "rounded-lg p-2 text-[color:var(--atelier-text)] hover:bg-[color:var(--atelier-hover-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--atelier-primary-strong)]";

/** Calendar-only entry: no ambiguous or partially typed deadline can reach the form. */
export function TaskDatePicker({ value, onChange, disabled = false }: {
  value: string;
  onChange: (date: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [focusDate, setFocusDate] = useState(() => parseTaskCalendarDate(value) || new Date());
  const [position, setPosition] = useState({ top: 0, left: 0, width: 312 });
  const selected = parseTaskCalendarDate(value);
  const today = taskCalendarDateKey(new Date());
  const year = focusDate.getFullYear(), month = focusDate.getMonth();
  const first = new Date(focusDate); first.setDate(1);
  const last = new Date(first); last.setMonth(month + 1, 0);
  const days = Array.from({ length: 42 }, (_, index) => {
    const day = index - first.getDay() + 1;
    if (day < 1 || day > last.getDate()) return null;
    const date = new Date(first); date.setDate(day); return date;
  });

  const close = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) trigger.current?.focus();
  };
  const choose = (key: string) => { onChange(key); close(true); };
  const show = () => {
    setFocusDate(parseTaskCalendarDate(value) || new Date());
    setOpen(true);
  };

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(312, window.innerWidth - 24);
      const height = panel.current?.getBoundingClientRect().height || 360;
      const below = rect.bottom + 8;
      const top = below + height <= window.innerHeight - 12 ? below : Math.max(12, rect.top - height - 8);
      setPosition({ top, left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)), width });
    };
    place();
    const observer = new ResizeObserver(place);
    if (panel.current) observer.observe(panel.current);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => { observer.disconnect(); window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLButtonElement>(`[data-calendar-day="${taskCalendarDateKey(focusDate)}"]`)?.focus();
  }, [open, focusDate]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !trigger.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }, [open]);
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);

  const moveMonth = (delta: number) => {
    const next = shiftTaskCalendarMonth(focusDate, delta);
    if (next.getFullYear() >= 1 && next.getFullYear() <= 9999) setFocusDate(next);
  };
  const navigateDay = (event: KeyboardEvent<HTMLButtonElement>, date: Date) => {
    const next = new Date(date);
    const offset = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[event.key];
    if (offset !== undefined) next.setDate(next.getDate() + offset);
    else if (event.key === "Home") next.setDate(next.getDate() - next.getDay());
    else if (event.key === "End") next.setDate(next.getDate() + 6 - next.getDay());
    else if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault(); event.stopPropagation();
      moveMonth((event.key === "PageUp" ? -1 : 1) * (event.shiftKey ? 12 : 1)); return;
    } else return;
    event.preventDefault(); event.stopPropagation();
    if (next.getFullYear() >= 1 && next.getFullYear() <= 9999) setFocusDate(next);
  };
  const panelKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(true); }
    if (event.key !== "Tab") return;
    const controls = Array.from(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"])') || []);
    const firstControl = controls[0], lastControl = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === firstControl) { event.preventDefault(); lastControl?.focus(); }
    else if (!event.shiftKey && document.activeElement === lastControl) { event.preventDefault(); firstControl?.focus(); }
  };

  return <>
    <button ref={trigger} type="button" disabled={disabled} onClick={() => open ? close(false) : show()}
      onKeyDown={event => { if (event.key === "ArrowDown") { event.preventDefault(); show(); } }}
      aria-label={`Due date: ${selected ? dayFormat.format(selected) : "No deadline"}`}
      aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined}
      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold outline-none [background:var(--atelier-field-bg)] text-[color:var(--atelier-text)] hover:bg-[color:var(--atelier-surface-muted)] focus:shadow-[var(--atelier-field-ring)] disabled:opacity-60">
      <span>{selected ? shortFormat.format(selected) : "No deadline"}</span>
      <svg aria-hidden="true" className="h-4 w-4 shrink-0 opacity-60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/></svg>
    </button>
    {open && typeof document !== "undefined" ? createPortal(<div ref={panel} id={id} role="dialog" aria-modal="true" aria-label="Choose due date" onKeyDown={panelKeys}
      className="fixed z-[120] max-h-[calc(100dvh-24px)] overflow-auto rounded-2xl border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface)] p-3 text-[color:var(--atelier-text)] shadow-[0_16px_48px_-12px_var(--atelier-shadow-strong)]" style={position}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <button type="button" aria-label="Previous month" className={controlClass} onClick={() => moveMonth(-1)} disabled={year === 1 && month === 0}>‹</button>
        <h3 id={`${id}-month`} className="text-sm font-semibold" aria-live="polite">{monthFormat.format(focusDate)}</h3>
        <button type="button" aria-label="Next month" className={controlClass} onClick={() => moveMonth(1)} disabled={year === 9999 && month === 11}>›</button>
      </div>
      <table role="grid" aria-labelledby={`${id}-month`} className="w-full table-fixed border-separate border-spacing-1 text-center text-sm">
        <thead><tr>{["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map(name => <th key={name} scope="col" className="pb-1 text-xs font-medium text-[color:var(--atelier-text-muted)]"><abbr title={name} className="no-underline">{name.slice(0, 2)}</abbr></th>)}</tr></thead>
        <tbody>{Array.from({ length: 6 }, (_, row) => <tr key={row}>{days.slice(row * 7, row * 7 + 7).map((date, column) => {
          if (!date) return <td key={column} />;
          const key = taskCalendarDateKey(date), isSelected = key === value;
          return <td key={column} aria-selected={isSelected}><button type="button" data-calendar-day={key} aria-label={dayFormat.format(date)} aria-current={key === today ? "date" : undefined} aria-pressed={isSelected}
            tabIndex={key === taskCalendarDateKey(focusDate) ? 0 : -1} onKeyDown={event => navigateDay(event, date)} onClick={() => choose(key)}
            className={`h-9 w-full rounded-lg border font-medium outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--atelier-primary-strong)] focus-visible:ring-offset-1 ${isSelected ? "border-[color:var(--atelier-primary-strong)] bg-[color:var(--atelier-primary-soft)] text-[color:var(--atelier-primary-strong)]" : "border-transparent hover:bg-[color:var(--atelier-hover-soft)]"} ${key === today ? "font-bold underline decoration-[color:var(--atelier-primary-strong)] underline-offset-4" : ""}`}>{date.getDate()}</button></td>;
        })}</tr>)}</tbody>
      </table>
      <div className="mt-2 flex items-center justify-between border-t border-[color:var(--atelier-border)] pt-2 text-xs font-semibold">
        <button type="button" className={controlClass} onClick={() => choose(today)}>Today</button>
        <button type="button" className={controlClass} onClick={() => choose("")}>Clear date</button>
      </div>
    </div>, trigger.current?.closest("dialog") ?? document.body) : null}
  </>;
}
