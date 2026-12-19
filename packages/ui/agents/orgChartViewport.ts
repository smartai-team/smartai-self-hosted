export type ChartSize = { width: number; height: number };
export type ChartPoint = { x: number; y: number };
export function fitOrgChart(viewport: ChartSize, content: ChartSize, padding = 32) {
  if (!viewport.width || !viewport.height || !content.width || !content.height) return 1;
  return Math.min(Math.max(1, viewport.width - padding * 2) / content.width, Math.max(1, viewport.height - padding * 2) / content.height, 1);
}
export function orgChartOffset(viewport: ChartSize, content: ChartSize, scale: number, pan: ChartPoint): ChartPoint {
  return { x: (viewport.width - content.width * scale) / 2 + pan.x, y: (viewport.height - content.height * scale) / 2 + pan.y };
}
export function clampOrgChartPan(viewport: ChartSize, content: ChartSize, scale: number, pan: ChartPoint): ChartPoint {
  // Let edge agents reach the center while keeping the chart on screen.
  const limitX = Math.max(48, content.width * scale / 2);
  const limitY = Math.max(48, content.height * scale / 2);
  return { x: Math.max(-limitX, Math.min(limitX, pan.x)), y: Math.max(-limitY, Math.min(limitY, pan.y)) };
}
/** Preserve the world point beneath the cursor as zoom changes. */
export function zoomOrgChartAt(viewport: ChartSize, content: ChartSize, scale: number, pan: ChartPoint, nextScale: number, point: ChartPoint): ChartPoint {
  const before = orgChartOffset(viewport, content, scale, pan);
  const centered = orgChartOffset(viewport, content, nextScale, { x: 0, y: 0 });
  return { x: point.x - ((point.x - before.x) / scale) * nextScale - centered.x,
    y: point.y - ((point.y - before.y) / scale) * nextScale - centered.y };
}
