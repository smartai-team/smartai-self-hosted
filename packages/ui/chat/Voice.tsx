import { useEffect, useRef, useState } from "react";
type Provider = "openai" | "elevenlabs";
type Connection = { version: string; managed: boolean };
type Config = Partial<Record<Provider, Connection>>;
type Props = {
  agent: string;
  target: string;
  revision: number;
  thread: () => string | null;
  send: (
    id: string,
    text: string,
    target: string,
    revision: number,
    thread: string | null,
  ) => Promise<{ id: string; thread: string }>;
  close: () => void;
};
const labels = { openai: "OpenAI (GPT)", elevenlabs: "ElevenLabs" };
const keys = {
  openai: "https://platform.openai.com/api-keys",
  elevenlabs: "https://elevenlabs.io/app/settings/api-keys",
};
const secureVoice =
  window.isSecureContext &&
  (location.protocol === "https:" ||
    (location.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)));
async function voiceRequest(body?: object, signal?: AbortSignal) {
  if (!secureVoice) throw Error("SECURE_ORIGIN_REQUIRED");
  const response = await fetch("/api/chat/voice", {
    signal,
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error);
  return data;
}

export function Voice({ agent, target, revision, thread, send, close }: Props) {
  const modal = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null);
  const [providers, update] = useState<Config>(),
    [provider, select] = useState<Provider>("openai");
  const [status, stage] = useState("Loading…"),
    [problem, error] = useState("");
  const [transcript, review] = useState(""),
    [muted, mute] = useState(false);
  const pending = useRef<{ text: string; id: string } | null>(null);
  const [destination, advance] = useState(() => ({
    agent,
    target,
    revision,
    thread: thread(),
  }));
  const connection = providers?.[provider];
  const audio = useRef<HTMLAudioElement>(null);
  const ref = useRef<{
    mic?: MediaStream;
    peer?: RTCPeerConnection;
    channel?: RTCDataChannel;
    recorder?: MediaRecorder;
    timer?: number;
    url?: string;
    controller: AbortController;
  }>({ controller: new AbortController() });
  function stop() {
    const call = ref.current;
    ref.current = { controller: new AbortController() };
    call.controller.abort();
    clearTimeout(call.timer);
    if (call.channel?.readyState === "open")
      try {
        call.channel.send(JSON.stringify({ type: "session.close" }));
      } catch {}
    call.mic?.getTracks().forEach((t) => t.stop());
    call.peer?.close();
    if (audio.current) {
      audio.current.pause();
      audio.current.srcObject = null;
      audio.current.removeAttribute("src");
    }
    if (call.url) URL.revokeObjectURL(call.url);
    mute(false);
    stage("");
  }
  function finish() {
    stop();
    modal.current?.close();
    close();
  }
  function fail(e: any) {
    stop();
    error(
      e.name === "NotAllowedError"
        ? "Microphone or playback blocked. Allow access and try again."
        : e.message === "VOICE_ACCESS"
          ? "Check the key and its voice permissions."
          : e.message === "VOICE_CONNECTION_CHANGED"
            ? "The connection changed. Reopen voice chat."
            : e.message === "VOICE_SEND_UNKNOWN"
              ? "Couldn’t confirm delivery. Check chat history before editing or resending. Retrying unchanged uses the same request."
              : e.message === "VOICE_TARGET_CHANGED"
                ? "The chat changed. Close voice and check the current agent."
                : e.message === "REPLY_UNAVAILABLE"
                  ? "Couldn’t play the reply. Check chat history before retrying."
                  : "Couldn’t complete voice setup or playback. Check your connection and API access.",
    );
  }
  useEffect(() => {
    modal.current!.showModal();
    if (!secureVoice) {
      stage("");
      error("Open this workspace over HTTPS or localhost to connect voice.");
      return;
    }
    const { signal } = ref.current.controller;
    voiceRequest(undefined, signal)
      .then((config: Config) => {
        if (signal.aborted) return;
        update(config);
        if (config.elevenlabs && !config.openai) select("elevenlabs");
        stage("");
      })
      .catch((e) => {
        if (!signal.aborted) fail(e);
      });
    window.addEventListener("pagehide", finish);
    return () => {
      window.removeEventListener("pagehide", finish);
      stop();
    };
  }, []);
  async function configure() {
    const { signal } = ref.current.controller;
    const body = connection
      ? { action: "disconnect", provider, version: connection.version }
      : { action: "connect", provider, key: input.current!.value.trim() };
    if (input.current) input.current.value = "";
    stage(connection ? "Disconnecting…" : "Checking key…");
    error("");
    try {
      const config = await voiceRequest(body, signal);
      if (!signal.aborted) {
        update(config);
        stage("");
      }
    } catch (e) {
      if (!signal.aborted) fail(e);
    }
  }
  async function start() {
    if (!connection || status) return;
    if (
      provider === "elevenlabs" &&
      (!destination.thread ||
        thread() !== destination.thread ||
        target !== destination.target ||
        revision !== destination.revision)
    ) {
      error("The chat changed. Close voice and check the current agent.");
      return;
    }
    error("");
    stage("Allow microphone access…");
    const call = ref.current,
      signal = call.controller.signal;
    const params = { provider, version: connection.version, paid: true };
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (signal.aborted) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      call.mic = stream;
      if (provider === "openai") {
        stage("Connecting…");
        const peer = (call.peer = new RTCPeerConnection());
        const events = (call.channel = peer.createDataChannel("oai-events"));
        peer.addTrack(stream.getAudioTracks()[0], stream);
        peer.ontrack = (e) => {
          if (signal.aborted) return;
          audio.current!.srcObject = e.streams[0] || new MediaStream([e.track]);
          audio.current!.play().catch((e) => {
            if (!signal.aborted) fail(e);
          });
        };
        call.timer = window.setTimeout(() => fail(Error()), 35000);
        peer.onconnectionstatechange = () => {
          if (signal.aborted) return;
          if (peer.connectionState === "connected") {
            clearTimeout(call.timer);
            stage("Live");
          }
          if (
            ["failed", "closed", "disconnected"].includes(peer.connectionState)
          )
            fail(Error());
        };
        events.onmessage = (e) => {
          if (signal.aborted) return;
          try {
            const event = JSON.parse(e.data);
            if (event.type === "error") fail(Error());
            if (event.type === "session.closed") stop();
          } catch {}
        };
        await peer.setLocalDescription(await peer.createOffer());
        if (signal.aborted) return;
        const result = await voiceRequest(
          { ...params, action: "live", sdp: peer.localDescription!.sdp },
          signal,
        );
        if (!signal.aborted)
          await peer.setRemoteDescription({ type: "answer", sdp: result.sdp });
      } else {
        const format = ["webm", "mp4", "ogg"].find((f) =>
          MediaRecorder.isTypeSupported("audio/" + f),
        );
        if (!format) throw Error();
        const recorder = (call.recorder = new MediaRecorder(stream, {
          mimeType: "audio/" + format,
          audioBitsPerSecond: 64000,
        }));
        const pieces: Blob[] = [];
        recorder.ondataavailable = (e) => pieces.push(e.data);
        recorder.onerror = () => {
          if (!signal.aborted) fail(Error());
        };
        recorder.onstop = async () => {
          if (signal.aborted) return;
          clearTimeout(call.timer);
          stream.getTracks().forEach((t) => t.stop());
          call.mic = undefined;
          stage("Transcribing…");
          try {
            const bytes = new Uint8Array(await new Blob(pieces).arrayBuffer());
            if (bytes.length > 2100000) throw Error();
            let binary = "";
            for (let i = 0; i < bytes.length; i += 8192)
              binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
            const { text } = await voiceRequest(
              { ...params, action: "transcribe", format, audio: btoa(binary) },
              signal,
            );
            if (!signal.aborted) {
              review(text);
              stage("");
            }
          } catch (e) {
            if (!signal.aborted) fail(e);
          }
        };
        recorder.start();
        stage("Listening…");
        call.timer = window.setTimeout(() => {
          if (recorder.state === "recording") recorder.stop();
        }, 60000);
      }
    } catch (e) {
      if (!signal.aborted) fail(e);
    }
  }
  async function speak() {
    const call = ref.current,
      signal = call.controller.signal;
    const text = transcript.trim();
    if (!pending.current || pending.current.text !== text)
      pending.current = { text, id: crypto.randomUUID() };
    let acknowledged = false;
    error("");
    stage("Waiting for " + destination.agent + "…");
    try {
      const { id, thread: next } = await send(
        pending.current.id,
        text,
        destination.target,
        destination.revision,
        destination.thread,
      );
      acknowledged = true;
      advance({ ...destination, thread: next });
      pending.current = null;
      review("");
      for (let i = 0; i < 120 && !signal.aborted; i++) {
        const r = await fetch("/api/runs/" + id, { signal });
        if (!r.ok) throw Error();
        const run = await r.json();
        if (run.status === "complete") {
          stage("Playing reply…");
          const { mp3 } = await voiceRequest(
            {
              action: "speak",
              provider,
              version: connection!.version,
              run: id,
              paid: true,
            },
            signal,
          );
          if (signal.aborted) return;
          const bytes = Uint8Array.from(atob(mp3), (c) => c.charCodeAt(0));
          audio.current!.src = call.url = URL.createObjectURL(
            new Blob([bytes], { type: "audio/mpeg" }),
          );
          audio.current!.onended = () => {
            if (!signal.aborted) stop();
          };
          await audio.current!.play();
          return;
        }
        if (run.status !== "running") throw Error();
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
      throw Error();
    } catch (e: any) {
      if (!signal.aborted)
        fail(
          acknowledged
            ? Error("REPLY_UNAVAILABLE")
            : e.message === "VOICE_TARGET_CHANGED"
              ? e
              : Error("VOICE_SEND_UNKNOWN"),
        );
    }
  }
  return (
    <dialog
      ref={modal}
      className="voice-modal atelier-theme"
      aria-labelledby="voice-heading"
      onCancel={(e) => {
        e.preventDefault();
        finish();
      }}
    >
      <button
        className="voice-close"
        type="button"
        aria-label="Close voice chat"
        onClick={finish}
      >
        ×
      </button>
      <h2 id="voice-heading">
        {connection || !providers ? "Voice chat" : "Connect voice"}
      </h2>
      <audio ref={audio} autoPlay />
      {providers && (
        <>
          <div className="voice-providers">
            {(["elevenlabs", "openai"] as const).map((p) => (
              <button
                key={p}
                type="button"
                disabled={!!status || !!transcript}
                aria-pressed={provider === p}
                onClick={() => {
                  select(p);
                  error("");
                }}
              >
                {labels[p]}
                {providers[p] ? " ✓" : ""}
              </button>
            ))}
          </div>
          <p>
            {provider === "openai"
              ? "Talk directly to GPT Live. This separate call has no workspace access. Your ChatGPT plan doesn’t include API usage."
              : "Record up to one minute. Review the transcript before sending it to " +
                destination.agent +
                ". ElevenLabs receives audio and reads up to 2,000 characters of the reply."}
          </p>
          <p>Voice uses a paid API key. The voice is AI-generated.</p>
          {!connection ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void configure();
              }}
            >
              <label>
                {labels[provider]} API key
                <input
                  key={provider}
                  ref={input}
                  type="password"
                  required
                  minLength={12}
                  maxLength={500}
                  autoComplete="off"
                  spellCheck={false}
                />
              </label>
              <p>
                <a href={keys[provider]} target="_blank" rel="noreferrer">
                  Get an API key ↗
                </a>{" "}
                · Held in server memory until disconnect or restart.
              </p>
              <button className="voice-primary" disabled={!!status}>
                Connect {labels[provider]}
              </button>
            </form>
          ) : (
            !status && (
              <>
                {transcript ? (
                  <>
                    <textarea
                      aria-label="Transcript"
                      value={transcript}
                      maxLength={6000}
                      onChange={(e) => review(e.target.value)}
                    />
                    <button
                      className="voice-primary"
                      disabled={!transcript.trim()}
                      onClick={speak}
                    >
                      Send to {destination.agent} and read aloud
                    </button>
                    <button
                      onClick={() => {
                        pending.current = null;
                        review("");
                      }}
                    >
                      Discard
                    </button>
                  </>
                ) : (
                  <>
                    <button className="voice-primary" onClick={start}>
                      {provider === "openai"
                        ? "Start voice chat"
                        : "Record message"}
                    </button>
                    {!connection.managed && (
                      <button onClick={configure}>Disconnect</button>
                    )}
                  </>
                )}
              </>
            )
          )}
        </>
      )}
      {status && <p role="status">{status}</p>}
      {status === "Live" && (
        <button
          onClick={() => {
            ref.current.mic!.getAudioTracks()[0].enabled = muted;
            mute(!muted);
          }}
        >
          {muted ? "Unmute" : "Mute"}
        </button>
      )}
      {status === "Listening…" && (
        <button
          className="voice-primary"
          onClick={() => {
            const r = ref.current.recorder;
            if (r?.state === "recording") r.stop();
          }}
        >
          Stop and transcribe
        </button>
      )}
      {status && providers && <button onClick={finish}>End voice chat</button>}
      {problem && <p role="alert">{problem}</p>}
    </dialog>
  );
}
