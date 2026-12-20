import { useEffect, useRef, useState } from "react";
import { AgentAvatar } from "./AgentAvatar";
import { detailUrl, requestAction, type AgentItem, type roster as readRoster } from "./adapter";
import { resolveAgentPageSubview, resolveAgentModalSheet, type AgentPageSubview } from "./agentSubviews";
import { AgentOverviewWidget as Panel, DetailHeader, PILL_SECONDARY as secondary, SKILL_CHIP_WORKSPACE } from "./DetailChrome";
import { Dialog, fresh, useRecords, type RecordItem } from "../collections";
import { MC_CTA_PRIMARY_ICON_BTN as icon, MC_CTA_PRIMARY_PILL as primary } from "../lib/mcCtaClasses";
import { TaskCreateModal } from "../tasks/TaskCreateModal";
import { taskAssignees } from "../tasks/localTask";
import { Files } from "../context/Files";
import { PulsesEmptyCard } from "../automations/PulsesEmptyCard";
import { AgentChat, useHistoryData } from "./AgentChat";

type Roster = ReturnType<typeof readRoster>;
type Props = {agent: AgentItem; roster: Roster; stale:boolean};
type Sheet = "edit"|"sharing"|"config";
const menuClass="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-[color:var(--atelier-hover-soft)]";

function TaskForm({agent,close}:{agent:AgentItem;close:()=>void}){
  const {data,...actions}=useRecords();
  const [item]=useState(()=>({...fresh("task"),status:"open",priority:"p2",needsApproval:false,dueAt:null,projectId:null,
    assignee:agent.id,assigneeIds:[agent.id]}));
  if(!data)return <Dialog title="Create task" onClose={close}>{actions.error||"Loading…"}</Dialog>;
  return <TaskCreateModal {...actions} entries={data.entries} item={item} onClose={close} save={async draft=>{
    const saved=await actions.save(draft);
    if(saved)window.dispatchEvent(new Event("sat:task-saved"));
    return saved;
  }}/>;
}

function Overview({agent,roster,runs,go}:{agent:AgentItem;roster:Roster;runs:ReturnType<typeof useHistoryData>;go:(page:AgentPageSubview)=>void}){
  const [creating,create]=useState(false);
  const entries=roster.data.entries as RecordItem[];
  const tasks=entries.filter(e=>e.kind==="task"&&taskAssignees(e).includes(agent.id))
    .sort((a,b)=>Number(a.status==="done")-Number(b.status==="done"));
  const teams=roster.teams.filter(team=>team.memberIds.includes(agent.id));
  const skills=entries.filter(e=>e.kind==="skill");
  const done=tasks.filter(t=>t.status==="done").length;
  return <div className="agent-overview-dashboard grid grid-cols-1 gap-10 lg:gap-y-12">
    <div className="agent-overview-tasks-skills grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-x-10">
      <div className="min-w-0 lg:border-r lg:border-[color:var(--atelier-border)] lg:pr-10">
        <Panel title="Tasks" right={<><button type="button" aria-label="Create task for this agent" onClick={()=>create(true)} className={icon}>+</button>
          <a className={secondary} href="/tasks">Task board</a></>}>
          {tasks.length===0?<p className="text-sm">No tasks assigned yet.</p>:<>
            <p className="mb-3 text-sm">{tasks.length-done} open · {done} done</p>
            <div className="widget-recent-tasks-list">
              {tasks.slice(0,5).map(task=><a key={task.id} className="widget-recent-task-row group" href={"/tasks?task="+encodeURIComponent(task.id)}>
                <span className="min-w-0 flex-1 truncate font-semibold">{task.name}</span>
                <span className="text-xs">{task.status?.replaceAll("_"," ")}</span>
              </a>)}
            </div>
          </>}
        </Panel>
      </div>
      <Panel title="Skills" right={<a className={secondary} href="/skills">All skills</a>}>
        {skills.length?<div className="flex flex-wrap gap-2">{skills.map(skill=><a key={skill.id} href="/skills" className={SKILL_CHIP_WORKSPACE}>{skill.name}</a>)}</div>:<p className="text-sm">No workspace skills yet.</p>}
      </Panel>
    </div>
    <Panel title="Relationships" right={<a className={secondary} href="/agents?tab=org-chart">Org chart</a>}>
      {!teams.length&&<a className="text-sm" href="/agents?tab=teams">Manage teams</a>}
      {teams.map(team=><div key={team.id} className="flex flex-wrap items-center gap-4">
        <a className="font-semibold" href="/agents?tab=teams">{team.name}</a>
        {roster.agents.filter(a=>a.id!==agent.id&&team.memberIds.includes(a.id)).map(a=>
          <a className="flex gap-2 items-center text-sm" key={a.id} href={detailUrl(a.id)}>
            <AgentAvatar agentId={a.handle} size="sm"/>@{a.handle}
          </a>)}
      </div>)}
    </Panel>
    <Panel title="Activity" right={<button className={secondary} onClick={()=>go("automation")}>Automation</button>}>
      {runs.error?<p role="alert">{runs.error}</p>:!runs.data?<p role="status">Loading recent events…</p>:
        !runs.data.runs.length?<p className="text-sm">No recent events.</p>:
        runs.data.runs.slice(0,8).map(r=><a className="flex items-center justify-between gap-3 py-2 text-sm" key={r.id} href={"/chat?run="+encodeURIComponent(r.id)}>
          <span className="truncate">{r.prompt}</span><span>{r.status}</span></a>)}
    </Panel>
    {creating&&<TaskForm agent={agent} close={()=>create(false)}/>}
  </div>;
}

function Automations({agent,roster,stale}:Props){
  const [busy,wait]=useState(false), [error,fail]=useState("");
  const entries=roster.data.entries as RecordItem[];
  const timers=roster.data.schedules?.filter(timer=>agent.id==="main"?
    entries.some(e=>e.id===timer.operation&&e.kind==="pulse"):timer.operation===agent.id)??[];
  const add=()=>agent.id==="main"?location.assign("/automations"):requestAction("run",agent);
  async function stop(id:string){
    if(busy||stale||!await (window as Window & {satConfirm?:(message:string)=>Promise<boolean>}).satConfirm?.("Stop this recurring schedule?"))return;
    wait(true);fail("");
    try{
      const res=await fetch("/api/operations/unschedule",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});
      if(!res.ok)throw Error();
      window.dispatchEvent(new Event("sat:agents-updated"));
    }catch{fail("Unable to verify the schedule change. Refresh to check its status.")}
    finally{wait(false)}
  }
  return <section className="agent-automations space-y-5">
    {error&&<p role="alert">{error}</p>}
    {!timers.length?<PulsesEmptyCard title={"Run @"+agent.handle+" automatically"}
      description="Repeat a job on a schedule you choose." ctaLabel="Add automation"
      ariaLabel={"Add an automation for @"+agent.handle} onAction={add}/>:<>
      <div className="flex justify-end"><button className={primary} onClick={add}>Add automation</button></div>
      <h2 className="font-semibold">{agent.id==="main"?"Workspace pulses":"Scheduled jobs"}</h2>
      {timers.map(t=><div className="flex flex-wrap items-center gap-3" key={t.id}>
        <span className="font-semibold">{entries.find(e=>e.id===t.operation)?.name}</span>
        <span className="grow text-sm">Every {t.minutes} min · next {new Date(t.next).toLocaleString()}</span>
        <button type="button" disabled={busy||stale} className={secondary} onClick={()=>void stop(t.id)}>Stop schedule</button>
      </div>)}
    </>}
  </section>;
}

export function AgentDetail({agent,roster,stale}:Props){
  const query=new URLSearchParams(location.search);
  const from=query.get("from");
  const back=from==="teams"||from==="org-chart"?"/agents?tab="+from:"/agents";
  const [tab,change]=useState(()=>resolveAgentPageSubview(location.search));
  const [sheet,show]=useState<Sheet|null>(()=>resolveAgentModalSheet(location.search));
  const [open,toggle]=useState(false);
  const menu=useRef<HTMLDivElement>(null);
  const runs=useHistoryData(agent.id);
  const custom=agent.id!=="main";
  const entry=roster.data.entries.find(e=>e.kind==="delegation"&&e.id===agent.id);
  function go(page:AgentPageSubview){
    if(page===tab)return;
    history.pushState(null,"",detailUrl(agent.id,page,from));
    change(page);
  }
  useEffect(()=>{
    function update(){change(resolveAgentPageSubview(location.search));show(resolveAgentModalSheet(location.search));toggle(false)}
    function outside(e:Event){if(!menu.current?.contains(e.target as Node))toggle(false)}
    function esc(e:KeyboardEvent){if(e.key==="Escape"&&open){toggle(false);menu.current?.querySelector("button")?.focus()}}
    window.addEventListener("popstate",update);
    document.addEventListener("pointerdown",outside);document.addEventListener("focusin",outside);document.addEventListener("keydown",esc);
    return ()=>{window.removeEventListener("popstate",update);document.removeEventListener("pointerdown",outside);document.removeEventListener("focusin",outside);document.removeEventListener("keydown",esc)};
  },[open]);
  function close(){show(null);history.replaceState(null,"",detailUrl(agent.id,tab,from))}
  function action(next:Sheet|"run"|"delete"){
    toggle(false);
    if(next==="run"||next==="delete"||(next==="edit"&&custom)){requestAction(next,agent);return}
    show(next);
    history.replaceState(null,"",detailUrl(agent.id,tab,from)+"&sheet="+next);
  }
  return <section className="sat-agent-detail agent-detail-pill-ui atelier-theme flex min-w-0 flex-col gap-4">
    <h1 className="sr-only">Agent @{agent.handle}</h1>
    <DetailHeader agentId={agent.handle} displayName={agent.name||agent.handle} isWorking={agent.working} pageSubview={tab}
      setSubview={go} openSheet={action} back={back} actions={<div ref={menu} className="relative shrink-0">
        <button type="button" className={icon} aria-label="Agent actions" aria-expanded={open} onClick={()=>toggle(v=>!v)}>•••</button>
        {open&&<div role="menu" className="absolute right-0 top-11 z-20 min-w-[13.5rem] rounded-xl border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface)] p-1.5 shadow-lg">
          {custom&&<button role="menuitem" className={menuClass} onClick={()=>action("edit")}>Edit</button>}
          <button role="menuitem" className={menuClass} onClick={()=>action("sharing")}>Sharing</button>
          <button role="menuitem" className={menuClass} onClick={()=>action("config")}>Advanced Settings</button>
          {custom&&<>
            <button role="menuitem" className={menuClass} onClick={()=>action("run")}>Run or schedule</button>
            <button role="menuitem" className={menuClass} onClick={()=>action("delete")}>Delete</button>
          </>}
        </div>}
      </div>}/>
    {stale&&<p role="alert">The roster changed or could not be refreshed. <button onClick={()=>window.dispatchEvent(new Event("sat:agents-updated"))}>Refresh</button></p>}
    {sheet&&<Dialog title={sheet==="config"?"Advanced Settings":sheet==="sharing"?"Sharing":"Agent profile"} onClose={close}>
      {sheet==="sharing"?<p>Private to this workspace’s owner. Teams organize agents here and do not grant access to other people.</p>:
        <div className="space-y-4"><p className="font-semibold">{agent.name} · @{agent.handle}</p>
        <p>Model · {agent.model}</p>
        {entry?.kind==="delegation"&&<p className="whitespace-pre-wrap">{entry.instructions}</p>}
        {custom?<button className={primary} onClick={()=>{close();requestAction("edit",agent)}}>Edit</button>:<a className={primary} href="/settings">Workspace settings</a>}</div>}
    </Dialog>}
    <div hidden={tab!=="chat"}><AgentChat agent={agent} history={runs} stale={stale}/></div>
    {tab==="overview"&&<Overview agent={agent} roster={roster} runs={runs} go={go}/>}
    {tab==="automation"&&<Automations agent={agent} roster={roster} stale={stale}/>}
    {tab==="files"&&<><Files agent={agent.id}/><p className="text-xs text-[color:var(--atelier-text-muted)]">Saved for @{agent.handle} only. Files aren’t sent to the model automatically. <a className="underline" href="/context?tab=files">Shared project files</a></p></>}
  </section>;
}
