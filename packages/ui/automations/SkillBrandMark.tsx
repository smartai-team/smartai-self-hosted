type Props = {
  size?: "md" | "sm" | "xs" | "workflow" | "stack";
};

/** Shared slash mark used everywhere a runnable Skill is represented. */
export function SkillBrandMark({ size = "md" }: Props) {
  const box =
    size === "xs"
      ? "h-5 w-5 rounded-full"
      : size === "stack"
        ? "h-[27px] w-[27px] rounded-full"
        : size === "workflow"
          ? "h-11 w-11 rounded-full"
          : size === "sm"
            ? "h-10 w-10 rounded-xl"
            : "h-12 w-12 rounded-2xl";
  const glyph =
    size === "xs"
      ? "text-[14px]"
      : size === "stack"
        ? "text-[15px]"
        : size === "workflow"
          ? "text-[1.45rem]"
          : size === "sm"
            ? "text-2xl"
            : "text-3xl";
  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-[#7c3aed] text-white ${box}`}
      aria-hidden
    >
      <span className={`${glyph} font-black leading-none`}>/</span>
    </div>
  );
}
