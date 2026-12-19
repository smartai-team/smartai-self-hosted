export const USER_PROFILE_ICON_KIND_IDS = ["color", "mark", "agent"] as const;

export type UserProfileIconKind = (typeof USER_PROFILE_ICON_KIND_IDS)[number];

export const USER_PROFILE_ICON_IDS = [
  "initials",
  "atelier",
  "aurora",
  "ember",
  "sage",
  "slate",
  "rose",
  "gold",
  "midnight",
  "coral",
  "lilac",
  "moss",
  "pearl",
  "charcoal",
  "spark",
  "leaf",
  "wave",
  "star",
  "bolt",
  "moon",
  "sun",
  "heart",
  "gem",
  "bloom",
  "flame",
  "orbit",
  "compass",
  "droplet",
  "bean",
  "cloud",
  "screen",
  "bunny",
  "cat",
  "bear",
  "axolotl",
  "sprout",
  "antenna",
  "peach",
  "delta",
] as const;

type BaseUserProfileIconId = (typeof USER_PROFILE_ICON_IDS)[number];
export const AGENT_CHARACTER_IDS = ["bean", "cloud", "screen", "bunny", "cat", "bear", "axolotl", "sprout", "antenna", "peach", "delta"] as const;
export type AgentCharacterId = (typeof AGENT_CHARACTER_IDS)[number];
/** Fixed body hex in the icon id; iconColorId independently stores its background. */
export type AgentCharacterVariantId = `${AgentCharacterId}--${string}`;
export type UserProfileIconId = BaseUserProfileIconId | AgentCharacterVariantId;

export type UserProfileIconGlyph =
  | "initials"
  | "spark"
  | "leaf"
  | "wave"
  | "star"
  | "bolt"
  | "moon"
  | "sun"
  | "heart"
  | "gem"
  | "bloom"
  | "flame"
  | "orbit"
  | "compass"
  | "droplet"
  | "bean"
  | "cloud"
  | "screen"
  | "bunny"
  | "cat"
  | "bear"
  | "axolotl"
  | "sprout"
  | "antenna"
  | "peach"
  | "delta";

export const USER_PROFILE_ICON_META: Record<
  BaseUserProfileIconId,
  { label: string; fill: string; gradient: string; glyph: UserProfileIconGlyph; kind: UserProfileIconKind }
> = {
  initials: { label: "Initials", fill: "#4f46e5", gradient: "linear-gradient(to bottom right, #6366f1, #4f46e5)", glyph: "initials", kind: "color" },
  atelier: { label: "Atelier", fill: "#4f46e5", gradient: "linear-gradient(to bottom right, #6366f1, #4f46e5)", glyph: "initials", kind: "color" },
  aurora: { label: "Aurora", fill: "#0369a1", gradient: "linear-gradient(to bottom right, #06b6d4, #0369a1)", glyph: "initials", kind: "color" },
  ember: { label: "Ember", fill: "#c2410c", gradient: "linear-gradient(to bottom right, #f59e0b, #c2410c)", glyph: "initials", kind: "color" },
  sage: { label: "Sage", fill: "#0f766e", gradient: "linear-gradient(to bottom right, #10b981, #0f766e)", glyph: "initials", kind: "color" },
  slate: { label: "Slate", fill: "#334155", gradient: "linear-gradient(to bottom right, #64748b, #1e293b)", glyph: "initials", kind: "color" },
  rose: { label: "Rose", fill: "#be185d", gradient: "linear-gradient(to bottom right, #d946ef, #be185d)", glyph: "initials", kind: "color" },
  gold: { label: "Gold", fill: "#b45309", gradient: "linear-gradient(to bottom right, #d97706, #9a3412)", glyph: "initials", kind: "color" },
  midnight: { label: "Midnight", fill: "#1e1b4b", gradient: "linear-gradient(to bottom right, #334155, #1e1b4b)", glyph: "initials", kind: "color" },
  coral: { label: "Coral", fill: "#e11d48", gradient: "linear-gradient(to bottom right, #f43f5e, #c2410c)", glyph: "initials", kind: "color" },
  lilac: { label: "Lilac", fill: "#7c3aed", gradient: "linear-gradient(to bottom right, #8b5cf6, #a21caf)", glyph: "initials", kind: "color" },
  moss: { label: "Moss", fill: "#3f6212", gradient: "linear-gradient(to bottom right, #65a30d, #115e59)", glyph: "initials", kind: "color" },
  pearl: { label: "Soft White", fill: "#e9e7e2", gradient: "linear-gradient(to bottom right, #f2f0eb, #e9e7e2)", glyph: "initials", kind: "color" },
  charcoal: { label: "Soft Black", fill: "#292d35", gradient: "linear-gradient(to bottom right, #353a43, #292d35)", glyph: "initials", kind: "color" },
  spark: { label: "Spark", fill: "#4f46e5", gradient: "linear-gradient(to bottom right, #6366f1, #4f46e5)", glyph: "spark", kind: "mark" },
  leaf: { label: "Leaf", fill: "#0f766e", gradient: "linear-gradient(to bottom right, #10b981, #0f766e)", glyph: "leaf", kind: "mark" },
  wave: { label: "Wave", fill: "#0369a1", gradient: "linear-gradient(to bottom right, #06b6d4, #075985)", glyph: "wave", kind: "mark" },
  star: { label: "Star", fill: "#c2410c", gradient: "linear-gradient(to bottom right, #f59e0b, #c2410c)", glyph: "star", kind: "mark" },
  bolt: { label: "Bolt", fill: "#7c3aed", gradient: "linear-gradient(to bottom right, #8b5cf6, #a21caf)", glyph: "bolt", kind: "mark" },
  moon: { label: "Moon", fill: "#1e293b", gradient: "linear-gradient(to bottom right, #334155, #312e81)", glyph: "moon", kind: "mark" },
  sun: { label: "Sun", fill: "#c2410c", gradient: "linear-gradient(to bottom right, #f59e0b, #be123c)", glyph: "sun", kind: "mark" },
  heart: { label: "Heart", fill: "#be123c", gradient: "linear-gradient(to bottom right, #e11d48, #9d174d)", glyph: "heart", kind: "mark" },
  gem: { label: "Gem", fill: "#4338ca", gradient: "linear-gradient(to bottom right, #6366f1, #0e7490)", glyph: "gem", kind: "mark" },
  bloom: { label: "Bloom", fill: "#6d28d9", gradient: "linear-gradient(to bottom right, #d946ef, #6d28d9)", glyph: "bloom", kind: "mark" },
  flame: { label: "Flame", fill: "#c2410c", gradient: "linear-gradient(to bottom right, #f97316, #9f1239)", glyph: "flame", kind: "mark" },
  orbit: { label: "Orbit", fill: "#3730a3", gradient: "linear-gradient(to bottom right, #0ea5e9, #3730a3)", glyph: "orbit", kind: "mark" },
  compass: { label: "Compass", fill: "#0f766e", gradient: "linear-gradient(to bottom right, #14b8a6, #115e59)", glyph: "compass", kind: "mark" },
  droplet: { label: "Droplet", fill: "#1d4ed8", gradient: "linear-gradient(to bottom right, #38bdf8, #1d4ed8)", glyph: "droplet", kind: "mark" },
  bean: { label: "Bean", fill: "#4338ca", gradient: "linear-gradient(to bottom right, #6366f1, #312e81)", glyph: "bean", kind: "agent" },
  cloud: { label: "Cloud", fill: "#0369a1", gradient: "linear-gradient(to bottom right, #22d3ee, #1d4ed8)", glyph: "cloud", kind: "agent" },
  screen: { label: "Screen", fill: "#0f766e", gradient: "linear-gradient(to bottom right, #2dd4bf, #115e59)", glyph: "screen", kind: "agent" },
  bunny: { label: "Bunny", fill: "#ec91ba", gradient: "linear-gradient(to bottom right, #ec91ba, #ec91ba)", glyph: "bunny", kind: "agent" },
  cat: { label: "Cat", fill: "#ff984d", gradient: "linear-gradient(to bottom right, #ff984d, #ff984d)", glyph: "cat", kind: "agent" },
  bear: { label: "Bear", fill: "#bd906f", gradient: "linear-gradient(to bottom right, #bd906f, #bd906f)", glyph: "bear", kind: "agent" },
  axolotl: { label: "Axolotl", fill: "#ec91ba", gradient: "linear-gradient(to bottom right, #ec91ba, #ec91ba)", glyph: "axolotl", kind: "agent" },
  sprout: { label: "Sprout", fill: "#62c995", gradient: "linear-gradient(to bottom right, #62c995, #62c995)", glyph: "sprout", kind: "agent" },
  antenna: { label: "Antenna", fill: "#9974fb", gradient: "none", glyph: "antenna", kind: "agent" },
  peach: { label: "Peach", fill: "#ff9060", gradient: "none", glyph: "peach", kind: "agent" },
  delta: { label: "Delta", fill: "#47dfb1", gradient: "none", glyph: "delta", kind: "agent" },
};

export function normalizeUserProfileIconHex(value: unknown): string | null {
  const raw = String(value ?? "").trim();
  const match = raw.match(/^#?([0-9a-fA-F]{6})$/);
  if (!match) return null;
  return `#${match[1].toLowerCase()}`;
}

function hexChannel(hex: string, shift: number): number {
  return parseInt(hex.slice(1), 16) >> shift & 255;
}

export function userProfileIconForeground(fill: string): string {
  const hex = normalizeUserProfileIconHex(fill);
  if (!hex) return "#f8fafc";
  const r = hexChannel(hex, 16);
  const g = hexChannel(hex, 8);
  const b = hexChannel(hex, 0);
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance > 0.64 ? "#0f172a" : "#f8fafc";
}
