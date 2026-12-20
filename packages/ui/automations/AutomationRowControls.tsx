export function AutomationSortHeader({
  label,
  column,
  sortKey,
  sortDir,
  onSort,
  className,
}: {
  label: string;
  column: string;
  sortKey: string | null;
  sortDir?: "asc" | "desc" | null;
  onSort: (column: string) => void;
  className?: string;
}) {
  const active = sortKey === column;
  const ariaSort = active ? (sortDir === "asc" ? "ascending" : "descending") : "none";
  return (
    <th scope="col" aria-sort={ariaSort} className={className}>
      <button
        type="button"
        className="automation-run-table__sort"
        onClick={() => onSort(column)}
      >
        {label}
        <svg
          className={
            "automation-run-table__caret" +
            (active ? " automation-run-table__caret--on" : "") +
            (active && sortDir === "asc" ? " automation-run-table__caret--asc" : "")
          }
          viewBox="0 0 12 12"
          aria-hidden="true"
        >
          <path d="M3 4.4 6 8.1 9 4.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </th>
  );
}
