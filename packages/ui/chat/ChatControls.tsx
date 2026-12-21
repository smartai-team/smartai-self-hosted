import { ChatHeader, type ChatContext } from "./ChatHeader";
import { starterSkills } from "../skills/StarterSkills";
import { ChatModelMenu, preference } from "./ChatModelMenu";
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
import {
  attachmentDraft,
  Attachments,
  type AttachmentState,
} from "./Attachments";
import { Voice } from "./Voice";

type Model = { id: string; label?: string; configured: boolean };
type Bridge = {
  context: () => ChatContext;
  settings: () => {
    runtime: string;
    revision: number;
    modelId: string;
    direct: { models: Model[] };
    plan?: unknown;
  };
  selectModel: (id: string) => Promise<void>;
  ready: () => boolean;
  meeting: () => string | undefined;
  images: () => boolean;
  voiceDestination: () => string | null;
  sendVoice: (
    id: string,
    text: string,
    target: string,
    revision: number,
    destination: string | null,
  ) => Promise<{ id: string; thread: string }>;
  api: (url: string, body?: unknown) => Promise<any>;
};
type Item = {
  id: string;
  name: string;
  kind: string;
  body?: string;
  skill?: string;
  meta?: string;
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
  if (field.readOnly || field.value.length - (field.selectionEnd - field.selectionStart) + value.length > field.maxLength) {
    report("This message is too long. Shorten it or choose a smaller file.");
    return false;
  }
  field.setRangeText(value, field.selectionStart, field.selectionEnd, "end");
  field.dispatchEvent(new Event("input"));
  field.focus();
  return true;
}
function Controls({
  bridge,
  draft,
  voiceSlot,
  identity,
}: {
  bridge: Bridge;
  draft: AttachmentState;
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
              " :is(button:enabled,a,input)",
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
  const rows: Item[] =
    section === "agents"
      ? Array.from(picker.options)
          .filter((o) => !o.disabled)
          .map((o) => ({
            id: o.value,
            name: o.dataset.name || "Main agent",
            kind: "agent",
            agent: o.dataset.agent || "main",
          }))
      : options;
  const starters: Item[] = section === "skills"
    ? starterSkills.map(({ token, meta }) => ({
        id: "starter:" + token, name: token, kind: "starter", skill: token, meta,
      }))
    : [];
  const custom = rows.filter(row => row.kind !== "skill" || !starters.some(item => item.skill === row.skill));
  const filtered = [...starters, ...custom].filter((r) =>
    [r.name, r.skill, r.meta].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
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
    } else if (row.kind === "starter") {
      const field = prompt();
      const prefix = /\S$/.test(field.value.slice(0, field.selectionStart)) ? " " : "";
      if (!insert(prefix + "/" + row.skill + " ")) return;
      if (row.skill === "create-task")
        report(picker.value || bridge.meeting() ? "This chat can draft a task. Use Tasks to save it." :
          "To save a task, enable edits in Chat settings and confirm when sending. Otherwise you’ll get a draft.");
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
      {createPortal(
        <ChatHeader context={bridge.context()} meeting={bridge.meeting()} api={bridge.api} settings={settings} />,
        el("chat-toolbar"),
      )}
      <Attachments file={file} draft={draft} ready={ready} />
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
              disabled={draft.busy}
              title="Up to five images, PDFs, DOCX or text files, 8 MB each"
              onClick={() => {
                close();
                if (bridge.meeting())
                  report("Files can only be attached in a single-agent chat.");
                else file.current?.click();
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
              {section === "projects" && (
                <button type="button" className={ROW_CLASS} onClick={settings}>
                  Chat settings
                </button>
              )}
              {section === "skills" && problem && filtered.length > 0 && <p role="status" className="p-2 text-xs">Custom skills are unavailable.</p>}
              {section === "model" ? (
                <ChatModelMenu state={state} agent={current} meeting={!!bridge.meeting()} query={query} choose={choose} />
              ) : (problem && section !== "skills") || (loading && section !== "skills") || !filtered.length ? (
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
                    {row.meta ? (
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{row.name}</span>
                        <span className="block truncate text-xs font-medium text-[color:var(--atelier-text-muted)]">{row.meta}</span>
                      </span>
                    ) : <span className="flex-1 truncate">{row.name}</span>}
                    {(row.kind === "agent" && picker.value === row.id) &&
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
          {!bridge.meeting() &&
            !draft.parts.length &&
            !draft.busy &&
            !prompt().value.trim() && (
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
            thread={bridge.voiceDestination}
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
  composer.before(grants, slot("chat-attachments"));
  grants.onclick = () =>
    (el("chat-preferences") as HTMLDialogElement).showModal();
  const toolbar = slot("chat-toolbar");
  toolbar.className = "flex shrink-0 items-center gap-2";
  heading.after(toolbar);
  const scroll = slot("chat-thread");
  el("chat-intro").before(scroll);
  scroll.append(el("chat-intro"), el("detail"));
  const root = createRoot(plus);
  let bridge: Bridge;
  const { state, attachments, attachmentsBusy, clearAttachments } =
    attachmentDraft(field, () => bridge);
  function sync() {
    if (!bridge) return;
    const selected = agents().selectedOptions[0];
    const meeting = bridge.meeting();
    el("workspace-title").textContent =
      meeting || selected?.dataset.name || "Main agent";
    field.placeholder = meeting
      ? "Message " + meeting + "…"
      : "Message @" + (selected?.dataset.agent || "main") + "…";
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
    const draft = state();
    composer.classList.toggle(
      "no-message",
      draft.busy || (!draft.parts.length && !field.value.trim()),
    );
    root.render(
      <Controls
        draft={draft}
        bridge={bridge}
        voiceSlot={audio}
        identity={identity}
      />,
    );
  }
  field.addEventListener("input", sync);
  return {
    sync,
    thinking: () => bridge && !bridge.meeting()
      ? preference(bridge.settings(),agents().selectedOptions[0]).level : undefined,
    attachments,
    attachmentsBusy,
    clearAttachments,
    bind(b: Bridge) {
      bridge = b;
      sync();
    },
  };
}
