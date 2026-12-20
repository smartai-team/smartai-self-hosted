import { useEffect, useRef, useState } from "react";
import { CHAT_COMPOSER_SHELL, SendIcon } from "../chat/CloudComposer";
import { messageClass, chatInputClass } from "../chat/messagePresentation";
import { MC_CTA_PRIMARY_ICON_BTN as sendClass } from "../lib/mcCtaClasses";
import { AgentAvatar } from "./AgentAvatar";
import { chatUrl, type AgentItem } from "./adapter";

type Run={id:string; feature:string; prompt:string; status:string; result?:string; operation?:{id:string}};
type Workspace={scopedAgent:string;runtime?:string; modelId?:string;plan?:{connected:boolean};direct:{models:{id:string;configured:boolean}[]};runs:Run[]};

export function useHistoryData(id:string){
  const [data,set]=useState<Workspace>();
  const [error,fail]=useState("");
  const [version,bump]=useState(0);
  useEffect(()=>{
    const c=new AbortController();
    async function load(){
      const r=await fetch("/api/workspace?agent="+encodeURIComponent(id),{signal:c.signal});
      if(!r.ok)throw Error();
      const next:Workspace=await r.json();
      if(next.scopedAgent!==id||!next.runs.every(row=>row.feature===(id==="main"?"chat":"delegation")))throw Error();
      if(!c.signal.aborted){set(next);fail("")}
    }
    load().catch(()=>{if(!c.signal.aborted)fail("Could not load this agent’s recent activity.")});
    return ()=>c.abort();
  },[id,version]);
  return {data,error,reload:()=>bump(v=>v+1)};
}

export function AgentChat({agent,history,stale}:{agent:AgentItem;history:ReturnType<typeof useHistoryData>;stale:boolean}){
  const [text,draft]=useState("");
  const [busy,wait]=useState(false);
  const [error,fail]=useState("");
  const [selected,select]=useState("");
  const [run,setRun]=useState<Run>();
  const pending=useRef<{id:string;brief:string;revision?:number}|undefined>(undefined);
  const lock=useRef(false);
  const request=useRef<AbortController|null>(null);
  const state=history.data;
  const main=agent.id==="main";
  const ready=!!state?.runtime&&(!state.plan||state.plan.connected)&&
    ((!state.plan&&state.runtime!=="lightweight")||state.direct.models.some(m=>m.id===state.modelId&&m.configured));
  const unavailable=!ready||!agent.connected||stale||busy||!!history.error;
  const current=selected||state?.runs[0]?.id;
  const running=!!current&&run?.id===current&&run.status==="running";
  useEffect(()=>{
    if(!current)return;
    const c=new AbortController();
    let timer:number|undefined;
    async function load(){
      try{
        const response=await fetch("/api/runs/"+encodeURIComponent(current!),{signal:c.signal});
        if(!response.ok)throw Error();
        const next:Run=await response.json();
        if(next.id!==current||(main?next.feature!=="chat":next.feature!=="delegation"||next.operation?.id!==agent.id))throw Error();
        if(c.signal.aborted)return;
        setRun(next);
        if(next.status==="running")timer=window.setTimeout(load,1500);
      }catch{if(!c.signal.aborted)fail("Unable to verify this reply. Check Recent runs in Chat.")}
    }
    void load();
    return ()=>{c.abort();clearTimeout(timer)};
  },[current,agent.id,main]);
  useEffect(()=>()=>request.current?.abort(),[]);
  useEffect(()=>{
    if(!text&&!busy)return;
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=""};
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[text,busy]);
  async function send(){
    const brief=text.trim();
    if(!brief||unavailable||running||lock.current)return;
    if(main&&/^\/(artifact|run)\s/.test(brief)){fail("Open Chat and allow edits before running this command.");return}
    if(pending.current?.brief!==brief||pending.current.revision!==agent.revision)
      pending.current={id:crypto.randomUUID(),brief,revision:agent.revision};
    const {id,revision}=pending.current;
    const controller=new AbortController();
    request.current=controller;
    lock.current=true;wait(true);fail("");
    try{
      const response=await fetch(main?"/api/runs":"/api/operations/run",{
        method:"POST",headers:{"Content-Type":"application/json"},signal:controller.signal,
        body:JSON.stringify(main?{id,feature:"chat",prompt:brief,allowActions:false,allowProject:false}:{id,operation:agent.id,revision,brief}),
      });
      if(!response.ok){
        if(response.status===409){fail("Your agent or model selection changed. Reopen the agent to review it before sending.");return}
        throw Error();
      }
      if((await response.json()).id!==id)throw Error();
      pending.current=undefined;
      draft("");select(id);history.reload();
    }catch{if(!controller.signal.aborted)fail("Could not confirm delivery. Check recent activity before sending a different brief.")}
    finally{lock.current=false;wait(false)}
  }
  if(history.error)return <div role="alert">{history.error} <button className="underline" onClick={history.reload}>Retry</button></div>;
  if(!state)return <p role="status">Loading chat…</p>;
  return <div className="sat-agent-chat mx-auto flex w-full max-w-3xl flex-col gap-4">
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="min-w-0 flex-1">{agent.model}</span>
      {!!state.runs.length&&<select className="agent-pill-select max-w-full sm:max-w-xs" aria-label="Recent messages" value={current} onChange={e=>{fail("");select(e.target.value)}}>
        {state.runs.map(r=><option key={r.id} value={r.id}>{r.prompt.slice(0,60)}</option>)}
      </select>}
      <a className="agent-pill-link" href={chatUrl(agent.id)}>Open Chat</a>
    </div>
    <div className="flex grow flex-col gap-4 whitespace-pre-wrap" aria-live="polite">
      {current?(run?.id===current?<><div className={messageClass(true)}>{run.prompt}</div>
        <div className={messageClass(false)}>{run.status==="complete"?run.result:run.status==="running"?"Working…":"Reply unavailable · "+run.status}</div>
        <a className="text-sm underline" href={"/chat?run="+encodeURIComponent(run.id)}>View run details</a></>:!error&&<p>Loading message…</p>):
        <div className="my-auto flex flex-col items-center gap-3 py-8">
          <AgentAvatar agentId={agent.handle} size="xl"/>
          <h2 className="text-2xl font-bold">Chat with @{agent.handle}</h2>
        </div>}
    </div>
    {(!ready||!agent.connected)&&<p role="status"><a className="agent-pill-link" href="/settings">Connect a model</a> to start chatting.</p>}
    {error&&<p role="alert">{error}</p>}
    <form onSubmit={e=>{e.preventDefault();void send()}} className={CHAT_COMPOSER_SHELL+" flex items-end gap-2"}>
      <textarea className={chatInputClass} aria-label={"Message @"+agent.handle} placeholder={"Message @"+agent.handle+"…"}
        value={text} maxLength={6000} disabled={unavailable} rows={2} onChange={e=>draft(e.target.value)}
        onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();if(!e.repeat)void send()}}}/>
      <button type="submit" className={sendClass} disabled={unavailable||running||!text.trim()} aria-label="Send message"><SendIcon/></button>
    </form>
    <p className="text-xs text-[color:var(--atelier-text-muted)]">{main?"Open Chat for project tools, memory and edits.":"Each message starts a new brief."} Requests can use plan credits or incur API charges.</p>
  </div>;
}
