export type ScheduledJobCoverAspect = "1:1" | "4:3" | "3:4" | "16:9";

export type ScheduledJobTemplate = {
  id: string;
  title: string;
  scheduleExpr: string;
  coverAspect: ScheduledJobCoverAspect;
  message: string;
  timeoutSeconds?: number;
  /** Connector / model / capability marks shown on the template tile (optional tools included). */
  toolIds: readonly string[];
};

const MODEL_TOOLS = ["openai", "anthropic", "grok"] as const;

const COVER_DIR = "/brand/automations/templates";

export function scheduledJobTemplateCoverUrl(id: string): string {
  return `${COVER_DIR}/${id}.png`;
}

export function scheduledJobTemplateTileClass(aspect: ScheduledJobCoverAspect): string {
  if (aspect === "16:9") return "aspect-video";
  if (aspect === "4:3") return "aspect-[4/3]";
  if (aspect === "3:4") return "aspect-[3/4]";
  return "aspect-square";
}

export const SCHEDULED_JOB_TEMPLATES: readonly ScheduledJobTemplate[] = [
  {
    id: "morning-brief",
    title: "Morning brief",
    scheduleExpr: "0 8 * * 1-5",
    coverAspect: "4:3",
    toolIds: ["gcal", "gmail", "slack", ...MODEL_TOOLS],
    message: [
      "Prepare this morning's operator brief in the workspace timezone.",
      "1) Check today's calendar (Google Calendar if connected) and list meetings with time, attendees, and one prep note each.",
      "2) Skim unread email (Gmail if connected) for anything that needs a same-day reply. Do not send mail.",
      "3) Scan the task board for blockers, overdue work, and anything waiting on a human.",
      "4) Mention weather only if it affects travel or outdoor plans.",
      "Deliver 5–8 bullets, most urgent first. If a connector is missing, skip that section in one line. Create a task only if something new needs follow-up. If nothing needs attention, reply HEARTBEAT_OK.",
    ].join("\n"),
  },
  {
    id: "inbox-triage",
    title: "Inbox triage",
    scheduleExpr: "0 9 * * 1-5",
    coverAspect: "3:4",
    toolIds: ["gmail", "outlook", "slack", ...MODEL_TOOLS],
    message: [
      "Triage the connected inbox (Gmail if connected).",
      "List threads that need a human today: sender, subject, why it matters, suggested next step.",
      "Draft replies in your response for anything you can answer from workspace context. Do not send mail unless the operator already approved sending.",
      "Create a task only for real work, not newsletters.",
      "Cap the report at 8 threads. Ignore promotions, social, and automated receipts. If Gmail is not connected, say so and stop. If the inbox is clean, reply HEARTBEAT_OK.",
    ].join("\n"),
  },
  {
    id: "weekly-news",
    title: "Weekly news report",
    scheduleExpr: "0 9 * * 1",
    coverAspect: "16:9",
    timeoutSeconds: 360,
    toolIds: ["browser", "bing", "slack", ...MODEL_TOOLS],
    message: [
      "Compile a weekly news brief for this team.",
      "Infer the industry, customers, and competitors from workspace memory, recent tasks, and artifacts. Search the web for the last 7 days only.",
      "Deliver: 5 stories that should change how we work this week (headline, why it matters, source); 2 things we can ignore; 1 recommended action (create a task if it is real work).",
      "Skip gossip and generic AI roundups. Prefer primary sources. If you cannot infer the domain, still deliver the best brief you can and say what you assumed.",
    ].join("\n"),
  },
  {
    id: "weather-report",
    title: "Weather report",
    scheduleExpr: "0 7 * * *",
    coverAspect: "1:1",
    toolIds: ["gcal", "browser", ...MODEL_TOOLS],
    message: [
      "Give today's weather brief for the workspace timezone and any locations on today's calendar.",
      "Include conditions, high/low, precipitation, and whether anyone should adjust travel or outdoor plans.",
      "One short paragraph plus 3 bullets. If you cannot determine a location, use the workspace timezone city and say so.",
      "If weather is ordinary, keep it to 4 lines. Do not create tasks unless weather will break a scheduled meeting or trip.",
    ].join("\n"),
  },
  {
    id: "kpi-report",
    title: "KPI report",
    scheduleExpr: "0 9 * * 1",
    coverAspect: "4:3",
    timeoutSeconds: 360,
    toolIds: ["google-analytics", "hubspot", "excel", ...MODEL_TOOLS],
    message: [
      "Produce this week's KPI snapshot.",
      "Look for connected Sheets, analytics, CRM, ads, or workspace artifacts with metrics. Compare to last week when you can.",
      "Deliver a tight scorecard: 4–6 KPIs with current value, direction (up/down/flat), and a one-line read; 1 risk; 1 opportunity.",
      "Do not invent numbers. If a source is missing, list the KPI as \"needs source\" and which connector would unlock it.",
      "Create a task only for a metric that is off-track and has a clear owner.",
    ].join("\n"),
  },
  {
    id: "meeting-prep",
    title: "Meeting prep",
    scheduleExpr: "0 8 * * 1-5",
    coverAspect: "16:9",
    toolIds: ["gcal", "google-meet", "gmail", ...MODEL_TOOLS],
    message: [
      "Prep the operator for today's meetings.",
      "Read the calendar (Google Calendar / Meet if connected). For each meeting in the next 10 hours: purpose, attendees, what we owe, and 3 talking points or questions.",
      "Pull context from email, tasks, and docs when they exist. Skip cancelled events and all-day holds.",
      "If there are no meetings, reply HEARTBEAT_OK. Do not email attendees.",
    ].join("\n"),
  },
  {
    id: "end-of-day-wrap",
    title: "End-of-day wrap",
    scheduleExpr: "0 17 * * 1-5",
    coverAspect: "3:4",
    toolIds: ["gmail", "slack", "gcal", ...MODEL_TOOLS],
    message: [
      "Write the end-of-day wrap.",
      "What shipped, what is blocked, what slipped, and what the operator should decide tonight or tomorrow morning.",
      "Check the task board, recent comments, and inbox if connected.",
      "5–8 bullets. Name owners. Create at most 2 tasks for unfinished work that would otherwise be forgotten. If the day was quiet, reply HEARTBEAT_OK.",
    ].join("\n"),
  },
  {
    id: "stale-follow-ups",
    title: "Stale follow-ups",
    scheduleExpr: "0 10 * * 1-5",
    coverAspect: "4:3",
    toolIds: ["gmail", "slack", "hubspot", ...MODEL_TOOLS],
    message: [
      "Find stale follow-ups.",
      "Check overdue and blocked tasks, plus unanswered outbound email from the last 14 days if Gmail is connected.",
      "For each item: who we are waiting on, how long, and the next nudge (draft only — do not send).",
      "Cap at 8 items. Ignore newsletters. If nothing is stale, reply HEARTBEAT_OK.",
    ].join("\n"),
  },
  {
    id: "competitor-watch",
    title: "Competitor watch",
    scheduleExpr: "0 8 * * 1",
    coverAspect: "16:9",
    timeoutSeconds: 360,
    toolIds: ["browser", "bing", "x", ...MODEL_TOOLS],
    message: [
      "Run a competitor watch for the last 7 days.",
      "Infer competitors from memory, the public site, and recent work. Search for launches, pricing, hiring, incidents, and notable press.",
      "Deliver 4–6 moves, each with: what happened, why it matters to us, and whether we should respond.",
      "No filler. If you cannot name competitors, propose 3 from public search and mark them as guesses.",
    ].join("\n"),
  },
  {
    id: "weekly-digest",
    title: "Weekly digest",
    scheduleExpr: "0 16 * * 5",
    coverAspect: "1:1",
    toolIds: ["gcal", "gmail", "slack", ...MODEL_TOOLS],
    message: [
      "Write Friday's weekly digest for the operator.",
      "Cover shipped work, open blockers, customer or inbox themes, and next week's first three priorities.",
      "Use the board, calendar, and email if connected. Keep it to one screen.",
      "End with \"Monday first\" — the single most important start. Create tasks only for priorities that are not already on the board.",
    ].join("\n"),
  },
  {
    id: "sales-pipeline",
    title: "Sales pipeline",
    scheduleExpr: "0 9 * * 1",
    coverAspect: "3:4",
    timeoutSeconds: 360,
    toolIds: ["hubspot", "salesforce", "gmail", ...MODEL_TOOLS],
    message: [
      "Review the sales pipeline.",
      "Use a connected CRM, Sheets, or tasks tagged as leads or deals. List open opportunities by stage, aging, and next step. Flag anything silent for 7+ days.",
      "If no CRM is connected, reconstruct a pipeline from tasks and email, and say it is inferred. Do not invent deal values.",
      "Create a task for each deal that needs a human this week. If there is no pipeline signal, reply HEARTBEAT_OK.",
    ].join("\n"),
  },
  {
    id: "content-calendar",
    title: "Content calendar",
    scheduleExpr: "0 9 * * 1",
    coverAspect: "4:3",
    toolIds: ["notion", "google-drive", "instagram", ...MODEL_TOOLS],
    message: [
      "Plan this week's content calendar.",
      "Look at existing artifacts, social drafts, the task board, and any connected docs or Sheets for planned posts.",
      "Propose 3–5 pieces for the next 7 days: format, audience, hook, and who should ship it. Reuse work already in progress before inventing new ideas.",
      "Create tasks only for pieces that are missing from the board. If the calendar is already full, summarize it and reply with no new tasks.",
    ].join("\n"),
  },
];
