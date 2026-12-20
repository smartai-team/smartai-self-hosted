import { useState } from "react";
import { connectorBrandMarkSpec } from "../../lib/connectorBrandIcon";

type Props = {
  connectorId: string;
  /** Fallback letter when no brand asset loads */
  glyph?: string;
  size?: "md" | "sm" | "row" | "stack" | "xs";
};

export function ConnectorBrandMark({ connectorId, glyph, size = "md" }: Props) {
  const [broken, setBroken] = useState(false);
  const spec = connectorBrandMarkSpec(connectorId);
  const box =
    size === "xs"
      ? "h-5 w-5 rounded-full"
      : size === "stack"
        ? "h-[27px] w-[27px] rounded-full"
        : size === "row"
          ? "h-8 w-8 rounded-xl"
          : size === "sm"
            ? "h-10 w-10 rounded-xl"
            : "h-12 w-12 rounded-2xl";
  const img =
    size === "xs" ? "h-3.5 w-3.5" : size === "stack" ? "h-3.5 w-3.5" : size === "row" ? "h-5 w-5" : size === "sm" ? "h-7 w-7" : "h-8 w-8";
  const fallback = (glyph || connectorId.slice(0, 1) || "?").slice(0, 1).toUpperCase();
  const fallbackClass = size === "xs" || size === "stack" ? "text-[10px] font-bold text-indigo-700" : "text-sm font-semibold text-indigo-700";

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden border ${size === "xs" || spec?.glyphColor ? "" : "shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]"} ${box}`}
      style={
        spec
          ? { backgroundColor: spec.background, borderColor: spec.border }
          : { backgroundColor: "color-mix(in srgb, #6366F1 12%, white)", borderColor: "color-mix(in srgb, #6366F1 26%, white)" }
      }
    >
      {spec && !broken && spec.glyphColor ? (
        <span
          aria-hidden
          className="block h-full w-full"
          style={{
            backgroundColor: spec.glyphColor,
            WebkitMaskImage: `url(${spec.src})`,
            maskImage: `url(${spec.src})`,
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            maskPosition: "center",
            WebkitMaskSize: "100% 100%",
            maskSize: "100% 100%",
          }}
        />
      ) : spec && !broken ? (
        <img
          src={spec.src}
          alt=""
          className={`${img} object-contain drop-shadow-[0_0.5px_1.5px_rgba(0,0,0,0.12)]`}
          loading="lazy"
          decoding="async"
          onError={() => setBroken(true)}
        />
      ) : (
        <span className={fallbackClass}>{fallback}</span>
      )}
    </div>
  );
}
