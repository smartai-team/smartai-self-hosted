import type { ReactNode } from "react";

export function SettingsAdvancedCollapsible({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border [border-color:var(--atelier-border)] [background:var(--atelier-surface)] shadow-[0_1px_0_var(--atelier-shadow-soft)]">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold [color:var(--atelier-text)] transition-colors hover:[background:var(--atelier-hover-soft)]"
      >
        <span>{title}</span>
        <span className="[color:var(--atelier-text-muted)]" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      {open ? <div className="border-t px-4 py-4 [border-color:var(--atelier-border)]">{children}</div> : null}
    </section>
  );
}
