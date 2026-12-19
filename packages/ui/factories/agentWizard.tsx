import { createRoot } from "react-dom/client";
import { AgentAvatar } from "../agents/AgentAvatar";
import { AgentProgress, agentIdFromName } from "./AgentProgress";

const host = document.getElementById("agent-progress");
if (host && location.pathname === "/agents") {
  const progress = createRoot(host);
  const name = document.getElementById("name") as HTMLInputElement;
  const slug = document.getElementById("slug") as HTMLInputElement;
  const dialog = document.getElementById("entry-modal")!;
  let customHandle = false;
  slug.addEventListener("input", () => { customHandle = !!slug.value; });
  name.addEventListener("input", () => {
    if (dialog.dataset.agentStep === "1" && !customHandle)
      slug.value = agentIdFromName(name.value);
  });
  dialog.addEventListener("sat:agent-step", () => {
    const step = Number(dialog.dataset.agentStep) as 1 | 2 | 3;
    if (step === 1 && !name.value) customHandle = false;
    progress.render(<>
      <AgentProgress step={step} />
      {step > 1 && <div className="agent-profile" role="status">
        <AgentAvatar agentId={slug.value} size="xl"/>
        <div className="text-lg font-semibold">{step === 3 ? "Agent @" + slug.value + " is ready." : name.value}</div>
        {step === 2 && <div className="font-mono text-xs text-white/60">@{slug.value}</div>}
      </div>}
    </>);
  });
}
