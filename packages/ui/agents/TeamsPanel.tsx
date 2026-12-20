import { TeamCardStructure } from "./TeamCardStructure";
import { TeamNameHeading } from "./TeamNameHeading";
import { MC_CTA_PRIMARY_PILL } from "../lib/mcCtaClasses";
import { teamOrg, type Team, type AgentItem } from "./adapter";

export function TeamsPanel({teams, agents, openEdit, openCreate, renameTeam}: {
  teams: Team[]; agents: AgentItem[]; openEdit: (team: Team) => void;
  openCreate: () => void; renameTeam: (team: Team, name: string) => Promise<void>;
}) {
  return (
        <div className="space-y-3">
          {teams.map((t) => (
            <div
              key={t.id}
              className="dashboard-widget-card overflow-hidden rounded-[1.4rem_0.95rem_1.25rem_1.05rem] border p-4 md:p-5 [border-color:var(--atelier-border)] [background:linear-gradient(180deg,var(--atelier-surface)_0%,var(--atelier-surface-muted)_100%)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <TeamNameHeading name={t.name} key={t.revision} onSave={(name) => renameTeam(t, name)} />
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(t)}
                    className="inline-flex items-center gap-2 rounded-full border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface)] px-4 py-2 text-sm font-semibold text-[color:var(--atelier-text-muted)] shadow-sm transition-colors hover:bg-[color:var(--atelier-hover-soft)] hover:text-[color:var(--atelier-text)]"
                  >
                    Edit team
                  </button>
                </div>
              </div>
              {t.body ? <p className="mt-3 whitespace-pre-wrap break-words text-sm text-[color:var(--atelier-text-muted)]">{t.body}</p> : null}
              <TeamCardStructure members={t.memberIds} lead={t.lead} agents={agents} org={teamOrg(t)} error={null} />
            </div>
          ))}
          {teams.length === 0 ? (
            <article
              role="button"
              tabIndex={0}
              onClick={openCreate}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  openCreate();
                }
              }}
              className="w-full cursor-pointer overflow-hidden rounded-[1.4rem_0.95rem_1.25rem_1.05rem] border [border-color:var(--atelier-border)] [background:linear-gradient(180deg,var(--atelier-surface)_0%,var(--atelier-surface-muted)_100%)] shadow-[0_8px_22px_rgba(15,23,42,0.1),0_18px_40px_rgba(79,70,229,0.16)] outline-none transition-all duration-150 hover:-translate-y-[1px] hover:border-indigo-400/45 focus-visible:ring-2 focus-visible:ring-indigo-300/50"
              aria-label="Create your first team"
            >

              <div className="teams-empty-enter-1 relative min-h-[18rem] border-b px-6 pb-8 pt-6 [border-color:var(--atelier-border)] [background:var(--atelier-surface-muted)]">
                <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-indigo-500/25 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-20 right-0 h-48 w-48 rounded-full bg-violet-500/25 blur-3xl" />
                <div className="relative mx-auto h-[15.5rem] max-w-[34rem]">
                  <div className="mb-3 h-1.5 w-20 rounded-full bg-slate-300/80" />
                  <div className="teams-float-a absolute left-0 top-6 w-[47%] rounded-2xl border px-3 py-2 [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text)]">
                    <div className="text-xs font-semibold uppercase tracking-[0.12em] [color:var(--atelier-text-muted)]">Launch Team</div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-cyan-300/70 bg-cyan-100 px-0 text-xs font-semibold text-cyan-700">PM</span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-indigo-300/70 bg-indigo-100 px-0 text-xs font-semibold text-indigo-700">FE</span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-violet-300/70 bg-violet-100 px-0 text-xs font-semibold text-violet-700">BE</span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-emerald-300/70 bg-emerald-100 px-0 text-xs font-semibold text-emerald-700">QA</span>
                    </div>
                  </div>
                  <div className="teams-float-b absolute right-0 top-11 w-[44%] rounded-2xl border px-3 py-2 [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text)]">
                    <div className="text-xs font-semibold uppercase tracking-[0.12em] [color:var(--atelier-text-muted)]">Customer Ops</div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-amber-300/70 bg-amber-100 px-0 text-xs font-semibold text-amber-700">CS</span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-fuchsia-300/70 bg-fuchsia-100 px-0 text-xs font-semibold text-fuchsia-700">AE</span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-sky-300/70 bg-sky-100 px-0 text-xs font-semibold text-sky-700">AM</span>
                    </div>
                  </div>
                  <div className="teams-float-d absolute left-12 top-[8.8rem] w-[49%] rounded-2xl border px-3 py-2 [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text)]">
                    <div className="text-xs font-semibold uppercase tracking-[0.12em] [color:var(--atelier-text-muted)]">Automation Squad</div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-emerald-300/70 bg-emerald-100 px-0 text-xs font-semibold text-emerald-700">AI</span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-indigo-300/70 bg-indigo-100 px-0 text-xs font-semibold text-indigo-700">OPS</span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-rose-300/70 bg-rose-100 px-0 text-xs font-semibold text-rose-700">SEC</span>
                    </div>
                  </div>
                  <div className="absolute right-2 top-3 w-32 rounded-full border px-3 py-1 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text-muted)]">
                    grouped profiles
                  </div>
                </div>
              </div>
              <div className="px-6 pb-6 pt-5">
                <h3 className="teams-empty-enter-2 text-lg font-semibold [color:var(--atelier-text)]">Create your first team</h3>
                <p className="teams-empty-enter-3 mt-1 text-sm [color:var(--atelier-text-muted)]">
                  Group agents by project, choose a lead and open a chat with any member.
                </p>
                <div className="teams-empty-enter-4 mt-4">
                  <span className={MC_CTA_PRIMARY_PILL}>
                    Create team
                  </span>
                </div>
              </div>
            </article>
          ) : null}
        </div>
  );
}
