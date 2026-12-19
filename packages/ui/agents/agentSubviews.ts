export type AgentPageSubview = "chat" | "overview" | "automation" | "files";
export type AgentModalSheet = "edit" | "sharing" | "config";
export type AgentSubview = AgentPageSubview | AgentModalSheet;

export const AGENT_DEFAULT_SUBVIEW: AgentPageSubview = "chat";

/** Slot on the agent tab row where embedded chat mounts Computer use + Info. */
export const AGENT_CHAT_TOOLBAR_SLOT_ID = "agent-chat-toolbar-slot";

export const LEGACY_AGENT_TAB_ALIASES: Record<string, AgentSubview> = {
  tasks: "overview",
  relationships: "overview",
  skills: "overview",
  activity: "overview",
  secrets: "config",
  model: "config",
  "crons-pulses": "automation",
  "shared-with-me": "sharing",
};

export const AGENT_SUBVIEW_TABS: Array<{ id: AgentPageSubview; label: string }> = [
  { id: "chat", label: "Chat" },
  { id: "overview", label: "Overview" },
  { id: "automation", label: "Automations" },
  { id: "files", label: "Agent Workspace" },
];

export const AGENT_MODAL_SHEETS: Array<{ id: AgentModalSheet; label: string }> = [
  { id: "edit", label: "Edit" },
  { id: "sharing", label: "Sharing" },
  { id: "config", label: "Advanced Settings" },
];

const PAGE_SUBVIEWS = new Set<string>(AGENT_SUBVIEW_TABS.map((tab) => tab.id));
const MODAL_SHEETS = new Set<string>(AGENT_MODAL_SHEETS.map((sheet) => sheet.id));
const KNOWN_SUBVIEWS = new Set<string>([...PAGE_SUBVIEWS, ...MODAL_SHEETS]);

function parseSearch(search: string): URLSearchParams {
  return new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
}

function resolveRawTab(search: string): AgentSubview | null {
  const qs = parseSearch(search);
  const raw = String(qs.get("tab") || "").trim().toLowerCase();
  const legacy = LEGACY_AGENT_TAB_ALIASES[raw];
  if (legacy) return legacy;
  if (KNOWN_SUBVIEWS.has(raw)) return raw as AgentSubview;
  return null;
}

export function isAgentPageSubview(value: string | null | undefined): value is AgentPageSubview {
  return Boolean(value && PAGE_SUBVIEWS.has(value));
}

export function isAgentModalSheet(value: string | null | undefined): value is AgentModalSheet {
  return Boolean(value && MODAL_SHEETS.has(value));
}

export function resolveAgentSubview(search: string): AgentSubview {
  const qs = parseSearch(search);
  const raw = resolveRawTab(search);
  const hasFile = Boolean(String(qs.get("file") || "").trim());
  if (raw) return raw;
  if (hasFile) return "files";
  return AGENT_DEFAULT_SUBVIEW;
}

export function resolveAgentPageSubview(search: string): AgentPageSubview {
  const qs = parseSearch(search);
  const raw = resolveRawTab(search);
  if (isAgentPageSubview(raw)) return raw;
  const hasFile = Boolean(String(qs.get("file") || "").trim());
  if (hasFile) return "files";
  return AGENT_DEFAULT_SUBVIEW;
}

export function resolveAgentModalSheet(search: string): AgentModalSheet | null {
  const qs = parseSearch(search);
  const sheet = String(qs.get("sheet") || "").trim().toLowerCase();
  if (isAgentModalSheet(sheet)) return sheet;
  const raw = resolveRawTab(search);
  return isAgentModalSheet(raw) ? raw : null;
}

export function isAgentDetailPath(pathname: string): boolean {
  return /^\/agents\/[^/]+$/.test(String(pathname || ""));
}

export function isAgentDetailChatRoute(pathname: string, search: string): boolean {
  return isAgentDetailPath(pathname) && resolveAgentPageSubview(search) === "chat";
}
