import type { ReactNode } from "react";
/**
 * Wrapper that draws a "snake" border: four span elements (one per edge)
 * animated in sequence so a continuous line travels around the perimeter.
 */
export function PingSnakeRing({
  children,
  className = "",
  variant = "default",
  innerClassName = "",
}: {
  children: ReactNode;
  className?: string;
  variant?: "default" | "xl" | "inset";
  innerClassName?: string;
}) {
  const variantClass =
    variant === "xl" ? "ping-snake-ring--xl" : variant === "inset" ? "ping-snake-ring--inset" : "";
  return (
    <div className={`ping-snake-ring ${variantClass} ${className}`.trim()}>
      <SnakeEdges />
      <div className={`ping-snake-ring__inner ${innerClassName}`.trim()}>
        {children}
      </div>
    </div>
  );
}

function SnakeEdges() {
  return (
    <>
      <span className="ping-snake-ring__edge ping-snake-ring__edge--top" aria-hidden />
      <span className="ping-snake-ring__edge ping-snake-ring__edge--right" aria-hidden />
      <span className="ping-snake-ring__edge ping-snake-ring__edge--bottom" aria-hidden />
      <span className="ping-snake-ring__edge ping-snake-ring__edge--left" aria-hidden />
    </>
  );
}

/** Snake over a list row without wrapping children (avoids clipping overflow menus). */
export function OverlaySnakeRing({ className = "" }: { className?: string }) {
  return (
    <div
      className={`ping-snake-ring ping-snake-ring--inset ping-snake-ring--overlay ${className}`.trim()}
      aria-hidden
    >
      <SnakeEdges />
    </div>
  );
}
