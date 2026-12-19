import { type ReactNode } from "react";
import { ConnectorBrandMark } from "../components/connectors/ConnectorBrandMark";
import { nodeKindLabel, type WorkflowNodeKind } from "./workflowNodeKind";
import { SkillBrandMark } from "./SkillBrandMark";

type IconSize = "md" | "stack";

function workflowNodeIconTone(kind: WorkflowNodeKind, size: IconSize): string {
  const chip =
    size === "stack"
      ? "inline-flex h-[27px] w-[27px] items-center justify-center rounded-full "
      : "inline-flex h-11 w-11 items-center justify-center rounded-full ";
  if (kind === "connector") {
    return chip + "[background:var(--atelier-field-bg)] [color:var(--atelier-primary)]";
  }
  if (kind === "start" || kind === "capability") {
    return chip + "[background:var(--atelier-success)] [color:#f8fafc]";
  }
  if (kind === "end") {
    return chip + "[background:color-mix(in_srgb,var(--atelier-text-muted)_72%,#0f172a)] [color:#f8fafc]";
  }
  if (kind === "email") {
    return chip + "[background:var(--atelier-warning)] [color:#f8fafc]";
  }
  if (kind === "human") {
    return chip + "[background:var(--atelier-danger)] [color:#f8fafc]";
  }
  return chip + "[background:var(--atelier-primary)] [color:#f8fafc]";
}

function WorkflowNodeStrokeIcon({ children, size }: { children: ReactNode; size: IconSize }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`${size === "stack" ? "h-3.5 w-3.5" : "h-6 w-6"} shrink-0 fill-none stroke-current`}
      strokeWidth="2.15"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

function WorkflowNodeKindGlyph({
  kind,
  refId,
  size,
}: {
  kind: WorkflowNodeKind;
  refId?: string | null;
  size: IconSize;
}) {
  if (kind === "start") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={`${size === "stack" ? "h-3.5 w-3.5" : "h-5 w-5"} shrink-0 fill-current`}>
        <path d="M9.2 7.4a.9.9 0 0 1 1.38-.76l7.1 4.6a.9.9 0 0 1 0 1.52l-7.1 4.6A.9.9 0 0 1 9.2 16.6V7.4Z" />
      </svg>
    );
  }
  if (kind === "end") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={`${size === "stack" ? "h-3 w-3" : "h-[1.15rem] w-[1.15rem]"} shrink-0 fill-current`}>
        <rect x="6.5" y="6.5" width="11" height="11" rx="2.2" />
      </svg>
    );
  }
  if (kind === "agent") {
    return (
      <WorkflowNodeStrokeIcon size={size}>
        <path d="M12 8V4H8" />
        <rect x="4" y="8" width="16" height="12" rx="2" />
        <path d="M2 14h2M20 14h2M9 13v2M15 13v2" />
      </WorkflowNodeStrokeIcon>
    );
  }
  if (kind === "email" || (kind === "capability" && refId === "email")) {
    return (
      <WorkflowNodeStrokeIcon size={size}>
        <rect x="3.5" y="6" width="17" height="12" rx="2" />
        <path d="m4.5 8 7.5 5 7.5-5" />
      </WorkflowNodeStrokeIcon>
    );
  }
  if (kind === "human") {
    return (
      <WorkflowNodeStrokeIcon size={size}>
        <circle cx="12" cy="8" r="3.2" />
        <path d="M5.5 19c.8-3.2 3-5 6.5-5s5.7 1.8 6.5 5" />
      </WorkflowNodeStrokeIcon>
    );
  }
  if (kind === "app" || (kind === "capability" && refId === "apps")) {
    return (
      <WorkflowNodeStrokeIcon size={size}>
        <path d="M8 8h8v8H8z" />
        <path d="M4 10h4M16 10h4M4 14h4M16 14h4M10 4v4M14 4v4M10 16v4M14 16v4" />
      </WorkflowNodeStrokeIcon>
    );
  }
  if (kind === "capability" && refId === "browser") {
    return (
      <WorkflowNodeStrokeIcon size={size}>
        <circle cx="12" cy="12" r="8" />
        <path d="M4 12h16M12 4c2.4 2.4 3.6 5.2 3.6 8S14.4 17.6 12 20c-2.4-2.4-3.6-5.2-3.6-8S9.6 6.4 12 4Z" />
      </WorkflowNodeStrokeIcon>
    );
  }
  if (kind === "capability" && refId === "public_web") {
    return (
      <WorkflowNodeStrokeIcon size={size}>
        <rect x="4" y="5" width="16" height="12" rx="2" />
        <path d="M4 9h16M8 21h8" />
      </WorkflowNodeStrokeIcon>
    );
  }
  if (kind === "capability") {
    return (
      <WorkflowNodeStrokeIcon size={size}>
        <path d="M12 3.5 20 8v8l-8 4.5L4 16V8l8-4.5Z" />
        <path d="M12 12 20 8M12 12 4 8M12 12v8.5" />
      </WorkflowNodeStrokeIcon>
    );
  }
  return (
    <WorkflowNodeStrokeIcon size={size}>
      <path d="M8 8v3.2c0 1.6-1.4 2.8-2.8 2.8H5" />
      <path d="M16 8v3.2c0 1.6 1.4 2.8 2.8 2.8H19" />
      <path d="M9 8h6" />
      <circle cx="8" cy="8" r="2" />
      <circle cx="16" cy="8" r="2" />
    </WorkflowNodeStrokeIcon>
  );
}

export function WorkflowNodeKindIcon({
  kind,
  refId,
  label,
  size = "md",
}: {
  kind: WorkflowNodeKind;
  refId?: string | null;
  label?: string;
  size?: IconSize;
}) {

  if (kind === "connector" && refId) {
    return <span title={label || nodeKindLabel(kind)}><ConnectorBrandMark connectorId={refId} size={size} /></span>;
  }
  if (kind === "skill") {
    return (
      <span title={label || nodeKindLabel(kind)}>
        <SkillBrandMark size={size === "stack" ? "stack" : "workflow"} />
      </span>
    );
  }
  return (
    <span title={label || nodeKindLabel(kind)} className={workflowNodeIconTone(kind, size)}>
      <WorkflowNodeKindGlyph kind={kind} refId={refId} size={size} />
    </span>
  );
}
