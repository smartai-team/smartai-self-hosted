import { MC_CTA_PRIMARY_PILL, MC_CTA_PRIMARY_SELECTED } from "../lib/mcCtaClasses";
export type AutomationsTab = "pulses" | "scheduled-jobs" | "workflows";
const TABS: Array<{ id: AutomationsTab; label: string }> = [
  { id: "pulses", label: "Pulses" },
  { id: "scheduled-jobs", label: "Scheduled Jobs" },
  { id: "workflows", label: "Workflows" },
];

const CREATE_LABEL: Record<AutomationsTab, string> = {
  pulses: "Create pulse",
  "scheduled-jobs": "Create scheduled job",
  workflows: "Create workflow",
};

function CreatePlusIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-current" strokeWidth="2">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function AutomationHeader({ tab, onCreate }: { tab: AutomationsTab; onCreate: () => void }) {
  const visibleTabs = TABS;
  const setTabAndUrl = (next: AutomationsTab) => location.assign("/automations?tab=" + next);
  const tabClass = (active: boolean) =>
    "inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold transition-all duration-150 " +
    (active
      ? MC_CTA_PRIMARY_SELECTED
      : "border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 hover:text-slate-900");

  return (

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Automations">
          {visibleTabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={tabClass(tab === item.id)}
              onClick={() => setTabAndUrl(item.id)}
            >
              {item.label}
              {item.id === "workflows" ? (
                <span className="ml-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] opacity-80">Beta</span>
              ) : null}
            </button>
          ))}
        </div>
        <button type="button" onClick={onCreate} className={MC_CTA_PRIMARY_PILL}>
          <CreatePlusIcon />
          {CREATE_LABEL[tab]}
        </button>
      </div>
  );
}
