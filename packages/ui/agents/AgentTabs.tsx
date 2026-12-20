import { MC_CTA_PRIMARY_SELECTED, MC_CTA_PRIMARY_PILL } from "../lib/mcCtaClasses";
export type AgentsTab = "agents" | "teams" | "org-chart";

const TABS: Array<{ id: AgentsTab; label: string }> = [
  { id: "agents", label: "Agents" },
  { id: "teams", label: "Teams" },
  { id: "org-chart", label: "Org chart" },
];

function CreatePlusIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-current" strokeWidth="2">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function normalizeAgentsTab(raw: string): AgentsTab {
  if (raw === "teams" || raw === "org-chart") return raw;
  return "agents";
}

export function AgentTabs({tab, setTabAndUrl, openCreateAgentFlow, openCreateTeam}: {
  tab: AgentsTab; setTabAndUrl: (tab: AgentsTab) => void;
  openCreateAgentFlow: () => void; openCreateTeam: () => void;
}) {
  const tabClass = (active: boolean) =>
    "inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold transition-all duration-150 " +
    (active
      ? MC_CTA_PRIMARY_SELECTED
      : "border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 hover:text-slate-900");

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Agents">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={tabClass(tab === item.id)}
              onClick={() => setTabAndUrl(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        {tab === "agents" || tab === "org-chart" ? (
          <button
            type="button"
            onClick={openCreateAgentFlow}
            className={MC_CTA_PRIMARY_PILL}
          >
            <CreatePlusIcon />
            Create agent
          </button>
        ) : null}
        {tab === "teams" ? (
          <button type="button" onClick={openCreateTeam} className={MC_CTA_PRIMARY_PILL}>
            <CreatePlusIcon />
            Create team
          </button>
        ) : null}
      </div>
    </>
  );
}
