export type AgentRosterLayout = "grid" | "list";
export type AgentRosterFilter = "all" | "private" | "shared" | "inactive";
export type AgentRosterSort = "name-asc" | "recent" | "status";

export type AgentRosterBrowseItem = {
  id: string;
  name?: string;
  role?: string;
  connected: boolean;
  disabled?: boolean;
  /** Display scope from the authorized roster, never an authorization check.
   * Existing agents have no per-person policy and are workspace-shared. */
  visibility?: "private" | "shared";
  updatedAt?: string;
};

export type AgentRosterActivity = {
  taskTitle: string | null;
  lastActiveAt: string | null;
};

const LAYOUT_KEY = "sat.agent.layout";

export function readStoredAgentRosterLayout(): AgentRosterLayout {
  try {
    const value = localStorage.getItem(LAYOUT_KEY);
    if (value === "grid" || value === "list") return value;
  } catch {
    /* ignore */
  }
  return "grid";
}

export function writeStoredAgentRosterLayout(layout: AgentRosterLayout) {
  try {
    localStorage.setItem(LAYOUT_KEY, layout);
  } catch {
    /* ignore */
  }
}

export function agentRosterDisplayName(agent: Pick<AgentRosterBrowseItem, "id" | "name">): string {
  const name = String(agent.name || "").trim();
  const id = String(agent.id || "").trim();
  if (!name) return id ? `@${id}` : "";
  if (name.toLowerCase() === id.toLowerCase()) return `@${id}`;
  return name;
}

function haystack(agent: AgentRosterBrowseItem, activity?: AgentRosterActivity): string {
  return [
    agent.id,
    agent.name,
    agent.role,
    agentRosterDisplayName(agent),
    activity?.taskTitle,
  ]
    .map((value) => String(value || "").toLowerCase())
    .join(" ");
}

function lastActiveMs(agent: AgentRosterBrowseItem, activity?: AgentRosterActivity): number {
  const raw = activity?.lastActiveAt || agent.updatedAt || "";
  const ms = Date.parse(String(raw));
  return Number.isFinite(ms) ? ms : 0;
}

function statusRank(agent: AgentRosterBrowseItem, activity?: AgentRosterActivity): number {
  if (agent.disabled) return 4;
  if (!agent.connected) return 3;
  if (activity?.taskTitle) return 0;
  if (lastActiveMs(agent, activity) > 0) return 1;
  return 2;
}

export function matchesAgentRosterFilter(agent: AgentRosterBrowseItem, filter: AgentRosterFilter): boolean {
  if (filter === "inactive") return Boolean(agent.disabled) || !agent.connected;
  if (filter === "private") return agent.visibility === "private";
  if (filter === "shared") return agent.visibility === undefined || agent.visibility === "shared";
  return true;
}

export function browseAgentRoster(
  agents: AgentRosterBrowseItem[],
  opts: {
    query?: string;
    filter?: AgentRosterFilter;
    sort?: AgentRosterSort;
    activityById?: Record<string, AgentRosterActivity | undefined>;
  } = {},
): AgentRosterBrowseItem[] {
  const query = String(opts.query || "").trim().toLowerCase();
  const filter = opts.filter || "all";
  const sort = opts.sort || "name-asc";
  const activityById = opts.activityById || {};

  const next = agents.filter((agent) => {
    if (!matchesAgentRosterFilter(agent, filter)) return false;
    if (!query) return true;
    return haystack(agent, activityById[agent.id]).includes(query);
  });

  next.sort((a, b) => {
    const activityA = activityById[a.id];
    const activityB = activityById[b.id];
    if (sort === "recent") {
      const byActive = lastActiveMs(b, activityB) - lastActiveMs(a, activityA);
      if (byActive !== 0) return byActive;
    } else if (sort === "status") {
      const byStatus = statusRank(a, activityA) - statusRank(b, activityB);
      if (byStatus !== 0) return byStatus;
    }
    const nameA = agentRosterDisplayName(a).toLowerCase();
    const nameB = agentRosterDisplayName(b).toLowerCase();
    const byName = nameA.localeCompare(nameB);
    if (byName !== 0) return byName;
    return String(a.id || "").localeCompare(String(b.id || ""));
  });

  return next;
}

export function agentRosterFilterCounts(agents: AgentRosterBrowseItem[]): Record<AgentRosterFilter, number> {
  return {
    all: agents.length,
    private: agents.filter((agent) => matchesAgentRosterFilter(agent, "private")).length,
    shared: agents.filter((agent) => matchesAgentRosterFilter(agent, "shared")).length,
    inactive: agents.filter((agent) => matchesAgentRosterFilter(agent, "inactive")).length,
  };
}
