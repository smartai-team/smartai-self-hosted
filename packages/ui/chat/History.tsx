import {useEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {
  CHAT_SIDEBAR_PILL_SECONDARY_CLASS,renderSidebarChevron,SUBCHAT_CLASS,SUBCHAT_LIST,
  chatSessionSidebarRowClass, SessionIdentity, MeetingIdentity, SessionIcon, ROW_CLASS, LANE_TITLE,
  CHAT_SESSION_MENU_TRIGGER_CLASS as trigger,CHAT_SESSION_MENU_ITEM_CLASS as item,
  CHAT_SESSION_MENU_PANEL_CLASS as panel,
} from "./CloudSession";

const smallButton=CHAT_SIDEBAR_PILL_SECONDARY_CLASS+" h-7 w-7 shrink-0 justify-center p-0 leading-none";
type Agent={id:string;name:string;agent:string};
type Row={id:string;rootId:string;feature:"meeting"|"chat"|"delegation";operationId:string|null;title:string;status:string;agent:string;pinned:boolean;revision:number};
type Props={
  api:(path:string,body?:unknown)=>Promise<any>;
  open:(id:string)=>void;
  newChat:(operationId:string)=>void;
  newMeeting:()=>void;
  agents:Agent[];
  version:string;
  readOnly:boolean;
  active:string|null;
};

function History({api,open,version,readOnly,active,newChat,newMeeting,agents=[]}:Props){
  const [collapsed,setCollapsed]=useState<Record<string,boolean>>({});
  const loaded=useRef(0);
  const [rows,setRows]=useState<Row[]>([]);
  const [next,setNext]=useState<string|null>(null);
  const [menu,setMenu]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [visible,toggle]=useState(false);
  const epoch=useRef(0);
  const ref=useRef<HTMLDivElement>(null);
  async function refresh(cursor?:string){
    const serial=++epoch.current;
    setBusy(true);
    try{
      // A pin or a completed turn can move a thread across page boundaries.
      // Rebuild the loaded window on refresh rather than dropping older chats.
      const byRoot=new Map<string,Row>();
      if(cursor)for(const row of rows)byRoot.set(row.rootId,row);
      const target=cursor?0:loaded.current;
      let after=cursor;
      do{
        const data=await api("/api/chat/history"+(after?"?cursor="+encodeURIComponent(after):""));
        if(serial!==epoch.current)return;
        if(!Array.isArray(data.items))throw Error();
        for(const row of data.items as Row[])byRoot.set(row.rootId,row);
        after=data.next;
      }while(after&&byRoot.size<target);
      loaded.current=byRoot.size;
      setRows([...byRoot.values()]);
      setNext(after||null);
      setError("");
    }catch{
      if(serial===epoch.current)setError("Could not load conversations.");
    }finally{if(serial===epoch.current)setBusy(false)}
  }
  useEffect(()=>{void refresh();return ()=>{epoch.current++}},[version]);
  useEffect(()=>{
    function close(e:Event){if(!(e.target as Element).closest("[data-session-menu]"))setMenu("")}
    function key(e:KeyboardEvent){
      if(e.key==="Escape"){
        if(menu)setMenu("");
        else if(visible)toggle(false);
      }
    }
    window.addEventListener("pointerdown",close);
    window.addEventListener("keydown",key);
    return ()=>{window.removeEventListener("pointerdown",close);window.removeEventListener("keydown",key)};
  },[menu,visible]);
  async function pin(row:Row){
    if(readOnly||busy)return;
    setBusy(true);setMenu("");
    const serial=++epoch.current;
    try{
      const result=await api("/api/chat/pin",{id:row.id,revision:row.revision,pinned:!row.pinned});
      if(result.id!==row.id||result.pinned===row.pinned)throw Error();
      await refresh();
      if(ref.current)ref.current.scrollTop=0;
    }catch{
      if(serial===epoch.current){
        setError("Could not confirm pin status. Reload conversations before trying again.");
        setBusy(false);
      }
    }
  }
  const pinned=rows.filter(row=>row.pinned);
  const meetings=rows.filter(row=>!row.pinned&&row.feature==="meeting");
  const groups=new Map<string,Row[]>();
  for(const row of rows){
    if(row.pinned||row.feature==="meeting")continue;
    const key=row.feature==="chat"?"main":"delegate:"+(row.operationId||row.agent);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key)!.push(row);
  }
  function navigate(action:()=>void){
    setMenu("");toggle(false);action();
  }
  function disclosure(key:string,name:string){
    const expanded=!collapsed[key];
    const label=(expanded?"Collapse ":"Expand ")+name;
    return <button type="button" className={smallButton} aria-expanded={expanded} aria-label={label} title={label}
      onClick={()=>setCollapsed(old=>({...old,[key]:!old[key]}))}>{renderSidebarChevron(expanded)}</button>;
  }
  function add(label:string,action:()=>void){
    return !readOnly&&<button type="button" aria-label={label} title={label} className={smallButton}
      onClick={()=>navigate(action)}>+</button>;
  }
  function session(r:Row,nested=false){
    const selected=r.id===active||r.rootId===active;
    const who="@"+(r.agent||"main");
    const status=r.status==="complete"?"":" · "+r.status;
    return <div key={r.rootId} className={chatSessionSidebarRowClass({active:selected,menuOpen:r.id===menu})}>
      <button className={nested?SUBCHAT_CLASS:ROW_CLASS} type="button" aria-current={selected?"true":undefined} title={r.title+status}
        onClick={()=>navigate(()=>open(r.id))}>
        {nested?<><span className="min-w-0 flex-1 truncate font-medium">{r.title}</span>{status}</>:
          r.feature==="meeting"?<><MeetingIdentity m={r}/>{status}</>:
          <SessionIdentity agentId={r.agent||"main"} label={r.title}
            isActive={selected} subtitle={who+status}/>}
      </button>
      {!readOnly&&<div data-session-menu className="relative flex shrink-0 items-center pr-1">
        <button type="button" disabled={busy||!!error} aria-label="Session options" aria-expanded={menu===r.id}
          className={trigger+" h-8 w-8 self-center p-0"} onClick={()=>setMenu(menu===r.id?"":r.id)}>
          <SessionIcon/>
        </button>
        {menu===r.id&&<div className={panel}>
          <button type="button" className={item} onClick={()=>void pin(r)}>{r.pinned?"Unpin session":"Pin session"}</button>
        </div>}
      </div>}
    </div>;
  }
  return <>
    <button className="history-mobile" aria-controls="session-panel" aria-expanded={visible} type="button" onClick={()=>toggle(!visible)}>
      {visible?"Close":"Conversations"}
    </button>
    <div id="session-panel" aria-label="Conversations" role="region" ref={ref} data-open={visible}>
      {!readOnly&&<button type="button" className="new-session" onClick={()=>navigate(()=>newChat(""))}>＋ New chat</button>}
      {error&&<div role="alert">{error} <button type="button" onClick={()=>void refresh()}>Reload</button></div>}
      {pinned.length>0&&<section>
        <div className="session-heading">
          <h2 className={LANE_TITLE}>Pinned</h2>
          {disclosure("pinned","pinned chats")}
        </div>
        {!collapsed.pinned&&pinned.map(r=>session(r))}
      </section>}
      <section>
        <div className="session-heading">
          <h2 className={LANE_TITLE}>Direct Agents</h2>
          {!readOnly&&<label className={smallButton+" relative"} title="Start a direct chat">+
            <select className="absolute inset-0 h-full w-full cursor-pointer opacity-0" aria-label="Start a direct chat"
              value="" onChange={e=>{
                const id=e.currentTarget.value;
                if(id)navigate(()=>newChat(id==="main"?"":id));
              }}>
              <option disabled value="">Choose an agent</option>
              <option value="main">Main agent</option>
              {agents.map(a=><option key={a.id} value={a.id}>{a.name} · @{a.agent}</option>)}
            </select>
          </label>}
          {disclosure("direct","direct agents")}
        </div>
        {!collapsed.direct&&<>
          {[...groups].map(([key,chats])=>{
            const latest=chats[0],handle=latest.agent||"main";
            const agent=agents.find(a=>a.id===latest.operationId);
            const label=key==="main"?"Main agent":agent?.name||handle;
            return <div key={key}>
              <div className="session-agent">
                <button className={ROW_CLASS} type="button" title={"Open most recent chat with "+label}
                  onClick={()=>navigate(()=>open(latest.id))}>
                  <SessionIdentity label={label} agentId={handle} isActive={chats.some(r=>r.id===active||r.rootId===active)}
                    subtitle={key==="main"||agent?"@"+handle:"Saved chats"}/>
                </button>
                {(key==="main"||agent)&&add("New chat with @"+handle,()=>newChat(agent?.id||""))}
                {disclosure(key,handle+" subchats")}
              </div>
              {!collapsed[key]&&<div className={SUBCHAT_LIST}>{chats.map(r=>session(r,true))}</div>}
            </div>;
          })}
          {!groups.size&&!error&&<p>{busy?"Loading conversations…":pinned.length?"No unpinned direct chats.":"Your chats will appear here."}</p>}
        </>}
      </section>
      <section>
        <div className="session-heading">
          <h2 className={LANE_TITLE}>Meetings</h2>
          {add("Create meeting",newMeeting)}
          {disclosure("meetings","meetings")}
        </div>
        {!collapsed.meetings&&(meetings.length?meetings.map(r=>session(r)):!busy&&!error&&<p>No recent meetings.</p>)}
      </section>
      {next&&<button type="button" disabled={busy} onClick={()=>void refresh(next)}>Load older chats</button>}
    </div>
  </>;
}

export function mountHistory(){
  const container=document.getElementById("chat-history")!;
  const root=createRoot(container);
  return (props:Props)=>root.render(<History {...props}/>);
}
