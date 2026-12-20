import { test } from "node:test";
import assert from "node:assert/strict";
import { checkProvider } from "./provider-check.mjs";

const cases = [
  ["openai/gpt-4.1-mini", "OPENAI", "sk-proj-", "https://api.openai.com/v1/models/gpt-4.1-mini", {id:"gpt-4.1-mini"}],
  ["anthropic/claude-sonnet-5-5", "ANTHROPIC", "sk-ant-api03-", "https://api.anthropic.com/v1/models/claude-sonnet-5-5", {id:"claude-sonnet-5-5"}],
  ["google/gemini-4-neon", "GEMINI", "AIza", "https://generativelanguage.googleapis.com/v1beta/models/gemini-4-neon", {name:"models/gemini-4-neon"}],
  ["moonshot/kimi-k3", "MOONSHOT", "sk-", "https://api.moonshot.ai/v1/models", {data:[{id:"kimi-k3"}]}],
  ["zai/glm-5.3", "ZAI", "example.", "https://api.z.ai/api/paas/v4/models", {data:[{id:"glm-5.3"}]}],
  ["xai/grok-4.7", "XAI", "xai-", "https://api.x.ai/v1/models", {data:[{id:"other"},{id:"grok-4.7"}]}],
  ["openrouter/anthropic/claude-sonnet-4.6", "OPENROUTER", "sk-or-v1-", "https://openrouter.ai/api/v1/key", {data:{label:"private-label"}}],
];

for (const [model, provider, prefix, expected, response] of cases) {
  test(provider + " checks only the selected account and returns a bounded status", async () => {
    const field = provider + "_API_KEY";
    const env = {
      [field]: prefix + "test-workspace-only",
      ["SAT_AGENT_" + field]: prefix + "test-additional-only",
    };
    for (const source of ["workspace", "additional"]) {
      const seen = [];
      const result = await checkProvider({model, source}, env, async (url, init) => {
        seen.push([url, init]);
        return Response.json(response);
      });
      assert.deepEqual(result, [200, {status:provider === "OPENROUTER" ? "account" : "model"}]);
      assert.equal(seen.length, 1);
      const [[url, init]] = seen;
      assert.equal(url, expected);
      assert.equal(init.method, "GET");
      assert.equal(init.body, undefined);
      assert.equal(init.redirect, "error");
      assert.equal(init.credentials, "omit");
      assert.equal(init.cache, "no-store");
      assert.ok(init.signal instanceof AbortSignal);
      const key = prefix + "test-" + source + "-only";
      assert.deepEqual(init.headers, provider === "ANTHROPIC"
        ? {"x-api-key":key, "anthropic-version":"2023-06-01"} :
        provider === "GEMINI" ? {"x-goog-api-key":key} : {Authorization:"Bearer " + key});
    }
    assert.deepEqual(await checkProvider({model, source:"workspace"}, env,
      async () => Response.json({id:"different", data:[{id:"different"}]})), [200, {status:"access"}]);
  });
}

const base = {model:"openai/gpt-4.1-mini", source:"workspace"};
const config = {OPENAI_API_KEY:"sk-proj-test-workspace-only"};

test("invalid input, key source, absent credentials or inappropriate keys never trigger a request", async () => {
  let count = 0;
  const send = async () => { count++; return Response.json({}); };
  for (const body of [null, false, {}, [], {...base, source:"auto"}, {...base, key:"ignored"},
    {...base, url:"https://example.org"}, {...base, model:"openai/missing"}, {...base, model:"toString"}]) {
    assert.deepEqual(await checkProvider(body, config, send), [400, {status:"invalid"}]);
  }
  assert.deepEqual(await checkProvider({...base, source:"additional"}, config, send), [200, {status:"missing"}]);
  assert.deepEqual(await checkProvider(base, {SAT_AGENT_OPENAI_API_KEY:config.OPENAI_API_KEY}, send),
    [200, {status:"missing"}]);
  for (const key of ["sk-ant-oat-fake-token", "sk-ant-api03-test-only", "sk-or-example-test", "short", "sk-\ninvalid-value"]) {
    assert.deepEqual(await checkProvider(base, {OPENAI_API_KEY:key}, send), [200, {status:"key"}]);
  }
  assert.equal(count, 0);
});

test("provider responses with errors, malformed bodies or timeouts disclose no details", async () => {
  for (const [status, code] of [[401,"key"], [403,"access"], [404,"access"], [429,"limit"], [302,"network"], [500,"network"]]) {
    assert.deepEqual(await checkProvider(base, config, async () => new Response("sensitive", {status})),
      [200, {status:code}]);
  }
  for (const send of [async () => new Response("invalid"), async () => { throw Error("private details"); },
    async () => Response.json({id:"gpt-4.1-mini", data:"x".repeat(1024*1024)})]) {
    assert.deepEqual(await checkProvider(base, config, send), [200, {status:"network"}]);
  }
  assert.deepEqual(await checkProvider(base, config, async () => {throw new DOMException("", "TimeoutError")}),
    [200, {status:"timeout"}]);
});

test("duplicate checks are refused until the previous request completes", async () => {
  let resolve;
  const pending = checkProvider(base, config, async () => new Promise(done => { resolve = done; }));
  assert.deepEqual(await checkProvider(base, config, async () => Response.json({})), [200,{status:"busy"}]);
  resolve(Response.json({id:"gpt-4.1-mini"}));
  assert.deepEqual(await pending, [200,{status:"model"}]);
  assert.deepEqual(await checkProvider(base, config, async () => Response.json({id:"gpt-4.1-mini"})), [200,{status:"model"}]);
});

test("subscription credentials never qualify for API model checks or direct replies", async () => {
  const {resolveDirect} = await import("../dist/runtime/direct.js");
  let sent = 0;
  const model = cases[1][0];
  for (const key of ["sk-ant-oat-fake-token", "sk-ant-ort-fake-token"]) {
    const config = { ANTHROPIC_API_KEY:key, SAT_AGENT_ANTHROPIC_API_KEY:key };
    for (const source of ["workspace","additional"]) {
      const result = await checkProvider({source,model},config,async()=>{ sent++; });
      assert.deepEqual(result,[200,{status:"key"}]);
    }
    assert.throws(()=>resolveDirect(config,model),/RUNTIME_NOT_CONFIGURED/);
  }
  assert.equal(sent,0);
});
