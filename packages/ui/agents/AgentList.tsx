import { useEffect, useMemo, useRef, useState } from "react";
import { PillDropdownSelect, type PillDropdownOption } from "../components/ui";
import { OverlaySnakeRing, PingSnakeRing } from "./PingSnakeRing";
import { AgentAvatar } from "./AgentAvatar";
import { AgentMenu, AgentLinks, openAgent, type AgentItem } from "./adapter";
import {
  browseAgentRoster,
  readStoredAgentRosterLayout,
  writeStoredAgentRosterLayout,
  type AgentRosterFilter,
  type AgentRosterLayout,
  type AgentRosterSort,
} from "./agentRosterBrowse";

type AgentActivity = {
  taskTitle: string | null;
  lastActiveAt: string | null;
};

const AGENT_ROSTER_SORT_OPTIONS: PillDropdownOption[] = [
  { value: "name-asc", label: "Name A-Z" },
  { value: "recent", label: "Recently active" },
  { value: "status", label: "Status" },
];

function RosterLayoutIcon({ name }: { name: "grid" | "list" }) {
  const common = "h-4 w-4 fill-none stroke-current";
  if (name === "grid") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={common} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.2" />
        <rect x="14" y="3" width="7" height="7" rx="1.2" />
        <rect x="3" y="14" width="7" height="7" rx="1.2" />
        <rect x="14" y="14" width="7" height="7" rx="1.2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={common} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 6h13M8 12h13M8 18h13" />
      <path d="M3 6h.01M3 12h.01M3 18h.01" />
    </svg>
  );
}

function agentDisplayName(agent: AgentItem): string | null {
  const name = String(agent.name || "").trim();
  if (!name) return null;
  if (name.toLowerCase() === String(agent.handle || "").trim().toLowerCase()) return null;
  return name;
}

export function formatTaskLastSeen(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  const diff = Date.now() - ms;
  const sec = Math.floor(diff / 1000);
  const min = Math.floor(sec / 60);
  const hr = Math.floor(min / 60);
  const d = Math.floor(hr / 24);
  if (sec < 60) return "just now";
  if (min < 60) return `${min}m ago`;
  if (hr < 24) return `${hr}h ago`;
  if (d < 7) return `${d}d ago`;
  return new Date(ms).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: d >= 365 ? "numeric" : undefined,
  });
}
function AgentRow({a, layout, enterIndex, animateEnter, activity}: {
  a: AgentItem; layout: AgentRosterLayout; enterIndex: number; animateEnter: boolean; activity: AgentActivity;
}) {
  const selected = false;
  const isPinging = a.working;
  const isDisabled = Boolean(a.disabled);
  const isList = layout === "list";
  const displayName = agentDisplayName(a);
  const lastActiveAt = activity?.lastActiveAt || a.updatedAt || null;
  const lastActiveLabel = lastActiveAt ? formatTaskLastSeen(lastActiveAt) : "";
  const status = (() => {
    if (isDisabled) return { label: "On vacation", live: false, tone: "away" as const };
    if (!a.connected) return { label: "Model unavailable", live: false, tone: "off" as const };
    if (activity?.taskTitle) return { label: activity.taskTitle, live: true, tone: "live" as const };
    if (isPinging) return { label: "Working now", live: true, tone: "live" as const };
    if (lastActiveLabel) return { label: `Active ${lastActiveLabel}`, live: false, tone: "idle" as const };
    return { label: "Waiting for next task", live: false, tone: "idle" as const };
  })();
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const actionsMenuRef = useRef<HTMLDivElement | null>(null);
  const enterClass = animateEnter ? " agents-roster-enter" : "";
  const enterStyle = animateEnter ? { animationDelay: `${Math.min(enterIndex, 12) * 45}ms` } : undefined;
  const cardShellClass =
    "dashboard-widget-card block h-full cursor-pointer overflow-hidden rounded-[1.4rem_0.95rem_1.25rem_1.05rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200" +
    enterClass +
    (selected ? " ring-2 ring-indigo-300 ring-offset-1" : "") +
    (isDisabled ? " opacity-75" : "");
  const listShellClass =
    "relative flex w-full cursor-pointer items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-[color:var(--atelier-hover-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-200" +
    enterClass +
    (selected ? " bg-[color:color-mix(in_srgb,var(--atelier-primary)_10%,transparent)]" : "") +
    (isDisabled ? " opacity-75" : "");
  const cardBodyClass = "flex h-full min-h-[14.75rem] flex-col px-5 py-4";

  useEffect(() => {
    if (!actionsMenuOpen) return;
    const onMouseDown = (event: MouseEvent) => {
      if (!actionsMenuRef.current?.contains(event.target as Node)) setActionsMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActionsMenuOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [actionsMenuOpen]);

  const rowContent = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <div className="flex items-center gap-3">
            <span className="relative shrink-0">
              <AgentAvatar agentId={a.handle} size="lg" />
              <span
                className={
                  "absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[color:var(--atelier-surface)] " +
                  (status.tone === "live"
                    ? "bg-[color:var(--atelier-success)]"
                    : status.tone === "away"
                      ? "bg-amber-400"
                      : status.tone === "off"
                        ? "bg-[color:var(--atelier-text-soft)]"
                        : "bg-[color:color-mix(in_srgb,var(--atelier-success)_55%,var(--atelier-text-soft))]")
                }
                aria-hidden="true"
              >
                {status.live ? (
                  <span className="absolute inset-0 animate-ping rounded-full bg-[color:var(--atelier-success)] opacity-60" />
                ) : null}
              </span>
            </span>
            <div className="min-w-0">
              <div className="truncate text-base font-semibold text-[color:var(--atelier-text)]">
                {displayName || `@${a.handle}`}
              </div>
              {displayName ? (
                <div className="truncate text-sm text-[color:var(--atelier-text-muted)]">@{a.handle}</div>
              ) : null}
            </div>
          </div>
          <p
            className={
              "line-clamp-2 text-sm leading-snug " +
              (status.tone === "live"
                ? "text-[color:var(--atelier-text)]"
                : status.tone === "away"
                  ? "text-amber-700 dark:text-amber-200"
                  : "text-[color:var(--atelier-text-muted)]")
            }
            title={status.label}
          >
            {status.tone === "live" && activity?.taskTitle ? (
              <span className="font-medium">Assigned to </span>
            ) : null}
            {status.label}
          </p>
        </div>
        <div ref={actionsMenuRef} className="relative flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setActionsMenuOpen((open) => !open);
            }}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface)] text-[color:var(--atelier-text-muted)] shadow-sm transition-colors hover:bg-[color:var(--atelier-hover-soft)] hover:text-[color:var(--atelier-text)]"
            aria-label={`Actions for @${a.handle}`}
            aria-haspopup="menu"
            aria-expanded={actionsMenuOpen}
          >
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="6" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="12" cy="18" r="1.5" />
            </svg>
          </button>
          {actionsMenuOpen ? (
            <div
              className="absolute right-0 top-9 z-20 min-w-[10.5rem] rounded-xl border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface)] p-1 shadow-xl"
              role="menu"
              onClick={(e) => e.stopPropagation()}
            >
              <AgentMenu agent={a} close={() => setActionsMenuOpen(false)} />
            </div>
          ) : null}
        </div>
      </div>
      <div className="mt-auto min-w-0 pt-4">
        <p className="mb-2 break-words text-xs text-[color:var(--atelier-text-muted)]" title={a.model}>{a.model}</p>
        <AgentLinks agent={a} />
      </div>
    </>
  );
  if (isList) {
    return (
      <article
        role="button"
        tabIndex={0}
        onClick={() => openAgent(a.id)}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openAgent(a.id);
          }
        }}
        className={listShellClass}
        style={enterStyle}
        aria-busy={isPinging}
        title={`@${a.handle} · ${a.model}`}
      >
        {isPinging ? <OverlaySnakeRing /> : null}
        <span className="relative shrink-0">
          <AgentAvatar agentId={a.handle} size="md" />
          <span
            className={
              "absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[color:var(--atelier-surface)] " +
              (status.tone === "live"
                ? "bg-[color:var(--atelier-success)]"
                : status.tone === "away"
                  ? "bg-amber-400"
                  : status.tone === "off"
                    ? "bg-[color:var(--atelier-text-soft)]"
                    : "bg-[color:color-mix(in_srgb,var(--atelier-success)_55%,var(--atelier-text-soft))]")
            }
            aria-hidden="true"
          />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-x-2">
            <span className="min-w-0 truncate text-base font-semibold text-[color:var(--atelier-text)]">
              {displayName || `@${a.handle}`}
            </span>
            {displayName ? (
              <span className="min-w-0 truncate text-sm text-[color:var(--atelier-text-muted)]">@{a.handle}</span>
            ) : null}
            {isPinging && !activity?.taskTitle ? (
              <span className="agent-detail-working-kicker" aria-live="polite">
                Working now
              </span>
            ) : null}
          </div>
          {isPinging && !activity?.taskTitle ? null : (
            <p
              className={
                "mt-0.5 truncate text-sm " +
                (status.tone === "live"
                  ? "text-[color:var(--atelier-text)]"
                  : status.tone === "away"
                    ? "text-amber-700 dark:text-amber-200"
                    : "text-[color:var(--atelier-text-muted)]")
              }
              title={status.label}
            >
              {status.tone === "live" && activity?.taskTitle ? "Assigned to " : null}
              {status.label}
            </p>
          )}
          <p className="truncate text-xs text-[color:var(--atelier-text-muted)]">{a.model}</p>
        </div>
        <div className="hidden sm:block"><AgentLinks agent={a} compact /></div>
        <div ref={actionsMenuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setActionsMenuOpen((open) => !open);
            }}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[color:var(--atelier-text-muted)] transition-colors hover:bg-[color:var(--atelier-hover-soft)] hover:text-[color:var(--atelier-text)]"
            aria-label={`Actions for @${a.handle}`}
            aria-haspopup="menu"
            aria-expanded={actionsMenuOpen}
          >
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="6" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="12" cy="18" r="1.5" />
            </svg>
          </button>
          {actionsMenuOpen ? (
            <div
              className="absolute right-0 top-9 z-20 min-w-[10.5rem] rounded-xl border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface)] p-1 shadow-xl"
              role="menu"
              onClick={(e) => e.stopPropagation()}
            >
              <AgentMenu agent={a} close={() => setActionsMenuOpen(false)} />
            </div>
          ) : null}
        </div>
      </article>
    );
  }
  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => openAgent(a.id)}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
          if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openAgent(a.id);
        }
      }}
      className={cardShellClass}
      style={enterStyle}
      title={`@${a.handle} · ${a.model}`}
    >
      {isPinging ? (
        <PingSnakeRing variant="xl" className="block h-full" innerClassName={cardBodyClass}>
          {rowContent}
        </PingSnakeRing>
      ) : (
        <div className={cardBodyClass}>{rowContent}</div>
      )}
    </article>
  );
}

function CreateAgentPlaceholderCard({
  onCreate,
  enterIndex = 0,
  animateEnter = false,
}: {
  onCreate: () => void;
  enterIndex?: number;
  animateEnter?: boolean;
}) {
  return (
    <article
      role="button"
      tabIndex={0}
      onClick={onCreate}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
          if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onCreate();
        }
      }}
      className={
        "flex h-full min-h-[14.75rem] cursor-pointer items-center justify-center rounded-[1.4rem_0.95rem_1.25rem_1.05rem] border border-[color:var(--atelier-border)] bg-transparent shadow-none transition-colors duration-150 hover:border-[color:var(--atelier-border-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-200" +
        (animateEnter ? " agents-roster-enter" : "")
      }
      style={animateEnter ? { animationDelay: `${Math.min(enterIndex, 12) * 45}ms` } : undefined}
      aria-label="Add agent"
    >
      <span className="text-3xl font-light leading-none text-[color:var(--atelier-text-muted)]" aria-hidden="true">
        +
      </span>
    </article>
  );
}

export function AgentList({rosterAgents, requestCreateAgent}: {
  rosterAgents: AgentItem[]; requestCreateAgent: () => void;
}) {
  const activityByAgent = useMemo(() => Object.fromEntries(rosterAgents.map(a => [a.id, a.activity])), [rosterAgents]);
  const [rosterQuery, setRosterQuery] = useState("");
  const [rosterFilter, setRosterFilter] = useState<AgentRosterFilter>("all");
  const [rosterSort, setRosterSort] = useState<AgentRosterSort>("name-asc");
  const [rosterLayout, setRosterLayoutState] = useState<AgentRosterLayout>(() =>
    typeof window !== "undefined" ? readStoredAgentRosterLayout() : "grid",
  );
  const [rosterEnter, setRosterEnter] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setRosterEnter(false), 1100);
    return () => window.clearTimeout(timer);
  }, []);
  function setRosterLayout(layout: AgentRosterLayout) {
    setRosterLayoutState(layout);
    writeStoredAgentRosterLayout(layout);
  }

  const visibleAgents = useMemo(
    () =>
      browseAgentRoster(rosterAgents, {
        query: rosterQuery,
        filter: rosterFilter,
        sort: rosterSort,
        activityById: activityByAgent,
      }) as AgentItem[],
    [activityByAgent, rosterAgents, rosterFilter, rosterQuery, rosterSort],
  );
  const showCreateCard =
    rosterLayout === "grid" && !rosterQuery.trim() && rosterFilter === "all";
  const filterOptions: { id: AgentRosterFilter; label: string }[] = [
      { id: "all", label: "All" },
      { id: "private", label: "Private" },
      { id: "shared", label: "Shared" },
      { id: "inactive", label: "Inactive" },
    ];

  function renderAgentRow(agent: AgentItem, index: number) {
    return <AgentRow key={agent.id} a={agent} layout={rosterLayout} enterIndex={index}
      animateEnter={rosterEnter} activity={activityByAgent[agent.id]} />;
  }

  return (
    <section className="space-y-4">
        <div className="space-y-4">
          {rosterAgents.length > 0 ? (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <p className="text-sm text-[color:var(--atelier-text-muted)]">
                  {visibleAgents.length === rosterAgents.length
                    ? `${rosterAgents.length} agent${rosterAgents.length === 1 ? "" : "s"}`
                    : `${visibleAgents.length} of ${rosterAgents.length}`}
                </p>
                <div className="atelier-segment" role="group" aria-label="Filter agents">
                  {filterOptions.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={rosterFilter === option.id}
                      onClick={() => setRosterFilter(option.id)}
                      className={"atelier-segment-btn " + (rosterFilter === option.id ? "atelier-segment-btn--active" : "")}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="min-w-0 flex-1">
                  <span className="sr-only">Search agents</span>
                  <input
                    type="search"
                    value={rosterQuery}
                    onChange={(event) => setRosterQuery(event.target.value)}
                    placeholder="Search agents..."
                    className="w-full rounded-full border-0 px-4 py-2.5 text-sm font-medium outline-none transition [background:var(--atelier-field-bg)] [color:var(--atelier-text)] placeholder:[color:var(--atelier-placeholder)] focus:[box-shadow:var(--atelier-field-ring)]"
                  />
                </label>
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                  <div
                    className="inline-flex rounded-full bg-[color:var(--atelier-surface-muted)] p-0.5"
                    role="group"
                    aria-label="Agent layout"
                  >
                    <button
                      type="button"
                      aria-label="Grid view"
                      aria-pressed={rosterLayout === "grid"}
                      onClick={() => setRosterLayout("grid")}
                      className={
                        "inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors " +
                        (rosterLayout === "grid"
                          ? "[background:var(--atelier-segment-active-bg)] [color:var(--atelier-segment-active-text)]"
                          : "[color:var(--atelier-text-muted)] hover:[color:var(--atelier-text)]")
                      }
                    >
                      <RosterLayoutIcon name="grid" />
                    </button>
                    <button
                      type="button"
                      aria-label="List view"
                      aria-pressed={rosterLayout === "list"}
                      onClick={() => setRosterLayout("list")}
                      className={
                        "inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors " +
                        (rosterLayout === "list"
                          ? "[background:var(--atelier-segment-active-bg)] [color:var(--atelier-segment-active-text)]"
                          : "[color:var(--atelier-text-muted)] hover:[color:var(--atelier-text)]")
                      }
                    >
                      <RosterLayoutIcon name="list" />
                    </button>
                  </div>
                  <PillDropdownSelect
                    value={rosterSort}
                    options={AGENT_ROSTER_SORT_OPTIONS}
                    onChange={(value) => setRosterSort(value as AgentRosterSort)}
                    className="min-w-[11rem]"
                    size="sm"
                    aria-label="Sort agents"
                  />
                </div>
              </div>
            </>
          ) : null}
          {rosterAgents.length === 0 ? (
            <div className="sat-agent-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <CreateAgentPlaceholderCard onCreate={requestCreateAgent} animateEnter={rosterEnter} />
            </div>
          ) : visibleAgents.length === 0 ? (
            <p className="py-12 text-center text-sm font-medium text-[color:var(--atelier-text-muted)]">
              {rosterQuery.trim()
                ? `No agents match "${rosterQuery.trim()}".`
                : rosterFilter === "inactive"
                  ? "No inactive agents."
                  : rosterFilter === "private"
                    ? "No private agents."
                    : rosterFilter === "shared"
                      ? "No shared agents."
                    : "No agents match this filter."}
            </p>
          ) : rosterLayout === "list" ? (
            <div className="divide-y divide-[color:var(--atelier-border)]">
              {visibleAgents.map((agent, index) => renderAgentRow(agent, index))}
            </div>
          ) : (
            <div className="sat-agent-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleAgents.map((agent, index) => renderAgentRow(agent, index))}
              {showCreateCard ? (
                <CreateAgentPlaceholderCard
                  onCreate={requestCreateAgent}
                  enterIndex={visibleAgents.length}
                  animateEnter={rosterEnter}
                />
              ) : null}
            </div>
          )}
        </div>
    </section>
  );
}
