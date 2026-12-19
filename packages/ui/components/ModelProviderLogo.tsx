import { useState } from "react";
import { cn } from "./ui";
import { modelProviderBrand } from "../lib/modelProviderBrand";

type Size = "sm" | "md";

export function ModelProviderLogo({
  provider,
  size = "sm",
  className,
}: {
  provider: string;
  size?: Size;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const spec = modelProviderBrand(provider);
  const box = size === "md" ? "h-9 w-9" : "h-10 w-10";
  const glyph = size === "md" ? "h-5 w-5" : "h-[1.35rem] w-[1.35rem]";
  const fallback = (spec?.fallback || provider.slice(0, 1) || "?").slice(0, 1).toUpperCase();
  const hex = spec?.hex || "#6366F1";
  const cover = spec?.fit === "cover";

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full",
        box,
        !cover && "border",
        className,
      )}
      style={
        cover
          ? undefined
          : {
              backgroundColor: `color-mix(in srgb, ${hex} 16%, var(--atelier-surface))`,
              borderColor: `color-mix(in srgb, ${hex} 28%, var(--atelier-border))`,
            }
      }
      aria-hidden="true"
    >
      {spec && !broken ? (
        <img
          src={spec.src}
          alt=""
          className={cover ? "h-full w-full object-cover" : `${glyph} object-contain`}
          onError={() => setBroken(true)}
        />
      ) : (
        <span className="text-xs font-bold tracking-wide text-[color:var(--atelier-text-muted)]">{fallback}</span>
      )}
    </div>
  );
}
