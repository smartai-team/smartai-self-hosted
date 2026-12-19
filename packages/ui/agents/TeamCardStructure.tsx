import { AgentAvatar } from "./AgentAvatar";
import { detailUrl } from "./adapter";

type OrgDoc = { nodes: Record<string,{parent:string|null}> };
/** Keep every member visible, even when a saved org chart contains a cycle. */
export function teamCardStructure(members: string[], lead: string | undefined, doc: OrgDoc | null) {
  const ids = Array.from(new Set(members));
  const parents = new Map<string, string | null>();
  for (const id of ids) {
    const parent = doc?.nodes[id]?.parent;
    parents.set(id, parent && parent !== id && ids.includes(parent) ? parent : null);
  }
  for (const id of ids) {
    const seen = new Set([id]);
    let parent = parents.get(id);
    while (parent) {
      if (seen.has(parent)) { parents.set(id, null); break; }
      seen.add(parent);
      parent = parents.get(parent);
    }
  }
  const children = (parent: string | null) => ids.filter(id => parents.get(id) === parent)
    .sort((a, b) => Number(b === lead) - Number(a === lead) || a.localeCompare(b));
  return { roots: children(null), children: (id: string) => children(id) };
}

export type TeamCardAgent = { id: string; name?: string; role?: string; disabled?: boolean; starterTeamParent?: string | null };

export function TeamCardStructure({ members, lead, agents, org, error }: {
  members: string[]; lead?: string; agents: TeamCardAgent[]; org: OrgDoc | null; error: string | null;
}) {
  const tree = teamCardStructure(members, lead, org);
  const byId = new Map(agents.map(agent => [agent.id, agent]));
  function node(id: string, depth = 0) {
    const agent = byId.get(id);
    const parent = org?.nodes[id]?.parent;
    const externalParent = parent && !members.includes(parent) ? parent : null;
    const children = tree.children(id);
    return <li key={id} className="flex min-w-[150px] flex-col items-center">
      <a href={agent ? detailUrl(id) : undefined} className="group flex w-44 flex-col items-center gap-2 rounded-xl px-3 py-2 text-center text-[color:var(--atelier-text)] transition-colors hover:bg-[color:var(--atelier-hover-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400">
        <span className={id === lead ? 'rounded-full p-1 ring-2 ring-indigo-400/40 ring-offset-4 ring-offset-[color:var(--atelier-surface)]' : 'rounded-full p-1'}><AgentAvatar agentId={agent?.role || id} size={depth ? 'lg' : 'xl'} /></span>
        <span className="w-full min-w-0">
          <span className="block truncate text-sm font-semibold">{agent?.name || id}</span>
          <span className="mt-0.5 block truncate text-xs text-[color:var(--atelier-text-muted)]">{agent?.role || `@${id}`}</span>
          {id === lead ? <span className="mt-1.5 inline-block rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">Team lead</span> : null}
          {agent?.disabled || !agent ? <span className="block text-xs text-[color:var(--atelier-text-soft)]">{agent?.disabled ? 'Disabled' : 'Unavailable'}</span> : null}
          {externalParent ? <span className="mt-1 block text-[10px] text-[color:var(--atelier-text-soft)]">Reports to {externalParent === 'human' ? 'you' : (byId.get(externalParent)?.name || `@${externalParent}`)}</span> : null}
        </span>
      </a>
      {children.length ? <><span aria-hidden="true" className="h-5 border-l border-[color:var(--atelier-border-strong)]" /><ul className="flex items-start justify-center gap-4">{children.map((child, index) => <li key={child} className="relative flex flex-col items-center pt-5 before:absolute before:left-1/2 before:top-0 before:h-5 before:border-l before:border-[color:var(--atelier-border-strong)]">
        <span aria-hidden="true" className={`absolute top-0 border-t border-[color:var(--atelier-border-strong)] ${children.length === 1 ? 'hidden' : index === 0 ? 'left-1/2 -right-2' : index === children.length - 1 ? '-left-2 right-1/2' : '-left-2 -right-2'}`} />
        <ul>{node(child, depth + 1)}</ul>
      </li>)}</ul></> : null}
    </li>;
  }
  return <div className="mt-5 border-t border-[color:var(--atelier-border)] pt-4">
    <div className="mb-3 flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--atelier-text-soft)]"><span>Team structure</span><span>{members.length} {members.length === 1 ? 'agent' : 'agents'}</span></div>
    {error ? <p className="mb-2 text-xs text-[color:var(--atelier-text-muted)]">Reporting relationships unavailable.</p> : null}
    {members.length ? <div className="overflow-x-auto pb-3" role="region" aria-label="Team reporting relationships" tabIndex={0}><ul className="mx-auto flex w-max min-w-full items-start justify-center gap-6 px-2 py-4">{tree.roots.map(id => node(id))}</ul></div> : <p className="py-4 text-sm text-[color:var(--atelier-text-muted)]">Add agents to shape this team.</p>}
    <a href="/agents?tab=org-chart" className="mt-3 inline-block text-xs font-medium text-[color:var(--atelier-text-muted)] hover:text-[color:var(--atelier-text)]">View workspace org chart →</a>
  </div>;
}
