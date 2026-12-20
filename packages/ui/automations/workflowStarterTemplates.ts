export type WorkflowStarterCoverAspect = "1:1" | "4:3" | "3:4" | "16:9";
export type WorkflowStarterNodeKind = "start" | "agent" | "human" | "end";
export type WorkflowStarterTriggerType = "manual" | "cron";
export type WorkflowStarterEdgeCondition = "always" | "output_contains";

export type WorkflowStarterTrigger = {
  type: WorkflowStarterTriggerType;
  schedule: string | null;
  eventKey: string | null;
};

export type WorkflowStarterNode = {
  id: string;
  kind: WorkflowStarterNodeKind;
  label: string;
  refId?: string | null;
  trigger?: WorkflowStarterTrigger | null;
  instructions: string;
  runMode: "auto" | "approval";
  onFailure: "halt" | "continue";
  timeoutSec: number;
  position: { x: number; y: number };
};

export type WorkflowStarterEdge = {
  id: string;
  fromId: string;
  toId: string;
  label: string;
  conditionKind: WorkflowStarterEdgeCondition;
  conditionValue: string | null;
  priority: number;
};

export type WorkflowStarterTemplate = {
  id: string;
  title: string;
  objective: string;
  description: string;
  coverAspect: WorkflowStarterCoverAspect;
  trigger: WorkflowStarterTrigger;
  nodes: WorkflowStarterNode[];
  edges: WorkflowStarterEdge[];
};

const COVER_DIR = "/brand/automations/workflow-templates";
const COL = 280;
const ROW = 200;
const ORIGIN_X = 80;
const ORIGIN_Y = 120;

const MANUAL: WorkflowStarterTrigger = { type: "manual", schedule: null, eventKey: null };

function cronTrigger(schedule: string): WorkflowStarterTrigger {
  return { type: "cron", schedule, eventKey: null };
}

function at(col: number, row = 0): { x: number; y: number } {
  return { x: ORIGIN_X + col * COL, y: ORIGIN_Y + row * ROW };
}

function startNode(id: string, trigger: WorkflowStarterTrigger, instructions: string, position: { x: number; y: number }): WorkflowStarterNode {
  return {
    id,
    kind: "start",
    label: "Start",
    trigger,
    instructions,
    runMode: "auto",
    onFailure: "halt",
    timeoutSec: 60,
    position,
  };
}

function agentNode(
  id: string,
  label: string,
  instructions: string,
  position: { x: number; y: number },
  opts?: { timeoutSec?: number },
): WorkflowStarterNode {
  return {
    id,
    kind: "agent",
    label,
    refId: "main",
    instructions,
    runMode: "auto",
    onFailure: "halt",
    timeoutSec: opts?.timeoutSec ?? 900,
    position,
  };
}

function humanNode(id: string, label: string, instructions: string, position: { x: number; y: number }): WorkflowStarterNode {
  return {
    id,
    kind: "human",
    label,
    instructions,
    runMode: "approval",
    onFailure: "halt",
    timeoutSec: 86_400,
    position,
  };
}

function endNode(id: string, position: { x: number; y: number }): WorkflowStarterNode {
  return {
    id,
    kind: "end",
    label: "End",
    instructions: "",
    runMode: "auto",
    onFailure: "halt",
    timeoutSec: 60,
    position,
  };
}

function always(id: string, fromId: string, toId: string, priority: number, label = ""): WorkflowStarterEdge {
  return { id, fromId, toId, label, conditionKind: "always", conditionValue: null, priority };
}

function whenContains(
  id: string,
  fromId: string,
  toId: string,
  value: string,
  priority: number,
  label: string,
): WorkflowStarterEdge {
  return { id, fromId, toId, label, conditionKind: "output_contains", conditionValue: value, priority };
}

export function workflowStarterCoverUrl(id: string): string {
  return `${COVER_DIR}/${id}.png`;
}

export function workflowStarterTileClass(aspect: WorkflowStarterCoverAspect): string {
  if (aspect === "16:9") return "aspect-video";
  if (aspect === "4:3") return "aspect-[4/3]";
  if (aspect === "3:4") return "aspect-[3/4]";
  return "aspect-square";
}

export const WORKFLOW_STARTER_TEMPLATES: readonly WorkflowStarterTemplate[] = [
  {
    id: "research-brief",
    title: "Research brief",
    coverAspect: "4:3",
    trigger: MANUAL,
    objective: "Turn a topic into a short, sourced brief the operator can act on.",
    description:
      "The simplest useful workflow: Start hands the topic in, one agent writes the brief, End closes the run. Open the Research step to see {{trigger.input}}.",
    nodes: [
      startNode(
        "start",
        MANUAL,
        "Run this when you have a topic. Type the subject in the run input, or leave it blank and the agent will infer from recent workspace work.",
        at(0),
      ),
      agentNode(
        "research",
        "Write the brief",
        [
          "Write a one-screen research brief.",
          "Topic: {{trigger.input}}",
          "If the topic is empty, infer it from recent tasks, artifacts, and memory — and say what you assumed.",
          "Search the web for the last 14 days. Deliver: 5 facts with sources, 2 implications for this team, 1 recommended next step.",
          "Do not invent citations. If a connector or search is unavailable, say so and still deliver the best brief you can.",
        ].join("\n"),
        at(1),
      ),
      endNode("end", at(2)),
    ],
    edges: [always("e1", "start", "research", 0), always("e2", "research", "end", 1)],
  },
  {
    id: "draft-and-approve",
    title: "Draft and approve",
    coverAspect: "3:4",
    trigger: MANUAL,
    objective: "Draft a piece of writing, pause for a human, then file the approved version.",
    description:
      "Teaches the approval gate. The second agent only runs after you approve, and it reads {{steps.draft.output}} from the first step.",
    nodes: [
      startNode("start", MANUAL, "Describe what to draft in the run input (email, post, update, or one-pager).", at(0)),
      agentNode(
        "draft",
        "Write the draft",
        [
          "Write the requested draft.",
          "Request: {{trigger.input}}",
          "Keep it ready to send: clear subject or title, short body, one ask.",
          "If the request is empty, draft a Friday update from the task board.",
        ].join("\n"),
        at(1),
      ),
      humanNode(
        "approve",
        "Approve the draft",
        "Read the draft from the previous step. Approve to file it, or reject with a note so the run stops.",
        at(2),
      ),
      agentNode(
        "file",
        "File the approved draft",
        [
          "The human approved this draft:",
          "{{steps.draft.output}}",
          "Save it as a workspace artifact or doc if you can. Then summarize where it lives in 3 lines.",
          "Do not send email or publish unless the draft itself is already an internal note.",
        ].join("\n"),
        at(3),
      ),
      endNode("end", at(4)),
    ],
    edges: [
      always("e1", "start", "draft", 0),
      always("e2", "draft", "approve", 1),
      always("e3", "approve", "file", 2),
      always("e4", "file", "end", 3),
    ],
  },
  {
    id: "board-triage",
    title: "Board triage",
    coverAspect: "16:9",
    trigger: MANUAL,
    objective: "Scan the task board, propose a plan, then apply it only after a human says go.",
    description: "A real operating loop: agent reads the board, you approve the plan, then the agent applies it.",
    nodes: [
      startNode("start", MANUAL, "Run anytime the board feels noisy. Optional input: a project or owner to focus on.", at(0)),
      agentNode(
        "scan",
        "Propose the plan",
        [
          "Scan the task board. Focus: {{trigger.input}}",
          "List: overdue, blocked, waiting on a human, and unassigned work that should move this week.",
          "Propose at most 6 updates (status, owner, or priority) and at most 2 new tasks.",
          "Do not apply changes yet. End with a short plan the human can approve.",
        ].join("\n"),
        at(1),
      ),
      humanNode("approve", "Approve the plan", "Approve to let the next step apply the plan. Reject to stop with no board changes.", at(2)),
      agentNode(
        "apply",
        "Apply approved updates",
        [
          "Apply only the plan the human approved:",
          "{{steps.scan.output}}",
          "Update or create tasks to match that plan. Do not add extra work. If something no longer applies, skip it and say so.",
        ].join("\n"),
        at(3),
      ),
      endNode("end", at(4)),
    ],
    edges: [
      always("e1", "start", "scan", 0),
      always("e2", "scan", "approve", 1),
      always("e3", "approve", "apply", 2),
      always("e4", "apply", "end", 3),
    ],
  },
  {
    id: "inbox-to-tasks",
    title: "Inbox to tasks",
    coverAspect: "4:3",
    trigger: MANUAL,
    objective: "Turn inbox threads that are real work into tasks — after a human checks the list.",
    description: "Uses Gmail when connected. If it is not, the agent says so and stops cleanly.",
    nodes: [
      startNode("start", MANUAL, "Optional input: a sender, label, or topic to prioritize.", at(0)),
      agentNode(
        "triage",
        "Triage the inbox",
        [
          "Triage the connected inbox (Gmail if connected). Focus: {{trigger.input}}",
          "List up to 8 threads that are real work: sender, subject, why it matters, suggested task title.",
          "Ignore promotions, social, and receipts. Draft replies in the report only — do not send mail.",
          "If Gmail is not connected, say so in one line and stop. If the inbox is clean, say HEARTBEAT_OK.",
        ].join("\n"),
        at(1),
      ),
      humanNode("approve", "Approve new tasks", "Approve to create tasks from the list. Reject to leave the board unchanged.", at(2)),
      agentNode(
        "create",
        "Create the tasks",
        [
          "Create tasks only for the threads in this triage:",
          "{{steps.triage.output}}",
          "One task per thread. Skip anything marked ignore or HEARTBEAT_OK. Do not send email.",
        ].join("\n"),
        at(3),
      ),
      endNode("end", at(4)),
    ],
    edges: [
      always("e1", "start", "triage", 0),
      always("e2", "triage", "approve", 1),
      always("e3", "approve", "create", 2),
      always("e4", "create", "end", 3),
    ],
  },
  {
    id: "weekly-ops-review",
    title: "Weekly ops review",
    coverAspect: "16:9",
    trigger: cronTrigger("0 9 * * 1"),
    objective: "Every Monday, gather the week that just happened and write an ops digest.",
    description:
      "A scheduled workflow — more than one step, unlike a single scheduled job. Trigger is Mondays at 9:00. Keep it draft until you are ready.",
    nodes: [
      startNode(
        "start",
        cronTrigger("0 9 * * 1"),
        "Fires Mondays at 9:00 in the workspace timezone once you set the workflow to Active.",
        at(0),
      ),
      agentNode(
        "gather",
        "Gather the week",
        [
          "Collect last week's signal from the task board, calendar, and inbox if connected.",
          "Cover: shipped, blocked, slipped, and anything waiting on a human.",
          "Keep it factual. Do not create tasks yet.",
        ].join("\n"),
        at(1),
      ),
      agentNode(
        "digest",
        "Write the digest",
        [
          "Turn this gather into Friday-to-Monday ops digest:",
          "{{steps.gather.output}}",
          "One screen: what shipped, what is stuck, customer/inbox themes, and Monday's first three priorities.",
          "Create tasks only for priorities that are not already on the board.",
        ].join("\n"),
        at(2),
      ),
      endNode("end", at(3)),
    ],
    edges: [always("e1", "start", "gather", 0), always("e2", "gather", "digest", 1), always("e3", "digest", "end", 2)],
  },
  {
    id: "hot-lead-route",
    title: "Hot lead route",
    coverAspect: "3:4",
    trigger: MANUAL,
    objective: "Qualify a lead and take the hot path or the nurture path.",
    description:
      "Teaches conditional routes. The qualify step must include ROUTE:HOT or ROUTE:NURTURE so the graph can branch.",
    nodes: [
      startNode("start", MANUAL, "Paste the lead: name, company, note, or email. The next step will label a route.", at(0)),
      agentNode(
        "qualify",
        "Qualify the lead",
        [
          "Qualify this lead:",
          "{{trigger.input}}",
          "Use public search, CRM, Sheets, or email if connected. Do not invent deal values.",
          "Write a 6-line scorecard, then end with exactly one of these lines:",
          "ROUTE:HOT",
          "ROUTE:NURTURE",
          "Use HOT only if they asked for a meeting, pricing, or a same-week decision.",
        ].join("\n"),
        at(1),
      ),
      agentNode(
        "hot",
        "Prepare the hot handoff",
        [
          "This lead is hot:",
          "{{steps.qualify.output}}",
          "Write a same-day outreach draft and create one high-priority follow-up task with a clear owner if you can.",
          "Do not send the message.",
        ].join("\n"),
        at(2, -1),
      ),
      agentNode(
        "nurture",
        "Queue nurture",
        [
          "This lead is not hot:",
          "{{steps.qualify.output}}",
          "Write a short nurture note and create at most one low-priority follow-up task for next week. Do not send mail.",
        ].join("\n"),
        at(2, 1),
      ),
      endNode("end", at(3)),
    ],
    edges: [
      always("e1", "start", "qualify", 0),
      whenContains("e-hot", "qualify", "hot", "ROUTE:HOT", 0, "Hot"),
      whenContains("e-nurture", "qualify", "nurture", "ROUTE:NURTURE", 1, "Nurture"),
      always("e-hot-end", "hot", "end", 2),
      always("e-nurture-end", "nurture", "end", 3),
    ],
  },
  {
    id: "meeting-follow-up",
    title: "Meeting follow-up",
    coverAspect: "4:3",
    trigger: MANUAL,
    objective: "Turn meeting notes into owners, drafts, and tasks after you approve the list.",
    description: "Paste notes or leave the input empty to use today's calendar. Approval keeps the agent from creating noisy tasks.",
    nodes: [
      startNode("start", MANUAL, "Paste notes or a transcript. If empty, the agent uses today's calendar.", at(0)),
      agentNode(
        "extract",
        "Extract actions",
        [
          "Extract follow-ups from:",
          "{{trigger.input}}",
          "If the input is empty, use today's meetings from the calendar if connected.",
          "List decisions, owners, due dates, and draft a short recap. Do not create tasks yet.",
        ].join("\n"),
        at(1),
      ),
      humanNode("approve", "Approve follow-ups", "Approve to create the tasks and keep the recap. Reject to stop.", at(2)),
      agentNode(
        "apply",
        "Create the follow-ups",
        [
          "Create tasks from the approved list only:",
          "{{steps.extract.output}}",
          "One task per action. Keep titles short. Do not email attendees unless the notes already asked you to draft (not send) a recap.",
        ].join("\n"),
        at(3),
      ),
      endNode("end", at(4)),
    ],
    edges: [
      always("e1", "start", "extract", 0),
      always("e2", "extract", "approve", 1),
      always("e3", "approve", "apply", 2),
      always("e4", "apply", "end", 3),
    ],
  },
  {
    id: "customer-reply",
    title: "Customer reply",
    coverAspect: "1:1",
    trigger: MANUAL,
    objective: "Draft a customer reply and wait for a human before anything is sent.",
    description: "The agent never sends. You approve the draft; the last step only files it.",
    nodes: [
      startNode("start", MANUAL, "Paste the customer message, or a thread summary.", at(0)),
      agentNode(
        "draft",
        "Draft the reply",
        [
          "Draft a reply to:",
          "{{trigger.input}}",
          "If Gmail is connected and the input is a thread hint, pull the latest messages first.",
          "Tone: clear, human, no filler. Include a subject line and the reply body. Do not send.",
        ].join("\n"),
        at(1),
      ),
      humanNode("approve", "Approve the reply", "Approve to file the draft. Reject to stop. Nothing is sent automatically.", at(2)),
      agentNode(
        "file",
        "File the draft",
        [
          "File this approved reply as an artifact or Gmail draft if that connector is connected:",
          "{{steps.draft.output}}",
          "Do not send. Say where the draft now lives.",
        ].join("\n"),
        at(3),
      ),
      endNode("end", at(4)),
    ],
    edges: [
      always("e1", "start", "draft", 0),
      always("e2", "draft", "approve", 1),
      always("e3", "approve", "file", 2),
      always("e4", "file", "end", 3),
    ],
  },
  {
    id: "incident-escalate",
    title: "Incident escalate",
    coverAspect: "16:9",
    trigger: MANUAL,
    objective: "Triage an incident and either close it or pause for a human.",
    description: "Another branch lesson. The triage step must include ROUTE:ESCALATE or ROUTE:RESOLVED.",
    nodes: [
      startNode("start", MANUAL, "Paste the incident: error, customer report, or outage note.", at(0)),
      agentNode(
        "triage",
        "Triage the incident",
        [
          "Triage this incident:",
          "{{trigger.input}}",
          "Check recent tasks, artifacts, and any connected logs or inbox threads.",
          "Write: impact, likely cause, what we already know, and what a human would need.",
          "End with exactly one line: ROUTE:ESCALATE or ROUTE:RESOLVED.",
          "Escalate if customers are blocked, data may be wrong, or you cannot verify a fix.",
        ].join("\n"),
        at(1),
      ),
      humanNode(
        "escalate",
        "Human takeover",
        "The agent could not close this. Read the triage, then approve after you have a next step — or reject to stop.",
        at(2, -1),
      ),
      agentNode(
        "close",
        "Write the close note",
        [
          "This incident looks resolved:",
          "{{steps.triage.output}}",
          "Write a 5-line close note and create a task only if leftover cleanup is real work.",
        ].join("\n"),
        at(2, 1),
      ),
      endNode("end", at(3)),
    ],
    edges: [
      always("e1", "start", "triage", 0),
      whenContains("e-esc", "triage", "escalate", "ROUTE:ESCALATE", 0, "Escalate"),
      whenContains("e-ok", "triage", "close", "ROUTE:RESOLVED", 1, "Resolved"),
      always("e-esc-end", "escalate", "end", 2),
      always("e-ok-end", "close", "end", 3),
    ],
  },
  {
    id: "content-sprint",
    title: "Content sprint",
    coverAspect: "4:3",
    trigger: MANUAL,
    objective: "Plan a week's content, get approval, then put the pieces on the board.",
    description: "A campaign loop: plan → approve → create tasks. Reuse in-progress work before inventing new ideas.",
    nodes: [
      startNode("start", MANUAL, "Optional input: audience, campaign, or channel to focus on.", at(0)),
      agentNode(
        "plan",
        "Plan the week",
        [
          "Plan 3–5 content pieces for the next 7 days.",
          "Focus: {{trigger.input}}",
          "Look at existing artifacts, drafts, and the board first. Reuse work in progress.",
          "For each piece: format, audience, hook, and who should ship it. Do not create tasks yet.",
        ].join("\n"),
        at(1),
      ),
      humanNode("approve", "Approve the slate", "Approve to put the slate on the board. Reject to stop with no new tasks.", at(2)),
      agentNode(
        "board",
        "Create the slate",
        [
          "Create tasks for the approved slate only:",
          "{{steps.plan.output}}",
          "Skip pieces that already exist on the board. Keep titles concrete.",
        ].join("\n"),
        at(3),
      ),
      endNode("end", at(4)),
    ],
    edges: [
      always("e1", "start", "plan", 0),
      always("e2", "plan", "approve", 1),
      always("e3", "approve", "board", 2),
      always("e4", "board", "end", 3),
    ],
  },
];
