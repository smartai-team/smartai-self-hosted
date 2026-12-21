import assert from "node:assert/strict";
import test from "node:test";
import { choices, planEfforts, resolveThinking } from "./thinking.js";

test("existing GPT connections retain Auto, Fast uses the lowest supported effort", () => {
  for (const id of ["openai/gpt-6.1-terra","chatgpt/gpt-6-luna","chatgpt/gpt-5.4","extra/openai/gpt-6-sol"]) {
    assert.equal(resolveThinking("auto",id),undefined);
    assert.equal(resolveThinking(undefined,id),undefined);
    assert.equal(resolveThinking("fast",id),"low");
    for (const level of ["low","medium","high"]) assert.equal(resolveThinking(level,id),level);
  }
});

test("catalog capability restrictions override family defaults and only known fields survive", () => {
  const {efforts} = planEfforts([{effort:"low",description:"unused"},"none","unknown",null]);
  assert.deepEqual(efforts,["none","low"]);
  assert.deepEqual(choices("chatgpt/gpt-6-luna",efforts),{fast:"none",low:"low"});
  assert.equal(resolveThinking("high","chatgpt/gpt-6-luna",efforts),false);
  assert.equal(resolveThinking("fast","chatgpt/gpt-6-luna",[]),false);
  assert.equal(resolveThinking("fast","chatgpt/custom",["minimal"]),"minimal");
});

test("unsupported models and invalid effort cannot activate reasoning", () => {
  assert.deepEqual(choices(null),{});
  for (const id of ["chatgpt/gpt-5.4-pro","chatgpt/gpt-5-chat-latest","openai/gpt-4.1-mini","anthropic/claude-sonnet-5-5","openrouter/openai/gpt-6",undefined])
    assert.equal(resolveThinking("high",id),false);
  for (const value of ["constructor","__proto__",null,["low"],"xhigh",3])
    assert.equal(resolveThinking(value,"openai/gpt-6-sol"),false);
});
