import { ChatNavIcon, WorkflowsNavIcon, SkillsNavIcon } from "../components/navigation";
import type { AgentRosterBrowseItem, AgentRosterActivity } from "./agentRosterBrowse";

type Delegation = {
  kind: "delegation"; id: string; agent: string; agentModel?: string;
  name: string; instructions: string; revision: number;
};
type Task = { kind: "task"; name: string; status: string; completedAt?: string; assignee?: string; assigneeIds?: string[] };
export type Team = {
  kind: "team"; name: string; body: string; memberIds: string[]; lead?: string;
  id: string; revision: number;
};
export type AgentItem = AgentRosterBrowseItem & {
  handle: string; model: string; working: boolean; activity: AgentRosterActivity;
  revision?: number;
};
export type Operations = {
  entries: (Delegation | Task | Team | {kind: "workflow" | "factory" | "artifact" | "pulse" | "project" | "connector" | "skill"})[];
  activeDelegations?: { operationId: string }[];
  schedules?: {id:string; operation:string; minutes:number; next:number}[];
  agentModels?: {id: string; label: string}[];
};

export function roster(data: Operations) {
  const models = new Map(data.agentModels?.map(m => [m.id, m.label]));
  const working = new Set(data.activeDelegations?.map(a => a.operationId));
  const activities = new Map<string, AgentRosterActivity>();
  for (const task of data.entries) {
    if (task.kind !== "task") continue;
    for (const id of task.assigneeIds ?? (task.assignee ? [task.assignee] : [])) {
      if (id === "owner") continue;
      const activity = activities.get(id) ?? {taskTitle: null, lastActiveAt: null};
      if (task.status === "doing" && !activity.taskTitle) activity.taskTitle = task.name;
      if (task.status === "done" && task.completedAt && task.completedAt > (activity.lastActiveAt || "")) {
        activity.lastActiveAt = task.completedAt;
      }
      activities.set(id, activity);
    }
  }
  const agents: AgentItem[] = [{
    id: "main", name: "Main agent", handle: "main", role: "@main", connected: true,
    model: "Workspace default", activity: activities.get("main") ?? {taskTitle: null, lastActiveAt: null}, working: false, visibility: "private"
  }];
  const teams: Team[] = [];
  for (const row of data.entries) {
    if (row.kind === "team") teams.push(row);
    if (row.kind !== "delegation") continue;
    agents.push({
      // Handles can repeat, even "main". All actions and links use the operation UUID.
      id: row.id, revision: row.revision, handle: row.agent, role: "@" + row.agent,
      name: row.name, connected: !row.agentModel || models.has(row.agentModel),
      model: row.agentModel ? models.get(row.agentModel) ?? row.agentModel + " · unavailable" : "Workspace default",
      activity: activities.get(row.id) ?? { taskTitle: null, lastActiveAt: null },
      working: working.has(row.id), visibility: "private"
    });
  }
  return {agents, teams, data};
}

export function chatUrl(id: string) {
  return id === "main" ? "/chat" : "/chat?agent=" + encodeURIComponent(id);
}
export function detailUrl(id: string, tab = "chat", source = new URLSearchParams(location.search).get("tab")) {
  const query = new URLSearchParams({agent:id});
  if(tab !== "chat") query.set("tab", tab);
  if (source === "teams" || source === "org-chart") query.set("from",source);
  return "/agents?" + query.toString();
}
export function openAgent(id: string) {
  location.assign(detailUrl(id));
}
export function requestAction(action: "create" | "edit" | "run" | "delete", agent?: AgentItem) {
  window.dispatchEvent(new CustomEvent("sat:agent-action", {
    detail: {action, id: agent?.id, revision: agent?.revision}
  }));
}

export function AgentMenu({agent, close}: {agent: AgentItem; close: () => void}) {
  const item = "flex w-full items-center rounded-lg px-3 py-2 text-left text-sm font-semibold text-[color:var(--atelier-text-muted)] transition-colors hover:bg-[color:var(--atelier-hover-soft)] hover:text-[color:var(--atelier-text)]";
  const custom = agent.id !== "main";
  return <>
    {custom && <button type="button" role="menuitem" className={item} onClick={() => {close(); requestAction("edit", agent)}}>Edit</button>}
    <a role="menuitem" href={chatUrl(agent.id)} onClick={close} className={item}>Chat</a>
    {custom && <button type="button" role="menuitem" className={item} onClick={() => {close(); requestAction("run", agent)}}>Run or schedule</button>}
    {custom && <button type="button" role="menuitem" className={item} onClick={() => {close(); requestAction("delete", agent)}}><span className="text-[color:var(--atelier-danger)]">Delete</span></button>}
    {!custom && <a role="menuitem" className={item} href="/settings">Settings</a>}
  </>;
}

// Use real owner routes in place of Cloud-only per-agent workspace capabilities.
export function AgentLinks({agent, compact}: {agent: AgentItem; compact?: boolean}) {
  const item = "inline-flex items-center justify-center rounded-lg text-sm font-medium leading-none transition-colors text-[color:var(--atelier-text)] hover:bg-[color:var(--atelier-hover-soft)] " +
    (compact ? "h-8 w-8" : "min-w-[3.75rem] flex-col gap-1.5 px-1.5 py-1.5");
  return <div role="group" aria-label={"Shortcuts for @" + agent.handle} className="flex flex-wrap gap-0.5" onClick={e => e.stopPropagation()}>
    <a className={item} href={chatUrl(agent.id)} aria-label={"Chat with @" + agent.handle} title="Chat">
      <ChatNavIcon/>{!compact && "Chat"}
    </a>
    {agent.id === "main" ?
      <a className={item} href="/automations" aria-label="Automations" title="Automations"><WorkflowsNavIcon/>{!compact && "Automate"}</a> :
      <button type="button" className={item} onClick={() => requestAction("run", agent)} aria-label={"Run or schedule @" + agent.handle} title="Run or schedule">
        <WorkflowsNavIcon/>{!compact && "Run"}
      </button>}
    <a className={item} href="/skills" aria-label="Workspace skills" title="Workspace skills"><SkillsNavIcon/>{!compact && "Skills"}</a>
  </div>;
}

export function teamOrg(team: Team) {
  const nodes = Object.fromEntries(team.memberIds.map(id => [id, {parent: id === team.lead ? null : team.lead ?? null}]));
  return {nodes};
}

export async function writeTeam(team: Team, deleting = false) {
  const {id, revision, ...value} = team;
  if (!deleting) {
    if (!value.name.trim() || value.name.trim().length > 64) throw Error("Enter a team name of 1–64 characters.");
    if (!value.memberIds.length || value.memberIds.length > 64) throw Error("Select 1–64 members.");
  }
  const response = await fetch("/api/operations/" + (deleting ? "delete" : "save"), {
    method: "POST", headers: {"Content-Type":"application/json"},
    body: JSON.stringify({id, revision, value: deleting ? undefined : value})
  });
  if (!response.ok) throw Error(response.status === 409 ? "This team changed. Reload the page before saving." : "Unable to update the team. Check your workspace and try again.");
  window.dispatchEvent(new Event("sat:agents-updated"));
}
