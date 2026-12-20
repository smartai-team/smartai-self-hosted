import { z } from "zod";
import { randomUUID } from "node:crypto";

// A voice key is never a chat credential. Browser connections live in the
// owner server's memory only and expire on disconnect or process restart.
const provider = z.enum(["openai", "elevenlabs"]);
const payload = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("connect"),
    provider,
    key: z
      .string()
      .trim()
      .regex(/^[!-~]{12,500}$/),
  }),
  z.strictObject({
    action: z.literal("disconnect"),
    provider,
    version: z.string(),
  }),
  z.strictObject({
    action: z.literal("live"),
    provider: z.literal("openai"),
    version: z.string(),
    sdp: z.string().startsWith("v=0").max(24000),
    paid: z.literal(true),
  }),
  z.strictObject({
    action: z.literal("transcribe"),
    provider: z.literal("elevenlabs"),
    version: z.string(),
    audio: z.base64().min(16).max(2800000),
    format: z.enum(["webm", "mp4", "ogg"]),
    paid: z.literal(true),
  }),
  z.strictObject({
    action: z.literal("speak"),
    provider: z.literal("elevenlabs"),
    version: z.string(),
    run: z.uuid(),
    paid: z.literal(true),
  }),
]);
const hosts = {
  openai: "https://api.openai.com/v1",
  elevenlabs: "https://api.elevenlabs.io/v1",
};
export function voiceService(env, workspace, send = fetch) {
  const current = new Map(),
    active = new Set();
  for (const [name, key] of [
    ["openai", env.OPENAI_API_KEY],
    ["elevenlabs", env.ELEVENLABS_API_KEY],
  ]) {
    if (key) current.set(name, { key, managed: true, version: randomUUID() });
  }
  const status = () =>
    Object.fromEntries(
      [...current].map(([id, { managed, version }]) => [
        id,
        { managed, version },
      ]),
    );
  async function handle(input) {
    const parsed = payload.safeParse(input);
    if (!parsed.success) return [400, { error: "INVALID_VOICE_REQUEST" }];
    const b = parsed.data,
      p = b.provider,
      prev = current.get(p);
    if (active.has(p)) return [409, { error: "VOICE_BUSY" }];
    if (b.action !== "connect" && (!prev || prev.version !== b.version))
      return [409, { error: "VOICE_CONNECTION_CHANGED" }];
    if (b.action === "disconnect") {
      if (prev.managed) return [409, { error: "SERVER_MANAGED" }];
      current.delete(p);
      return [200, status()];
    }
    if (b.action === "connect" && prev)
      return [409, { error: "VOICE_CONNECTION_CHANGED" }];
    const key = b.action === "connect" ? b.key : prev.key;
    const auth =
      p === "openai"
        ? { Authorization: "Bearer " + key }
        : { "xi-api-key": key };
    async function request(path, body) {
      const json = body && !(body instanceof FormData);
      const r = await send(hosts[p] + path, {
        method: body ? "POST" : "GET",
        redirect: "error",
        headers: json ? { ...auth, "Content-Type": "application/json" } : auth,
        body: json ? JSON.stringify(body) : body,
        signal: AbortSignal.timeout(30000),
      });
      if (!r.ok) {
        await r.body?.cancel();
        throw Error(
          [401, 403].includes(r.status) ? "VOICE_ACCESS" : "VOICE_UNAVAILABLE",
        );
      }
      return r;
    }
    active.add(p);
    const started = performance.now(),
      id = randomUUID();
    const log = (stage) =>
      console.info(
        JSON.stringify({
          event: "voice_" + stage,
          id,
          provider: p,
          action: b.action,
          elapsedMs: Math.round(performance.now() - started),
        }),
      );
    log("started");
    try {
      if (b.action === "connect") {
        const result = await request(p === "openai" ? "/models" : "/voices");
        const data = await result.json();
        if (!Array.isArray(p === "openai" ? data.data : data.voices))
          throw Error();
        current.set(p, { key, managed: false, version: randomUUID() });
        log("connected");
        return [200, status()];
      }
      if (b.action === "live") {
        const response = await request("/live/sessions", {
          session: {
            model: "gpt-live-1.2",
            instructions:
              "You are a concise voice assistant. You cannot access the local workspace or perform actions. Never imply that you have read or changed workspace data.",
          },
          transport: { type: "webrtc", sdp: b.sdp },
        });
        const { transport } = await response.json();
        if (
          typeof transport?.sdp !== "string" ||
          !transport.sdp.startsWith("v=0")
        )
          throw Error();
        log("negotiated");
        return [200, { sdp: transport.sdp }];
      }
      if (b.action === "transcribe") {
        const form = new FormData();
        form.set("model_id", "scribe_v2");
        form.set(
          "file",
          new Blob([Buffer.from(b.audio, "base64")], {
            type: "audio/" + b.format,
          }),
          "speech." + b.format,
        );
        const response = await request("/speech-to-text", form);
        const { text } = await response.json();
        if (typeof text !== "string" || !text.trim() || text.length > 6000)
          throw Error();
        log("transcribed");
        return [200, { text }];
      }
      const run = workspace.get(b.run);
      if (
        !run ||
        !["chat", "delegation"].includes(run.feature) ||
        run.status !== "complete" ||
        !run.result
      )
        return [409, { error: "REPLY_UNAVAILABLE" }];
      const audio = await request(
        "/text-to-speech/JBFqnCBsd6RMkjVDRZzb?output_format=mp3_44100_128",
        { text: run.result.slice(0, 2000), model_id: "eleven_multilingual_v2" },
      );
      if (!audio.headers.get("content-type")?.startsWith("audio/"))
        throw Error();
      const bytes = Buffer.from(await audio.arrayBuffer());
      if (!bytes.length) throw Error();
      log("synthesized");
      return [200, { mp3: bytes.toString("base64") }];
    } catch (e) {
      log("failed");
      return [
        502,
        {
          error:
            e.message === "VOICE_ACCESS" ? "VOICE_ACCESS" : "VOICE_UNAVAILABLE",
        },
      ];
    } finally {
      active.delete(p);
    }
  }
  return { status, handle };
}
