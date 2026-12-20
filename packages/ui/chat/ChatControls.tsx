import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { AgentAvatar } from "../agents/AgentAvatar";
import {
  addLabel,
  AudioIcon,
  PlusIcon,
  MenuGlyph,
  sections,
  PANEL_CLASS,
  ROW_CLASS,
  EmptyMenuMessage,
} from "./CloudControls";
import { Voice } from "./Voice";

type Model = { id: string; label?: string; configured: boolean };
type Bridge = {
  settings: () => {
    runtime: string;
    revision: number;
    modelId: string;
    direct: { models: Model[] };
    plan?: unknown;
  };
  selectModel: (id: string) => Promise<void>;
  ready: () => boolean;
  sendVoice: (
    id: string,
    text: string,
    target: string,
    revision: number,
  ) => Promise<string>;
  api: (url: string, body?: unknown) => Promise<any>;
};
type Item = {
  id: string;
  name: string;
  kind: string;
  body?: string;
  skill?: string;
  agent?: string;
};
type Section = (typeof sections)[number]["section"];
const el = (id: string) => document.getElementById(id)!;
const prompt = () => el("prompt") as HTMLTextAreaElement;
const agents = () => el("agent-picker") as HTMLSelectElement;
function report(text: string) {
  el("status").textContent = text;
}
function insert(value: string) {
  const field = prompt();
  if (field.readOnly || field.value.length + value.length > field.maxLength) {
    report("This message is too long. Shorten it or choose a smaller file.");
    return;
  }
  field.setRangeText(value, field.selectionStart, field.selectionEnd, "end");
  field.dispatchEvent(new Event("input"));
  field.focus();
}
function Controls({
  bridge,
  voiceSlot,
  identity,
}: {
  bridge: Bridge;
  voiceSlot: HTMLElement;
  identity: HTMLElement;
}) {
  const [open, setOpen] = useState(false),
    [section, select] = useState<Section | null>(null);
  const [query, search] = useState(""),
    [options, items] = useState<Item[]>([]);
  const [problem, error] = useState(""),
    [loading, busy] = useState(false);
  const [voice, setVoice] = useState(false),
    [listening, listen] = useState(false);
  const recognition = useRef<any>(null);
  const file = useRef<HTMLInputElement>(null),
    button = useRef<HTMLButtonElement>(null);
  const picker = agents(),
    current = picker.selectedOptions[0],
    label = current?.dataset.name || "Main agent";
  const ready = bridge.ready(),
    state = bridge.settings();
  const speech =
    (window as any).SpeechRecognition ||
    (window as any).webkitSpeechRecognition;
  function close() {
    setOpen(false);
    select(null);
    search("");
    button.current?.focus();
  }
  function go(s: Section | null) {
    if (!s && section)
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLButtonElement>(
            '[data-chat-section="' + section + '"]',
          )
          ?.focus(),
      );
    select(s);
    search("");
    error("");
    items([]);
  }
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!(e.target as Element).closest("#chat-plus")) close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        const nodes = Array.from(
          document.querySelectorAll<HTMLElement>(
            "#chat-plus " +
              (section ? ".plus-sub" : ".plus-root") +
              " :is(button,a,input)",
          ),
        );
        if (nodes.length) {
          e.preventDefault();
          const i = nodes.indexOf(document.activeElement as HTMLElement);
          nodes[
            (i + (e.key === "ArrowDown" ? 1 : i < 0 ? 0 : -1) + nodes.length) %
              nodes.length
          ].focus();
        }
      }
      if (e.key === "Escape") {
        e.preventDefault();
        if (section) go(null);
        else close();
      }
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", key);
    };
  }, [open, section]);
  useEffect(() => {
    let live = true;
    if (!section || section === "model" || section === "agents") {
      busy(false);
      return;
    }
    busy(true);
    const connectors = section === "connectors";
    bridge
      .api(connectors ? "/api/connector-names" : "/api/operations")
      .then((data) => {
        if (live)
          items(
            connectors
              ? data.names.map((id: string) => ({
                  name: id,
                  id,
                  kind: "connector",
                }))
              : data.entries.filter(
                  (r: Item) => r.kind === section.slice(0, -1),
                ),
          );
      })
      .catch(() => {
        if (live) error("Couldn’t load options. Reopen this menu to retry.");
      })
      .finally(() => {
        if (live) busy(false);
      });
    return () => {
      live = false;
    };
  }, [section]);
  useEffect(() => {
    const stop = () => {
      recognition.current?.abort();
      recognition.current = null;
      listen(false);
    };
    window.addEventListener("pagehide", stop);
    return () => {
      stop();
      window.removeEventListener("pagehide", stop);
    };
  }, []);
  function dictate() {
    if (recognition.current) {
      recognition.current.stop();
      return;
    }
    try {
      const next = new speech();
      recognition.current = next;
      next.lang = navigator.language;
      next.onresult = (e: any) => {
        if (recognition.current === next)
          insert(e.results[0][0].transcript + " ");
      };
      next.onend = () => {
        if (recognition.current === next) {
          listen(false);
          recognition.current = null;
        }
      };
      next.onerror = () =>
        report(
          "Dictation stopped. Check your browser’s microphone permissions.",
        );
      next.start();
      listen(true);
    } catch {
      recognition.current = null;
      listen(false);
      report("Dictation is unavailable in this browser.");
    }
  }
  async function attach(files: File[]) {
    const draft = prompt().value,
      target = picker.value;
    try {
      if (!files.length) return;
      if (files.some((f) => f.size > 24000) || files.length > 5) throw Error();
      const parts = await Promise.all(
        files.map(async (f) => {
          const text = new TextDecoder("utf-8", { fatal: true }).decode(
            await f.arrayBuffer(),
          );
          if (text.includes("\0") || !text.trim()) throw Error();
          return (
            "\n\n[Attached text: " + f.name + "]\n" + text + "\n[/Attachment]\n"
          );
        }),
      );
      if (
        !bridge.ready() ||
        picker.value !== target ||
        prompt().value !== draft
      ) {
        report("Draft changed. Choose your files again.");
        return;
      }
      insert(parts.join(""));
    } catch {
      report(
        "Choose up to five UTF-8 text files. The message limit is 6,000 characters.",
      );
    }
  }
  const rows =
    section === "agents"
      ? Array.from(picker.options)
          .filter((o) => !o.disabled)
          .map((o) => ({
            id: o.value,
            name: o.dataset.name || "Main agent",
            kind: "agent",
            agent: o.dataset.agent || "main",
          }))
      : section === "model"
        ? state.direct.models
            .filter(
              (m) =>
                m.configured && (state.plan || state.runtime === "lightweight"),
            )
            .map((m) => ({ id: m.id, name: m.label || m.id, kind: "model" }))
        : options;
  const filtered: Item[] = rows.filter((r) =>
    r.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  async function choose(row: Item) {
    close();
    if (row.kind === "agent") {
      if (picker.disabled || !bridge.ready()) return;
      picker.value = row.id;
      picker.dispatchEvent(new Event("change"));
      prompt().focus();
    } else if (row.kind === "model") {
      if (row.id === state.modelId) return;
      if (
        !(await (window as any).satConfirm(
          "Use " +
            row.name +
            " as the workspace model for new runs? This also affects other agents using the default.",
        ))
      )
        return;
      try {
        await bridge.selectModel(row.id);
      } catch {
        report("Could not update the model. Refresh settings and try again.");
      }
    } else if (row.kind === "skill") insert("/" + row.skill + " ");
    else if (row.kind === "connector") insert("@" + row.name + " ");
    else
      insert(
        "[" + row.kind + " · " + row.name + "] " + (row.body || "") + "\n",
      );
  }
  const settings = () => {
    close();
    (el("chat-preferences") as HTMLDialogElement).showModal();
  };
  return (
    <>
      {createPortal(
        <AgentAvatar agentId={current?.dataset.agent || "main"} size="lg" />,
        identity,
      )}
      <input
        type="file"
        multiple
        accept="text/*,.md,.csv,.json,.ts,.tsx,.py,.js,.yaml,.yml"
        hidden
        ref={file}
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          e.target.value = "";
          void attach(files);
        }}
      />
      <button
        type="button"
        ref={button}
        disabled={!ready}
        className="round-control"
        data-testid="chat-composer-plus-menu"
        aria-expanded={open}
        aria-label={addLabel}
        aria-haspopup="menu"
        onClick={() => (open ? close() : setOpen(true))}
      >
        <PlusIcon />
      </button>
      {open && (
        <div className="composer-popups">
          <div
            role="menu"
            aria-label="Add to chat"
            className={PANEL_CLASS + " plus-root"}
            data-expanded={!!section}
          >
            <button
              className={ROW_CLASS}
              role="menuitem"
              type="button"
              onClick={() => {
                close();
                file.current?.click();
              }}
            >
              <MenuGlyph>+</MenuGlyph>
              <span>Add files</span>
            </button>
            <div className="my-1 border-t border-[color:var(--atelier-border)]" />
            {sections.map((s) => (
              <button
                key={s.section}
                data-chat-section={s.section}
                type="button"
                role="menuitem"
                className={ROW_CLASS}
                aria-expanded={s.section === section}
                onClick={() => go(section === s.section ? null : s.section)}
              >
                <MenuGlyph>{s.glyph}</MenuGlyph>
                <span className="flex-1">{s.label}</span>
                <span aria-hidden>›</span>
              </button>
            ))}
          </div>
          {section && (
            <div
              className={PANEL_CLASS + " plus-sub"}
              key={section}
              role="menu"
              aria-label={section}
            >
              <button
                type="button"
                className={ROW_CLASS}
                onClick={() => go(null)}
              >
                ‹ {sections.find((s) => s.section === section)?.label}
              </button>
              <input
                type="search"
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.preventDefault();
                }}
                autoFocus
                aria-label={"Search " + section}
                placeholder="Search…"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              {section === "tasks" && (
                <div className="flex">
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    className={ROW_CLASS}
                    href="/tasks?new=1"
                  >
                    ＋ New task
                  </a>
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    className={ROW_CLASS}
                    href="/tasks"
                  >
                    Task board
                  </a>
                </div>
              )}
              {section === "connectors" && (
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  className={ROW_CLASS}
                  href="/connectors"
                >
                  Manage connectors
                </a>
              )}
              {section === "skills" && (
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  className={ROW_CLASS}
                  href="/skills"
                >
                  Manage skills
                </a>
              )}
              {section === "model" && (
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  className={ROW_CLASS}
                  href="/settings"
                >
                  Manage models
                </a>
              )}
              {section === "projects" && (
                <button type="button" className={ROW_CLASS} onClick={settings}>
                  Chat settings
                </button>
              )}
              {problem || loading || !filtered.length ? (
                <EmptyMenuMessage>
                  {problem ||
                    (loading
                      ? "Loading…"
                      : query
                        ? "No matches."
                        : "No " + section + " available.")}
                </EmptyMenuMessage>
              ) : (
                filtered.map((row) => (
                  <button
                    role="menuitem"
                    type="button"
                    key={row.id}
                    className={ROW_CLASS}
                    onClick={() => void choose(row)}
                  >
                    {row.agent && <AgentAvatar agentId={row.agent} size="sm" />}
                    <span className="flex-1 truncate">{row.name}</span>
                    {((row.kind === "agent" && picker.value === row.id) ||
                      (row.kind === "model" && state.modelId === row.id)) &&
                      "✓"}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
      {createPortal(
        <>
          {!prompt().value.trim() && (
            <button
              type="button"
              className="round-control"
              title="Enter full voice chat mode"
              aria-label="Voice chat"
              disabled={!ready || listening}
              onClick={() => setVoice(true)}
            >
              <AudioIcon phone />
            </button>
          )}
          <button
            type="button"
            className="round-control"
            disabled={!ready || !speech}
            aria-pressed={listening}
            title={
              !speech
                ? "Dictation is unavailable in this browser"
                : listening
                  ? "Stop dictation"
                  : "Dictate message"
            }
            aria-label={listening ? "Stop dictation" : "Dictate message"}
            onClick={dictate}
          >
            <AudioIcon phone={false} />
          </button>
        </>,
        voiceSlot,
      )}
      {voice &&
        createPortal(
          <Voice
            agent={label}
            target={picker.value}
            revision={state.revision}
            send={bridge.sendVoice}
            close={() => setVoice(false)}
          />,
          document.body,
        )}
    </>
  );
}

export function mountChat(composer: HTMLElement, field: HTMLTextAreaElement) {
  function slot(id: string) {
    const node = document.createElement("div");
    node.id = id;
    return node;
  }
  const plus = slot("chat-plus"),
    audio = slot("chat-audio"),
    identity = slot("chat-identity");
  composer.prepend(plus);
  el("run-button").before(audio);
  const heading = el("workspace-title").parentElement!;
  heading.prepend(identity);
  heading.append(el("agent-target"));
  agents().setAttribute("aria-label", "Chat with");
  const grants = slot("chat-grants");
  composer.before(grants);
  grants.onclick = () =>
    (el("chat-preferences") as HTMLDialogElement).showModal();
  const settings = document.createElement("button");
  settings.type = "button";
  settings.className = "round-control";
  settings.ariaLabel = "Chat settings";
  settings.title = "Chat settings";
  settings.textContent = "•••";
  settings.onclick = () =>
    (el("chat-preferences") as HTMLDialogElement).showModal();
  heading.after(settings);
  const scroll = slot("chat-thread");
  el("chat-intro").before(scroll);
  scroll.append(el("chat-intro"), el("detail"));
  const root = createRoot(plus);
  let bridge: Bridge;
  function sync() {
    if (!bridge) return;
    const selected = agents().selectedOptions[0];
    el("workspace-title").textContent = selected?.dataset.name || "Main agent";
    field.placeholder = "Message @" + (selected?.dataset.agent || "main") + "…";
    const permissions = [];
    if ((el("allow-actions") as HTMLInputElement).checked)
      permissions.push("Workspace actions");
    if ((el("allow-project") as HTMLInputElement).checked)
      permissions.push("Code & edits");
    grants.replaceChildren();
    if (permissions.length) {
      const edit = document.createElement("button");
      edit.type = "button";
      edit.textContent = permissions.join(" · ") + " · Review";
      grants.append(edit);
    }
    composer.classList.toggle("no-message", !field.value.trim());
    root.render(
      <Controls bridge={bridge} voiceSlot={audio} identity={identity} />,
    );
  }
  field.addEventListener("input", sync);
  return {
    sync,
    bind(b: Bridge) {
      bridge = b;
      sync();
    },
  };
}
