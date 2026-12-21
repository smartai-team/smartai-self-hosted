export const thinkingLabels = {auto:"Auto",fast:"Fast",low:"Low",medium:"Medium",high:"High"} as const;
export type Thinking = keyof typeof thinkingLabels;
const efforts = ["none","minimal","low","medium","high"] as const;
type Effort = (typeof efforts)[number];

// Persist only recognized capability names from the plan catalog.
export function planEfforts(levels: unknown) {
  if (!Array.isArray(levels)) return {};
  const values = levels.map(level => typeof level === "string" ? level : level?.effort);
  return {efforts: efforts.filter(level => values.includes(level))};
}

export function choices(modelId: string | null = "", advertised?: readonly string[]) {
  const id = (modelId ?? "").replace(/^extra\//,"");
  const result: Partial<Record<Thinking,Effort>> = {};
  if (!/^(openai|chatgpt)\//.test(id)) return result;
  const slug = id.slice(id.indexOf("/") + 1);
  // Older connections predate capability storage. Only infer known families.
  const supported = advertised ?? (
    /^gpt-6(?:[.-]|$)/.test(slug) ? ["low","medium","high"] :
    /^gpt-5(?:[.-]|$)/.test(slug) && !/pro|chat/.test(slug) ? ["low","medium","high"] : []
  );
  const fastest = efforts.find(value => supported.includes(value));
  if (fastest && fastest !== "high" && fastest !== "medium") result.fast = fastest;
  for (const level of ["low","medium","high"] as const)
    if (supported.includes(level)) result[level] = level;
  return result;
}

export function resolveThinking(level: unknown, id?: string, advertised?: readonly string[]) {
  if (level === undefined || level === "auto") return undefined;
  const options = choices(id, advertised);
  if (typeof level !== "string" || !Object.hasOwn(options, level)) return false;
  return options[level as Thinking];
}
