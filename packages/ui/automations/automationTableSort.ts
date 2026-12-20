export type AutomationTableSortDir = "asc" | "desc";
export type AutomationTableSort<K extends string = string> = { key: K; dir: AutomationTableSortDir };
export type AutomationListSortKey = "name" | "schedule" | "lastRun" | "status";
export type AutomationHistorySortKey = "title" | "automation" | "time";

export function defaultDirForSortKey(key: string): AutomationTableSortDir {
  if (key === "lastRun" || key === "time") return "desc";
  return "asc";
}

export function nextTableSort<K extends string>(
  current: AutomationTableSort<K> | null,
  key: K,
): AutomationTableSort<K> {
  if (current?.key === key) {
    return { key, dir: current.dir === "asc" ? "desc" : "asc" };
  }
  return { key, dir: defaultDirForSortKey(key) };
}

export function compareText(a: string, b: string): number {
  return String(a || "").localeCompare(String(b || ""), undefined, { sensitivity: "base", numeric: true });
}

export function lastRunSortValue(input: {
  running?: boolean;
  runningSince?: string | null;
  lastRunAt?: string | null;
} | null | undefined): number {
  if (input?.running) {
    const t = Date.parse(String(input.runningSince || ""));
    return Number.isFinite(t) ? t : Date.now();
  }
  const t = Date.parse(String(input?.lastRunAt || ""));
  return Number.isFinite(t) ? t : 0;
}

export function sortRows<T, K extends string>(
  rows: T[],
  sort: AutomationTableSort<K> | null,
  value: (row: T, key: K) => string | number,
): T[] {
  if (!sort) return rows;
  const copy = rows.slice();
  const dir = sort.dir === "asc" ? 1 : -1;
  copy.sort((a, b) => {
    const av = value(a, sort.key);
    const bv = value(b, sort.key);
    if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
    return compareText(String(av), String(bv)) * dir;
  });
  return copy;
}
