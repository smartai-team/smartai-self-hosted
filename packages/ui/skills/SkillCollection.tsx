import { StarterSkills } from "./StarterSkills";
import { useState, type ReactNode } from "react";
import { MC_CTA_PRIMARY_PILL } from "../lib/mcCtaClasses";
const SKILLS_PILL_PRIMARY_CLASS = MC_CTA_PRIMARY_PILL;
const SKILLS_SEARCH_FIELD_CLASS =
  "w-full rounded-full border-0 bg-[color:var(--atelier-field-bg)] px-4 py-2.5 text-sm font-medium [color:var(--atelier-text)] outline-none placeholder:[color:var(--atelier-placeholder)] focus:shadow-[var(--atelier-field-ring)]";

export function InstalledSkillCard({displayName, scopeLabel, onCardClick}: {
  displayName: string; scopeLabel: string; onCardClick: () => void;
}) {
  const borderClass = "border-emerald-200/90 bg-emerald-50 dark:border-emerald-400/20 dark:bg-emerald-500/5";
  const pillClass = "border-emerald-300/80 bg-emerald-100 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-100";

  const interactive = true;
  function handleCardClick() {
    onCardClick?.();
  }

  return (
    <div
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={interactive ? handleCardClick : undefined}
      onKeyDown={
        interactive
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                handleCardClick();
              }
            }
          : undefined
      }
      className={`rounded-xl border p-3 text-left transition-colors ${borderClass}${interactive ? " cursor-pointer hover:brightness-[0.98] dark:hover:bg-white/[0.07]" : ""}`}
    >
      <div className="min-w-0">
        <div className="text-sm font-semibold text-slate-900 dark:text-white/90">{displayName}</div>
        {interactive ? (
          <div className="mt-1 text-xs text-slate-500 dark:text-white/45">Edit skill</div>
        ) : null}
        <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${pillClass}`}>{scopeLabel}</span>
        </div>
      </div>
    </div>
  );
}

export function SkillCollection<T extends {name:string; skill:string}>({installedCards, renderInstalledCard, onCreateSkill}: {
  installedCards: T[]; renderInstalledCard: (row:T) => ReactNode; onCreateSkill: () => void;
}) {
  const [installedSearch, setInstalledSearch] = useState("");
  const query = installedSearch.trim().toLowerCase();
  const filteredCards = installedCards.filter(row => (row.name + " " + row.skill).toLowerCase().includes(query));
  const filtersActive = !!query;
  const hasAnySkills = !!installedCards.length;
  const clearInstalledFilters = () => setInstalledSearch("");
  const openCreateSkillModal = onCreateSkill;
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-start justify-end gap-3">
          <button
            type="button"
            onClick={openCreateSkillModal}
            aria-label="New Skill"
            title="New Skill"
            className={SKILLS_PILL_PRIMARY_CLASS}
          >
            + New Skill
          </button>
      </header>
      <StarterSkills search={installedSearch} />
      {hasAnySkills ? (
        <div className="space-y-3">
          <label className="block max-w-2xl">
            <span className="sr-only">Search skills</span>
            <input
              type="search"
              value={installedSearch}
              onChange={(event) => setInstalledSearch(event.target.value)}
              placeholder="Search by name or directory…"
              className={SKILLS_SEARCH_FIELD_CLASS}
              autoComplete="off"
            />
          </label>
          {filtersActive ? (
            <p className="text-sm font-medium [color:var(--atelier-text-muted)]">
              Showing <span className="[color:var(--atelier-text)]">{filteredCards.length}</span> of {installedCards.length}{" "}
              custom skills
              {" · "}
              <button
                type="button"
                onClick={clearInstalledFilters}
                className="font-semibold [color:var(--atelier-primary-strong)] hover:underline"
              >
                Clear filters
              </button>
            </p>
          ) : null}
          {filteredCards.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filteredCards.map((item) => renderInstalledCard(item))}
            </div>
          ) : (
            <p className="text-sm [color:var(--atelier-text-muted)]">No custom skills match. Try a different search or clear filters.</p>
          )}
        </div>
      ) : null}

      {!hasAnySkills ? (
        <div className="flex min-h-[46vh] items-center justify-center py-2">
          <section className="w-full max-w-3xl overflow-hidden rounded-[1.4rem_0.95rem_1.25rem_1.05rem] border shadow-[0_8px_22px_rgba(15,23,42,0.1),0_18px_40px_rgba(79,70,229,0.16)] [border-color:var(--atelier-border)] [background:linear-gradient(180deg,var(--atelier-surface)_0%,var(--atelier-surface-muted)_100%)]">

            <div className="skills-installed-enter-1 relative min-h-[18rem] overflow-hidden border-b px-6 pb-8 pt-6 [border-color:var(--atelier-border)] [background:var(--atelier-surface-muted)]">
              <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-indigo-500/25 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-20 right-0 h-48 w-48 rounded-full bg-violet-500/25 blur-3xl" />
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(99,102,241,0.18),transparent_52%),radial-gradient(circle_at_78%_70%,rgba(168,85,247,0.16),transparent_48%)]" />
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(transparent_95%,rgba(148,163,184,0.22)_95%),linear-gradient(90deg,transparent_95%,rgba(148,163,184,0.22)_95%)] bg-[size:32px_32px]" />
              <div className="relative mx-auto h-[15.5rem] max-w-[34rem]">
                <div className="skills-installed-card-a absolute left-1 top-4 w-[43%] rounded-2xl border p-3 shadow-[0_10px_24px_rgba(15,23,42,0.18)] [border-color:var(--atelier-border)] [background:var(--atelier-surface)]">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="rounded-full border border-emerald-300/70 bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">Code</span>
                    <span className="text-xs [color:var(--atelier-text-muted)]">ready</span>
                  </div>
                  <div className="font-mono text-xs font-semibold [color:var(--atelier-text)]">/review-code</div>
                  <div className="mt-1 text-xs [color:var(--atelier-text-muted)]">PR summary, risks, test gaps</div>
                </div>
                <div className="skills-installed-card-b absolute left-[28%] top-14 w-[44%] rounded-2xl border p-3 shadow-[0_10px_24px_rgba(15,23,42,0.18)] [border-color:var(--atelier-border)] [background:var(--atelier-surface)]">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="rounded-full border border-violet-300/70 bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700">Comms</span>
                    <span className="text-xs [color:var(--atelier-text-muted)]">draft</span>
                  </div>
                  <div className="font-mono text-xs font-semibold [color:var(--atelier-text)]">/write-email</div>
                  <div className="mt-1 text-xs [color:var(--atelier-text-muted)]">Personalized outreach in seconds</div>
                </div>
                <div className="skills-installed-card-c absolute right-1 top-2 w-[39%] rounded-2xl border p-3 shadow-[0_10px_24px_rgba(15,23,42,0.18)] [border-color:var(--atelier-border)] [background:var(--atelier-surface)]">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="rounded-full border border-cyan-300/70 bg-cyan-100 px-2 py-0.5 text-xs font-semibold text-cyan-700">Ops</span>
                    <span className="text-xs [color:var(--atelier-text-muted)]">ready</span>
                  </div>
                  <div className="font-mono text-xs font-semibold [color:var(--atelier-text)]">/send-report</div>
                  <div className="mt-1 text-xs [color:var(--atelier-text-muted)]">Weekly digest to stakeholders</div>
                </div>
                <div className="skills-installed-float-a absolute left-[4%] bottom-5 rounded-full border px-3 py-1 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text-muted)]">
                  /plan-sprint
                </div>
                <div className="skills-installed-float-b absolute left-[38%] bottom-3 rounded-full border px-3 py-1 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text-muted)]">
                  /analyze-metrics
                </div>
                <div className="skills-installed-float-c absolute right-[6%] bottom-6 rounded-full border px-3 py-1 text-xs [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text-muted)]">
                  /triage-inbox
                </div>
              </div>
            </div>
            <div className="px-6 pb-6 pt-5">
              <h2 className="skills-installed-enter-2 text-lg font-semibold [color:var(--atelier-text)]">
                Link a custom skill
              </h2>
              <p className="skills-installed-enter-3 mt-1 text-sm [color:var(--atelier-text-muted)]">
                Link a SKILL.md in your workspace to run its instructions on demand or on a schedule.
              </p>
              <div className="skills-installed-enter-4 mt-4 flex flex-wrap items-center gap-2">
                  <button type="button" onClick={onCreateSkill} className={SKILLS_PILL_PRIMARY_CLASS}>
                    Create Skill
                  </button>
              </div>
            </div>
          </section>
        </div>
      ) : null}

    </section>
  );
}
