import type { ReactNode } from "react";

export type TaskFormStep = 1 | 2 | 3;

export const TASK_FORM_STEPS: { step: TaskFormStep; title: string; hint: string }[] = [
  { step: 1, title: "The basics", hint: "What, who, project" },
  { step: 2, title: "Details", hint: "Status, size, notes" },
  { step: 3, title: "Timing", hint: "Due date & sign-off" },
];

export const TASK_FORM_FIELD =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-shadow placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100";

export const TASK_FORM_LABEL = "mb-1.5 block text-sm font-semibold text-slate-900";

export const TASK_FORM_HINT = "mt-1.5 text-xs leading-relaxed text-slate-500";

export function TaskFormStepIndicator({
  currentStep,
  maxUnlockedStep,
  onStepClick,
}: {
  currentStep: TaskFormStep;
  maxUnlockedStep: TaskFormStep;
  onStepClick?: (step: TaskFormStep) => void;
}) {
  return (
    <nav aria-label="Task form progress" className="mb-5">
      <ol className="grid grid-cols-3 gap-2">
        {TASK_FORM_STEPS.map(({ step, title, hint }, index) => {
          const unlocked = step <= maxUnlockedStep;
          const active = step === currentStep;
          const done = step < currentStep;
          const clickable = unlocked && onStepClick && step !== currentStep;
          return (
            <li key={step} className="min-w-0">
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onStepClick?.(step)}
                className={
                  "group relative flex w-full flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-all duration-200 " +
                  (active
                    ? "border-[color:color-mix(in_srgb,var(--atelier-primary)_42%,var(--atelier-border))] bg-[color:color-mix(in_srgb,var(--atelier-primary)_10%,var(--atelier-surface))] shadow-sm"
                    : unlocked
                      ? "border-slate-200 bg-white hover:border-[color:color-mix(in_srgb,var(--atelier-primary)_28%,var(--atelier-border))] hover:bg-slate-50"
                      : "cursor-not-allowed border-slate-100 bg-slate-50/80 opacity-60")
                }
              >
                {index < TASK_FORM_STEPS.length - 1 ? (
                  <span
                    aria-hidden
                    className={
                      "pointer-events-none absolute -right-1.5 top-1/2 hidden h-px w-3 -translate-y-1/2 sm:block " +
                      (done || active ? "bg-[color:var(--atelier-primary)]" : "bg-slate-200")
                    }
                  />
                ) : null}
                <span className="flex items-center gap-2">
                  <span
                    className={
                      "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-black " +
                      (active
                        ? "bg-[color:var(--atelier-primary)] text-white shadow-sm"
                        : done
                          ? "bg-[color:color-mix(in_srgb,var(--atelier-primary)_18%,var(--atelier-surface))] text-[color:var(--atelier-primary)]"
                          : "bg-slate-100 text-slate-500")
                    }
                  >
                    {done ? "✓" : step}
                  </span>
                  <span className={"truncate text-xs font-bold " + (active ? "text-[color:var(--atelier-text)]" : "text-slate-700")}>
                    {title}
                  </span>
                </span>
                <span className={"mt-1 pl-8 text-[10px] font-medium uppercase tracking-[0.12em] " + (active ? "text-[color:var(--atelier-text-muted)]" : "text-slate-400")}>
                  {hint}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function TaskFormStepPanel({
  step,
  currentStep,
  title,
  helper,
  children,
}: {
  step: TaskFormStep;
  currentStep: TaskFormStep;
  title: string;
  helper?: string;
  children: ReactNode;
}) {
  if (step !== currentStep) return null;
  const showHeader = Boolean(title.trim() || helper?.trim());
  return (
    <section
      aria-labelledby={showHeader ? `task-form-step-${step}-title` : undefined}
      className="space-y-4"
    >
      {showHeader ? (
        <div>
          {title.trim() ? (
            <h3 id={`task-form-step-${step}-title`} className="text-lg font-black tracking-tight text-slate-900">
              {title}
            </h3>
          ) : null}
          {helper?.trim() ? <p className="mt-1 text-sm text-slate-500">{helper}</p> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function StoryPointsCheatSheet() {
  return (
    <details className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
      <summary className="cursor-pointer list-none text-xs font-semibold text-slate-700 [&::-webkit-details-marker]:hidden">
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden
            className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-[10px] font-bold text-slate-500"
            title="Story pointing guide"
          >
            i
          </span>
          Story Pointing cheat sheet
        </span>
      </summary>
      <div className="mt-3 overflow-auto">
        <table className="min-w-full text-left text-xs text-slate-600">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="px-2 py-1.5 font-semibold">Known</th>
              <th className="px-2 py-1.5 font-semibold">Dependencies</th>
              <th className="px-2 py-1.5 font-semibold">Effort</th>
              <th className="px-2 py-1.5 font-semibold">Points</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-slate-100"><td className="px-2 py-1.5">Everything</td><td className="px-2 py-1.5">None</td><td className="px-2 py-1.5">&lt; 2 hours</td><td className="px-2 py-1.5 font-bold text-slate-900">1</td></tr>
            <tr className="border-b border-slate-100"><td className="px-2 py-1.5">Almost everything</td><td className="px-2 py-1.5">Almost none</td><td className="px-2 py-1.5">Half a day</td><td className="px-2 py-1.5 font-bold text-slate-900">2</td></tr>
            <tr className="border-b border-slate-100"><td className="px-2 py-1.5">Something</td><td className="px-2 py-1.5">Some</td><td className="px-2 py-1.5">Up to two days</td><td className="px-2 py-1.5 font-bold text-slate-900">3</td></tr>
            <tr className="border-b border-slate-100"><td className="px-2 py-1.5">Almost nothing</td><td className="px-2 py-1.5">Few</td><td className="px-2 py-1.5">Few days</td><td className="px-2 py-1.5 font-bold text-slate-900">5</td></tr>
            <tr className="border-b border-slate-100"><td className="px-2 py-1.5">Nothing</td><td className="px-2 py-1.5">More than few</td><td className="px-2 py-1.5">Around a week</td><td className="px-2 py-1.5 font-bold text-slate-900">8 (split it)</td></tr>
            <tr className="border-b border-slate-100"><td className="px-2 py-1.5">Nothing</td><td className="px-2 py-1.5">Unknown</td><td className="px-2 py-1.5">More than one week</td><td className="px-2 py-1.5 font-bold text-slate-900">13 (must split)</td></tr>
            <tr><td className="px-2 py-1.5">Nothing</td><td className="px-2 py-1.5">Unknown</td><td className="px-2 py-1.5">Multiple weeks</td><td className="px-2 py-1.5 font-bold text-slate-900">21 (epic)</td></tr>
          </tbody>
        </table>
        <p className="mt-2 text-xs text-slate-500">If it fits more than one row, pick the higher number.</p>
      </div>
    </details>
  );
}
