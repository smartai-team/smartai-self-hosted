import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FoundationProvidersSection, type FoundationProviderItem } from "../components/FoundationProvidersSection";
import { Dialog } from "../collections";
import { UiButton } from "../components/ui";

type ProviderState = {
  subscription: {connected: boolean} | null;
  planModels: string[];
  models: {id: string; configured: boolean; additional?: boolean}[];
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
  const [guide, showGuide] = useState<"codex"|"claude"|null>(null);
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
      byokConnected:state.subscription.connected,models:state.planModels,
      error:"",control:<PlanAction/>,onConnect:()=>{},
    });
  } else {
    entries.push({
      id:"codex",label:"OpenAI plan (Codex)",supercharge:true,byokConnected:false,models:[],
      localStatus:"Separate setup",error:"",onConnect:()=>showGuide("codex"),
      control:<UiButton onClick={()=>showGuide("codex")}>Setup options</UiButton>,
    });
  }
  // Claude API billing and interactive Claude Code subscriptions are separate.
  entries.push({
    id:"claude-code",label:"Claude Code",subtitle:"Claude subscription",
    localStatus:"External only",byokConnected:false,models:[],error:"",
    onConnect:()=>showGuide("claude"),
    control:<UiButton onClick={()=>showGuide("claude")}>Sign-in instructions</UiButton>,
  });
  for (const row of providers) {
      const [prefix,id,label] = row;
      const available = state.models.filter(m=>m.id.startsWith(prefix+"/"));
      if (!available.length) continue;
      const configured = available.filter(m=>m.configured||m.additional).map(m=>m.id);
      const direct = available.some(m=>m.configured);
      const additional = available.some(m=>m.additional);
      entries.push({
        id,label:label+" API Key",byokConnected:configured.length>0,
        subtitle:direct&&additional?"Workspace and agent keys":additional?"Agent key":direct?"Workspace key":undefined,
        localStatus:configured.length?"Configured":"Inactive",
        models:configured,error:"",onConnect:()=>select(row),
        control:<UiButton onClick={()=>select(row)}>{configured.length?"Configure":"Setup instructions"}</UiButton>,
      });
  }
  const modelRows=selected?state.models.filter(m=>m.id.startsWith(selected[0]+"/")):[];
  return <>
    <FoundationProvidersSection providers={entries} connectBusy={false}/>
    {guide && <Dialog title={guide==="claude"?"Claude Code":"OpenAI plan (Codex)"} onClose={()=>showGuide(null)}>
      {guide==="claude"?<>
        <p>Claude Code runs separately in Terminal. Sign in directly with the official client using <code>claude auth login</code>, then start it with <code>claude</code>.</p>
        <p>This workspace cannot use your Claude subscription for agent messages or scheduled work. To use Claude in your agents, configure an Anthropic API key. API usage is billed separately.</p>
        <p><a href="https://code.claude.com/docs/en/overview" target="_blank" rel="noreferrer">Official Claude Code setup ↗</a></p>
      </>:<>
        <p>This installation uses API keys. The ChatGPT plan connection requires the local sign-in service provisioned by the installer.</p>
        <p>Choose ChatGPT plan during setup of a separate installation. Add API providers under Connect more providers for agents to use both.</p>
      </>}
      <UiButton onClick={()=>showGuide(null)}>Done</UiButton>
    </Dialog>}
    {selected && <Dialog title={selected[2]+" API Key"} onClose={()=>select(undefined)}>
      {modelRows.some(m=>m.configured||m.additional)&&<p>A key is configured on this server. The provider has not been contacted to verify access.</p>}
      {(!state.subscription||modelRows.some(m=>m.configured))&&
        <p>Workspace key <code>{selected[3]}</code>. Configure it on the server and restart the workspace service.</p>}
      <p>For a separate agent key, set <code>{"SAT_AGENT_"+selected[3]}</code> in the full installation’s private <code>.env</code> and recreate the workspace service. In a new installation use <strong>Connect more providers for agents</strong>.</p>
      <p>Choose the model in the agent’s profile. Requests use your API account and may incur charges{state.subscription?", separately from your ChatGPT plan":""}.</p>
      <details className="my-4"><summary className="cursor-pointer">Supported models ({modelRows.length})</summary>
        <ul className="max-h-48 overflow-auto py-2 text-sm">{modelRows.map(m=><li key={m.id}>{m.id}</li>)}</ul>
      </details>
      <UiButton onClick={()=>select(undefined)}>Done</UiButton>
    </Dialog>}
  </>;
}
