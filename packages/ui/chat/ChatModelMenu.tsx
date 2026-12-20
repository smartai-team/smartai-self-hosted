import {useState} from "react";
import {choices, thinkingLabels, type Thinking} from "../../workspace/runtime/thinking";
import {ROW_CLASS} from "./CloudControls";

const providers: Record<string,string> = {
  chatgpt:"OpenAI", openai:"OpenAI", google:"Google Gemini", anthropic:"Anthropic",
  xai:"xAI", moonshot:"Kimi", zai:"Z.ai", openrouter:"OpenRouter",
};
type Model = {id:string;label?:string;configured:boolean;efforts?:string[]};
type Settings = {modelId:string;direct:{models:Model[]};runtime:string;plan?:unknown};
function provider(id:string) {
  const key=id.split("/")[0];
  return providers[key] ?? key;
}
function title(model:Model) {
  return model.label || model.id.slice(model.id.indexOf("/")+1);
}

// One preference per agent and effective model in this browser. Keep it out
// of workspace defaults, schedules, meetings and other agents' requests.
const temporary = new Map<string,Thinking>();
export function preference(state:Settings, agent?:HTMLOptionElement) {
  const id=agent?.dataset.model || state.modelId || "";
  const key=JSON.stringify(["sat.thinking",agent?.value || "main",id]);
  const allowed=choices(id,state.direct.models.find(m=>m.id===id)?.efforts);
  let level = temporary.get(key);
  try { level ??= localStorage.getItem(key) as Thinking; } catch {}
  return {
    level:level && Object.hasOwn(allowed,level) ? level : "auto" as const,
    allowed,
    save(next:Thinking) {
      temporary.set(key,next);
      try { localStorage.setItem(key,next); } catch {}
    }
  };
}

export function ChatModelMenu({state,agent,query,choose,meeting}:{
  state:Settings;agent?:HTMLOptionElement;query:string;meeting:boolean;
  choose:(item:{id:string;name:string;kind:string})=>void;
}) {
  const [collapsed,setCollapsed]=useState<Record<string,boolean>>({});
  const [,refresh]=useState(0);
  const pref=preference(state,agent);
  const search=query.trim().toLowerCase();
  const groups=new Map<string,Model[]>();
  for(const model of state.direct.models) {
    if(!model.configured || (!state.plan && state.runtime!=="lightweight"))continue;
    const name=provider(model.id);
    if(![name,model.id,title(model)].join(" ").toLowerCase().includes(search))continue;
    if(!groups.has(name))groups.set(name,[]);
    groups.get(name)!.push(model);
  }
  const hasEffort=Object.keys(pref.allowed).length>0;
  return <>
    {!meeting && <div className="chat-thinking" role="group" aria-label="Thinking">
      <strong>Thinking</strong>
      <div className="flex flex-wrap gap-1">
        {(Object.keys(thinkingLabels) as Thinking[]).map(level=>
          <button key={level} type="button" aria-pressed={pref.level===level}
            disabled={level!=="auto" && !pref.allowed[level]}
            title={level==="auto"?"Use the model default":level==="fast"?"Use the lowest supported effort":undefined}
            onClick={()=>{pref.save(level);refresh(n=>n+1)}}>{thinkingLabels[level]}</button>)}
      </div>
      {!hasEffort && <p>This model manages its own thinking.</p>}
      {agent?.dataset.model && <p>Thinking applies to {agent.dataset.name}’s assigned model. The list below changes the workspace default.</p>}
    </div>}
    {[...groups].map(([name,models])=>{
      const expanded=!collapsed[name];
      return <div key={name} className="chat-provider">
        <button type="button" className={ROW_CLASS} aria-expanded={expanded}
          onClick={()=>setCollapsed(old=>({...old,[name]:expanded}))}>
          <span className="flex-1">{name}</span>
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"
            style={{transform:expanded?"rotate(90deg)":undefined}}>
            <path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        {expanded && <div className="chat-models">{models.map(model=>
          <button key={model.id} type="button" role="menuitemradio" aria-checked={model.id===state.modelId}
            className={ROW_CLASS} onClick={()=>choose({id:model.id,name:title(model),kind:"model"})}>
            <span className="flex-1 truncate">{title(model)}</span>
            {model.id===state.modelId && <span aria-hidden="true">✓</span>}
          </button>)}</div>}
      </div>;
    })}
    {!groups.size && <p className="p-3 text-sm">{search?"No matching models.":"No models available for this runtime."}</p>}
    <a className={ROW_CLASS} target="_blank" rel="noopener noreferrer" href="/settings">Manage models</a>
  </>;
}
