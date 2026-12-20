import { availableModels } from "../dist/runtime/direct.js";

// Keep destinations and key rules aligned with deploy/setup/providers.py.
// The browser cannot submit a key, endpoint, header or arbitrary model path.
const lookups = {
  openai: ["OPENAI_API_KEY", "https://api.openai.com/v1/models/"],
  anthropic: ["ANTHROPIC_API_KEY", "https://api.anthropic.com/v1/models/"],
  google: ["GEMINI_API_KEY", "https://generativelanguage.googleapis.com/v1beta/models/"],
  moonshot: ["MOONSHOT_API_KEY", "https://api.moonshot.ai/v1/models"],
  xai: ["XAI_API_KEY", "https://api.x.ai/v1/models"],
  zai: ["ZAI_API_KEY", "https://api.z.ai/api/paas/v4/models"],
  openrouter: ["OPENROUTER_API_KEY", "https://openrouter.ai/api/v1/key"],
};

function matchesProvider(provider, key) {
  if (!/^[A-Za-z0-9_.-]{16,480}$/.test(key) || /^(sk-ant-(?:oat|ort)|sk-admin-|eyJ)/.test(key))
    return false;
  for (const [prefix, owner] of [
    ["sk-proj-", "openai"], ["sk-svcacct-", "openai"], ["sk-or-", "openrouter"],
    ["sk-ant-", "anthropic"], ["xai-", "xai"], ["AIza", "google"], ["AQ.", "google"],
  ]) {
    if (key.startsWith(prefix)) return provider === owner;
  }
  if (key.startsWith("sk-")) return provider === "openai" || provider === "moonshot";
  return provider === (key.includes(".") ? "zai" : "google");
}

async function readMetadata(response) {
  const parts = [];
  let size = 0;
  for await (const part of response.body) {
    size += part.length;
    if (size > 1024 * 1024) throw Error("RESPONSE_TOO_LARGE");
    parts.push(part);
  }
  return JSON.parse(Buffer.concat(parts).toString("utf8"));
}

const checking = new WeakSet();
const result = status => [200, { status }];
export async function checkProvider(body, env, send = fetch) {
  if (!body || typeof body !== "object" || Object.keys(body).length !== 2 ||
      !Object.hasOwn(body, "model") || !Object.hasOwn(body, "source") ||
      typeof body.model !== "string" || !["workspace", "additional"].includes(body.source))
    return [400, { status: "invalid" }];

  const additional = body.source === "additional";
  const provider = body.model.split("/", 1)[0];
  const model = body.model.slice(provider.length + 1);
  if (!Object.hasOwn(lookups, provider) || /^\.{1,2}$/.test(model) ||
      !availableModels(additional ? {} : env).models.some(m => m.id === body.model))
    return [400, { status: "invalid" }];

  const [field, url] = lookups[provider];
  const key = env[additional ? "SAT_AGENT_" + field : field];
  if (typeof key !== "string" || !key.trim()) return result("missing");
  if (!matchesProvider(provider, key)) return result("key");
  if (checking.has(env)) return result("busy");

  const headers = provider === "anthropic"
    ? { "x-api-key": key, "anthropic-version": "2023-06-01" }
    : provider === "google" ? { "x-goog-api-key": key } : { Authorization: "Bearer " + key };
  const signal = AbortSignal.timeout(12_000);
  checking.add(env);
  try {
    const response = await send(url.endsWith("/") ? url + encodeURIComponent(model) : url, {
      method: "GET", headers, signal, redirect: "error", credentials: "omit", cache: "no-store",
    });
    if (response.status !== 200) {
      await response.body?.cancel();
      return result(({401:"key",403:"access",404:"access",429:"limit"})[response.status] ?? "network");
    }
    const data = await readMetadata(response);
    if (provider === "openrouter")
      return result(typeof data?.data?.label === "string" && data.data.label.trim() ? "account" : "access");
    const found = provider === "google" ? data?.name === "models/" + model :
      provider === "openai" || provider === "anthropic" ? data?.id === model :
      Array.isArray(data?.data) && data.data.some(row => row?.id === model);
    return result(found ? "model" : "access");
  } catch (error) {
    return result(signal.aborted || error?.name === "TimeoutError" ? "timeout" : "network");
  } finally {
    checking.delete(env);
  }
}
