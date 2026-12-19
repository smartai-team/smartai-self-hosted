export type ModelProviderBrandId =
  | "codex"
  | "openai"
  | "anthropic"
  | "gemini"
  | "kimi"
  | "xai"
  | "openrouter";

export type ModelProviderBrandSpec = {
  src: string;
  hex: string;
  name: string;
  fallback: string;
  /** `cover` is for self-contained app icons; `contain` is for glyphs on a tinted tile. */
  fit: "contain" | "cover";
};

export const MODEL_PROVIDER_BRAND: Record<ModelProviderBrandId, ModelProviderBrandSpec> = {
  codex: { src: "/brand/providers/openai-mono.svg", hex: "#111111", name: "OpenAI", fallback: "O", fit: "cover" },
  openai: { src: "/brand/providers/openai.svg", hex: "#10A37F", name: "OpenAI", fallback: "O", fit: "contain" },
  anthropic: { src: "/brand/providers/claude.svg", hex: "#D97757", name: "Claude", fallback: "C", fit: "contain" },
  gemini: { src: "/brand/providers/gemini.svg", hex: "#8E75B2", name: "Gemini", fallback: "G", fit: "contain" },
  kimi: { src: "/brand/providers/kimi.svg", hex: "#1783FF", name: "Kimi", fallback: "K", fit: "contain" },
  xai: { src: "/brand/providers/grok.svg", hex: "#050505", name: "Grok", fallback: "G", fit: "cover" },
  openrouter: { src: "/brand/providers/openrouter.svg", hex: "#7624F4", name: "OpenRouter", fallback: "R", fit: "contain" },
};

export function modelProviderBrand(id: string): ModelProviderBrandSpec | undefined {
  return MODEL_PROVIDER_BRAND[id as ModelProviderBrandId];
}
