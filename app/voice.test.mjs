import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { voiceService } from "./voice.mjs";

test("Plan-only accounts do not supply API credit. A voice key stays on the server and is revocable", async () => {
  const key = "dummy-voice-key-12345";
  const calls = [];
  const voice = voiceService(
    { SAT_CHATGPT_SECRET: "fixture", SAT_AGENT_OPENAI_API_KEY: "fixture" },
    {},
    async (url, init) => {
      calls.push(url);
      assert.equal(init.redirect, "error");
      assert.equal(init.headers.Authorization, "Bearer " + key);
      return Response.json(
        url.endsWith("models")
          ? { data: [{}] }
          : { transport: { sdp: "v=0 answer" }, secret: key },
      );
    },
  );
  assert.deepEqual(voice.status(), {});
  const [status, result] = await voice.handle({
    action: "connect",
    provider: "openai",
    key,
  });
  assert.equal(status, 200);
  assert.equal(JSON.stringify(result).includes(key), false);
  const { version } = result.openai;
  const request = {
    provider: "openai",
    action: "live",
    version,
    sdp: "v=0 offer",
  };
  assert.equal((await voice.handle(request))[0], 400);
  assert.equal(
    (await voice.handle({ ...request, paid: true, provider: "elevenlabs" }))[0],
    400,
  );
  assert.deepEqual(await voice.handle({ ...request, paid: true }), [
    200,
    { sdp: "v=0 answer" },
  ]);
  assert.deepEqual(
    await voice.handle({ provider: "openai", action: "disconnect", version }),
    [200, {}],
  );
  assert.equal((await voice.handle({ ...request, paid: true }))[0], 409);
  assert.deepEqual(calls, [
    "https://api.openai.com/v1/models",
    "https://api.openai.com/v1/live/sessions",
  ]);
});
test("ElevenLabs audio and completed reply stay bound to one server-managed key", async () => {
  const key = "fixture-elevenlabs";
  const id = randomUUID();
  const voice = voiceService(
    { ELEVENLABS_API_KEY: key },
    {
      get: (run) =>
        run === id
          ? { status: "complete", feature: "chat", result: "Test" }
          : null,
    },
    async (url, init) => {
      assert.equal(init.headers["xi-api-key"], key);
      if (url.endsWith("speech-to-text")) {
        assert.equal(init.body.get("model_id"), "scribe_v2");
        return Response.json({ text: "Transcript" });
      }
      assert.equal(JSON.parse(init.body).text, "Test");
      return new Response("sound", {
        headers: { "content-type": "audio/mpeg" },
      });
    },
  );
  const cfg = {
    provider: "elevenlabs",
    version: voice.status().elevenlabs.version,
  };
  assert.equal((await voice.handle({ ...cfg, action: "disconnect" }))[0], 409);
  assert.deepEqual(
    await voice.handle({
      ...cfg,
      action: "transcribe",
      paid: true,
      audio: "AAAAAAAAAAAAAAAA",
      format: "webm",
    }),
    [200, { text: "Transcript" }],
  );
  assert.equal(
    (
      await voice.handle({
        ...cfg,
        action: "speak",
        paid: true,
        run: randomUUID(),
      })
    )[0],
    409,
  );
  assert.deepEqual(
    await voice.handle({ ...cfg, action: "speak", paid: true, run: id }),
    [200, { mp3: Buffer.from("sound").toString("base64") }],
  );
});
test("voice errors never echo provider responses or credentials", async () => {
  const voice = voiceService(
    {},
    {},
    async () => new Response("sensitive", { status: 403 }),
  );
  assert.deepEqual(
    await voice.handle({
      provider: "openai",
      action: "connect",
      key: "fixture-api-key",
    }),
    [502, { error: "VOICE_ACCESS" }],
  );
  assert.deepEqual(voice.status(), {});
});
