import type { WorkflowStarterTemplate } from "./workflowStarterTemplates";

export type WorkflowNodeKind = "agent" | "skill" | "connector" | "capability" | "human" | "start" | "end" | "email" | "app";

export type WorkflowTemplateNodeMark = {
  key: string;
  kind: WorkflowNodeKind;
  refId?: string | null;
  label: string;
};

const KIND_RANK: Record<Exclude<WorkflowNodeKind, "start" | "end">, number> = {
  agent: 0,
  skill: 1,
  email: 2,
  capability: 3,
  app: 4,
  connector: 5,
  human: 6,
};

export function nodeKindLabel(kind: WorkflowNodeKind): string {
  if (kind === "start") return "Start";
  if (kind === "end") return "End";
  if (kind === "human") return "Human review";
  if (kind === "email") return "Send email";
  if (kind === "app") return "Call app API";
  if (kind === "skill") return "Skill";
  if (kind === "connector") return "Connector";
  if (kind === "capability") return "Capability";
  return "Agent";
}

function connectorLabel(refId: string): string {
  if (refId === "gcal") return "Calendar";
  if (refId === "hubspot") return "HubSpot";
  if (refId === "salesforce") return "Salesforce";
  if (refId === "slack") return "Slack";
  return nodeKindLabel("connector");
}

export function workflowTemplateNodeMarks(template: WorkflowStarterTemplate): WorkflowTemplateNodeMark[] {
  const marks = new Map<string, WorkflowTemplateNodeMark>();
  const add = (kind: WorkflowNodeKind, refId?: string | null, label?: string) => {
    if (kind === "start" || kind === "end") return;
    const key = `${kind}:${refId || ""}`;
    if (marks.has(key)) return;
    marks.set(key, {
      key,
      kind,
      refId: refId || null,
      label: label || (kind === "connector" && refId ? connectorLabel(refId) : nodeKindLabel(kind)),
    });
  };

  for (const node of template.nodes) {
    add(node.kind, node.refId);
  }

  const blob = [
    template.title,
    template.objective,
    template.description,
    ...template.nodes.map((node) => `${node.label}\n${node.instructions}`),
  ]
    .join("\n")
    .toLowerCase();

  if (/\b(gmail|inbox|e-?mail|mail)\b/.test(blob)) add("email");
  if (/\b(search the web|public search|browser)\b/.test(blob)) add("capability", "public_web", "Web");
  if (/\bcalendar\b/.test(blob)) add("connector", "gcal");
  if (/\bsalesforce\b/.test(blob)) add("connector", "salesforce");
  else if (/\b(hubspot|\bcrm\b)\b/.test(blob)) add("connector", "hubspot");
  if (/\bslack\b/.test(blob)) add("connector", "slack");
  if (/\b(create tasks?|task board|create-task)\b/.test(blob)) add("skill");

  return [...marks.values()]
    .sort((a, b) => {
      const aRank = KIND_RANK[a.kind as keyof typeof KIND_RANK] ?? 50;
      const bRank = KIND_RANK[b.kind as keyof typeof KIND_RANK] ?? 50;
      if (aRank !== bRank) return aRank - bRank;
      return a.key.localeCompare(b.key);
    })
    .slice(0, 6);
}
