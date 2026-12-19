
import {RuntimeEmptyState} from './RuntimeEmptyState'
import {MC_CTA_PRIMARY_SELECTED} from '../lib/mcCtaClasses'
export function TaskTabs({subTab}:{subTab:string}){
  const tabClass = (active: boolean) =>
    "inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold transition-all duration-150 " +
    (active
      ? MC_CTA_PRIMARY_SELECTED
      : "border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 hover:text-slate-900");

  return (

      <div className="flex flex-wrap items-center gap-2">
        <a href="/tasks" className={tabClass(subTab === "board")}>
          Board
        </a>
        <a href="/tasks/list" className={tabClass(subTab === "list")}>
          List
        </a>
        <a href="/tasks/calendar" className={tabClass(subTab === "calendar")}>
          Calendar
        </a>
        <a href="/tasks/projects" className={tabClass(subTab === "projects")}>
          Projects
        </a>
      </div>


  );
}
export function EmptyBoard({openCreateModal}:{openCreateModal:()=>void}){
 return (          <RuntimeEmptyState
            title="Build your first task board"
            description="Create one task to activate columns, ownership, and progress tracking for your whole team."
            ctaLabel="Create my first task"
            actionAriaLabel="Create your first task"
            onAction={() => {
              openCreateModal();
            }}
            graphic={
              <div className="relative mx-auto h-[15.5rem] max-w-[34rem]">
                <div className="mb-3 flex items-center justify-between">
                  <div className="h-1.5 w-20 rounded-full bg-slate-300/90" />
                  <div className="runtime-empty-float-d rounded-full border px-2.5 py-0.5 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text-muted)]">
                    kanban board
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <section className="runtime-empty-float-a rounded-xl border p-2.5 [border-color:var(--atelier-border)] [background:var(--atelier-surface)]">
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wide [color:var(--atelier-text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-300/80" />
                        To do
                      </span>
                      <span className="rounded-full border px-1.5 py-0.5 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface-muted)] [color:var(--atelier-text-muted)]">3</span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="rounded-lg border px-2 py-1.5 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface-muted)] [color:var(--atelier-text)]">Draft launch brief</div>
                      <div className="rounded-lg border px-2 py-1.5 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface-muted)] [color:var(--atelier-text)]">Assign QA owner</div>
                    </div>
                  </section>

                  <section className="runtime-empty-float-b rounded-xl border p-2.5 [border-color:var(--atelier-border)] [background:var(--atelier-surface)]">
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wide [color:var(--atelier-text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-indigo-300/80" />
                        In progress
                      </span>
                      <span className="rounded-full border px-1.5 py-0.5 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface-muted)] [color:var(--atelier-text-muted)]">2</span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="rounded-lg border border-indigo-300/70 bg-indigo-100 px-2 py-1.5 text-xs text-indigo-700">
                        Build API endpoint
                      </div>
                      <div className="rounded-lg border px-2 py-1.5 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface-muted)] [color:var(--atelier-text)]">Design review pass</div>
                    </div>
                  </section>

                  <section className="runtime-empty-float-c rounded-xl border p-2.5 [border-color:var(--atelier-border)] [background:var(--atelier-surface)]">
                    <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wide [color:var(--atelier-text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-300/80" />
                        Done
                      </span>
                      <span className="rounded-full border px-1.5 py-0.5 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface-muted)] [color:var(--atelier-text-muted)]">4</span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="rounded-lg border border-emerald-300/70 bg-emerald-100 px-2 py-1.5 text-xs text-emerald-700">
                        Sync kickoff notes
                      </div>
                      <div className="rounded-lg border px-2 py-1.5 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface-muted)] [color:var(--atelier-text)]">Ship patch release</div>
                    </div>
                  </section>
                </div>

                <div className="runtime-empty-float-e absolute -bottom-1 right-1 rounded-full border px-2.5 py-0.5 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text-muted)]">
                  drag tasks across columns
                </div>
              </div>
            }
          />)
}
export function ArtifactHeader(){return (      <header>
        <div className="flex items-center gap-2.5">
          <h1 className="text-4xl font-bold tracking-tight text-[color:var(--atelier-text)]">Artifacts</h1>
          <details className="relative">
            <summary
              className="inline-flex h-5 w-5 cursor-pointer list-none items-center justify-center rounded-full border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface-muted)] text-[10px] font-bold leading-none text-[color:var(--atelier-text-muted)] shadow-sm transition-colors hover:border-[color:var(--atelier-border-strong)] hover:bg-[color:var(--atelier-hover-soft)] hover:text-[color:var(--atelier-text)] [&::-webkit-details-marker]:hidden"
              aria-label="About Artifacts"
              title="About Artifacts"
            >
              i
            </summary>
            <p className="absolute left-0 top-7 z-20 w-72 rounded-xl border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface)] px-3 py-2 text-sm font-medium text-[color:var(--atelier-text-muted)] shadow-lg">
              Dashboards, live previews, docs, media assets, and other deliverables your agents publish.
            </p>
          </details>
        </div>
      </header>)}
export function EmptyArtifacts({startArtifactsDemo}:{startArtifactsDemo:()=>void}){
 const launchBusy=false,launchError=""
 return (          <div className="flex min-h-[42vh] items-center justify-center py-2">
            <section
              role="button"
              tabIndex={launchBusy ? -1 : 0}
              aria-disabled={launchBusy}
              aria-label="Try artifacts demo"
              onClick={() => void startArtifactsDemo()}
              onKeyDown={(event) => {
                if (launchBusy) return;
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  void startArtifactsDemo();
                }
              }}
              className={
                "group w-full max-w-3xl overflow-hidden rounded-[1.4rem_0.95rem_1.25rem_1.05rem] border border-[color:var(--atelier-border)] bg-[color:color-mix(in_srgb,var(--atelier-primary)_6%,var(--atelier-surface))] shadow-[0_8px_22px_var(--atelier-shadow-soft),0_18px_40px_color-mix(in_srgb,var(--atelier-primary)_14%,transparent)] outline-none transition-all duration-150 " +
                (launchBusy
                  ? "cursor-wait opacity-80"
                  : "cursor-pointer hover:-translate-y-[1px] hover:border-[color:color-mix(in_srgb,var(--atelier-primary)_40%,var(--atelier-border))] hover:shadow-[0_10px_26px_var(--atelier-shadow-soft),0_22px_48px_color-mix(in_srgb,var(--atelier-primary)_18%,transparent)] focus-visible:ring-2 focus-visible:ring-[color:color-mix(in_srgb,var(--atelier-primary)_45%,transparent)]")
              }
            >

              <div className="artifacts-enter-1 relative min-h-[18rem] border-b border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface-muted)] px-6 pb-8 pt-6">
                <div
                  className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full blur-3xl"
                  style={{ background: "color-mix(in srgb, var(--atelier-primary) 28%, transparent)" }}
                />
                <div
                  className="pointer-events-none absolute -bottom-20 right-0 h-48 w-48 rounded-full blur-3xl"
                  style={{ background: "color-mix(in srgb, var(--atelier-primary-strong) 22%, transparent)" }}
                />
                <div
                  className="pointer-events-none absolute left-1/2 top-8 h-24 w-24 -translate-x-1/2 rounded-full blur-2xl"
                  style={{ background: "color-mix(in srgb, var(--atelier-success) 18%, transparent)" }}
                />
                <div className="relative mx-auto h-[15.5rem] max-w-[34rem]">
                  <div className="mb-3 h-1.5 w-20 rounded-full bg-[color:color-mix(in_srgb,var(--atelier-text-soft)_35%,var(--atelier-border))]" />

                  <div className="grid grid-cols-3 gap-2.5">
                    <article className="artifacts-float-a rounded-2xl border border-[color:color-mix(in_srgb,var(--atelier-border-strong)_70%,var(--atelier-primary)_30%)] bg-[color:var(--atelier-surface)] p-2.5 text-[color:var(--atelier-text)] shadow-[0_6px_22px_var(--atelier-shadow-soft)]">
                      <div className="mb-2 flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-[color:var(--atelier-text-muted)]">Infographic</span>
                        <span className="rounded-full border border-[color:color-mix(in_srgb,var(--atelier-primary)_42%,var(--atelier-border))] bg-[color:color-mix(in_srgb,var(--atelier-primary)_14%,var(--atelier-surface-muted))] px-2 py-0.5 text-xs font-semibold text-[color:var(--atelier-primary-strong)]">
                          Design
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1">
                        <div className="col-span-2 h-8 rounded-lg bg-[color:color-mix(in_srgb,var(--atelier-primary)_32%,var(--atelier-surface-muted))]" />
                        <div className="col-span-3 h-3 rounded-md bg-[color:color-mix(in_srgb,var(--atelier-primary-soft)_55%,var(--atelier-surface-muted))]" />
                        <div className="col-span-3 h-3 rounded-md bg-[color:color-mix(in_srgb,var(--atelier-success)_38%,var(--atelier-surface-muted))]" />
                        <div className="col-span-2 h-8 rounded-lg bg-[color:color-mix(in_srgb,var(--atelier-primary-strong)_28%,var(--atelier-surface-muted))]" />
                      </div>
                    </article>

                    <article className="artifacts-float-b rounded-2xl border border-[color:color-mix(in_srgb,var(--atelier-border-strong)_70%,var(--atelier-primary)_30%)] bg-[color:var(--atelier-surface)] p-2.5 text-[color:var(--atelier-text)] shadow-[0_6px_22px_var(--atelier-shadow-soft)]">
                      <div className="mb-2 flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-[color:var(--atelier-text-muted)]">Website</span>
                        <span className="rounded-full border border-[color:color-mix(in_srgb,var(--atelier-success)_45%,var(--atelier-border))] bg-[color:color-mix(in_srgb,var(--atelier-success)_14%,var(--atelier-surface-muted))] px-2 py-0.5 text-xs font-semibold text-[color:var(--atelier-success)]">
                          Live
                        </span>
                      </div>
                      <div className="rounded-lg border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface-muted)] p-1.5">
                        <div className="mb-1 flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-[color:color-mix(in_srgb,var(--atelier-danger)_75%,var(--atelier-surface))]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-[color:color-mix(in_srgb,var(--atelier-warning)_80%,var(--atelier-surface))]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-[color:color-mix(in_srgb,var(--atelier-success)_80%,var(--atelier-surface))]" />
                        </div>
                        <div className="h-8 rounded-md bg-gradient-to-r from-[color-mix(in_srgb,var(--atelier-primary)_48%,var(--atelier-surface-muted))] to-[color-mix(in_srgb,var(--atelier-primary-soft)_52%,var(--atelier-surface-muted))]" />
                      </div>
                    </article>

                    <article className="artifacts-float-c rounded-2xl border border-[color:color-mix(in_srgb,var(--atelier-border-strong)_70%,var(--atelier-primary)_30%)] bg-[color:var(--atelier-surface)] p-2.5 text-[color:var(--atelier-text)] shadow-[0_6px_22px_var(--atelier-shadow-soft)]">
                      <div className="mb-2 flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-[color:var(--atelier-text-muted)]">PDF</span>
                        <span className="rounded-full border border-[color:color-mix(in_srgb,var(--atelier-danger)_40%,var(--atelier-border))] bg-[color:color-mix(in_srgb,var(--atelier-danger)_12%,var(--atelier-surface-muted))] px-2 py-0.5 text-xs font-semibold text-[color:var(--atelier-danger)]">
                          Export
                        </span>
                      </div>
                      <div className="rounded-lg border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface-muted)] px-2 py-1.5">
                        <div className="mb-1.5 h-2 w-10 rounded bg-[color:color-mix(in_srgb,var(--atelier-danger)_42%,var(--atelier-surface))]" />
                        <div className="space-y-1">
                          <div className="h-1.5 rounded bg-[color:color-mix(in_srgb,var(--atelier-text-soft)_45%,var(--atelier-surface))]" />
                          <div className="h-1.5 w-[82%] rounded bg-[color:color-mix(in_srgb,var(--atelier-text-soft)_38%,var(--atelier-surface))]" />
                          <div className="h-1.5 w-[68%] rounded bg-[color:color-mix(in_srgb,var(--atelier-text-soft)_32%,var(--atelier-surface))]" />
                        </div>
                      </div>
                    </article>

                    <article className="artifacts-float-d rounded-2xl border border-[color:color-mix(in_srgb,var(--atelier-border-strong)_70%,var(--atelier-primary)_30%)] bg-[color:var(--atelier-surface)] p-2.5 text-[color:var(--atelier-text)] shadow-[0_6px_22px_var(--atelier-shadow-soft)]">
                      <div className="mb-2 flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-[color:var(--atelier-text-muted)]">Deck</span>
                        <span className="rounded-full border border-[color:color-mix(in_srgb,var(--atelier-warning)_45%,var(--atelier-border))] bg-[color:color-mix(in_srgb,var(--atelier-warning)_14%,var(--atelier-surface-muted))] px-2 py-0.5 text-xs font-semibold text-[color:var(--atelier-warning)]">
                          Slides
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        <div className="h-4 rounded-md border border-[color:var(--atelier-border)] bg-[color:color-mix(in_srgb,var(--atelier-text)_6%,var(--atelier-surface-muted))]" />
                        <div className="h-4 rounded-md border border-[color:var(--atelier-border)] bg-[color:color-mix(in_srgb,var(--atelier-text)_6%,var(--atelier-surface-muted))]" />
                      </div>
                    </article>

                    <article className="artifacts-float-e rounded-2xl border border-[color:color-mix(in_srgb,var(--atelier-border-strong)_70%,var(--atelier-primary)_30%)] bg-[color:var(--atelier-surface)] p-2.5 text-[color:var(--atelier-text)] shadow-[0_6px_22px_var(--atelier-shadow-soft)]">
                      <div className="mb-2 flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-[color:var(--atelier-text-muted)]">Doc</span>
                        <span className="rounded-full border border-[color:color-mix(in_srgb,var(--atelier-success)_42%,var(--atelier-border))] bg-[color:color-mix(in_srgb,var(--atelier-success)_12%,var(--atelier-surface-muted))] px-2 py-0.5 text-xs font-semibold text-[color:var(--atelier-success)]">
                          Brief
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="h-1.5 w-[76%] rounded bg-[color:color-mix(in_srgb,var(--atelier-text-soft)_48%,var(--atelier-surface-muted))]" />
                        <div className="h-1.5 rounded bg-[color:color-mix(in_srgb,var(--atelier-text-soft)_40%,var(--atelier-surface-muted))]" />
                        <div className="h-1.5 w-[70%] rounded bg-[color:color-mix(in_srgb,var(--atelier-text-soft)_34%,var(--atelier-surface-muted))]" />
                      </div>
                    </article>

                    <article className="artifacts-float-b rounded-2xl border border-[color:color-mix(in_srgb,var(--atelier-border-strong)_70%,var(--atelier-primary)_30%)] bg-[color:var(--atelier-surface)] p-2.5 text-[color:var(--atelier-text)] shadow-[0_6px_22px_var(--atelier-shadow-soft)]">
                      <div className="mb-2 flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-[color:var(--atelier-text-muted)]">Report</span>
                        <span className="rounded-full border border-[color:color-mix(in_srgb,var(--atelier-primary)_45%,var(--atelier-border))] bg-[color:color-mix(in_srgb,var(--atelier-primary)_14%,var(--atelier-surface-muted))] px-2 py-0.5 text-xs font-semibold text-[color:var(--atelier-primary-strong)]">
                          KPIs
                        </span>
                      </div>
                      <div className="flex items-end gap-1 pt-0.5">
                        <div className="h-4 w-2.5 rounded-t-md bg-[color:color-mix(in_srgb,var(--atelier-primary)_52%,var(--atelier-surface-muted))]" />
                        <div className="h-6 w-2.5 rounded-t-md bg-[color:color-mix(in_srgb,var(--atelier-primary-soft)_48%,var(--atelier-surface-muted))]" />
                        <div className="h-8 w-2.5 rounded-t-md bg-[color:color-mix(in_srgb,var(--atelier-success)_45%,var(--atelier-surface-muted))]" />
                        <div className="h-5 w-2.5 rounded-t-md bg-[color:color-mix(in_srgb,var(--atelier-primary-strong)_42%,var(--atelier-surface-muted))]" />
                      </div>
                    </article>
                  </div>
                </div>
              </div>
              <div className="border-t border-[color:var(--atelier-border)] px-6 pb-6 pt-5">
                <h1 className="artifacts-enter-2 font-serif text-xl font-bold tracking-tight text-[color:var(--atelier-text)] sm:text-2xl">
                  Create your first artifact
                </h1>
                <p className="artifacts-enter-3 mt-2 text-sm leading-relaxed text-[color:var(--atelier-text-muted)]">
                  Turn one-off chat answers into polished outputs your team can reopen and share. We will open a fresh chat with a guided prompt.
                </p>

                <div className="artifacts-enter-4 mt-5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[color:color-mix(in_srgb,var(--atelier-primary)_45%,var(--atelier-border))] bg-[color:var(--atelier-segment-active-bg)] px-4 py-2 text-sm font-semibold text-[color:var(--atelier-segment-active-text)] shadow-sm transition-all duration-150 group-hover:-translate-y-px group-hover:shadow-md">
                    {launchBusy ? "Opening…" : "Try it now"}
                  </span>
                </div>
                {launchError ? (
                  <div className="mt-3 rounded-xl border border-[color:color-mix(in_srgb,var(--atelier-danger)_40%,transparent)] bg-[color:color-mix(in_srgb,var(--atelier-danger)_10%,var(--atelier-surface))] px-3 py-2 text-xs font-medium text-[color:var(--atelier-danger)]">
                    {launchError}
                  </div>
                ) : null}
              </div>
            </section>
          </div>)
}
export function FactoryHeading({onCreate}:{onCreate:()=>void}){
 const titleClassName = "text-4xl font-bold tracking-tight [color:var(--atelier-text)]"
 return (      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h1 className={titleClassName}>Factory overview</h1>
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--atelier-text-muted)]">Beta</span>
        </div>
        <button className="sf-primary" type="button" onClick={onCreate}>＋ New factory</button>
      </header>)
}
export function EmptyWorkflow({openCreateModal}:{openCreateModal:()=>void}){
 return (          <section
            role="button"
            tabIndex={0}
            aria-label="Create a workflow"
            onClick={openCreateModal}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openCreateModal();
              }
            }}
            className="w-full max-w-3xl cursor-pointer overflow-hidden rounded-[1.4rem_0.95rem_1.25rem_1.05rem] border [border-color:var(--atelier-border)] [background:linear-gradient(180deg,var(--atelier-surface)_0%,var(--atelier-surface-muted)_100%)] [box-shadow:0_8px_22px_rgba(15,23,42,0.1),0_18px_40px_color-mix(in_srgb,var(--atelier-primary)_16%,transparent)] outline-none transition-all hover:-translate-y-[1px] hover:[border-color:color-mix(in_srgb,var(--atelier-primary)_45%,transparent)] focus-visible:ring-2 focus-visible:[--tw-ring-color:color-mix(in_srgb,var(--atelier-primary)_28%,transparent)]"
          >

            <div className="workflows-enter-1 relative min-h-[18rem] border-b px-6 pb-8 pt-6 [border-color:var(--atelier-border)] [background:var(--atelier-surface-muted)]">
              <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full blur-3xl [background:color-mix(in_srgb,var(--atelier-primary)_24%,transparent)]" />
              <div className="pointer-events-none absolute -bottom-20 right-0 h-48 w-48 rounded-full blur-3xl [background:color-mix(in_srgb,var(--atelier-primary-strong)_20%,transparent)]" />
              <div className="relative mx-auto h-[15.5rem] max-w-[34rem]">
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2">
                  <div className="workflows-float-flow grid grid-cols-[minmax(0,1fr)_3.25rem_minmax(0,1fr)_3.25rem_minmax(0,1fr)] items-center gap-2">
                    <div className="rounded-xl border px-2 py-2 text-center text-xs font-semibold [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text)]">
                      Trigger
                    </div>
                    <div className="h-1 rounded-full [background:color-mix(in_srgb,var(--atelier-primary)_70%,transparent)]" />
                    <div className="rounded-xl border px-2 py-2 text-center text-xs font-semibold [border-color:color-mix(in_srgb,var(--atelier-primary)_36%,transparent)] [background:color-mix(in_srgb,var(--atelier-primary)_14%,transparent)] [color:var(--atelier-primary-strong)]">
                      Research
                    </div>
                    <div className="h-1 rounded-full [background:color-mix(in_srgb,var(--atelier-success)_70%,transparent)]" />
                    <div className="rounded-xl border px-2 py-2 text-center text-xs font-semibold [border-color:color-mix(in_srgb,var(--atelier-success)_36%,transparent)] [background:color-mix(in_srgb,var(--atelier-success)_14%,transparent)] [color:var(--atelier-success)]">
                      Publish
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="px-6 pb-6 pt-5">
              <div className="workflows-enter-2 text-lg font-semibold [color:var(--atelier-text)]">Create your first workflow</div>
              <p className="workflows-enter-3 mt-1 text-sm [color:var(--atelier-text-muted)]">
                Start with a clean workflow canvas and define your first automation path.
              </p>
              <div className="workflows-enter-4 mt-4">
                <span className="workflow-pill-primary px-4 py-2 text-sm font-semibold">
                  Create A Workflow
                </span>
              </div>
            </div>
          </section>)
}
export function EmptyCalendar({onCreate}:{onCreate:()=>void}){
 return (            <RuntimeEmptyState
              title="Map your first task on calendar"
              description="Create a task with a due date to start planning your week."
              ctaLabel="Create my first task"
              actionAriaLabel="Create first task from calendar"
              onAction={onCreate}
              graphic={
                <div className="relative mx-auto h-[15.5rem] max-w-[34rem]">
                  <div className="mb-3 inline-flex rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text-muted)]">
                    Calendar planner
                  </div>
                  <section className="runtime-empty-float-a absolute left-0 top-8 w-[62%] rounded-2xl border p-2.5 [border-color:var(--atelier-border)] [background:var(--atelier-surface)]">
                    <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold [color:var(--atelier-text-muted)]">
                      <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
                    </div>
                    <div className="mt-2 grid grid-cols-7 gap-1">
                      <span className="h-5 rounded bg-slate-100 text-center text-xs leading-5 text-slate-600">3</span>
                      <span className="h-5 rounded bg-slate-100 text-center text-xs leading-5 text-slate-600">4</span>
                      <span className="h-5 rounded border border-indigo-300 bg-indigo-100 text-center text-xs font-semibold leading-5 text-indigo-700">5</span>
                      <span className="h-5 rounded bg-slate-100 text-center text-xs leading-5 text-slate-600">6</span>
                      <span className="h-5 rounded bg-slate-100 text-center text-xs leading-5 text-slate-600">7</span>
                      <span className="h-5 rounded bg-slate-100 text-center text-xs leading-5 text-slate-600">8</span>
                      <span className="h-5 rounded bg-slate-100 text-center text-xs leading-5 text-slate-600">9</span>
                      <span className="h-5 rounded bg-slate-100 text-center text-xs leading-5 text-slate-600">10</span>
                      <span className="h-5 rounded bg-slate-100 text-center text-xs leading-5 text-slate-600">11</span>
                      <span className="h-5 rounded bg-slate-100 text-center text-xs leading-5 text-slate-600">12</span>
                      <span className="h-5 rounded bg-slate-100 text-center text-xs leading-5 text-slate-600">13</span>
                      <span className="h-5 rounded bg-slate-100 text-center text-xs leading-5 text-slate-600">14</span>
                      <span className="h-5 rounded bg-slate-100 text-center text-xs leading-5 text-slate-600">15</span>
                      <span className="h-5 rounded bg-slate-100 text-center text-xs leading-5 text-slate-600">16</span>
                    </div>
                  </section>
                  <section className="runtime-empty-float-b absolute right-0 top-10 w-[34%] rounded-2xl border p-2.5 [border-color:var(--atelier-border)] [background:var(--atelier-surface)]">
                    <div className="text-xs font-semibold uppercase tracking-[0.12em] [color:var(--atelier-text-muted)]">Upcoming</div>
                    <div className="mt-2 space-y-1.5 text-xs">
                      <div className="rounded-md border border-amber-300/70 bg-amber-100 px-2 py-1 text-amber-700">Tue 09:00 - QA handoff</div>
                      <div className="rounded-md border border-indigo-300/70 bg-indigo-100 px-2 py-1 text-indigo-700">Wed 14:00 - Design review</div>
                      <div className="rounded-md border border-emerald-300/70 bg-emerald-100 px-2 py-1 text-emerald-700">Fri 11:00 - Launch sync</div>
                    </div>
                  </section>
                  <div className="runtime-empty-float-c absolute right-0 top-3 w-24 rounded-full border px-3 py-1 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text-muted)]">
                    month view
                  </div>
                  <div className="runtime-empty-float-d absolute right-5 top-36 w-20 rounded-full border px-3 py-1 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text-muted)]">
                    week
                  </div>
                  <div className="runtime-empty-float-e absolute left-2 top-[12.2rem] w-20 rounded-full border px-3 py-1 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text-muted)]">
                    day
                  </div>
                </div>
              }
            />)
}
export function EmptyChat({onStart}:{onStart:()=>void}){
 return (      <RuntimeEmptyState
        title="Start your first conversation"
        description="Ask your main agent for a quick tour, or choose an agent for your next brief."
        ctaLabel="Meet your agent"
        onAction={onStart}
        graphic={
          <>
            <div className="mx-auto flex w-full max-w-sm flex-col gap-2 overflow-hidden px-1 sm:hidden">
              <div className="runtime-empty-float-a max-w-[88%] self-end rounded-2xl rounded-tr-sm border px-3 py-1.5 text-xs font-medium break-words [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text)]">
                Give me a quick tour of what you can do
              </div>
              <div className="runtime-empty-float-c max-w-[88%] self-start rounded-2xl rounded-tl-sm border px-3 py-1.5 text-xs font-medium break-words [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text)]">
                Your main agent can run the board, chat with the team, and ship work with you.
              </div>
              <div className="runtime-empty-float-b max-w-[88%] self-end rounded-2xl rounded-tr-sm border px-3 py-1.5 text-xs font-medium break-words [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text)]">
                @main - let's align blockers
              </div>
            </div>
            <div className="relative mx-auto hidden h-[15.5rem] w-full max-w-[34rem] overflow-hidden sm:block">
              <div className="absolute left-0 top-0 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text-muted)]">
                1:1 chat
              </div>
              <div className="absolute right-0 top-0 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text-muted)]">
                Team brief
              </div>
              <div className="absolute left-1/2 top-8 h-[7.4rem] w-px -translate-x-1/2 bg-slate-300/80" />
              <div className="runtime-empty-float-a absolute left-0 top-10 w-[43%] min-w-0 rounded-2xl border px-3 py-1.5 text-xs font-medium break-words [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text)]">
                Give me a quick tour of what you can do
              </div>
              <div className="runtime-empty-float-c absolute left-4 top-[5.9rem] w-[25%] min-w-0 rounded-full border px-3 py-1 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text-muted)]">
                @main
              </div>
              <div className="runtime-empty-float-b absolute right-0 top-10 w-[49%] min-w-0 rounded-2xl border px-3 py-1.5 text-xs font-medium break-words [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text)]">
                @main - let's align blockers
              </div>
              <div className="runtime-empty-float-d absolute right-4 top-[6.2rem] w-[42%] rounded-2xl border px-3 py-1.5 text-xs font-medium [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text)]">
                Decide owners and next steps
              </div>
              <div className="runtime-empty-float-e absolute right-2 top-[10.7rem] w-32 rounded-full border px-3 py-1 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text-muted)]">
                Project plan
              </div>
            </div>
          </>
        }
      />)
}
