export type HistoryRunOutcome = "ok" | "error" | "skipped" | "running";
export type HistoryRunKind = "pulse" | "job" | "workflow";

export type HistoryRun = {
  id: string;
  title: string;
  automationLabel: string;
  automationKey?: string;
  at: string;
  outcome: HistoryRunOutcome;
  kind?: HistoryRunKind;
};

export type DayBucket = {
  day: string;
  succeeded: number;
  failed: number;
  skipped: number;
  running: number;
  reviewed?: number;
};

export function localDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function lastNDayKeys(n: number, now = new Date()): string[] {
  const count = Math.max(1, Math.min(366, Math.floor(n)));
  const keys: string[] = [];
  const cursor = new Date(now);
  cursor.setHours(12, 0, 0, 0);
  for (let i = count - 1; i >= 0; i -= 1) {
    const day = new Date(cursor);
    day.setDate(cursor.getDate() - i);
    keys.push(localDayKey(day));
  }
  return keys;
}

export function bucketRunsByDay(
  runs: Array<{ at: string; outcome: HistoryRunOutcome | string }>,
  days = 30,
  now = new Date(),
): DayBucket[] {
  const keys = lastNDayKeys(days, now);
  const map = new Map(keys.map((day) => [day, { day, succeeded: 0, failed: 0, skipped: 0, running: 0 }]));
  for (const run of runs) {
    const at = new Date(run.at);
    if (Number.isNaN(at.getTime())) continue;
    const bucket = map.get(localDayKey(at));
    if (!bucket) continue;
    const outcome = String(run.outcome || "").toLowerCase();
    if (outcome === "ok" || outcome === "completed" || outcome === "succeeded") bucket.succeeded += 1;
    else if (outcome === "error" || outcome === "failed") bucket.failed += 1;
    else if (outcome === "skipped" || outcome === "cancelled") bucket.skipped += 1;
    else bucket.running += 1;
  }
  return keys.map((day) => map.get(day)!);
}

export function bucketHistoryRunsByKey(
  runs: Array<{ automationKey?: string | null; at: string; outcome: HistoryRunOutcome | string }>,
  days = 30,
  now = new Date(),
): Map<string, DayBucket[]> {
  const grouped = new Map<string, Array<{ at: string; outcome: HistoryRunOutcome | string }>>();
  for (const run of runs) {
    const key = String(run.automationKey || "").trim();
    if (!key) continue;
    const rows = grouped.get(key) || [];
    rows.push({ at: run.at, outcome: run.outcome });
    grouped.set(key, rows);
  }
  const map = new Map<string, DayBucket[]>();
  for (const [id, rows] of grouped) map.set(id, bucketRunsByDay(rows, days, now));
  return map;
}

export function totalsFromBuckets(buckets: DayBucket[]): { succeeded: number; failed: number; running: number } {
  return buckets.reduce(
    (acc, bucket) => {
      acc.succeeded += bucket.succeeded;
      acc.failed += bucket.failed;
      acc.running += bucket.running;
      return acc;
    },
    { succeeded: 0, failed: 0, running: 0 },
  );
}

export function mergeOptimisticHistoryRuns(runs: HistoryRun[], optimistic: HistoryRun[]): HistoryRun[] {
  const remaining = optimistic.filter((opt) => {
    const optAt = Date.parse(opt.at);
    return !runs.some((run) => {
      if (run.id === opt.id) return true;
      if ((run.automationKey || "") !== (opt.automationKey || "")) return false;
      if (run.outcome === "running") return true;
      const runAt = Date.parse(run.at);
      return Number.isFinite(runAt) && Number.isFinite(optAt) && runAt >= optAt - 15_000;
    });
  });
  return [...remaining, ...runs];
}

export function runHeadline(summary: string | null | undefined, fallback: string): string {
  const fallbackText = String(fallback || "Run").trim() || "Run";
  const text = String(summary || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return fallbackText;
  const firstLine = text.split(/(?<=[.!?])\s+/)[0] || text;
  if (firstLine.length <= 88) return firstLine;
  return firstLine.slice(0, 87).trimEnd() + "…";
}

export function formatRunTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return `${day} ${time}`;
}

export function formatChartDay(dayKey: string): string {
  const d = new Date(`${dayKey}T12:00:00`);
  if (Number.isNaN(d.getTime())) return dayKey;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** Weekly ticks from the latest day, plus the first day when it is not crowded. */
export function chartTickIndices(length: number, step = 7): number[] {
  if (length <= 0) return [];
  if (length === 1) return [0];
  const ticks = new Set<number>();
  for (let i = length - 1; i >= 0; i -= step) ticks.add(i);
  const firstTick = Math.min(...ticks);
  if (firstTick > 2) ticks.add(0);
  return [...ticks].sort((a, b) => a - b);
}

export function historyOutcomeFromPulse(input: {
  outcome?: string | null;
  skippedReason?: string | null;
}): HistoryRunOutcome {
  if (String(input.skippedReason || "").trim()) return "skipped";
  return input.outcome === "ok" ? "ok" : "error";
}

export function historyOutcomeFromWorkflow(status: string): HistoryRunOutcome {
  const value = String(status || "").toLowerCase();
  if (value === "completed") return "ok";
  if (value === "failed") return "error";
  if (value === "cancelled") return "skipped";
  return "running";
}

export function historyOutcomeFromCron(input: {
  running?: boolean;
  lastOutcome?: string | null;
}): HistoryRunOutcome {
  if (input.running) return "running";
  return input.lastOutcome === "error" ? "error" : "ok";
}
