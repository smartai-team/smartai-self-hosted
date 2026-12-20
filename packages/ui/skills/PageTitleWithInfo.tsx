type PageTitleWithInfoProps = {
  title: string;
  info: string;
  className?: string;
};

const defaultTitleClass =
  "text-4xl font-bold tracking-tight text-[color:var(--atelier-text)]";

/** Page H1 with a compact “i” control that reveals the former subtitle. */
export function PageTitleWithInfo({ title, info, className = defaultTitleClass }: PageTitleWithInfoProps) {
  return (
    <div className="flex items-center gap-2.5">
      <h1 className={className}>{title}</h1>
      <details className="relative">
        <summary
          className="inline-flex h-5 w-5 cursor-pointer list-none items-center justify-center rounded-full border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface-muted)] text-[10px] font-bold leading-none text-[color:var(--atelier-text-muted)] shadow-sm transition-colors hover:border-[color:var(--atelier-border-strong)] hover:bg-[color:var(--atelier-hover-soft)] hover:text-[color:var(--atelier-text)] [&::-webkit-details-marker]:hidden"
          aria-label={`About ${title}`}
          title={`About ${title}`}
        >
          i
        </summary>
        <p className="absolute left-0 top-7 z-20 w-80 max-w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface)] px-3 py-2 text-sm font-medium text-[color:var(--atelier-text-muted)] shadow-lg">
          {info}
        </p>
      </details>
    </div>
  );
}
