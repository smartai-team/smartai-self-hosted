import "./factories/agentWizard"
import "./chat"
import {Skills} from "./skills"
import { ConnectorBrandMark } from "./components/connectors/ConnectorBrandMark"
import { DashboardHome, type Entry } from "./DashboardHome"
import { useRef, useEffect, useState, useSyncExternalStore } from "react"
import { createRoot } from "react-dom/client"
import { UiButton, PillDropdownSelect } from "./components/ui"
import * as Nav from "./components/navigation"
import {bootstrapGlobalDesignSystem, setGlobalDesignSystem,COLOR_PRESET_OPTIONS,FONT_PRESET_OPTIONS} from "./lib/designSystem"
const design=bootstrapGlobalDesignSystem()
const root=document.documentElement
const themeKey="mc.theme.v1"
const sidebarKey="mc.desktopSidebar.expanded.v1"
const path=location.pathname
const active=["/computer","/connectors"].includes(path)?"/context":["/workflows","/pulses"].includes(path)?"/automations":path==="/operations"?"/settings":path==="/" ? "/chat" : path.startsWith("/tasks/") ? "/tasks" : path
type Mode = "system" | "light" | "dark"
const os = matchMedia("(prefers-color-scheme: dark)")
const readMode = (value: string | null): Mode => value === "dark" || value === "light" ? value : "system"
let preference = readMode(localStorage.getItem(themeKey))
const subscribers = new Set<() => void>()
const subscribe = (listener: () => void) => {
 subscribers.add(listener)
 return () => subscribers.delete(listener)
}
function updateTheme() {
 const resolved = preference === "system" ? (os.matches ? "dark" : "light") : preference
 root.dataset.theme = resolved
 for (const listener of subscribers) listener()
}
function chooseTheme(mode: Mode) {
 preference = mode
 if (mode === "system") localStorage.removeItem(themeKey)
 else localStorage.setItem(themeKey, mode)
 updateTheme()
}
os.addEventListener("change", updateTheme)
window.addEventListener("storage", event => {
 if (event.key === themeKey || event.key === null) {
  preference = readMode(localStorage.getItem(themeKey))
  updateTheme()
 }
})
// The installer runs on a temporary loopback port. Carry only the appearance choice.
const handoff = path === "/chat" && /^#sat-theme=(light|dark|system)$/.exec(location.hash)
if (handoff) {
 history.replaceState(history.state, "", path + location.search)
 chooseTheme(readMode(handoff[1]))
} else updateTheme()
const pages=[
 ["Dashboard","dashboard",Nav.DashboardNavIcon],
 ["Agents","agents",Nav.AgentsNavIcon],
 ["Chat","chat",Nav.ChatNavIcon],
 ["Tasks","tasks",TasksIcon],
 ["Factories","factories",Nav.FactoryNavIcon],
 ["Build","build",Nav.BuildNavIcon],
 ["Imagine","imagine",Nav.ImagineNavIcon],
 ["Artifacts","artifacts",Nav.ArtifactsNavIcon],
 ["Automations","automations",Nav.WorkflowsNavIcon],
 ["Context","context",Nav.ContextNavIcon],
 ["Skills","skills",Nav.SkillsNavIcon]
] as const
function Glyph({d}:{d:string}){return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>}
import {AccountRows,menuBox} from "./components/AccountRows"
function Account({night,navClass}:{night:boolean,navClass:string}){
 const [open,setOpen]=useState(false)
 const wrapper=useRef<HTMLDivElement>(null)
 const toggle=useRef<HTMLButtonElement>(null)
 useEffect(()=>{
  if(!open)return
  const close=(e:Event)=>{if(!wrapper.current?.contains(e.target as Node))setOpen(false)}
  document.addEventListener("pointerdown",close)
  document.addEventListener("focusin",close)
  wrapper.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus()
  return ()=>{document.removeEventListener("pointerdown",close);document.removeEventListener("focusin",close)}
 },[open])
 return <div className="sat-account" ref={wrapper} onKeyDown={event=>{
  if(open&&event.key==="Escape"){
    event.stopPropagation();setOpen(false);toggle.current?.focus()
  }
  if(!["ArrowUp","ArrowDown","Home","End"].includes(event.key))return
  event.preventDefault()
  if(!open){setOpen(true);return}
  const items=Array.from(wrapper.current!.querySelectorAll<HTMLElement>('[role^="menuitem"]'))
  const i=items.indexOf(document.activeElement as HTMLElement)
  items[event.key==="Home"?0:event.key==="End"?items.length-1:(i+(event.key==="ArrowDown"?1:-1)+items.length)%items.length]?.focus()
 }}>
 <button ref={toggle} className={navClass} title="Owner · Self-hosted" aria-label="Account menu for Owner" aria-haspopup="menu" aria-expanded={open} aria-current={active==="/settings"?"page":undefined} onClick={()=>setOpen(v=>!v)}>
  <b aria-hidden="true">O</b><span>Owner</span>
 </button>
 {open&&<div className={menuBox} role="menu" aria-label="Account">
  <div className="px-3 py-2 text-sm font-semibold">Owner<small>Self-hosted</small></div>
  <AccountRows isDarkTheme={night} onToggleTheme={()=>chooseTheme(night?"light":"dark")}/>
 </div>}
 </div>
}
const factoryKey="sat.factories.sidebar"
import {useRecords, fresh} from "./collections"
import {TaskCreateModal} from "./tasks/TaskCreateModal"
import {MC_CTA_PRIMARY_NAV_BLOCK_BASE} from "./lib/mcCtaClasses"
import {PageTitleWithInfo} from "./skills/PageTitleWithInfo"

function QuickTask({close}:{close:()=>void}){
 const {data,...actions}=useRecords()
 const [item]=useState(()=>({...fresh("task"),status:"open",priority:"p2",needsApproval:false,dueAt:null,projectId:null}))
 if(!data) return <div role="status" className="sat-loading-task">{actions.error||"Loading…"}<button onClick={close}>Cancel</button></div>
 return <TaskCreateModal {...actions} entries={data.entries} item={item} onClose={close} save={async draft=>{
  const saved=await actions.save(draft)
  if(saved) window.dispatchEvent(new Event("sat:task-saved"))
  return saved
 }}/>
}
function Navigation(){
 const [creating,create]=useState(false)
 const [saved,notify]=useState(false)
 useEffect(()=>{
  let timer:number
  const receipt=()=>{notify(true);clearTimeout(timer);timer=window.setTimeout(()=>notify(false),4500)}
  window.addEventListener("sat:task-saved",receipt)
  return ()=>{clearTimeout(timer);window.removeEventListener("sat:task-saved",receipt)}
 },[])
 const newTask=()=>{setOpen(false);create(true)}
 const [factory,setFactory]=useState(localStorage.getItem(factoryKey)??"tasks")
 useEffect(()=>{
   const sync=()=>setFactory(localStorage.getItem(factoryKey)??"tasks")
   window.addEventListener("sat:navigation",sync)
   return ()=>window.removeEventListener("sat:navigation",sync)
 },[])
 const ordered=pages.filter(([,key])=>String(key)!=="factories")
 const item=pages.find(([,key])=>key==="factories")!
 if(factory!=="hidden"){
 const index=ordered.findIndex(([,key])=>key===(["connectors","computer"].includes(factory)?"context":factory))
 ordered.splice(index>=0||factory==="first"?index+1:4,0,item)
 }
 const [expanded,setExpanded]=useState(localStorage.getItem(sidebarKey)!=="0")
 const [open,setOpen]=useState(false)
 const night = useSyncExternalStore(subscribe, () => root.dataset.theme === "dark")
 const navClass=Nav.sidebar(expanded||open,night,"")
 useEffect(()=>{
  root.dataset.compact=String(!expanded);localStorage.setItem(sidebarKey,expanded?"1":"0")
 },[expanded])
 useEffect(()=>{const close=(e:KeyboardEvent)=>{if(e.key==="Escape")setOpen(false)}
 window.addEventListener("keydown",close); return ()=>window.removeEventListener("keydown",close)},[])
 const name=path==="/computer"?"Agent Computer":active==="/settings"?"Settings":pages.find(([,key])=>active==="/"+key)?.[0]??"Smart AI Teams"
 document.title=name+" · Smart AI Teams"
 const link=([label,key,Icon]:typeof pages[number])=>{
   const current=active==="/"+key||(key==="factories"&&path==="/factory")
   return <a href={key==="context"?"/context?tab=connectors":"/"+key} key={key} title={label} aria-current={current?"page":undefined} aria-label={label} className={navClass(current,"sidebar:/"+key)}>
    <Icon/><span>{label}</span></a>
 }
 const split=ordered.findIndex(([,key])=>key==="context")
 return <>
 <div className="sat-mobile"><button aria-label="Open menu" aria-expanded={open} onClick={()=>setOpen(true)}><Glyph d="M3 6H21M3 12H21M3 18H21"/></button>{name}<button className="ml-auto" onClick={newTask} aria-label="New Task"><Glyph d="M5 12H19M12 5V19"/></button></div>
 {open&&<button className="sat-shade" aria-label="Close menu" onClick={()=>setOpen(false)}/>}
 <aside data-mc-sidebar="" className={open?"visible-nav":""}>
 <div className="sat-brand"><img src="/logo.png" alt="" width="36" height="36"/><strong>Smart AI Team</strong>
 <button aria-label={open?"Close sidebar":expanded?"Collapse sidebar":"Expand sidebar"} onClick={()=>{if(open)setOpen(false);else setExpanded(!expanded)}}>
 {expanded||open?<Nav.ChevronLeftIcon/>:<Nav.ChevronRightIcon/>}</button></div>
 <nav aria-label="Workspace">{ordered.slice(0,split).map(link)}</nav>
 <div className="sat-quick"><button type="button" aria-label="New Task" title="New Task" className={MC_CTA_PRIMARY_NAV_BLOCK_BASE+" w-full gap-2 px-4"} onClick={newTask}>＋<span>New Task</span></button></div>
 <nav aria-label="Workspace tools">{ordered.slice(split).map(link)}</nav>
 <Account key={String(open)} night={night} navClass={navClass(active==="/settings","sidebar:/profile")}/>
 </aside>
 {creating&&<QuickTask close={()=>create(false)}/>}
 {saved&&<div role="status" className="sat-loading-task"><a href="/tasks">Task created · View tasks</a></div>}
 </>

}
import {tabClass} from "./components/SettingsTabs"
import {SettingsAdvancedCollapsible} from "./components/SettingsAdvancedCollapsible"
function SettingsTabs(){
 const current=()=>location.hash==="#advanced"?"advanced":"models"
 const [tab,set]=useState(current)
 useEffect(()=>{
  const update=()=>set(current())
  addEventListener("hashchange",update)
  return ()=>removeEventListener("hashchange",update)
 },[])
 useEffect(()=>{
  document.getElementById("model-panel")!.hidden=tab!=="models"
  document.getElementById("appearance")!.hidden=tab!=="advanced"
 },[tab])
 return <><div className="flex flex-wrap items-center gap-2" role="group" aria-label="Settings">
  {(["Models","Advanced"] as const).map(label=><button key={label} type="button" aria-pressed={tab===label.toLowerCase()} className={tabClass(tab===label.toLowerCase())} onClick={()=>{location.hash=label.toLowerCase()}}>{label}</button>)}
 </div>
 {tab==="advanced"&&<a className="text-sm font-semibold" href="/chat#preferences">Chat settings →</a>}
 {tab==="models"&&<PageTitleWithInfo title="Models" info="Choose a model and runtime configured on this server."/>}</>
}
function Appearance(){
 const [expanded,expand]=useState(true)
 const mode = useSyncExternalStore(subscribe, () => preference)
 const [palette,choose]=useState<string>(design.colorPresetId)
 const [font,type]=useState<string>(design.fontPresetId)
 return <section>
 <PageTitleWithInfo title="Advanced" info="Customize workspace behavior, appearance and navigation."/>
 <SettingsAdvancedCollapsible title="Customize" open={expanded} onToggle={()=>expand(!expanded)}>
 <h2>Appearance</h2>
 <label>Theme
   <select aria-label="Theme" value={mode} onChange={e=>chooseTheme(readMode(e.target.value))}>
     <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
   </select>
 </label>
 <div className="sat-options">
 <PillDropdownSelect placement="auto" keyboardNavigation aria-label="Color preset" value={palette} onChange={v=>choose(setGlobalDesignSystem({colorPresetId:v as typeof design.colorPresetId}).colorPresetId)} options={COLOR_PRESET_OPTIONS.map(({id,label})=>({value:id,label}))}/>
 <PillDropdownSelect placement="auto" keyboardNavigation aria-label="Typography" value={font} onChange={v=>type(setGlobalDesignSystem({fontPresetId:v as typeof design.fontPresetId}).fontPresetId)} options={FONT_PRESET_OPTIONS.map(({id,label})=>({value:id,label}))}/>
 </div>
 <label>Factories in sidebar
   <select defaultValue={localStorage.getItem(factoryKey)??"tasks"} onChange={e=>{
     localStorage.setItem(factoryKey,e.target.value);window.dispatchEvent(new Event("sat:navigation"))
   }}>
     <option value="hidden">Hidden</option><option value="first">First</option>
     {pages.filter(([,key])=>key!=="factories").map(([label,key])=><option key={key} value={key}>After {label}</option>)}
   </select>
 </label>
 </SettingsAdvancedCollapsible>
 <a className="sat-row" href="/operations">Work &amp; automations</a>
 </section>
}
type Data={runs:{id:string,prompt:string,status:string,feature:string}[],entries:Entry[],activeDelegations:{id:string;name:string;role:string}[],dailyTokens:{day:string,tokens:number}[],schedules:unknown[],runtime:string}
function Dashboard(){
 const [generation,refresh]=useState(0)
 useEffect(()=>{const update=()=>refresh(n=>n+1);addEventListener("sat:task-saved",update);return ()=>removeEventListener("sat:task-saved",update)},[])
 const [data,set]=useState<Data>()
 const [failed,fail]=useState(false)
 useEffect(()=>{
 const c=new AbortController()
 fail(false)
 Promise.all(["workspace","operations?dashboard=1"].map(async key=>{
 const r=await fetch("/api/"+key,{signal:c.signal});if(!r.ok)throw Error();return r.json()
 })).then(([workspace,operations])=>{if(!c.signal.aborted)set({...workspace,...operations})}).catch(()=>{if(!c.signal.aborted)fail(true)})
 return ()=>c.abort()
 },[generation])
 useEffect(()=>{
   if(!data?.activeDelegations.length)return
   const controller = new AbortController()
   const timer = setTimeout(async()=>{
     try {
       const r=await fetch("/api/operations?dashboard=1",{signal:controller.signal})
       if(!r.ok)throw Error()
       const next=await r.json()
       set(old=>old && {...old,...next})
     }catch{
       if(!controller.signal.aborted)set(old=>old && {...old,activeDelegations:[]})
     }
   },15000)
   return ()=>{clearTimeout(timer);controller.abort()}
 },[data])
 if(failed)return <p role="alert">Unable to load the workspace. Reload to try again.</p>
 if(!data)return <p role="status">Loading dashboard…</p>
 return <><DashboardHome entries={data.entries} dailyTokens={data.dailyTokens} activeDelegations={data.activeDelegations}/>
 <details className="mt-6"><summary className="cursor-pointer font-semibold">Automations and recent runs</summary>
 <a className="sat-row" href="/automations?tab=scheduled-jobs">{data.schedules.length} active schedules</a>
 {data.runs.slice(0,8).map(r=><a key={r.id} className="sat-row" href={"/?run="+encodeURIComponent(r.id)}>{r.prompt}<small>{r.feature} · {r.status}</small></a>)}</details></>
}
function mount(id:string,content:React.ReactNode){const element=document.getElementById(id);if(element)createRoot(element).render(content)}
import {AgentAvatar} from "./agents/AgentAvatar"
import { Agents } from "./agents"
mount("navigation",<Navigation/>)
if(path==="/skills") mount("skill-view",<Skills/>)
if (path==="/agents") mount("agent-view",<Agents/>)
import {EmptyChat} from "./components/CollectionViews"
if(active==="/chat")mount("chat-intro",<EmptyChat onStart={()=>{
 const prompt=document.querySelector<HTMLTextAreaElement>("#prompt")!
 if(!prompt.value)prompt.value="Give me a quick tour of what you can do"
 prompt.dispatchEvent(new Event("input"))
 prompt.focus()
 prompt.scrollIntoView({block:"center"})
}}/>)
import { Automations, createDraft } from "./automations"
import {LocalRunHistory} from "./automations/LocalRunHistory"
import { AutomationHeader } from "./automations/AutomationHeader"
if (active === "/automations") {
 const requested = path === "/automations" ? new URLSearchParams(location.search).get("tab") : path.slice(1)
 const tab = requested === "workflows" || requested === "scheduled-jobs" ? requested : "pulses"
 mount("automation-header", <AutomationHeader tab={tab} onCreate={() => createDraft()}/>)
 mount("recent-automation-runs",<LocalRunHistory tab={tab}/>)
 mount("workflow-intro", <Automations tab={tab}/>)
}
import {LocalProviders} from "./context/LocalProviders"
if(path==="/settings"){
 mount("provider-directory",<LocalProviders/>)
 document.getElementById("setup-title")?.classList.add("sat-runtime-heading")
 mount("settings-tabs",<SettingsTabs/>)
 mount("appearance",<Appearance/>)
}
if(path==="/dashboard") mount("overview",<Dashboard/>)
import {SendIcon} from "./chat/CloudComposer"
mount("run-button",<UiButton variant="primary" id="submit" type="submit" title={active==="/chat"?"Send message":undefined}>
 {active==="/chat"?<><SendIcon/><span className="sr-only">Send</span></>:active==="/imagine"?"Generate":active==="/build"?"Build":"Run"}
</UiButton>)

import {Collection,FactoryOverview} from "./collections"
mount("collection",<Collection/>)
if (path==="/factories") mount("factory-overview",<FactoryOverview/>)

// WKWebView does not present window.confirm without a native delegate.
function ask(message:string):Promise<boolean>{
 return new Promise(resolve=>{
  const dialog=document.createElement("dialog")
  dialog.setAttribute("aria-label","Confirm change")
  const description=document.createElement("p")
  description.textContent=message
  dialog.append(description)
  for (const label of ["Cancel","Confirm"]) {
   const button=document.createElement("button")
   button.type="button"
   button.textContent=label
   button.onclick=()=>dialog.close(label)
   dialog.append(button)
  }
  dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue==="Confirm")}
  document.querySelector("main")!.append(dialog)
  dialog.showModal()
 })
}
Object.assign(window,{satConfirm:ask})

import {TasksIcon} from "./components/TasksIcon"
import {ImagineCreateTitle} from "./components/ImagineCreateTitle"
if(path==="/imagine")mount("creation-title",<ImagineCreateTitle active mode="image"/>)

type Step={name:string,agent:string,instructions:string,agentModel?:string}
type AgentOptions={models:{id:string,label:string}[],agents:(Step & {id:string})[]}
function StepEditor(){
 const blank=()=>({name:"",agent:"",instructions:""})
 const [steps,replace]=useState<Step[]>([blank()])
 const readOptions=():AgentOptions=>(window as any).satAgentOptions||{models:[],agents:[]}
 const [options,setOptions]=useState(readOptions)
 useEffect(()=>{
   const load=()=>setOptions(readOptions())
   window.addEventListener("sat:agent-options",load)
   load()
   return ()=>window.removeEventListener("sat:agent-options",load)
 },[])
 const [active,select]=useState(0)
 function change(next:Step[],index:number){
  replace(next);select(index)
  const data=document.getElementById("steps-json") as HTMLInputElement
  data.value=JSON.stringify(next)
 }
 useEffect(()=>{
  const load=(e:Event)=>change((e as CustomEvent).detail??[blank()],0)
  const initial=(document.getElementById("steps-json") as HTMLInputElement).value
  if(initial&&JSON.parse(initial).length)change(JSON.parse(initial),0)
  window.addEventListener("sat:steps",load)
  return ()=>window.removeEventListener("sat:steps",load)
 },[])
 const step=steps[active]
 function field(key:keyof Step){return {value:step[key],onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>change(steps.map((s,i)=>i===active?{...s,[key]:e.target.value}:s),active)}}
 function move(to:number){
  const copy=[...steps];copy.splice(active,1);copy.splice(to,0,step);change(copy,to)
 }
 return <div className="sf-flow-scroll">
  <ol className="sf-runtime-flow" aria-label="Steps">{steps.map((s,i)=><li key={i} data-active={i===active}>
  <button className="sf-flow-node" type="button" aria-pressed={i===active} onClick={()=>select(i)}>
   <span className="sf-flow-node-icon">{s.agent ? <AgentAvatar agentId={s.agent} size="sm"/> : i+1}</span><strong>{s.name||"Name this step"}</strong>
   <small>{s.agent?"@"+s.agent:"Assign a role"}</small>
  </button>{i<steps.length-1&&<span className="sf-flow-arrow">→</span>}</li>)}</ol>
  <div className="step-tools">
   <UiButton type="button" size="sm" disabled={steps.length===8} onClick={()=>change([...steps,blank()],steps.length)}>Add step</UiButton>
   <UiButton type="button" size="sm" disabled={!active} onClick={()=>move(active-1)}>Move earlier</UiButton>
   <UiButton type="button" size="sm" disabled={active===steps.length-1} onClick={()=>move(active+1)}>Move later</UiButton>
   <UiButton type="button" size="sm" disabled={steps.length===1} onClick={async()=>{
    if(await ask("Remove this step from the draft?"))change(steps.filter((_,i)=>i!==active),Math.max(0,active-1))
   }}>Remove step</UiButton>
  </div>
  <label>Step name<input required maxLength={64} {...field("name")}/></label>
  <label>Agent role<input required maxLength={64} pattern={"[a-z0-9][a-z0-9_\\-]*"} placeholder="researcher" {...field("agent")}/></label>
  {options.agents.length>0&&<label>Copy a saved agent’s role and model
   <select value="" onChange={e=>{
    const choice=options.agents.find(a=>a.id===e.target.value)
    if(choice)change(steps.map((s,i)=>i===active?{...s,agent:choice.agent,agentModel:choice.agentModel}:s),active)
   }}><option value="">Choose an agent…</option>{options.agents.map(a=><option key={a.id} value={a.id}>{a.name} · {options.models.find(m=>m.id===a.agentModel)?.label||(a.agentModel?"Unavailable":"Workspace default")}</option>)}</select>
  </label>}
  <label>Provider and model
   <select id="step-model" aria-describedby="step-model-note" value={step.agentModel||""} onChange={e=>change(steps.map((s,i)=>i===active?{...s,agentModel:e.target.value||undefined}:s),active)}>
    <option value="">Workspace default</option>
    {step.agentModel&&!options.models.some(m=>m.id===step.agentModel)&&<option value={step.agentModel}>{step.agentModel} · unavailable</option>}
    {options.models.map(m=><option key={m.id} value={m.id}>{m.label}</option>)}
   </select>
  </label>
  <small id="step-model-note">Selected models use Lightweight. Providers may receive the brief, instructions and previous results. Factory intake and review use the workspace default. API usage is billed separately.</small>
  <label>Step instructions<textarea required rows={4} maxLength={2500} {...field("instructions")}/></label>
 </div>
}
if(["/factories","/workflows","/automations","/operations"].includes(path)) mount("steps",<StepEditor/>)

import {Files} from "./context/Files"
import {Dialog} from "./collections"
import {connectorLabels} from "./lib/connectorDisplay"

const contextTab=path==="/computer"?"computer":new URLSearchParams(location.search).get("tab")==="files"?"files":"connectors"
function ContextHeader(){
 return <><div className="flex items-center justify-between flex-wrap gap-3 mb-4">
  <PageTitleWithInfo title="Context" info="Use your local files and approved connectors. Your AI provider receives the data returned by a connector when you run it."/>
  {contextTab==="connectors"&&<UiButton onClick={()=>document.getElementById("new-entry")?.click()}>＋ New connector</UiButton>}
 </div><div className="sat-context-tabs flex flex-wrap items-center gap-2">
 {(["connectors","files","computer"] as const).map((key,i)=>
  <a key={key} className={tabClass(contextTab===key)} aria-current={key===contextTab?"page":undefined}
    href={key==="computer"?"/computer":"/context?tab="+key}>{["Connectors","Files","Agent Computer"][i]}</a>)}
 </div></>
}

type Integration={id:string,title:string,category:string,status:"configured"|"connected"|"authorize"|"setup"}
function Connectors(){
 const [list,setList]=useState<Integration[]>([])
 const [term,search]=useState("")
 const [error,report]=useState("")
 const [busy,setBusy]=useState(false)
 useEffect(()=>{fetch("/api/connectors").then(r=>{if(!r.ok)throw Error();return r.json()}).then(setList).catch(()=>report("Check the connector configuration on your server."))},[])
 async function link(id:string,remove=false){
   if(remove&&!await ask("Remove the saved credentials? Scheduled reads will stop working. Revoke access at your provider as well."))return
   setBusy(true)
   try{
    const r=await fetch("/api/oauth/"+(remove?"disconnect":"begin"),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})})
    if(!r.ok)throw Error()
    if(remove)location.reload()
    else location.assign((await r.json()).url)
   }catch{report("Open Connectors in your browser at the configured HTTPS address and try again.");setBusy(false)}
 }
 const [category,filter]=useState("")
 const [sort,order]=useState("asc")
 const [filters,expand]=useState(false)
 const [connected,restrict]=useState(false)
 const [setup,configure]=useState<Integration|null>(null)
 const matches=list.filter(c=>(!category||category===c.category)&&
  (!connected||["connected","configured"].includes(c.status))&&
  [c.title,c.category,c.id,connectorLabels[c.id]].join(" ").toLowerCase().includes(term.trim().toLowerCase())
 ).sort((a,b)=>(sort==="asc"?1:-1)*a.title.localeCompare(b.title))
 return <div>
 <div className="sat-catalog-search">
  <input type="search" aria-label="Search connectors" placeholder="Search connectors, categories, or capabilities…" value={term} onChange={e=>search(e.target.value)}/>
  <PillDropdownSelect placement="auto" keyboardNavigation aria-label="Sort connectors" value={sort} onChange={order}
    options={[{value:"asc",label:"Name A to Z"},{value:"desc",label:"Name Z to A"}]}/>
  <button type="button" aria-expanded={filters} className={tabClass(filters||!!category)} onClick={()=>expand(!filters)}>Filter{category?" · "+category:""}</button>
  <button type="button" aria-pressed={connected} className={tabClass(connected)} onClick={()=>restrict(!connected)}>Connected Only</button>
  {filters&&<PillDropdownSelect placement="auto" keyboardNavigation aria-label="Connector category" value={category||"*"} onChange={v=>filter(v==="*"?"":v)}
   options={[{value:"*",label:"All categories"},...Array.from(new Set(list.map(c=>c.category))).sort().map(value=>({value,label:value}))]}/>}
 </div>
 <small role="status">Showing {matches.length} of {list.length} catalog entries.</small>
 {setup&&<Dialog title={"Set up "+setup.title} onClose={()=>configure(null)}>
  <p>Ask your server administrator to add an approved HTTPS read endpoint for <code>{setup.id}</code> to the file mounted at <code>SAT_CONNECTORS_FILE</code>.</p>
  <p>Keep credentials on the server. When you run this connector, the selected AI provider receives the response.</p>
  <UiButton onClick={()=>configure(null)}>Done</UiButton>
 </Dialog>}
 {error&&<p role="alert">{error}</p>}
 <div className="sat-connector-grid grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">{matches.map(row=>
 <section className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-all duration-150" key={row.id} id={"sat-connector-card-"+row.id}>
  <div className="flex items-start justify-between gap-3">
   <div className="flex min-w-0 items-center gap-3">
    <ConnectorBrandMark connectorId={row.id} glyph={row.title}/>
    <div className="min-w-0">
     <div className="truncate text-lg font-semibold" title={row.title}>{row.title}</div>
     <div className="truncate text-[11px] font-semibold uppercase tracking-[0.14em] opacity-70" title={row.category}>{connectorLabels[row.id]||row.category}</div>
    </div>
   </div>
  </div>
  <p>{row.status==="setup"?"Set up read access to "+row.title+" for your agents.":row.status==="authorize"?"Authorize your account to read from "+row.title+".":"Read data from your configured "+row.title+" endpoint."}</p>
  <div className="flex items-center gap-2 flex-wrap">
   {row.status==="authorize"?<UiButton disabled={busy} onClick={()=>link(row.id)}>Connect</UiButton>:row.status==="setup"?<button className={MC_CTA_PRIMARY_NAV_BLOCK_BASE+" sat-configure"} onClick={()=>configure(row)}>Set up {row.title}</button>:<>
    <UiButton onClick={()=>{
     const name=document.getElementById("name") as HTMLInputElement
     if(name.disabled||document.getElementById("kind")?.hasAttribute("disabled")){report("Finish the current edit first.");return}
     document.getElementById("new-entry")?.click();name.value=row.title;(document.getElementById("slug") as HTMLInputElement).value=row.id;name.focus()
    }}>Use</UiButton>
    {row.status==="connected"&&<UiButton disabled={busy} onClick={()=>link(row.id,true)}>Disconnect</UiButton>}
   </>}
  </div>
 </section>)}</div>
 {!matches.length&&!!list.length&&<p>No matching connectors.</p>}
 </div>
}
if(path==="/computer")mount("context-head",<ContextHeader/>)
else if(active==="/context"){
 document.getElementById("catalog")!.dataset.tab=contextTab
 mount("catalog",<><ContextHeader/>{contextTab==="files"?<Files/>:<Connectors/>}</>)
}
