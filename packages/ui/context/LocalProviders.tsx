import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FoundationProvidersSection, type FoundationProviderItem } from "../components/FoundationProvidersSection";
import { Dialog } from "../collections";
import { UiButton } from "../components/ui";

type ProviderState = {
  subscription: {connected: boolean} | null;
  models: {id: string; configured: boolean}[];
};
const providers = [
  ["zai","zai","Z.ai","ZAI_API_KEY"],
  ["openai","openai","OpenAI","OPENAI_API_KEY"],
  ["anthropic","anthropic","Anthropic","ANTHROPIC_API_KEY"],
  ["google","gemini","Google Gemini","GEMINI_API_KEY"],
  ["moonshot","kimi","Kimi","MOONSHOT_API_KEY"],
  ["xai","xai","Grok","XAI_API_KEY"],
  ["openrouter","openrouter","OpenRouter","OPENROUTER_API_KEY"],
] as const;

// Reuse the existing sign-in button, including its in-flight and retry states.
function PlanAction() {
  const slot = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const action = document.getElementById("connect-plan")!;
    const original = action.parentElement!;
    const next = action.nextSibling;
    slot.current!.appendChild(action);
    return () => { original.insertBefore(action, next); };
  }, []);
  return <div ref={slot} className="sat-provider-control" />;
}

export function LocalProviders() {
  const [state, setState] = useState<ProviderState>();
  const [selected, select] = useState<(typeof providers)[number]>();
  useEffect(() => {
    const directory = document.getElementById("provider-directory") as HTMLElement & {providers?: ProviderState};
    const read = () => setState(directory.providers);
    directory.addEventListener("providers",read);
    read();
    return () => directory.removeEventListener("providers",read);
  }, []);
  if (!state) return null;
  const entries: FoundationProviderItem[] = [];
  if (state.subscription) {
    entries.push({
      id:"codex",label:"OpenAI plan (Codex)",supercharge:true,
      byokConnected:state.subscription.connected,models:state.models.filter(m=>m.configured).map(m=>m.id),
      error:"",control:<PlanAction/>,onConnect:()=>{},
    });
  } else {
    for (const row of providers) {
      const [prefix,id,label] = row;
      const available = state.models.filter(m=>m.id.startsWith(prefix+"/"));
      if (!available.length) continue;
      const configured = available.filter(m=>m.configured).map(m=>m.id);
      entries.push({
        id,label:label+" API Key",byokConnected:configured.length>0,
        models:configured,error:"",onConnect:()=>select(row),
      });
    }
  }
  return <>
    <FoundationProvidersSection providers={entries} connectBusy={false}/>
    {selected && <Dialog title={selected[2]+" API Key"} onClose={()=>select(undefined)}>
      <p>This installation manages keys on the server. Set <code>{selected[3]}</code> in the workspace service environment and restart the service to apply changes.</p>
      <p>Select a configured model under Workspace runtime. Requests use your provider account and may incur charges.</p>
      <UiButton onClick={()=>select(undefined)}>Done</UiButton>
    </Dialog>}
  </>;
}
