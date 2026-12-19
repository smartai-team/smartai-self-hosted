import type { ReactNode } from "react";
import { AgentAvatar } from "./AgentAvatar";
import { PingSnakeRing } from "./PingSnakeRing";
import { AGENT_SUBVIEW_TABS, AGENT_CHAT_TOOLBAR_SLOT_ID, type AgentPageSubview } from "./agentSubviews";
export function DetailHeader({agentId,displayName,isWorking,pageSubview,setSubview,openSheet,actions,back}:{
 agentId:string; displayName:string; isWorking:boolean; pageSubview:AgentPageSubview; setSubview:(page:AgentPageSubview)=>void;
 openSheet:(id:"edit")=>void;actions:ReactNode;back:string;
}){
 const chatLayout=pageSubview==="chat";
  const showWorkingSnake = isWorking && !chatLayout;
  const identityName = (
    <button
      type="button"
      onClick={() => openSheet("edit")}
      className="group flex min-w-0 items-center gap-2.5 rounded-lg text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-200"
      aria-label={`Edit @${agentId} profile`}
      title={`Edit @${agentId} profile`}
    >
      <AgentAvatar
        agentId={agentId}
        size="md"
      />
      <div className="min-w-0">
        <div className="flex min-w-0 items-center gap-2">
          <span className="min-w-0 truncate text-xl font-bold tracking-tight [color:var(--atelier-text)] transition-colors group-hover:[color:var(--atelier-primary)] sm:text-2xl">
            @{agentId}
          </span>
          {isWorking ? (
            <p className="agent-detail-working-kicker" aria-live="polite">
              Working now
            </p>
          ) : null}
        </div>
        {isWorking ? null : displayName && displayName.toLowerCase() !== agentId.toLowerCase() ? (
          <p className="truncate text-sm [color:var(--atelier-text-muted)]">{displayName}</p>
        ) : null}
      </div>
    </button>
  );

  return <>
      <header className="shrink-0 space-y-2">
        <div className="flex min-w-0 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <a
              href={back}
              className="shrink-0 text-sm font-semibold text-[color:var(--atelier-primary)] no-underline transition-colors hover:text-[color:var(--atelier-primary-strong)]"
            >
              Back to agents
            </a>
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-4 w-4 shrink-0 fill-none stroke-current text-[color:var(--atelier-text-muted)]"
              strokeWidth="2"
            >
              <path d="m9 6 6 6-6 6" />
            </svg>
            {showWorkingSnake ? (
              <PingSnakeRing variant="inset" className="block min-w-0" innerClassName="px-2 py-1">
                {identityName}
              </PingSnakeRing>
            ) : (
              identityName
            )}
          </div>
          {actions}
        </div>
      </header>
      <div className="flex min-h-9 min-w-0 shrink-0 items-center gap-2">
        <div className="-mx-1 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto px-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
          {AGENT_SUBVIEW_TABS.map((t) => (
            <button
              key={t.id} aria-pressed={pageSubview===t.id}
              type="button"
              onClick={() => setSubview(t.id)}
              className={
                "shrink-0 px-4 py-2 text-sm " +
                (pageSubview === t.id ? "agent-pill-tab-active" : "agent-pill-tab-inactive")
              }
            >
              {t.label}
            </button>
          ))}
        </div>
        {chatLayout ? (
          <div id={AGENT_CHAT_TOOLBAR_SLOT_ID} className="flex shrink-0 items-center gap-1" />
        ) : null}
      </div>

  </>
}
export const PILL_SECONDARY =
  "inline-flex items-center justify-center gap-1.5 rounded-full border border-[color:var(--atelier-pill-secondary-border)] bg-[color:var(--atelier-pill-secondary-bg)] px-3 py-1.5 text-xs font-semibold text-[color:var(--atelier-pill-secondary-text)] shadow-sm transition-all duration-150 hover:-translate-y-px hover:bg-[color:var(--atelier-pill-secondary-hover-bg)] no-underline";

export const SKILL_CHIP_WORKSPACE =
  "rounded-full border px-3 py-1 font-mono text-sm font-semibold [border-color:var(--atelier-border)] [background:var(--atelier-surface-muted)] [color:var(--atelier-text)]";

export function AgentOverviewWidget({
  title,
  right,
  children,
  className = "",
}: {
  title: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={"agent-overview-panel relative " + className}>
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold tracking-tight [color:var(--atelier-text)]">{title}</h2>
        {right ? <div className="flex shrink-0 flex-wrap items-center gap-2">{right}</div> : null}
      </header>
      <div>{children}</div>
    </section>
  );
}
