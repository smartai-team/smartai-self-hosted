import { useEffect, useRef, useState } from "react";
import { AgentDetail } from "./Detail";
import { AgentList } from "./AgentList";
import { AgentTabs, normalizeAgentsTab, type AgentsTab } from "./AgentTabs";
import { TeamsPanel } from "./TeamsPanel";
import { AgentsOrgChart } from "./AgentsOrgChart";
import { AgentAvatar } from "./AgentAvatar";
import { MC_CTA_PRIMARY_PILL } from "../lib/mcCtaClasses";
import { roster, requestAction, writeTeam, type AgentItem, type Team } from "./adapter";

function TeamEditor({team, agents, close}: {team: Team; agents: AgentItem[]; close: () => void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(team);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [query, setQuery] = useState("");
  useEffect(() => { dialog.current?.showModal() }, []);
  function toggle(id: string) {
    const memberIds = draft.memberIds.includes(id) ? draft.memberIds.filter(m => m !== id) : [...draft.memberIds, id];
    setDraft({...draft, memberIds, lead: memberIds.includes(draft.lead || "") ? draft.lead : undefined});
  }
  async function submit(deleting = false) {
    if (working) return;
    setWorking(true);
    setError("");
    try {
      await writeTeam(draft, deleting);
      close();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save team.");
      setWorking(false);
    }
  }
  const choices = agents.filter(a => draft.memberIds.includes(a.id));
  return <dialog className="sat-dialog" ref={dialog} aria-labelledby="team-title"
    onCancel={event => {event.preventDefault(); if (!working) close()}}>
    <form onSubmit={event => {event.preventDefault(); if (!confirmDelete) void submit()}}>
      <fieldset disabled={working} className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="team-title" className="font-serif text-2xl font-semibold">{team.revision ? "Edit team" : "Create team"}</h2>
          <button type="button" className="rounded-full px-3 py-2 text-sm hover:bg-[color:var(--atelier-hover-soft)]" onClick={close}>Close</button>
        </div>
        <label>Team name<input className="sat-field" required maxLength={64} value={draft.name} onChange={event => setDraft({...draft, name: event.target.value})}/></label>
        <label>Notes<textarea className="sat-field" rows={2} maxLength={6000} value={draft.body} onChange={event => setDraft({...draft, body: event.target.value})}/></label>
        <fieldset>
          <legend className="text-sm font-semibold">Team members ({draft.memberIds.length})</legend>
          <input className="sat-field" type="search" placeholder="Search agents…" aria-label="Search team members" value={query} onChange={event => setQuery(event.target.value)}/>
          <div className="mt-2 max-h-48 overflow-auto">
            {agents.filter(a => (a.name + " " + a.role).toLowerCase().includes(query.trim().toLowerCase())).map(a =>
              <label key={a.id}><span className="flex items-center gap-2 p-2">
                <input type="checkbox" checked={draft.memberIds.includes(a.id)} onChange={() => toggle(a.id)}/>
                <AgentAvatar agentId={a.handle} size="sm"/><span className="truncate">{a.name} <span className="font-normal">{a.role}</span></span>
              </span></label>)}
          </div>
        </fieldset>
        <label>Team lead (optional)
          <select className="sat-field" value={draft.lead ?? ""} onChange={event => setDraft({...draft, lead: event.target.value || undefined})}>
            <option value="">No team lead</option>
            {choices.map(a => <option key={a.id} value={a.id}>{a.name} ({a.role})</option>)}
          </select>
        </label>
        {error && <p role="alert" className="text-sm text-[color:var(--atelier-danger)]">{error}</p>}
        {confirmDelete ? <div className="space-y-3">
          <p>Delete this team? Its agents will stay in your workspace.</p>
          <div className="flex justify-end gap-4">
            <button type="button" onClick={() => setConfirmDelete(false)}>Cancel</button>
            <button type="button" className="text-[color:var(--atelier-danger)]" onClick={() => void submit(true)}>Confirm deletion</button>
          </div>
        </div> : <footer className="flex items-center justify-end gap-4">
          {team.revision > 0 && <button type="button" className="text-sm text-[color:var(--atelier-danger)]" onClick={() => setConfirmDelete(true)}>Delete team</button>}
          <button type="submit" className={MC_CTA_PRIMARY_PILL}>{working ? "Saving…" : "Save"}</button>
        </footer>}
      </fieldset>
    </form>
  </dialog>;
}

export function Agents() {
  const [tab, setTab] = useState(() => normalizeAgentsTab(new URLSearchParams(location.search).get("tab") || ""));
  const [data, setData] = useState<ReturnType<typeof roster> | null>(null);
  const [error, setError] = useState(false);
  const [editor, setEditor] = useState<Team | null>(null);
  function setTabAndUrl(next: AgentsTab) {
    setTab(next);
    history.replaceState(history.state, "", next === "agents" ? "/agents" : "/agents?tab=" + next);
  }
  useEffect(() => {
    let controller: AbortController | undefined;
    async function load() {
      controller?.abort();
      controller = new AbortController();
      const {signal} = controller;
      try {
        const response = await fetch("/api/operations", {signal});
        if (!response.ok) throw Error();
        const next = roster(await response.json());
        if (!signal.aborted) {
          setData(next);
          setError(false);
        }
      } catch {
        if (!signal.aborted) setError(true);
      }
    }
    function refresh(event: Event) {
      // Reuse the local operation editor's authoritative response on a save.
      if (event instanceof CustomEvent && Array.isArray(event.detail?.entries)) {
        controller?.abort();
        setData(roster(event.detail));
        setError(false);
      } else {
        void load();
      }
    }
    window.addEventListener("sat:agents-updated", refresh);
    window.addEventListener("focus", load);
    window.addEventListener("sat:task-saved", load);
    void load();
    return () => {
      controller?.abort();
      window.removeEventListener("sat:agents-updated", refresh);
      window.removeEventListener("focus", load);
      window.removeEventListener("sat:task-saved", load);
    };
  }, []);
  const openCreate = () => setEditor({kind: "team", revision: 0, id: crypto.randomUUID(), name: "", body: "", memberIds: []});
  if (error && !data) return <p role="alert">Couldn’t load agents. <button className="underline" onClick={() => location.reload()}>Reload</button></p>;
  if (!data) return <p role="status">Loading agents…</p>;
  const detail = new URLSearchParams(location.search).get("agent");
  if(detail!==null){
    const agent = data.agents.find(row=>row.id===detail);
    if(!agent)return <section><a href="/agents">Back to agents</a><p role="alert">Agent unavailable. Check the roster for changes.</p></section>;
    return <AgentDetail agent={agent} roster={data} stale={error}/>;
  }
  return <section className="agents-page atelier-theme space-y-4">
    <h1 className="sr-only">Agents</h1>
    {error && <p role="alert">Couldn’t refresh agents. <button className="underline" onClick={() => window.dispatchEvent(new Event("sat:agents-updated"))}>Retry</button></p>}
    <AgentTabs tab={tab} setTabAndUrl={setTabAndUrl} openCreateAgentFlow={() => {setTabAndUrl("agents"); requestAction("create")}} openCreateTeam={openCreate} />
    {tab === "agents" && <AgentList rosterAgents={data.agents} requestCreateAgent={() => requestAction("create")} />}
    {tab === "org-chart" && <AgentsOrgChart rows={data.agents} />}
    {tab === "teams" && <TeamsPanel teams={data.teams} agents={data.agents} openCreate={openCreate} openEdit={setEditor}
      renameTeam={(team, name) => writeTeam({...team, name})} />}
    {editor && <TeamEditor team={editor} agents={data.agents} close={() => setEditor(null)} />}
  </section>;
}
