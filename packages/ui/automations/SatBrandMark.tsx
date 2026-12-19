type Props = {
  className?: string;
};

/** Product mark (square sage glow); static asset in `public/brand/`. */
export function SatBrandMark({ className = "h-9 w-9" }: Props) {
  return (
    <img
      src="/logo.png"
      alt=""
      className={`object-contain shrink-0 ${className}`}
      draggable={false}
      aria-hidden
    />
  );
}
