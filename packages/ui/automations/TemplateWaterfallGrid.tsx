import { useLayoutEffect, useRef, type ReactNode } from "react";

/** Pack intrinsic-height cards into responsive columns without empty row cells. */
export function TemplateWaterfallGrid({ children, className }: { children: ReactNode; className: string }) {
  const gridRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const cards = Array.from(grid.children) as HTMLElement[];
    const pack = () => {
      const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
      for (const card of cards) {
        const span = `span ${Math.ceil(card.getBoundingClientRect().height + gap)}`;
        if (card.style.gridRowEnd !== span) card.style.gridRowEnd = span;
      }
    };
    pack();
    const observer = new ResizeObserver(pack);
    observer.observe(grid);
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [children]);

  return <div ref={gridRef} className={className}>{children}</div>;
}
