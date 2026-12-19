import { EmptyWorkflow } from "../components/CollectionViews";
import { RUNTIME_EMPTY_STATE_GUTTER_CLASS } from "../components/RuntimeEmptyState";
import { AutomationTemplatesGrid } from "./AutomationTemplatesGrid";
import { ScheduledJobTemplatesGrid } from "./ScheduledJobTemplatesGrid";
import { WorkflowTemplatesGrid } from "./WorkflowTemplatesGrid";
import { PulsesEmptyCard } from "./PulsesEmptyCard";
import { ScheduledJobEmptyCard } from "./ScheduledJobEmptyCard";
import { PULSE_TEMPLATES } from "./automationTemplates";
import { jobDraft, pulseDraft, workflowDraft, type AutomationDraft } from "./drafts";

export function createDraft(detail: AutomationDraft = {}) {
  window.dispatchEvent(new CustomEvent("sat:automation-create", { detail }));
}

export function Automations({ tab }: { tab: "pulses" | "scheduled-jobs" | "workflows" }) {
  const startBlank = () => createDraft();
  if (tab === "workflows") return (
    <>
      <div className={"flex justify-center " + RUNTIME_EMPTY_STATE_GUTTER_CLASS}>
        <EmptyWorkflow openCreateModal={startBlank} />
      </div>
      <WorkflowTemplatesGrid onPick={(template) => createDraft(workflowDraft(template))} />
    </>
  );
  if (tab === "scheduled-jobs") return (
    <>
      <ScheduledJobEmptyCard requestCreate={startBlank} />
      <ScheduledJobTemplatesGrid onPick={(template) => createDraft(jobDraft(template))} />
    </>
  );
  return (
    <>
      <PulsesEmptyCard onAction={startBlank} />
      <AutomationTemplatesGrid
        headingId="pulse-templates-heading"
        items={PULSE_TEMPLATES.map((template) => ({ kind: "pulse" as const, template }))}
        onPickPulse={(template) => createDraft(pulseDraft(template))}
      />
    </>
  );
}
