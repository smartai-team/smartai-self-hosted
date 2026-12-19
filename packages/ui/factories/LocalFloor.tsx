import { useState } from "react";
import { CircleCheck } from "./PhaseIcons";
import { Dialog, type RecordItem } from "../collections";
import { taskAssignees } from "../tasks/localTask";
import { AgentAvatar } from "../agents/AgentAvatar";
import { WorkflowGraph } from "./WorkflowGraph";

type Role = RecordItem & {agent?: string};
type Step = {agent: string; name: string; agentModel?: string; instructions?: string};
export type Stage = {
  phase: "ingest" | "work" | "evaluate" | "done";
  name: string;
  agent?: string;
  instructions?: string;
  agentModel?: string;
};

export function assigneeHandles(ticket: RecordItem, entries: Role[]) {
  return taskAssignees(ticket).map(id =>
    id === "main" ? "main" : entries.find(e=>e.kind === "delegation" && e.id === id)?.agent);
}

// A local step snapshots a role and model, not a live reference to an agent.
// Link only to an unambiguous roster match. Never substitute another agent.
function RoleLink({handle, entries}: {handle:string; entries:Role[]}) {
  const matches = entries.filter(e=>e.kind === "delegation" && e.agent === handle);
  const agent = handle === "main" ? "main" : matches.length === 1 ? matches[0].id : null;
  const label = <><AgentAvatar agentId={handle} size="sm"/>@{handle}</>;
  const style = "inline-flex items-center gap-2 text-sm";
  return agent ? <a className={style} href={"/agents?agent="+encodeURIComponent(agent)}>{label}</a>
    : <span className={style} title="Saved workflow role">{label}</span>;
}

function configure() {
  document.querySelector<HTMLButtonElement>("#entries [data-factory-edit]")?.click();
}

export function FloorActions() {
  function reviewBrief() {
    const panel=document.querySelector<HTMLDetailsElement>("#entries details");
    if(panel) {
      panel.open=true;
      panel.querySelector<HTMLElement>('[aria-label^="Brief for "]')?.focus();
    }
  }
  return <div className="sf-actions">
    <button type="button" className="sf-primary" onClick={reviewBrief}>Review run brief</button>
    <button type="button" className="sf-primary" aria-haspopup="dialog" onClick={configure}>Configure</button>
  </div>;
}

export function FloorTabs({factory, entries}:{factory:RecordItem; entries:Role[]}) {
  const roles=Array.from(new Set(["main", ...(factory.steps ?? []).map(s=>s.agent)]));
  return <>
    <div className="sf-local-roles">{roles.map(role=>
      <RoleLink key={role} handle={role} entries={entries}/>)}</div>
    <nav className="sf-floor-tabs" aria-label="Factory views">
      <a href="#sf-workflow" aria-current="page">Floor</a>
      <a href="/chat" title="Open the main agent’s workspace chat">Chat with @main ↗</a>
    </nav>
  </>;
}

export function CompletionHistory({tickets}:{tickets:RecordItem[]}) {
  const day=86400000;
  const today=Math.floor(Date.now()/day);
  const days=Array.from({length:14},(_,i)=>new Date((today-13+i)*day).toISOString().slice(0,10));
  const counts=days.map(date=>tickets.filter(ticket=>ticket.status==="done" && ticket.completedAt?.startsWith(date)).length);
  const total=counts.reduce((a,b)=>a+b,0);
  const max=Math.max(1,...counts);
  return <div className="sf-card sf-approval-history">
    <div className="sf-approval-summary">
      <span>Tickets completed</span>
      <strong>{total}</strong>
      <small>Last 14 days · UTC</small>
    </div>
    <div className="sf-approval-bars">
      <div className="sf-approval-legend"><span>Linked tickets</span><span data-series="reviewed">Done</span></div>
      <div className="sf-local-history" role="img" aria-label={"Completed tickets by day, UTC. "+counts.map((n,i)=>days[i]+" "+n).join(", ")}>
        {counts.map((n,i)=><span key={days[i]} title={days[i]+" · "+n+" completed"} data-active={n>0}
          style={{height:Math.max(2,Math.round(n/max*40))}}/>)}
      </div>
    </div>
  </div>;
}

export function LocalWorkflow({factory,entries}:{factory:RecordItem; entries:Role[]}) {
  const [selected,select] = useState<Stage|"overseer"|null>(null);
  // The local runtime always normalizes L1 runs to these boundary steps.
  const work: Step[] = factory.steps ?? [];
  const stages: Stage[] = [
    {phase:"ingest", name:"Ingest", agent:"main", instructions:"Read the run brief and establish the objective, inputs and acceptance criteria."},
    ...work.map(step=>({...step,phase:"work" as const})),
    {phase:"evaluate",name:"Evaluate",agent:"main",instructions:"Check the deliverable against the acceptance criteria and cite the evidence."},
    {phase:"done",name:"Done",instructions:"Summarize completed work and remaining follow-up. The owner reviews the result."},
  ];
  const detail = selected==="overseer" ? {name:"Oversee", agent:"main", instructions:factory.objective, agentModel:undefined} : selected;
  return <div className="sf-runtime-floor">
    <section className="sf-card sf-panel" aria-labelledby="sf-workflow">
      <div className="sf-section-heading"><h2 id="sf-workflow">Workflow</h2></div>
      <WorkflowGraph steps={stages} open={select}/>
      <div className="sf-runtime-review"><CircleCheck size={18} aria-hidden="true" />
        <div><strong>L1 · Human review</strong><small>A human reviews every completed run.</small></div>
      </div>
    </section>
    {detail && <Dialog title={detail.name} onClose={()=>select(null)}>
      {detail.agent && <RoleLink handle={detail.agent} entries={entries}/>}
      {selected!=="overseer" && selected?.phase==="work" &&
        <p className="text-sm">The main agent uses this saved role and step instructions. Model · {detail.agentModel || "Workspace default"}</p>}
      {detail.instructions && <p className="whitespace-pre-wrap">{detail.instructions}</p>}
      <div className="sf-actions">
        <button type="button" className="sf-primary" onClick={()=>{select(null);configure()}}>Configure workflow</button>
      </div>
    </Dialog>}
  </div>;
}
