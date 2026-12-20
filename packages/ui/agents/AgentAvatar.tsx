import { cn } from "../components/ui";
import { AGENT_CHARACTER_IDS } from "./profileColors";
import { ProfileAgentGlyph } from "./ProfileAgentGlyphs";

const teammates = AGENT_CHARACTER_IDS.filter(id => id !== "antenna");
type AgentAvatarSize = "sm" | "md" | "lg" | "xl";

const SIZE_CLASS: Record<AgentAvatarSize, string> = {
  sm: "h-7 w-7 text-xs",
  md: "h-9 w-9 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-lg",
};

function hashText(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}


export function AgentAvatar({agentId, size = "md", className}: {
  agentId: string; size?: AgentAvatarSize; className?: string;
}) {
  const key = agentId.replace(/^@/,"").toLowerCase();
  const glyph = key === "main" ? "antenna" : teammates[hashText(key) % teammates.length];
  return <span role="img" aria-label={`Avatar for ${agentId}`}
    className={cn("inline-flex shrink-0 overflow-hidden rounded-full shadow-sm", SIZE_CLASS[size], className)}>
    <ProfileAgentGlyph glyph={glyph} />
  </span>;
}
