import type { PulseTemplate } from "./automationTemplates";
import type { ScheduledJobTemplate } from "./scheduledJobTemplates";
import type { WorkflowStarterTemplate } from "./workflowStarterTemplates";
import { PULSE_INTERVAL_OPTIONS } from "./pulseIntervals";

export type AutomationDraft = {
  name?: string;
  instructions?: string;
  steps?: { name: string; agent: string; instructions: string }[];
  scheduleExpr?: string;
  note?: string;
};

export function pulseDraft(template: PulseTemplate): AutomationDraft {
  const interval = PULSE_INTERVAL_OPTIONS.find((row) => row.id === template.intervalId);
  return {
    name: template.title,
    instructions: "Review the open tasks and recent runs in the workspace snapshot. Flag blockers and tasks awaiting review. Recommend next actions for the owner. If a detail is missing, say so.",
    // A single local timer cannot express distinct weekday and weekend rules.
    scheduleExpr: interval?.weekendExpr ? undefined : interval?.expr,
    note: interval?.weekendExpr
      ? template.detail + ". This template uses two schedules. Choose one local interval before starting."
      : template.detail + ". Review your local interval before starting.",
  };
}

export function jobDraft(template: ScheduledJobTemplate): AutomationDraft {
  return {
    name: template.title,
    instructions: template.message,
    scheduleExpr: template.scheduleExpr,
    note: "Review the schedule and check which tools are available in your workspace before starting.",
  };
}

export function workflowDraft(template: WorkflowStarterTemplate): AutomationDraft {
  const steps: NonNullable<AutomationDraft["steps"]> = [];
  let current = template.nodes.find((node) => node.kind === "start");
  let note = "";
  const visited = new Set<string>();
  // A local workflow is sequential. Never flatten a review gate or execute
  // both sides of a branch. Import only the reachable, unconditional prefix.
  while (current && current.kind !== "end" && !visited.has(current.id)) {
    visited.add(current.id);
    if (current.kind === "human" || current.runMode === "approval") {
      note = "This draft ends before human review. Review the result yourself before continuing. Later steps were omitted.";
      break;
    }
    if (current.kind === "agent") {
      steps.push({
        name: current.label,
        agent: current.refId || "main",
        instructions: current.instructions
          .replaceAll("{{trigger.input}}", "Use the owner's run brief.")
          .replace(/\{\{steps\.[\w-]+\.output\}\}/g, "Use the previous step result."),
      });
    }
    const fromId = current.id;
    const next = template.edges.filter((edge) => edge.fromId === fromId);
    if (next.length !== 1 || next[0].conditionKind !== "always") {
      note = "This draft ends before the conditional step. Review the result and choose the next action yourself.";
      break;
    }
    current = template.nodes.find((node) => node.id === next[0].toId);
  }
  return {
    name: template.title,
    steps,
    scheduleExpr: template.trigger.schedule ?? undefined,
    note: note || (template.trigger.schedule
      ? "Review the proposed schedule before starting."
      : "Review the steps and available tools before starting."),
  };
}
