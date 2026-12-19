// Generated from Cloud FactoryWorkflowGraph by import.py.
import type { CSSProperties } from "react";
import { ArrowRight, Check, CircleCheck, Cog, Repeat2, Search, ShieldCheck, Zap } from "./PhaseIcons";
import { AgentAvatar } from "../agents/AgentAvatar";
import type { Stage } from "./LocalFloor";
import { TasksIcon } from "../components/TasksIcon";

const phaseIcons = { ingest: TasksIcon, evaluate: CircleCheck, review: ShieldCheck, done: Check };
const workStepIcons = new Map([["execute", Zap], ["verify", Search]]);
export function WorkflowGraph({steps, open}:{steps: Stage[]; open:(step: Stage | "overseer")=>void}){
  return <div className="sf-flow-scroll sf-flow-editor" role="group" aria-label="Workflow steps"
    style={{ "--sf-step-count": steps.length } as CSSProperties}>
    <div className="sf-flow-track">
      <div className="sf-oversee-cycle">
        <button type="button" className="sf-oversee-card" aria-haspopup="dialog" onClick={()=>open("overseer")}>
          <span className="sf-flow-node-icon"><AgentAvatar agentId="main" size="sm"/></span>
          <span><strong>Oversee</strong><small>@main</small></span>
        </button>
        <p className="sr-only">The diagram connects Oversee to Ingest and Done back to Oversee.</p>
        <div className="sf-oversee-connectors" aria-hidden="true">
          <span className="sf-oversee-to-ingest" />
          <span className="sf-done-to-oversee" />
        </div>
      </div>
      <ol className="sf-runtime-flow">
        {steps.map((step, index) => {
          const {agent, phase} = step;
          const name = step.name.trim();
          const Icon = phase === "work" ? workStepIcons.get(name.toLowerCase()) ?? Cog : phaseIcons[phase];
          const content = <>
            <span className="sf-flow-node-icon">{phase==="work" && agent ? <AgentAvatar agentId={agent} size="sm"/> : <Icon size={18} aria-hidden="true" />}</span>
            <strong>{name || "Untitled step"}</strong>
            <small>{agent ? `@${agent}` : "Automatic"}</small>
          </>;
          return <li key={index} data-phase={phase}>
            <div className="sf-flow-node-frame">
              <button type="button" className="sf-flow-node" aria-haspopup="dialog" onClick={()=>open(step)}>{content}</button>
            </div>
            {index < steps.length - 1 && <ArrowRight className="sf-flow-arrow" size={16} aria-hidden="true" />}
          </li>;
        })}
      </ol>
      <div className="sf-flow-loop"><Repeat2 size={16} aria-hidden="true" /><span>Evaluate can send work back for revisions</span></div>
    </div>
  </div>;
}
