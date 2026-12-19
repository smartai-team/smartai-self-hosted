import { type PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { PillDropdownSelect } from "../components/ui";
import { AgentAvatar } from "./AgentAvatar";
import { fitOrgChart, orgChartOffset, clampOrgChartPan, zoomOrgChartAt } from "./orgChartViewport";
import { detailUrl, openAgent, type AgentItem } from "./adapter";

const HUMAN_ID = "human";
type AgentSummary = AgentItem & { type?: string; starterTeamRoot?: boolean };
function displayLabel(id: string, meta?: AgentSummary) {
  return meta?.handle ?? id;
}
function linkForId(id: string) {
  return id === HUMAN_ID ? null : detailUrl(id);
}
const MAX_CHART_ZOOM = 3;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function displayNameForAgent(id: string, meta?: AgentSummary) {
  if (id === HUMAN_ID) return "You";
  return String(meta?.name || meta?.role || id).trim() || id;
}

function displaySubtitleForAgent(id: string, meta?: AgentSummary) {
  if (id === HUMAN_ID) return "Workspace owner";
  return String(meta?.type || meta?.role || "").trim();
}


export function AgentsOrgChart({rows}: {rows: AgentItem[]}) {
  const agentMetaById = useMemo(() => new Map(rows.map(a => [a.id, a])), [rows]);
  const tree = useMemo(() => ({
    roots: [HUMAN_ID],
    kidsBy: new Map([[HUMAN_ID, rows.map(a => a.id)]]),
  }), [rows]);
  const chartViewportRef = useRef<HTMLDivElement | null>(null);
  const chartContentRef = useRef<HTMLDivElement | null>(null);
  const [chartViewportSize, setChartViewportSize] = useState({ width: 0, height: 0 });
  const [chartContentSize, setChartContentSize] = useState({ width: 0, height: 0 });
  const [chartZoom, setChartZoom] = useState<number | null>(null);
  const [locatedAgentId, setLocatedAgentId] = useState("");
  const chartDraggedRef = useRef(false);
  const [chartPan, setChartPan] = useState({ x: 0, y: 0 });
  const [isChartPanning, setIsChartPanning] = useState(false);
  const chartPanStartRef = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number } | null>(null);

  const fitScale = useMemo(() => fitOrgChart(chartViewportSize, chartContentSize), [chartViewportSize, chartContentSize]);
  const chartScale = chartZoom ?? fitScale;
  const chartScaleLabel = `${Math.round(chartScale * 1000) / 10}%`;
  const chartOffset = orgChartOffset(chartViewportSize, chartContentSize, chartScale, chartPan);

  function clampChartPan(next: { x: number; y: number }, scale = chartScale) {
    return clampOrgChartPan(chartViewportSize, chartContentSize, scale, next);
  }

  function zoomChart(next: number, point = { x: chartViewportSize.width / 2, y: chartViewportSize.height / 2 }) {
    const scale = clamp(next, Math.min(fitScale / 4, 0.1), MAX_CHART_ZOOM);
    setChartPan(clampChartPan(zoomOrgChartAt(chartViewportSize, chartContentSize, chartScale, chartPan, scale, point), scale));
    setChartZoom(scale);
  }

  function locateAgent(id: string) {
    const content = chartContentRef.current;
    const card = Array.from(content?.querySelectorAll<HTMLElement>("[data-org-agent-id]") || []).find(node => node.dataset.orgAgentId === id);
    if (!card || !content) return;
    const bounds = content.getBoundingClientRect();
    const node = card.getBoundingClientRect();
    const x = (node.left + node.width / 2 - bounds.left) / chartScale;
    const y = (node.top + node.height / 2 - bounds.top) / chartScale;
    setChartZoom(1);
    setChartPan(clampChartPan({ x: chartContentSize.width / 2 - x, y: chartContentSize.height / 2 - y }, 1));
    setLocatedAgentId(id);
  }

  useEffect(() => {
    const viewport = chartViewportRef.current;
    const content = chartContentRef.current;
    if (!viewport || !content || typeof ResizeObserver === "undefined") return;

    const measure = () => {
      const viewportRect = viewport.getBoundingClientRect();
      setChartViewportSize({ width: viewport.clientWidth || viewportRect.width, height: viewport.clientHeight || viewportRect.height });
      setChartContentSize({ width: content.scrollWidth || content.offsetWidth, height: content.scrollHeight || content.offsetHeight });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(content);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [tree]);

  useEffect(() => {
    setChartPan((current) => clampChartPan(current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chartScale, chartContentSize.height, chartContentSize.width, chartViewportSize.height, chartViewportSize.width]);

  function resetChartViewport() {
    setChartZoom(null);
    setLocatedAgentId("");
    setChartPan({ x: 0, y: 0 });
  }

  function handleChartPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("button,a,input,select,textarea")) return;
    chartDraggedRef.current = false;
    chartPanStartRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: chartPan.x,
      originY: chartPan.y,
    };
  }

  function handleChartPointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = chartPanStartRef.current;
    if (!start || start.pointerId !== event.pointerId) return;
    if (!chartDraggedRef.current) {
      if (Math.hypot(event.clientX - start.startX, event.clientY - start.startY) < 5) return;
      chartDraggedRef.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsChartPanning(true);
    }
    event.preventDefault();
    const next = {
      x: start.originX + event.clientX - start.startX,
      y: start.originY + event.clientY - start.startY,
    };
    setChartPan(clampChartPan(next));
  }

  function endChartPan(event: PointerEvent<HTMLDivElement>) {
    const start = chartPanStartRef.current;
    if (start?.pointerId === event.pointerId) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      chartPanStartRef.current = null;
      setIsChartPanning(false);
    }
  }

  // React wheel listeners are passive in Chrome. A native non-passive listener
  // is required to consume trackpad gestures before browser history navigation.
  useEffect(() => {
    const viewport = chartViewportRef.current;
    if (!viewport) return;
    const wheel = (event: WheelEvent) => {
      if (event.cancelable) event.preventDefault();
      if (event.ctrlKey || event.metaKey) {
        const bounds = viewport.getBoundingClientRect();
        zoomChart(chartScale * Math.exp(-event.deltaY * 0.01), { x: event.clientX - bounds.left, y: event.clientY - bounds.top });
      } else {
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? chartViewportSize.height : 1;
        setChartPan(current => clampChartPan({ x: current.x - event.deltaX * unit, y: current.y - event.deltaY * unit }));
      }
    };
    viewport.addEventListener("wheel", wheel, { passive: false });
    return () => viewport.removeEventListener("wheel", wheel);
  }, [chartScale, chartPan, chartViewportSize, chartContentSize, fitScale, tree]);

  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.overscrollBehaviorX;
    root.style.overscrollBehaviorX = "none";
    return () => { root.style.overscrollBehaviorX = previous; };
  }, []);


  const renderedRoots = useMemo(() => tree.roots.map(id =>
    <OrgChartNode key={id} id={id} kidsBy={tree.kidsBy} metaById={agentMetaById} onCardClick={openAgent} />
  ), [tree, agentMetaById]);
  return (
        <div className="space-y-3">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-3">
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Org chart</div>
                <PillDropdownSelect aria-label="Find an agent in the org chart" value={locatedAgentId} onChange={locateAgent}
                  options={Array.from(agentMetaById.keys()).map(id => ({ value: id, label: `${displayNameForAgent(id, agentMetaById.get(id))} (@${displayLabel(id, agentMetaById.get(id))})` }))}
                  placeholder="Find an agent…" search searchPlaceholder="Search agents…" size="sm" />
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>
                  Roots: <span className="font-mono">{tree?.roots.length ?? 0}</span>
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                  /
                </span>
                <span>
                  Zoom: <span className="font-mono">{chartScaleLabel}</span>
                </span>
                <button
                  type="button"
                  onClick={() => zoomChart(chartScale / 1.25)}
                  className="inline-flex h-8 min-w-8 items-center justify-center rounded-full border border-slate-200 bg-white px-2.5 text-xs font-semibold leading-none text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800/80"
                  aria-label="Zoom org chart out"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={resetChartViewport}
                  className="inline-flex h-8 items-center justify-center rounded-full border border-slate-200 bg-white px-2.5 text-xs font-semibold leading-none text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800/80"
                >
                  Fit
                </button>
                <button type="button" onClick={() => { setChartZoom(1); setChartPan({ x: 0, y: 0 }); }} className="rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200">100%</button>
                <button
                  type="button"
                  onClick={() => zoomChart(chartScale * 1.25)}
                  className="inline-flex h-8 min-w-8 items-center justify-center rounded-full border border-slate-200 bg-white px-2.5 text-xs font-semibold leading-none text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800/80"
                  aria-label="Zoom org chart in"
                >
                  +
                </button>
              </div>
            </div>
            <div
              ref={chartViewportRef}
              className={
                "relative h-[min(72vh,52rem)] min-h-[24rem] touch-none select-none overflow-hidden overscroll-none outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/50 " +
                (isChartPanning ? "cursor-grabbing" : "cursor-grab")
              }
              onPointerDown={handleChartPointerDown}
              onPointerMove={handleChartPointerMove}
              onPointerUp={endChartPan}
              onPointerCancel={endChartPan}
              role="region"
              aria-label="Org chart canvas"
              tabIndex={0}
              onLostPointerCapture={endChartPan}
              onClickCapture={(event) => { if (chartDraggedRef.current && event.detail > 0) { event.preventDefault(); event.stopPropagation(); chartDraggedRef.current = false; } }}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                const moves: Record<string, { x: number; y: number }> = { ArrowLeft: { x: 80, y: 0 }, ArrowRight: { x: -80, y: 0 }, ArrowUp: { x: 0, y: 80 }, ArrowDown: { x: 0, y: -80 } };
                const move = moves[event.key];
                if (move) { event.preventDefault(); setChartPan(current => clampChartPan({ x: current.x + move.x, y: current.y + move.y })); }
                if (event.key === "Home") { event.preventDefault(); resetChartViewport(); }
                if (event.key === "+" || event.key === "=") { event.preventDefault(); zoomChart(chartScale * 1.25); }
                if (event.key === "-") { event.preventDefault(); zoomChart(chartScale / 1.25); }
              }}
            >
              <div
                ref={chartContentRef}
                data-org-chart-content
                className="absolute left-0 top-0 w-max origin-top-left"
                style={{ transform: `translate(${chartOffset.x}px, ${chartOffset.y}px) scale(${chartScale})` }}
              >
                {tree ? (
                  tree.roots.length ? (
                    <div className="flex flex-wrap items-start justify-center gap-10">
                      {renderedRoots}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500">No roots.</div>
                  )
                ) : null}
              </div>
            </div>
            <div className="text-xs text-slate-500">
              Drag or use two-finger scrolling to pan. Pinch or Ctrl/⌘ + scroll to zoom. Fit shows the whole chart; search jumps to an agent.
            </div>
          </div>
        </div>
  );
}

function OrgChartNode({
  id,
  kidsBy,
  metaById,
  path = [],
  selectedAgentId,
  currentParentId,
  onCardClick,
  onOpenAgent,
}: {
  id: string;
  kidsBy: Map<string, string[]>;
  metaById: Map<string, AgentSummary>;
  path?: string[];
  selectedAgentId?: string | null;
  currentParentId?: string | null;
  onCardClick?: (agentId: string) => void;
  onOpenAgent?: (agentId: string) => void;
}) {
  const kids = kidsBy.get(id) || [];
  const cycle = path.includes(id);
  const link = linkForId(id);
  const meta = metaById.get(id);
  const displayName = displayNameForAgent(id, meta);
  const subtitle = displaySubtitleForAgent(id, meta);
  const isSelected = selectedAgentId === id;
  const isCurrentParent = Boolean(selectedAgentId && currentParentId === id && !isSelected);
  const isParentTarget = Boolean(selectedAgentId && !isSelected);
  const cardClassName =
    "dashboard-widget-card w-[15rem] shrink-0 rounded-[1.2rem_0.9rem_1.1rem_0.95rem] px-4 py-3 outline-none transition-all duration-150 " +
    (onCardClick && id !== HUMAN_ID ? "cursor-pointer hover:-translate-y-[1px] focus-visible:ring-2 focus-visible:ring-indigo-400/60 " : "") +
    (isSelected
      ? "ring-2 ring-indigo-400/70"
      : isCurrentParent
        ? "ring-2 ring-emerald-400/70"
        : isParentTarget
          ? "hover:ring-2 hover:ring-indigo-300/60"
          : "");

  const box = (
    <div
      className={cardClassName}
      data-org-agent-id={id}
      role={onCardClick && id !== HUMAN_ID ? "button" : undefined}
      tabIndex={onCardClick && id !== HUMAN_ID ? 0 : undefined}
      aria-pressed={onCardClick && id !== HUMAN_ID ? isSelected : undefined}
      onClick={() => id !== HUMAN_ID && onCardClick?.(id)}
      onKeyDown={(event) => {
        if (!onCardClick || id === HUMAN_ID || event.target !== event.currentTarget) return;
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onCardClick(id);
      }}
      title={
        selectedAgentId
          ? isSelected
            ? "Selected agent"
            : `Set as parent for @${selectedAgentId}`
          : id === HUMAN_ID
            ? "Workspace owner"
            : "Open chat"
      }
    >
      <div className="flex items-start gap-2">
        <AgentAvatar agentId={displayLabel(id, meta)} size="md" />
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{displayName}</div>
          <div className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-300">@{displayLabel(id, meta)}</div>
          {subtitle ? <div className="mt-1 max-w-[12rem] truncate text-xs text-slate-500 dark:text-slate-300">{subtitle}</div> : null}
        </div>
        {id === HUMAN_ID ? (
          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/20 dark:text-indigo-100">
            you
          </span>
        ) : null}
        {meta?.starterTeamRoot ? (
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/20 dark:text-emerald-100">
            lead
          </span>
        ) : null}
        {cycle ? (
          <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs text-rose-700 dark:border-rose-400/30 dark:bg-rose-500/20 dark:text-rose-100">
            cycle
          </span>
        ) : null}
        {isSelected ? (
          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/20 dark:text-indigo-100">
            editing
          </span>
        ) : null}
        {isCurrentParent ? (
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/20 dark:text-emerald-100">
            parent
          </span>
        ) : null}
      </div>
      <div className="mt-2 flex items-center gap-2">
        {link ? (
          <a
            href={link}
            onClick={(event) => {
              event.stopPropagation();
              if (!onOpenAgent || id === HUMAN_ID) return;
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              onOpenAgent(id);
            }}
            className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800/80 dark:hover:text-slate-100"
            title="Open chat"
          >
            Open
          </a>
        ) : null}
        <span className="text-xs text-slate-500 dark:text-slate-300">
          {kids.length ? (
            <>
              children: <span className="font-mono text-slate-700 dark:text-slate-200">{kids.length}</span>
            </>
          ) : (
            "leaf"
          )}
        </span>
      </div>
      {isParentTarget ? <div className="mt-2 text-xs font-medium text-indigo-600 dark:text-indigo-200">Click to set as parent</div> : null}
    </div>
  );

  if (!kids.length || cycle) return <div className="flex flex-col items-center">{box}</div>;

  return (
    <div className="flex flex-col items-center">
      {box}

      {/* Parent -> children connector */}
      <div className="mt-3 flex flex-col items-center">
        <div className="relative h-5 w-px bg-slate-300 dark:bg-slate-600">
          {/* arrow head */}
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-0 w-0 border-x-4 border-x-transparent border-t-[6px] border-t-slate-300 dark:border-t-slate-600" />
        </div>

        <div className="relative flex items-start justify-center gap-10 pt-5">
          {/* horizontal spine */}
          <div className="absolute left-0 right-0 top-0 h-px bg-slate-300 dark:bg-slate-600" />

          {kids.map((k) => (
            <div key={k} className="relative flex flex-col items-center">
              {/* vertical drop to each child */}
              <div className="absolute -top-5 left-1/2 h-5 w-px -translate-x-1/2 bg-slate-300 dark:bg-slate-600">
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-0 w-0 border-x-4 border-x-transparent border-t-[6px] border-t-slate-300 dark:border-t-slate-600" />
              </div>
              <OrgChartNode
                id={k}
                kidsBy={kidsBy}
                metaById={metaById}
                path={[...path, id]}
                selectedAgentId={selectedAgentId}
                currentParentId={currentParentId}
                onCardClick={onCardClick}
                onOpenAgent={onOpenAgent}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
