import { type ReactNode } from "react";
import { MC_CTA_PRIMARY_PILL } from "../lib/mcCtaClasses";

type RuntimeEmptyStateProps = {
  title: string;
  description: string;
  ctaLabel: string;
  graphic: ReactNode;
  onAction?: () => void;
  actionHref?: string;
  actionAriaLabel?: string;
  actionBusy?: boolean;
  actionBusyLabel?: string;
  className?: string;
};

const PRIMARY_CTA_CLASS =
  MC_CTA_PRIMARY_PILL;

/** Inset so the hero card shadow is not clipped by the shell's overflow-x. */
export const RUNTIME_EMPTY_STATE_GUTTER_CLASS = "w-full overflow-visible px-5 py-3";

export function RuntimeEmptyState({
  title,
  description,
  ctaLabel,
  graphic,
  onAction,
  actionHref,
  actionAriaLabel,
  actionBusy,
  actionBusyLabel,
  className = "",
}: RuntimeEmptyStateProps) {
  const actionText = actionBusy && actionBusyLabel ? actionBusyLabel : ctaLabel;
  return (
    <div className={RUNTIME_EMPTY_STATE_GUTTER_CLASS + " flex justify-center"}>
    <section
      className={
        "w-full max-w-3xl overflow-hidden rounded-[1.4rem_0.95rem_1.25rem_1.05rem] border [border-color:var(--atelier-border)] [background:linear-gradient(180deg,var(--atelier-surface)_0%,var(--atelier-surface-muted)_100%)] shadow-[0_8px_22px_rgba(15,23,42,0.1),0_18px_40px_rgba(79,70,229,0.16)] " +
        className
      }
    >

      <div className="runtime-empty-enter-1 relative min-h-[13.25rem] border-b px-4 pb-5 pt-4 sm:min-h-[18rem] sm:px-6 sm:pb-8 sm:pt-6 [border-color:var(--atelier-border)] [background:var(--atelier-surface-muted)]">
        <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 right-0 h-48 w-48 rounded-full bg-violet-500/25 blur-3xl" />
        {graphic}
      </div>
      <div className="px-4 pb-4 pt-3 sm:px-6 sm:pb-6 sm:pt-5">
        <h2 className="runtime-empty-enter-2 text-lg font-semibold [color:var(--atelier-text)]">{title}</h2>
        <p className="runtime-empty-enter-3 mt-1 text-sm [color:var(--atelier-text-muted)]">{description}</p>
        <div className="runtime-empty-enter-4 mt-3 sm:mt-4">
          {actionHref ? (
            <a href={actionHref} aria-label={actionAriaLabel || ctaLabel} className={PRIMARY_CTA_CLASS}>
              {actionText}
            </a>
          ) : onAction ? (
            <button
              type="button"
              onClick={onAction}
              aria-label={actionAriaLabel || ctaLabel}
              disabled={Boolean(actionBusy)}
              className={PRIMARY_CTA_CLASS}
            >
              {actionText}
            </button>
          ) : (
            <span className={PRIMARY_CTA_CLASS}>{actionText}</span>
          )}
        </div>
      </div>
    </section>
    </div>
  );
}
