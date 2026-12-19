function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-current" strokeWidth="2">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1 1 0 0 0 .2 1.1l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.1-.2 1 1 0 0 0-.6.9V20a2 2 0 1 1-4 0v-.2a1 1 0 0 0-.6-.9 1 1 0 0 0-1.1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1 1 0 0 0 .2-1.1 1 1 0 0 0-.9-.6H4a2 2 0 1 1 0-4h.2a1 1 0 0 0 .9-.6 1 1 0 0 0-.2-1.1l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 1.1.2 1 1 0 0 0 .6-.9V4a2 2 0 1 1 4 0v.2a1 1 0 0 0 .6.9 1 1 0 0 0 1.1-.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1 1 0 0 0-.2 1.1 1 1 0 0 0 .9.6H20a2 2 0 1 1 0 4h-.2a1 1 0 0 0-.9.6z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-current" strokeWidth="2">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-current" strokeWidth="2">
      <path d="M21 14.7A9 9 0 1 1 11.3 3 7 7 0 0 0 21 14.7z" />
    </svg>
  );
}

const menuRowClass =
  "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-semibold text-[color:var(--atelier-text)] transition-colors hover:bg-[color:var(--atelier-hover-soft)]";

export const menuBox="fixed z-[90] w-56 rounded-xl border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface)] p-1.5 shadow-[0_18px_40px_var(--atelier-shadow-strong)]"
export function AccountRows({isDarkTheme,onToggleTheme}:{isDarkTheme:boolean,onToggleTheme:()=>void}){return <>
<a role="menuitem" className={menuRowClass} href="/settings"><GearIcon />Settings</a>
<label className={menuRowClass + " cursor-pointer"}>
                  {isDarkTheme ? <SunIcon /> : <MoonIcon />}
                  <span className="min-w-0 flex-1">{isDarkTheme ? "Light mode" : "Dark mode"}</span>
                  <input aria-label="Switch theme" role="menuitemcheckbox" aria-checked={isDarkTheme}
                    type="checkbox"
                    checked={isDarkTheme}
                    onChange={onToggleTheme}
                    className="peer sr-only"
                  />
                  <span className="relative h-6 w-11 shrink-0 rounded-full bg-[color:var(--atelier-field-bg)] transition-colors duration-150 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-[color:var(--atelier-surface)] after:shadow-sm after:transition-all after:content-[''] peer-checked:bg-[color:var(--atelier-primary)] peer-checked:after:translate-x-full" />
                </label>
</>}
