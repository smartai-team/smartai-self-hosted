import { MC_CTA_PRIMARY_PILL } from "../lib/mcCtaClasses";
import { RUNTIME_EMPTY_STATE_GUTTER_CLASS } from "../components/RuntimeEmptyState";

const PULSE_EMPTY_HOP1 = "M56 124 C78 124, 96 116, 112 98";
const PULSE_EMPTY_FAN = [
  { d: "M335 72 C348 64, 356 61, 361 61", delay: 0.3, to: [361, 61] },
  { d: "M335 92 C348 96, 360 104, 370 106", delay: 0.34, to: [370, 106] },
  { d: "M335 114 C348 118, 364 128, 380 132", delay: 0.38, to: [380, 132] },
  { d: "M335 136 C348 148, 366 168, 385 177", delay: 0.42, to: [385, 177] },
  { d: "M335 154 C348 180, 370 220, 390 235", delay: 0.46, to: [390, 235] },
] as const;

const CTA_CLASS = MC_CTA_PRIMARY_PILL;

export function PulsesEmptyCard({
  title = "Create your first pulse",
  description = "Set up a recurring check-in for your agent to review the task board and flag work that needs attention.",
  ctaLabel = "Create pulse",
  ariaLabel = "Create your first pulse",
  onAction,
}: {
  title?: string;
  description?: string;
  ctaLabel?: string;
  ariaLabel?: string;
  onAction: () => void;
}) {
  const ctaClass = CTA_CLASS;
  return (
    <div className={RUNTIME_EMPTY_STATE_GUTTER_CLASS}>
            <article
              role="button"
              tabIndex={0}
              onClick={onAction}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onAction();
                }
              }}
              className="w-full cursor-pointer overflow-hidden rounded-[1.4rem_0.95rem_1.25rem_1.05rem] border [border-color:var(--atelier-border)] [background:linear-gradient(180deg,var(--atelier-surface)_0%,var(--atelier-surface-muted)_100%)] shadow-[0_8px_22px_rgba(15,23,42,0.1),0_18px_40px_rgba(79,70,229,0.16)] outline-none transition-all duration-150 hover:-translate-y-[1px] hover:border-indigo-400/45 focus-visible:ring-2 focus-visible:ring-indigo-300/50"
              aria-label={ariaLabel}
            >

              <div className="pulses-empty-enter-1 relative min-h-[18rem] border-b px-6 pb-8 pt-6 [border-color:var(--atelier-border)] [background:var(--atelier-surface-muted)]">
                <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-indigo-500/25 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-20 right-0 h-48 w-48 rounded-full bg-violet-500/25 blur-3xl" />
                <div className="relative mx-auto aspect-[544/248] w-full max-w-[34rem]">
                  <svg
                    className="pointer-events-none absolute inset-0 z-[4] h-full w-full overflow-visible"
                    viewBox="0 0 544 248"
                    preserveAspectRatio="xMidYMid meet"
                    fill="none"
                    aria-hidden
                  >
                    <defs>
                      <linearGradient id="pulsesSignalGrad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#fb7185" />
                        <stop offset="45%" stopColor="var(--atelier-primary)" />
                        <stop offset="100%" stopColor="#67e8f9" />
                      </linearGradient>
                      <filter id="pulsesSignalGlow" x="-40%" y="-40%" width="180%" height="180%">
                        <feGaussianBlur stdDeviation="2.4" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>
                    <path className="pulses-signal-rail" d={PULSE_EMPTY_HOP1} />
                    {PULSE_EMPTY_FAN.map((hop) => (
                      <path key={`rail-${hop.d}`} className="pulses-signal-rail" d={hop.d} />
                    ))}
                    <path
                      className="pulses-signal-flow"
                      strokeDasharray="22 96"
                      strokeDashoffset="118"
                      d={PULSE_EMPTY_HOP1}
                    >
                      <animate attributeName="stroke-dashoffset" dur="2.7s" repeatCount="indefinite" values="118;118;-24;-24" keyTimes="0;0.08;0.34;1" />
                      <animate attributeName="opacity" dur="2.7s" repeatCount="indefinite" values="0;0;1;1;0;0" keyTimes="0;0.08;0.12;0.3;0.42;1" />
                    </path>
                    {PULSE_EMPTY_FAN.map((hop) => (
                      <path
                        key={`flow-${hop.d}`}
                        className="pulses-signal-flow"
                        strokeDasharray="16 90"
                        strokeDashoffset="106"
                        d={hop.d}
                      >
                        <animate attributeName="stroke-dashoffset" dur="2.7s" begin={`${hop.delay}s`} repeatCount="indefinite" values="106;106;-20;-20" keyTimes="0;0.08;0.34;1" />
                        <animate attributeName="opacity" dur="2.7s" begin={`${hop.delay}s`} repeatCount="indefinite" values="0;0;1;1;0;0" keyTimes="0;0.08;0.12;0.32;0.48;1" />
                      </path>
                    ))}
                    <circle className="pulses-signal-orb" r="3.6" fill="#fb7185" filter="url(#pulsesSignalGlow)">
                      <animateMotion
                        dur="2.7s"
                        repeatCount="indefinite"
                        keyTimes="0;0.12;0.34;1"
                        keyPoints="0;0;1;1"
                        calcMode="linear"
                        path={PULSE_EMPTY_HOP1}
                      />
                      <animate
                        attributeName="opacity"
                        dur="2.7s"
                        repeatCount="indefinite"
                        values="0;0;1;1;0;0"
                        keyTimes="0;0.12;0.16;0.32;0.4;1"
                      />
                    </circle>
                    {PULSE_EMPTY_FAN.map((hop) => (
                      <circle key={`orb-${hop.d}`} className="pulses-signal-orb" r="3.2" fill="#67e8f9" filter="url(#pulsesSignalGlow)">
                        <animateMotion
                          dur="2.7s"
                          begin={`${hop.delay}s`}
                          repeatCount="indefinite"
                          keyTimes="0;0.12;0.36;1"
                          keyPoints="0;0;1;1"
                          calcMode="linear"
                          path={hop.d}
                        />
                        <animate
                          attributeName="opacity"
                          dur="2.7s"
                          begin={`${hop.delay}s`}
                          repeatCount="indefinite"
                          values="0;0;1;1;0;0"
                          keyTimes="0;0.12;0.16;0.34;0.48;1"
                        />
                      </circle>
                    ))}
                    <circle cx="56" cy="124" r="3.2" fill="#fb7185" opacity="0.95" />
                    <circle cx="112" cy="98" r="3.2" fill="var(--atelier-primary)" opacity="0.95" />
                    <circle cx="335" cy="114" r="3.2" fill="var(--atelier-primary)" opacity="0.9" />
                    {PULSE_EMPTY_FAN.map((hop) => (
                      <circle key={`dock-${hop.d}`} cx={hop.to[0]} cy={hop.to[1]} r="2.8" fill="#67e8f9" opacity="0.95" />
                    ))}
                  </svg>
                  <div className="pulses-heart-wrap pointer-events-none absolute left-[1.1%] top-1/2 z-[5] -translate-y-1/2" aria-hidden>
                    <span className="pulses-heart-ripple pulses-heart-ripple-a" />
                    <span className="pulses-heart-ripple pulses-heart-ripple-b" />
                    <span className="pulses-heart">
                      <svg viewBox="0 0 24 24" className="h-9 w-9" aria-hidden>
                        <defs>
                          <linearGradient id="pulsesHeartFill" x1="4" y1="3" x2="20" y2="21" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#fb7185" />
                            <stop offset="100%" stopColor="var(--atelier-primary)" />
                          </linearGradient>
                        </defs>
                        <path
                          fill="url(#pulsesHeartFill)"
                          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                        />
                      </svg>
                    </span>
                  </div>
                  <div className="pulses-float-a absolute left-[20.6%] top-[13%] z-[2] w-[41%] rounded-2xl border p-3 [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text)] shadow-[0_8px_20px_rgba(15,23,42,0.12)]">
                    <div className="text-xs font-semibold uppercase tracking-[0.11em] [color:var(--atelier-text-muted)]">Task board sweep</div>
                    <div className="mt-2 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-300/80 bg-slate-50 px-2 py-1">
                        <span className="min-w-0 truncate text-slate-700">Revenue report polish</span>
                        <span className="shrink-0 whitespace-nowrap rounded-full border border-rose-300/70 bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-rose-700">Blocked</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-300/80 bg-slate-50 px-2 py-1">
                        <span className="min-w-0 truncate text-slate-700">QA onboarding flow</span>
                        <span className="shrink-0 whitespace-nowrap rounded-full border border-amber-300/70 bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-amber-700">In Progress</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-300/80 bg-slate-50 px-2 py-1">
                        <span className="min-w-0 truncate text-slate-700">Close stale blockers</span>
                        <span className="shrink-0 whitespace-nowrap rounded-full border border-emerald-300/70 bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-emerald-700">Ready</span>
                      </div>
                    </div>
                  </div>
                  <div className="pulses-float-c absolute left-[20.6%] top-[86%] z-[2] rounded-full border border-cyan-300/70 bg-cyan-100 px-3 py-1 text-xs font-semibold text-cyan-700 shadow-[0_6px_16px_rgba(6,182,212,0.2)]">
                    @main executing pulse run
                  </div>
                  <div className="absolute left-[67%] top-[13%] z-[2] h-[72%] w-[31%]">
                    <div
                      className="pulses-stack-a absolute left-0 top-0 w-[88%] rounded-xl border border-slate-300/80 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-[0_8px_20px_rgba(15,23,42,0.12)]"
                      style={{ ["--pulse-rot" as any]: "-8deg" }}
                    >
                      Resolve blockers on launch flow
                    </div>
                    <div
                      className="pulses-stack-b absolute left-[8px] top-[2.2rem] w-[88%] rounded-xl border border-slate-300/80 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-[0_8px_20px_rgba(15,23,42,0.12)]"
                      style={{ ["--pulse-rot" as any]: "-4deg" }}
                    >
                      Draft client update from latest board state
                    </div>
                    <div
                      className="pulses-stack-a absolute left-[16px] top-[4.4rem] w-[88%] rounded-xl border border-slate-300/80 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-[0_8px_20px_rgba(15,23,42,0.12)]"
                      style={{ ["--pulse-rot" as any]: "0deg" }}
                    >
                      Queue QA handoff and next follow-up
                    </div>
                    <div
                      className="pulses-stack-b absolute left-[24px] top-[6.6rem] w-[88%] rounded-xl border border-slate-300/80 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-[0_8px_20px_rgba(15,23,42,0.12)]"
                      style={{ ["--pulse-rot" as any]: "4deg" }}
                    >
                      Re-score backlog risk and unblock owners
                    </div>
                    <div
                      className="pulses-stack-a absolute left-[32px] top-[calc(10.5rem+25px)] w-[88%] rounded-xl border border-slate-300/80 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-[0_8px_20px_rgba(15,23,42,0.12)]"
                      style={{ ["--pulse-rot" as any]: "8deg" }}
                    >
                      Reply on Slack
                    </div>
                  </div>
                </div>
              </div>
              <div className="px-6 pb-6 pt-5">
                <h3 className="pulses-empty-enter-2 text-lg font-semibold [color:var(--atelier-text)]">{title}</h3>
                <p className="pulses-empty-enter-3 mt-1 text-sm [color:var(--atelier-text-muted)]">{description}</p>
                <div className="pulses-empty-enter-4 mt-4">
                  <span className={ctaClass}>{ctaLabel}</span>
                </div>
              </div>
            </article>

    </div>
  );
}
