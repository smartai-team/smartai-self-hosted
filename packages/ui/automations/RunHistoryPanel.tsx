import { useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  bucketRunsByDay,
  chartTickIndices,
  formatChartDay,
  formatRunTime,
  totalsFromBuckets,
  type DayBucket,
  type HistoryRun,
  type HistoryRunKind,
} from "./automationRunHistory";
import {
  nextTableSort,
  sortRows,
  type AutomationHistorySortKey,
  type AutomationTableSort,
} from "./automationTableSort";
import { ListSkeleton } from "../components/ui";
import { AutomationSortHeader } from "./AutomationRowControls";


function OutcomeIcon({ outcome }: { outcome: HistoryRun["outcome"] }) {
  if (outcome === "ok") {
    return (
      <span className="automation-run-status automation-run-status--ok" aria-label="Succeeded">
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
          <path d="M3.5 8.2 6.4 11l6.1-6.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  if (outcome === "error") {
    return (
      <span className="automation-run-status automation-run-status--fail" aria-label="Failed">
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
          <path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  if (outcome === "skipped") {
    return (
      <span className="automation-run-status automation-run-status--skip" aria-label="Skipped">
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
          <path d="M4 8h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  return (
    <span className="automation-run-status automation-run-status--run" aria-label="Running">
      <span className="automation-run-status__dot" />
    </span>
  );
}

function KindIcon({ kind }: { kind?: HistoryRunKind }) {
  if (kind === "workflow") {
    return (
      <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none" aria-hidden="true">
        <rect x="1.75" y="2.5" width="5" height="4" rx="1.2" stroke="currentColor" strokeWidth="1.4" />
        <rect x="9.25" y="9.5" width="5" height="4" rx="1.2" stroke="currentColor" strokeWidth="1.4" />
        <path d="M4.25 6.5v2.2c0 .7.56 1.3 1.25 1.3H9.25" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "job") {
    return (
      <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="5.25" stroke="currentColor" strokeWidth="1.4" />
        <path d="M8 5.25V8l2 1.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="2.15" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M8 1.7v1.6M8 12.7v1.6M1.7 8h1.6M12.7 8h1.6M3.4 3.4l1.15 1.15M11.45 11.45l1.15 1.15M3.4 12.6l1.15-1.15M11.45 4.55l1.15-1.15"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CatalogMiniChart({
  buckets,
  label,
}: {
  buckets?: DayBucket[];
  label: string;
}) {
  const series = buckets?.length ? buckets : bucketRunsByDay([]);
  return (
    <div className="mr-6 w-28 shrink-0">
      <RunHistoryBars buckets={series} compact label={label} />
    </div>
  );
}

export function RunHistoryBars({
  buckets,
  compact = false,
  label,
  completionHistory = false,
  metricLabel,
}: {
  buckets: DayBucket[];
  compact?: boolean;
  label?: string;
  completionHistory?: boolean;
  metricLabel?: string;
}) {
  const maxTotal = Math.max(1, ...buckets.map((bucket) => bucket.succeeded + bucket.failed + bucket.running + (bucket.reviewed ?? 0)));
  const tickIndices = new Set(chartTickIndices(buckets.length));
  return (
    <div
      className={"automation-run-chart" + (compact ? " automation-run-chart--compact" : "")}
      role="img"
      aria-label={label || "Run history chart"}
    >
      <div className="automation-run-chart__plot">
        {buckets.map((bucket, index) => {
          const total = bucket.succeeded + bucket.failed + bucket.running + (bucket.reviewed ?? 0);
          const height = total > 0 ? Math.max(12, (total / maxTotal) * 100) : 0;
          return (
            <div
              key={bucket.day}
              className="automation-run-chart__col"
              title={
                metricLabel
                  ? `${formatChartDay(bucket.day)}: ${bucket.succeeded.toLocaleString()} ${metricLabel}`
                  : completionHistory
                  ? `${formatChartDay(bucket.day)}: ${bucket.succeeded} automatic, ${bucket.reviewed ?? 0} reviewed`
                  : total > 0
                  ? `${formatChartDay(bucket.day)}: ${bucket.succeeded} succeeded, ${bucket.failed} failed${bucket.running ? `, ${bucket.running} running` : ""}`
                  : `${formatChartDay(bucket.day)}: no runs`
              }
              style={{ animationDelay: `${Math.min(index, 24) * 12}ms` }}
            >
              {total > 0 ? (
                <div className="automation-run-chart__stack" style={{ height: `${height}%` }}>
                  {bucket.failed > 0 ? (
                    <div className="automation-run-chart__seg automation-run-chart__seg--fail" style={{ flexGrow: bucket.failed }} />
                  ) : null}
                  {bucket.succeeded > 0 ? (
                    <div className="automation-run-chart__seg automation-run-chart__seg--ok" style={{ flexGrow: bucket.succeeded }} />
                  ) : null}
                  {Boolean(bucket.reviewed) && <div className="automation-run-chart__seg automation-run-chart__seg--reviewed"
                    style={{ flexGrow: bucket.reviewed }} />}
                  {bucket.running > 0 ? (
                    <div className="automation-run-chart__seg automation-run-chart__seg--run" style={{ flexGrow: bucket.running }} />
                  ) : null}
                </div>
              ) : (
                <div className="automation-run-chart__empty" />
              )}
            </div>
          );
        })}
      </div>
      {compact ? null : (
        <>
          <div className="automation-run-chart__baseline" />
          <div className="automation-run-chart__labels">
            {buckets.map((bucket, index) =>
              tickIndices.has(index) ? (
                <span
                  key={bucket.day}
                  className={
                    "automation-run-chart__tick" +
                    (index === 0 ? " automation-run-chart__tick--start" : "") +
                    (index === buckets.length - 1 ? " automation-run-chart__tick--end" : "")
                  }
                  style={{ left: `${((index + 0.5) / buckets.length) * 100}%` }}
                >
                  {formatChartDay(bucket.day)}
                </span>
              ) : null,
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function AutomationRunHistory({
  runs,
  loading = false,
  onSelectRun,
  automationColumn = true,
  emptyMessage = "No runs in the last 30 days.",
  rangeLabel = "Last 30 days",
  showChart = true,
  maxRows = 25,
  footer,
}: {
  runs: HistoryRun[];
  loading?: boolean;
  onSelectRun?: (run: HistoryRun) => void;
  automationColumn?: boolean;
  emptyMessage?: string;
  rangeLabel?: string;
  showChart?: boolean;
  maxRows?: number;
  footer?: ReactNode;
}) {
  const [view, setView] = useState<"chart" | "list">("chart");
  const [listSort, setListSort] = useState<AutomationTableSort<AutomationHistorySortKey>>({ key: "time", dir: "desc" });
  const buckets = useMemo(() => bucketRunsByDay(runs, 30), [runs]);
  const totals = useMemo(() => totalsFromBuckets(buckets), [buckets]);
  const rows = useMemo(
    () =>
      sortRows(runs, listSort, (run, key) => {
        if (key === "automation") return run.automationLabel;
        if (key === "time") {
          const t = Date.parse(run.at);
          return Number.isFinite(t) ? t : 0;
        }
        return run.title;
      }).slice(0, Math.max(1, maxRows)),
    [listSort, maxRows, runs],
  );
  const showList = !showChart || view === "list";

  function activateRow(run: HistoryRun) {
    onSelectRun?.(run);
  }

  function onRowKeyDown(event: KeyboardEvent<HTMLTableRowElement>, run: HistoryRun) {
    if (!onSelectRun) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      activateRow(run);
    }
  }

  const table = (
    <table className="automation-run-table">
      <thead>
        <tr>
          <AutomationSortHeader
            label="Run"
            column="title"
            sortKey={listSort.key}
            sortDir={listSort.dir}
            onSort={(column) => setListSort((current) => nextTableSort(current, column as AutomationHistorySortKey))}
          />
          {automationColumn ? (
            <AutomationSortHeader
              label="Automation"
              column="automation"
              sortKey={listSort.key}
              sortDir={listSort.dir}
              onSort={(column) => setListSort((current) => nextTableSort(current, column as AutomationHistorySortKey))}
            />
          ) : null}
          <AutomationSortHeader
            label="Time"
            column="time"
            sortKey={listSort.key}
            sortDir={listSort.dir}
            onSort={(column) => setListSort((current) => nextTableSort(current, column as AutomationHistorySortKey))}
          />
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={automationColumn ? 3 : 2} className="[color:var(--atelier-text-muted)]">
              {emptyMessage}
            </td>
          </tr>
        ) : (
          rows.map((run) => (
            <tr
              key={run.id}
              tabIndex={onSelectRun && run.outcome !== "running" ? 0 : undefined}
              onClick={onSelectRun && run.outcome !== "running" ? () => activateRow(run) : undefined}
              onKeyDown={onSelectRun && run.outcome !== "running" ? (event) => onRowKeyDown(event, run) : undefined}
              className={
                (onSelectRun && run.outcome !== "running" ? "automation-run-table__row--interactive" : "") +
                (run.outcome === "running" ? " automation-run-table__row--running" : "")
              }
              aria-busy={run.outcome === "running" ? true : undefined}
            >
              <td>

                <div className="flex min-w-0 items-center gap-3">
                  <OutcomeIcon outcome={run.outcome} />
                  <span className="truncate font-medium [color:var(--atelier-text)]">{run.title}</span>
                </div>
              </td>
              {automationColumn ? (
                <td>
                  <div className="flex min-w-0 items-center gap-2 [color:var(--atelier-text-muted)]">
                    <KindIcon kind={run.kind} />
                    <span className="truncate">{run.automationLabel}</span>
                  </div>
                </td>
              ) : null}
              <td className="whitespace-nowrap [color:var(--atelier-text-muted)]">{formatRunTime(run.at)}</td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );

  return (
    <section className="automation-history-card automation-history-card--panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight [color:var(--atelier-text)]">Run history</h2>
          <p className="mt-0.5 text-sm [color:var(--atelier-text-muted)]">{rangeLabel}</p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <div className="flex flex-wrap items-center gap-4 text-sm [color:var(--atelier-text-muted)]">
            <span className="inline-flex items-center gap-2">
              <span className="automation-run-legend automation-run-legend--ok" />
              {totals.succeeded} Succeeded
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="automation-run-legend automation-run-legend--fail" />
              {totals.failed} Failed
            </span>
            {totals.running > 0 ? (
              <span className="inline-flex items-center gap-2">
                <span className="automation-run-legend automation-run-legend--run" />
                {totals.running} Running
              </span>
            ) : null}
          </div>
          {showChart ? (
            <div className="atelier-segment" role="tablist" aria-label="Run history view">
              <button
                type="button"
                role="tab"
                aria-selected={view === "chart"}
                className={"atelier-segment-btn " + (view === "chart" ? "atelier-segment-btn--active" : "")}
                onClick={() => setView("chart")}
              >
                Chart
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === "list"}
                className={"atelier-segment-btn " + (view === "list" ? "atelier-segment-btn--active" : "")}
                onClick={() => setView("list")}
              >
                List
              </button>
            </div>
          ) : null}
        </div>
      </div>
      <div
        className={
          "automation-history-card__body" +
          (showChart && view === "chart" ? " automation-history-card__body--fixed" : "") +
          (showChart && view === "list" ? " automation-history-card__body--list" : "")
        }
      >
        {loading && runs.length === 0 ? (
          <div className="flex h-full items-center">
            <div className="w-full">
              <ListSkeleton rows={3} />
            </div>
          </div>
        ) : showList ? (
          <div className="automation-history-card__list">
            <div className="automation-run-table-scroll">{table}</div>
          </div>
        ) : (
          <RunHistoryBars
            buckets={buckets}
            label={`Run history, ${rangeLabel.toLowerCase()}. ${totals.succeeded} succeeded, ${totals.failed} failed${totals.running ? `, ${totals.running} running` : ""}.`}
          />
        )}
      </div>
      {footer}
    </section>
  );
}
