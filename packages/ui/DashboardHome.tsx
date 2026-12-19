// Local data mapping for the Cloud HomePage, DashboardInsights, HappeningNow and TeamWorkload views.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { TaskActivityIcon } from "./TaskActivityIcon";
import { AgentAvatar } from "./agents/AgentAvatar";
import { detailUrl } from "./agents/adapter";
import { DISPLAY_COLUMNS, taskColumnAccentClassName, taskDisplayColumn } from "./lib/taskBoardDisplayColumns";
import { DailyTokens } from "./DailyTokens";
import { PillDropdownSelect } from "./components/ui";

export type Entry = {
  id:string; name:string; kind:string; status:string; agent?:string;
  dueAt?:string; completedAt?:string; priority?:string; assignee?:string; assigneeIds?:string[];
};
type DashboardTask = Entry & { title:string; assigneeIds:string[] };
type Live = { id:string; name:string; role:string; operationId?:string };
const ticket = (id:string)=>"/tasks?task="+encodeURIComponent(id);
const muted="text-xs text-[color:var(--atelier-text-muted)]";
const compareBoardPriority=(a:DashboardTask,b:DashboardTask)=>
  (a.priority || "p2").localeCompare(b.priority || "p2") || (a.dueAt || "z").localeCompare(b.dueAt || "z") || a.id.localeCompare(b.id);

function symbol(path:string) {
  return function Symbol({size=24,className}:{size?:number;className?:string}){
    return <svg aria-hidden width={size} height={size} className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>
  }
}
const ChevronLeft=symbol("M15 18l-6-6 6-6"), ChevronRight=symbol("m9 18 6-6-6-6"), ChevronDown=symbol("m6 9 6 6 6-6");
const ArrowRight=symbol("M5 12h14m-7-7 7 7-7 7"), Check=symbol("m5 12 4 4L19 6"), X=symbol("M6 6l12 12M6 18 18 6");
const Clock=symbol("M12 2a10 10 0 1 0 .001 0M12 6v6l4 2"), CircleSlash=symbol("M12 2a10 10 0 1 0 .001 0M5 19 19 5");
const ClipboardCheck=symbol("M9 3h6v4H9zM9 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 14l2 2 4-4");
const ListChecks=symbol("m3 5 2 2 3-4m-5 11 2 2 3-4M12 6h9m-9 9h9M3 21h18");
const Files=symbol("M7 3h9l4 4v11H7zM4 7v14h12");
const DATE_RANGE_OPTIONS: { value: string; label: string }[] = [
  { value: "3d", label: "Last 3 days" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "180d", label: "Last 180 days" },
];

function DashboardDetail({ title, icon, children, alwaysVisible, initiallyOpen = false }: {
  initiallyOpen?: boolean;
  title: string;
  icon: ReactNode;
  children: ReactNode;
  alwaysVisible: boolean;
}) {
  if (alwaysVisible) return <>{children}</>;
  return (
    <details open={initiallyOpen} className="group/detail min-w-0 shrink-0">
      <summary className="flex cursor-pointer list-none items-center gap-3 py-4 text-base font-semibold hover:text-[color:var(--atelier-primary)] [&::-webkit-details-marker]:hidden">
        {icon}
        {title}
        <ChevronDown aria-hidden size={18} className="ml-auto group-open/detail:rotate-180" />
      </summary>
      <div className="pb-5">{children}</div>
    </details>
  );
}

const DASHBOARD_TITLE_ROW =
  "mb-3 flex min-h-10 shrink-0 items-center gap-2 sm:mb-4 sm:min-h-[2.75rem] sm:gap-3";

const buckets = [...DISPLAY_COLUMNS.filter(column => column.displayKey !== "done"),
  { displayKey: "other", label: "Other" }];

function summarizeWorkload<T extends { status?: string }>(tasks: T[]) {
  const lists = new Map<string, T[]>();
  for (const task of tasks) {
    if (task.status === "done" || task.status === "cancelled") continue;
    const key = taskDisplayColumn(task.status).displayKey;
    if (!lists.has(key)) lists.set(key, []);
    lists.get(key)!.push(task);
  }
  return buckets.map(({ label, displayKey }) => {
    const tickets = lists.get(displayKey) ?? [];
    return { label, color: taskColumnAccentClassName(displayKey), sections: [{ label, tickets }], count: tickets.length };
  }).filter(group => group.count || group.label !== "Other");
}

function TicketList({ group, dismiss }: {
  group: ReturnType<typeof summarizeWorkload<DashboardTask>>[number];
  dismiss: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} aria-label={group.label}
      onCancel={dismiss}
      onClick={event => { if (event.target === ref.current) dismiss(); }}
      className="m-auto w-[92vw] max-w-lg overflow-hidden rounded-2xl bg-[color:var(--atelier-surface)] p-0 text-[color:var(--atelier-text)] shadow-2xl backdrop:bg-black/60">
      <div className="flex max-h-[80dvh] flex-col">
        <header className="flex shrink-0 items-center gap-2 px-5 py-3">
          <span className={"h-3 w-3 rounded-full " + group.color} />
          <h2 className="text-lg font-bold" style={{ fontFamily: "system-ui, sans-serif" }}>{group.label}</h2>
          <span className="text-sm tabular-nums text-[color:var(--atelier-text-muted)]">{group.count}</span>
          <button type="button" aria-label="Close ticket list" onClick={dismiss} className="ml-auto grid h-10 w-10 place-items-center rounded-full hover:bg-[color:var(--atelier-hover-soft)]">
            <X size={20} />
          </button>
        </header>
        <div className="overflow-y-auto overscroll-contain px-4 pb-4">
          {!group.count && <p className="p-3 text-sm">No tasks in this group.</p>}
          {group.sections.filter(section => section.tickets.length).map(({ label, tickets }) => (
            <section key={label} aria-label={label}>
              {label !== group.label && <h3 className="px-1 pb-2 pt-3 text-sm font-semibold" style={{ fontFamily: "inherit" }}>{label} · {tickets.length}</h3>}
              <ul className="space-y-2">
                {[...tickets].sort(compareBoardPriority).map(task => (
                  <li key={task.id}>
                    <a href={ticket(task.id)} onClick={dismiss} className="block rounded-xl bg-[color:var(--atelier-surface-muted)] p-4 hover:bg-[color:var(--atelier-hover-soft)] focus-visible:outline-offset-[-2px]">
                      <span className="block break-words text-base font-semibold">{task.title || "Untitled task"}</span>
                      <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[color:var(--atelier-text-muted)]">
                        {task.priority && <span className={task.priority === "p0" || task.priority === "p1" ? "font-bold text-[color:var(--atelier-danger)]" : ""}>
                          {task.priority === "p3" ? "Low" : task.priority === "p2" ? "Normal" : "High"} priority
                        </span>}
                        <span className="truncate">{task.assigneeIds?.join(", ") || "Unassigned"}</span>
                        {task.dueAt && Number.isFinite(Date.parse(task.dueAt)) && <span>Due {new Date(task.dueAt).toLocaleDateString()}</span>}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </dialog>
  );
}

function TeamWorkload({ tasks }: { tasks?: DashboardTask[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const groups = summarizeWorkload(tasks ?? []);
  const active = groups.find(group => group.label === selected);
  const total = groups.reduce((sum, group) => sum + group.count, 0);
  return (
    <section aria-label="Current workload" className="min-w-0 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex flex-wrap items-center gap-2 text-base font-semibold" style={{ fontFamily: "system-ui, sans-serif" }}>
          {tasks ? (
            <>
              <span className="text-4xl font-extrabold leading-none tracking-tight tabular-nums sm:text-5xl">{total.toLocaleString()}</span>
              <span>Open task{total === 1 ? "" : "s"}</span>
            </>
          ) : "Workload unavailable"}
        </h2>
        <a href="/tasks" className="shrink-0 text-sm font-semibold text-[color:var(--atelier-text-muted)] hover:underline">View tasks</a>
      </div>
      {total > 0 && (
        <>
          <div className="mt-1 flex gap-0.5">
            {groups.filter(group => group.count).map(({ label, color, count }) => (
              <button key={label} type="button" aria-haspopup="dialog" aria-label={`Show ${label} tasks (${count})`}
                onClick={() => setSelected(label)} style={{ flex: count }}
                className="group/segment min-w-1 py-2 hover:brightness-125">
                <span className={"block h-2 group-first/segment:rounded-l-full group-last/segment:rounded-r-full " + color} />
              </button>
            ))}
          </div>
          <ul className="grid grid-cols-2 gap-x-2 text-xs sm:flex sm:flex-wrap sm:gap-x-6">
            {groups.map(({ label, color, count }) => (
              <li key={label}>
                <button type="button" aria-haspopup="dialog" onClick={() => setSelected(label)} className="flex min-h-8 items-center gap-1.5 text-left hover:underline">
                  <span aria-hidden className={"h-2 w-2 shrink-0 rounded-full " + color} />
                  <span className="text-[color:var(--atelier-text-muted)]">{label}</span>
                  <strong className="tabular-nums">{count.toLocaleString()}</strong>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {active && <TicketList group={active} dismiss={() => setSelected(null)} />}
    </section>
  );
}
function AttentionCard({ items }: { items: {task:DashboardTask; reasons:string[]; due:number}[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const index = Math.max(0, items.findIndex(item => item.task.id === selected));
  if (!items.length) return null;
  const { task, reasons, due } = items[index];
  const approval = task.status === "needs_approval";
  const Icon = approval ? ClipboardCheck : task.status === "blocked" ? CircleSlash : Clock;
  const accent = approval ? "var(--atelier-warning)" : "var(--atelier-danger)";
  const move = (step: number) => setSelected(items[(index + step + items.length) % items.length].task.id);
  const button = "grid h-10 w-10 place-items-center rounded-full text-[color:var(--atelier-text-muted)] hover:bg-[color:var(--atelier-hover-soft)]";
  return (
    <section aria-label="Needs your attention" className="mb-3 shrink-0 rounded-2xl px-4 pb-4 pt-3 sm:px-5 sm:pb-5"
      style={{ background: `linear-gradient(115deg, color-mix(in srgb, ${accent} 15%, var(--atelier-surface)), var(--atelier-surface-muted))`, fontFamily: "system-ui, sans-serif" }}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold leading-tight" style={{ fontFamily: "inherit" }}>Needs your attention</h2>
        {items.length > 1 && (
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-sm font-semibold tabular-nums">{index + 1} of {items.length}</span>
            <button type="button" className={button} aria-label="Previous attention task" onClick={() => move(-1)}><ChevronLeft size={19} /></button>
            <button type="button" className={button} aria-label="Next attention task" onClick={() => move(1)}><ChevronRight size={19} /></button>
          </div>
        )}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <a href={ticket(task.id)} className="group mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-4">
          <span aria-hidden className="grid h-12 w-12 place-items-center rounded-full sm:h-16 sm:w-16"
            style={{ background: `color-mix(in srgb, ${accent} 16%, transparent)`, color: `color-mix(in srgb, ${accent} 75%, var(--atelier-text))` }}>
            <Icon className="h-6 w-6 sm:h-8 sm:w-8" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold" style={{ color: `color-mix(in srgb, ${accent} 65%, var(--atelier-text))` }}>
              {reasons.join(" · ")}
            </span>
            <span className="my-1 block break-words text-lg font-bold leading-tight tracking-tight sm:text-2xl">{task.title || "Untitled task"}</span>
            {Number.isFinite(due) && <span className="block text-sm text-[color:var(--atelier-text-muted)]">Due {new Date(due).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</span>}
          </span>
          <span className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[color:var(--atelier-text)] px-4 py-3 text-sm font-bold text-[color:var(--atelier-bg)] group-hover:underline sm:col-span-1">
            {approval ? "Review request" : "Open task"} <ArrowRight size={16} aria-hidden />
          </span>
        </a>
      </div>
    </section>
  );
}



function HappeningNow({tasks,live}: {tasks: DashboardTask[];live?:Live}) {
  const [selected, select] = useState<string>();
  const working = tasks.filter(t => t.status === "in_progress").map(task => ({
    task, names: task.assigneeIds,
  })).sort((a, b) => b.names.length - a.names.length);
  if(live) working.unshift({task:{id:live.id,title:live.name,name:live.name,status:"in_progress",kind:"live",assigneeIds:[]},names:["Main",live.role].filter(Boolean)});
  const index = Math.max(0, working.findIndex(w => w.task.id === selected));
  const item = working[index];
  const names = item?.names ?? [];
  const move = (delta: number) => select(working[(index + delta + working.length) % working.length].task.id);
  const button = "grid h-10 w-10 place-items-center rounded-full hover:bg-[color:var(--atelier-hover-soft)]";
  return <section aria-label="Happening now" className="mb-3 shrink-0 rounded-2xl p-4 sm:p-5"
    style={{background:"linear-gradient(115deg, color-mix(in srgb, var(--atelier-success) 14%, var(--atelier-surface)), var(--atelier-surface-muted))", fontFamily:"system-ui, sans-serif"}}>
    <div className="flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-sm font-bold sm:text-base" style={{fontFamily:"inherit"}}>
        {item && <span aria-hidden className="h-2 w-2 rounded-full bg-[color:var(--atelier-success)] motion-safe:animate-pulse"/>}
        Happening now
      </h2>
      {working.length > 1 && <div className="flex shrink-0 items-center text-sm tabular-nums">
        <span className="hidden sm:inline">{index+1} of {working.length}</span>
        <button type="button" className={button} onClick={()=>move(-1)} aria-label="Previous active task"><ChevronLeft size={18}/></button>
        <button type="button" className={button} onClick={()=>move(1)} aria-label="Next active task"><ChevronRight size={18}/></button>
      </div>}
    </div>
    {item ? <a href={item.task.kind==="live"?"/?run="+encodeURIComponent(item.task.id):ticket(item.task.id)} className="group mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex sm:gap-4">
      {names.length > 0 && <span aria-hidden className="col-span-2 flex -space-x-3">
        {names.slice(0,3).map((name,i) => <span key={i} className="grid h-10 w-10 sm:h-12 sm:w-12 place-items-center rounded-full text-lg font-bold ring-2 ring-[color:var(--atelier-surface)]"
          style={{marginLeft:i ? -10 : 0,backgroundColor:"color-mix(in srgb, var(--atelier-"+["primary","success","warning"][i]+") 35%, var(--atelier-surface))"}}>{name.slice(0,1).toUpperCase()}</span>)}
      </span>}
      <span className="min-w-0 flex-1" aria-live="polite" aria-atomic="true">
        <span className="block break-words text-sm font-medium">{names.length ? names.slice(0,3).join(" + ") + (names.length>3 ? " + " + (names.length-3) + " more" : "") : "In progress"}</span>
        <span className="mt-1 block break-words text-lg font-bold leading-tight group-hover:underline sm:text-2xl">{item.task.title || "Untitled task"}</span>
      </span>
      <ArrowRight aria-hidden size={20}/>
    </a> : <div className="mt-3 flex items-center gap-3"><Check aria-hidden size={20}/>No tasks in progress</div>}
  </section>;
}

export function DashboardHome({entries,dailyTokens,activeDelegations}:{activeDelegations:Live[];entries:Entry[];dailyTokens:{day:string,tokens:number}[]}) {
  const [now,setNow]=useState(Date.now);
  const [dateRange,setDateRange]=useState("7d");
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),60000);return ()=>clearInterval(timer)},[]);
  const days=Number.parseInt(dateRange,10);
  const first=new Date(now-(days-1)*86400000).toISOString().slice(0,10);
  const last=new Date(now).toISOString().slice(0,10);
  const usage=dailyTokens.filter(point=>point.day>=first&&point.day<=last);
  const live=activeDelegations[0];
  const agents=[{id:"main",name:"Main agent",agent:"main"},...entries.filter(row=>row.kind==="delegation")];
  const names=new Map(agents.map(a=>[a.id,a.name])); names.set("owner","Owner");
  const tasks:DashboardTask[]=entries.filter(row=>row.kind==="task").map(row=>({
    ...row,title:row.name,status:row.status==="open"?"inbox":row.status==="doing"?"in_progress":row.status,
    assigneeIds:(row.assigneeIds ?? (row.assignee?[row.assignee]:[])).map(id=>names.get(id)??"Unknown agent")
  }));
  const artifacts=entries.filter(t=>t.kind==="artifact");
  const week=7*86400000;
  let current=0,previous=0,undated=0;
  const attention:{task:DashboardTask;reasons:string[];due:number}[]=[];
  for(const task of tasks){
    if(task.status==="done"){
      const age=now-Date.parse(task.completedAt??"");
      if(!Number.isFinite(age)||age<0)undated++;
      else if(age<week)current++;
      else if(age<2*week)previous++;
      continue;
    }
    const due=Date.parse(task.dueAt??"");
    const reasons=[];
    if(task.status==="needs_approval")reasons.push("Approval");
    if(task.status==="blocked")reasons.push("Blocked");
    if(due<now)reasons.push("Overdue");
    if(reasons.length)attention.push({task,reasons,due:Number.isFinite(due)?due:Infinity});
  }
  attention.sort((a,b)=>a.due-b.due);
  return <div className="sat-home">
    <header className={DASHBOARD_TITLE_ROW}>
      <h1 className="min-w-0 flex-1 truncate text-xl font-semibold tracking-tight sm:text-2xl">Dashboard</h1>
      <div className="w-[168px]"><PillDropdownSelect value={dateRange} options={DATE_RANGE_OPTIONS}
        aria-label="Filter widgets by date range" keyboardNavigation onChange={setDateRange}/></div>
    </header>
    {!tasks.length && !live ? (
          <div className="dashboard-first rounded-2xl bg-[color:var(--atelier-surface-muted)] p-6 sm:p-8">
            <h2 className="text-2xl font-bold" style={{ fontFamily: "system-ui, sans-serif" }}>Give your team a first task</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-[color:var(--atelier-text-muted)]">
              Describe what you want done and choose an agent. You’ll see progress here.
            </p>
            <a href="/tasks?new=1"
              className="inline-block mt-5 rounded-xl bg-[color:var(--atelier-text)] px-5 py-3 text-sm font-bold text-[color:var(--atelier-bg)]">
              Create a task
            </a>
          </div>
    ) : <>
      {attention.length ? <AttentionCard items={attention}/> : <HappeningNow tasks={tasks} live={live}/>}
      <TeamWorkload tasks={tasks}/>
      <section aria-label="Completed tasks" className="min-w-0 shrink-0 rounded-xl bg-[color:color-mix(in_srgb,var(--atelier-surface-muted)_55%,transparent)] px-4 py-3 sm:px-5"
        style={{ fontFamily: "system-ui, sans-serif" }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <strong className="text-3xl font-bold leading-none tracking-tight tabular-nums sm:text-4xl">{current.toLocaleString()}</strong>
            <div>
              <h3 className="text-sm font-semibold sm:text-base" style={{ fontFamily: "inherit" }}>Completed<span className="hidden sm:inline"> tasks</span></h3>
              <span className={muted}>Last 7 days</span>
            </div>
          </div>
          <div className="flex flex-col items-end text-[color:var(--atelier-text-muted)]">
            <strong className="text-xl leading-tight tabular-nums">{previous.toLocaleString()}</strong>
            <span className="text-xs">Last week</span>
          </div>
        </div>
        {undated > 0 && <p className={`mt-2 ${muted}`}>{undated} without a valid date excluded</p>}
      </section>
    </>}
    <DailyTokens series={usage} days={days} end={now}/>
    <section aria-label="Your team" className="min-w-0">
      <a href="/agents" className="text-xs font-bold uppercase tracking-[0.14em] text-[color:var(--atelier-text-soft)] hover:underline">Your team · {agents.length}</a>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:thin]">
        {agents.map(agent=>{
          const active=activeDelegations.some(row=>row.operationId===agent.id || (!row.operationId&&row.name===agent.name));
          return <a key={agent.id} href={detailUrl(agent.id)} aria-label={"Open agent "+agent.name}
            className={"group relative flex min-w-[13.5rem] max-w-[16rem] shrink-0 items-center gap-2 overflow-hidden rounded-xl px-2.5 py-2 transition-colors duration-200 "+
              (active?"bg-[color:color-mix(in_srgb,var(--atelier-primary)_12%,var(--atelier-surface))] text-[color:var(--atelier-text)]":"bg-[color:var(--atelier-surface-muted)] text-[color:var(--atelier-text-muted)] hover:bg-[color:var(--atelier-hover-soft)]")}>
            <AgentAvatar agentId={agent.agent||agent.id} size="md"/>
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{agent.name}</span>
            {active&&<span className="text-xs">Working</span>}<ArrowRight size={16}/>
          </a>
        })}
      </div>
    </section>
    {!!tasks.length&&<DashboardDetail title="Recent tasks" icon={<ListChecks size={19}/>} alwaysVisible={false}>
      {tasks.slice(0,5).map(t=><a className="sat-row" href={ticket(t.id)} key={t.id}>
        <span className="flex items-center gap-3"><TaskActivityIcon status={taskDisplayColumn(t.status).displayKey}/><span>{t.name}<small className="block">{taskDisplayColumn(t.status).label}</small></span></span>
      </a>)}
    </DashboardDetail>}
    {!!artifacts.length&&<DashboardDetail title={"Artifacts · "+artifacts.length} icon={<Files size={19}/>} alwaysVisible={false}>
      {artifacts.slice(0,5).map(t=><a className="sat-row" href="/artifacts" key={t.id}>{t.name}</a>)}
    </DashboardDetail>}
  </div>
}
