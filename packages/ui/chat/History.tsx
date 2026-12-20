import {useEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {
  chatSessionSidebarRowClass, SessionIdentity, SessionIcon, ROW_CLASS, LANE_TITLE,
  CHAT_SESSION_MENU_TRIGGER_CLASS as trigger,CHAT_SESSION_MENU_ITEM_CLASS as item,
  CHAT_SESSION_MENU_PANEL_CLASS as panel,
} from "./CloudSession";

type Row={id:string;title:string;status:string;agent:string;pinned:boolean;revision:number};
type Props={
  api:(path:string,body?:unknown)=>Promise<any>;
  open:(id:string)=>void;
  version:string;
  readOnly:boolean;
  active:string|null;
};

function History({api,open,version,readOnly,active}:Props){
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
      const data=await api("/api/chat/history"+(cursor?"?cursor="+encodeURIComponent(cursor):""));
      if(serial!==epoch.current)return;
      if(!Array.isArray(data.items))throw Error();
      setRows(current=>cursor?[...current,...data.items.filter((row:Row)=>!current.some(c=>c.id===row.id))]:data.items);
      setNext(data.next);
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
  return <>
    <button className="history-mobile" aria-controls="session-panel" aria-expanded={visible} type="button" onClick={()=>toggle(!visible)}>
      {visible?"Close":"Conversations"}
    </button>
    <div id="session-panel" aria-label="Conversations" role="region" ref={ref} data-open={visible}>
      <a className="new-session" href="/chat">＋ New chat</a>
      {error&&<div role="alert">{error} <button type="button" onClick={()=>void refresh()}>Reload</button></div>}
      {[true,false].map(pinned=>{
        const matches=rows.filter(r=>r.pinned===pinned);
        return !matches.length?null:<section key={String(pinned)}>
          <h2 className={LANE_TITLE}>{pinned?"Pinned":"Recent"}</h2>
          {matches.map(r=><div key={r.id} className={chatSessionSidebarRowClass({active:r.id===active,menuOpen:r.id===menu})}>
            <button className={ROW_CLASS} type="button" aria-current={r.id===active?"true":undefined} title={r.title}
              onClick={()=>{setMenu("");toggle(false);open(r.id)}}>
              <SessionIdentity agentId={r.agent||"main"} label={r.title} isActive={r.id===active}
                subtitle={"@"+(r.agent||"main")+(r.status==="complete"?"":" · "+r.status)}/>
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
          </div>)}
        </section>
      })}
      {!rows.length&&!error&&<p className="text-sm text-[color:var(--atelier-text-muted)]">{busy?"Loading conversations…":"Your chats will appear here."}</p>}
      {next&&<button type="button" disabled={busy} onClick={()=>void refresh(next)}>Load older chats</button>}
    </div>
  </>;
}

export function mountHistory(){
  const container=document.getElementById("chat-history")!;
  const root=createRoot(container);
  return (props:Props)=>root.render(<History {...props}/>);
}
