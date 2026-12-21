import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  ChatCompanionControls, ChatPlanPanel, ContextButton, chatToolbarIconClass,
  parseChatTaskListPayload, type ChatSidePanel, type ChatTaskList,
} from "./CloudHeader";

type Reply = { status: string; result?: string };
export type ChatContext = {
  agent: string; model: string; runtime: string; members?: string[];
  run?: Reply & { earlier?: Reply[] };
};
type Session = { id: string; surface: string; remaining: number; expires: number; busy: boolean };

// Only saved assistant replies in this conversation are eligible. Never run a step.
function latestPlan(run: ChatContext["run"]): ChatTaskList | null {
  if (!run) return null;
  const earlier = run.earlier || [];
  for (let i = earlier.length; i >= 0; i--) {
    const reply = i === earlier.length ? run : earlier[i];
    if (reply.status !== "complete" || !reply.result) continue;
    let latest: ChatTaskList | null = null;
    const prose = reply.result.replace(/^[ \t]*\x60{3}([^\n]*)\n([\s\S]*?)^[ \t]*\x60{3}[ \t]*\r?$/gm, (_, format, body) => {
      if (/^(chat-task-list|json)?$/i.test(format.trim())) {
        try { latest = parseChatTaskListPayload(JSON.parse(body)) || latest; }
        catch { /* Ignore incomplete or unrelated code blocks. */ }
      }
      return "";
    });
    if (latest) return latest;
    const items = Array.from(prose.matchAll(/^[ \t]*[-*+] +\[([ xX])\] +(.+)$/gm),
      ([, done, title]) => ({ title, status: done === " " ? "todo" : "done" }));
    if (items.length) return parseChatTaskListPayload({items});
  }
  return null;
}

function Modal({title, close, children}: {title:string; close:()=>void; children:ReactNode}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return createPortal(
    <dialog ref={dialog} className="chat-context-dialog" aria-label={title}
      onCancel={close} onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div>
        <header className="chat-plan-panel__header">
          <h2>{title}</h2>
          <button type="button" aria-label={"Close " + title} onClick={close}>×</button>
        </header>
        <div className="chat-plan-panel__body">{children}</div>
      </div>
    </dialog>, document.body);
}

function Computers({api}: {api:(url:string)=>Promise<Session[]>}) {
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [revision, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    setFailed(false);
    setSessions(null);
    api("/api/computer/sessions").then(rows => {
      if (!Array.isArray(rows)) throw Error();
      if (active) setSessions(rows);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [api, revision]);
  return <>
    <p role="status">{failed ? "Couldn’t load paired computers." : !sessions ? "Loading computers…"
      : sessions.length ? "Paired with this workspace" : "No paired computers."}</p>
    {sessions?.map(session => (
      <div key={session.id} className="my-3">
        <strong>{session.surface === "desktop" ? "Mac desktop" : "Browser"}</strong>
        <p>{session.busy ? "Planning a step · " : ""}{session.remaining} requests left</p>
        <p>Expires {new Date(session.expires).toLocaleTimeString()}</p>
      </div>
    ))}
    <div className="chat-context-actions">
      <a href="/computer" target="_blank" rel="noopener noreferrer">Open Agent Computer ↗</a>
      <button type="button" onClick={() => refresh(n => n+1)}>Refresh</button>
    </div>
  </>;
}

export function ChatHeader({ context, meeting, api, settings }: {
  context: ChatContext; meeting?: string; api:(url:string)=>Promise<Session[]>; settings:()=>void;
}) {
  const [selected, select] = useState<ChatSidePanel>(null);
  const [info, showInfo] = useState(false);
  const frame = document.getElementById("chat-frame")!;
  const [compact, setCompact] = useState(true);
  const plan = useMemo(() => selected === "plan" ? latestPlan(context.run) : null, [selected, context.run]);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1100px)");
    const resize = () => setCompact(!desktop.matches || frame.clientWidth < 910);
    const observer = new ResizeObserver(resize);
    resize();
    desktop.addEventListener("change", resize);
    observer.observe(frame);
    return () => {
      desktop.removeEventListener("change", resize);
      observer.disconnect();
    };
  }, [frame]);
  useEffect(() => {
    if (meeting) select(null);
  }, [meeting]);
  useEffect(() => {
    if (!selected || compact || info) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) select(null);
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [selected, compact, info]);
  const close = () => select(null);
  return <>
    <ChatCompanionControls selected={selected} disabled={!!meeting} connected={false}
      buttonClassName={chatToolbarIconClass}
      onPlan={() => select(selected === "plan" ? null : "plan")}
      onComputer={() => select(selected === "computer" ? null : "computer")} />
    <ContextButton meetingMode={!!meeting} open={() => showInfo(true)} />
    {!meeting && selected === "plan" && createPortal(
      <ChatPlanPanel taskList={plan} compact={compact} onClose={close} />, frame)}
    {!meeting && selected === "computer" && (compact
      ? <Modal title="Agent Computer" close={close}><Computers api={api}/></Modal>
      : createPortal(
        <aside className="chat-plan-panel" aria-label="Agent Computer">
          <header className="chat-plan-panel__header">
            <h2>Agent Computer</h2>
            <button type="button" aria-label="Close Agent Computer" onClick={close}>×</button>
          </header>
          <div className="chat-plan-panel__body"><Computers api={api}/></div>
        </aside>, frame))}
    {info && <Modal title="Runtime context" close={() => showInfo(false)}>
      <dl>
        <dt>{meeting ? "Meeting" : "Agent"}</dt><dd>{meeting || context.agent}</dd>
        {meeting ? <><dt>Participants</dt><dd>{context.members?.join(", ")}</dd></>
          : <><dt>Runtime</dt><dd>{context.runtime}</dd><dt>Model</dt><dd>{context.model}</dd></>}
      </dl>
      <div className="chat-context-actions">
        <button type="button" aria-label="Chat settings" onClick={() => {
          showInfo(false);
          settings();
        }}>Chat settings</button>
      </div>
    </Modal>}
  </>;
}
