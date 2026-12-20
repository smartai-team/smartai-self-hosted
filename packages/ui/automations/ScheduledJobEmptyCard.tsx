import { ConnectorBrandMark } from "../components/connectors/ConnectorBrandMark";
import { MC_CTA_PRIMARY_PILL } from "../lib/mcCtaClasses";
import { RUNTIME_EMPTY_STATE_GUTTER_CLASS } from "../components/RuntimeEmptyState";

const pillPrimary =
  MC_CTA_PRIMARY_PILL;

const SCHEDULED_JOB_EMPTY_WORK = [
  { connectors: ["gcal", "gmail"] as const, label: "Prep meetings from the inbox" },
  { connectors: ["slack", "hubspot"] as const, label: "Sweep deals and pings" },
  { connectors: ["google-drive", "notion"] as const, label: "Refresh the shared brief" },
] as const;

const SCHEDULED_JOB_EMPTY_MESH = ["linear", "github", "google-meet"] as const;

export function ScheduledJobEmptyCard({ requestCreate }: { requestCreate: () => void }) {
  return (
          <div className={RUNTIME_EMPTY_STATE_GUTTER_CLASS}>
          <article
            role="button"
            tabIndex={0}
            onClick={requestCreate}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                requestCreate();
              }
            }}
            className="w-full cursor-pointer overflow-hidden rounded-[1.4rem_0.95rem_1.25rem_1.05rem] border [border-color:var(--atelier-border)] [background:linear-gradient(180deg,var(--atelier-surface)_0%,var(--atelier-surface-muted)_100%)] shadow-[0_8px_22px_rgba(15,23,42,0.1),0_18px_40px_rgba(79,70,229,0.16)] outline-none transition-all duration-150 hover:-translate-y-[1px] hover:border-indigo-400/45 focus-visible:ring-2 focus-visible:ring-indigo-300/50"
            aria-label="Create your first scheduled job"
          >

            <div className="crons-empty-enter-1 relative min-h-[18rem] border-b px-6 pb-8 pt-6 [border-color:var(--atelier-border)] [background:var(--atelier-surface-muted)]">
              <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-indigo-500/25 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-20 right-0 h-48 w-48 rounded-full bg-violet-500/25 blur-3xl" />
              <div className="relative mx-auto h-[15.5rem] max-w-[34rem]">
                <div className="mb-3 h-1.5 w-20 rounded-full [background:color-mix(in_srgb,var(--atelier-text-muted)_35%,transparent)]" />
                <svg
                  className="pointer-events-none absolute inset-0 z-[1] h-full w-full overflow-visible"
                  viewBox="0 0 544 248"
                  fill="none"
                  aria-hidden
                >
                  <defs>
                    <linearGradient id="cronsSignalGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="var(--atelier-primary)" />
                      <stop offset="100%" stopColor="#67e8f9" />
                    </linearGradient>
                    <filter id="cronsSignalGlow" x="-40%" y="-40%" width="180%" height="180%">
                      <feGaussianBlur stdDeviation="2.2" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <path className="crons-signal-rail" d="M196 92 C214 92, 228 86, 246 82" />
                  <path className="crons-signal-rail" d="M196 124 C214 124, 228 132, 246 136" />
                  <path className="crons-signal-rail" d="M196 156 C214 156, 228 178, 246 186" />
                  <path className="crons-signal-flow" strokeDasharray="20 90" strokeDashoffset="110" d="M196 92 C214 92, 228 86, 246 82">
                    <animate attributeName="stroke-dashoffset" dur="2.8s" repeatCount="indefinite" values="110;110;-22;-22" keyTimes="0;0.08;0.3;1" />
                    <animate attributeName="opacity" dur="2.8s" repeatCount="indefinite" values="0;0;1;1;0;0" keyTimes="0;0.08;0.12;0.26;0.38;1" />
                  </path>
                  <path className="crons-signal-flow" strokeDasharray="20 90" strokeDashoffset="110" d="M196 124 C214 124, 228 132, 246 136">
                    <animate attributeName="stroke-dashoffset" dur="2.8s" repeatCount="indefinite" values="110;110;-22;-22" keyTimes="0;0.28;0.5;1" />
                    <animate attributeName="opacity" dur="2.8s" repeatCount="indefinite" values="0;0;1;1;0;0" keyTimes="0;0.28;0.32;0.46;0.58;1" />
                  </path>
                  <path className="crons-signal-flow" strokeDasharray="20 90" strokeDashoffset="110" d="M196 156 C214 156, 228 178, 246 186">
                    <animate attributeName="stroke-dashoffset" dur="2.8s" repeatCount="indefinite" values="110;110;-22;-22" keyTimes="0;0.48;0.7;1" />
                    <animate attributeName="opacity" dur="2.8s" repeatCount="indefinite" values="0;0;1;1;0;0" keyTimes="0;0.48;0.52;0.66;0.78;1" />
                  </path>
                </svg>
                <div className="crons-float-a absolute left-0 top-9 z-[2] w-[36%] rounded-2xl border p-3 [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text)] shadow-[0_8px_20px_rgba(15,23,42,0.1)]">
                  <div className="text-xs font-semibold [color:var(--atelier-text-muted)]">Daily clock</div>
                  <div className="mt-2 space-y-1.5 text-xs">
                    <div className="crons-tick-a flex items-center justify-between rounded-lg px-2 py-1 [border:1px_solid_var(--atelier-border)] [background:var(--atelier-surface-muted)]">
                      <span className="font-mono [color:var(--atelier-text)]">08:00</span>
                      <span className="[color:var(--atelier-text-muted)]">Morning</span>
                    </div>
                    <div className="crons-tick-b flex items-center justify-between rounded-lg px-2 py-1 [border:1px_solid_var(--atelier-border)] [background:var(--atelier-surface-muted)]">
                      <span className="font-mono [color:var(--atelier-text)]">12:00</span>
                      <span className="[color:var(--atelier-text-muted)]">Midday</span>
                    </div>
                    <div className="crons-tick-c flex items-center justify-between rounded-lg px-2 py-1 [border:1px_solid_var(--atelier-border)] [background:var(--atelier-surface-muted)]">
                      <span className="font-mono [color:var(--atelier-text)]">17:00</span>
                      <span className="[color:var(--atelier-text-muted)]">Wrap-up</span>
                    </div>
                  </div>
                </div>
                <div className="absolute right-0 top-1 z-[3] flex items-center pr-1" aria-hidden>
                  {SCHEDULED_JOB_EMPTY_MESH.map((id, index) => (
                    <span
                      key={id}
                      className="relative drop-shadow-[0_6px_12px_rgba(15,23,42,0.18)]"
                      style={{ marginLeft: index === 0 ? 0 : -10, zIndex: 3 - index }}
                    >
                      <ConnectorBrandMark connectorId={id} size="sm" />
                    </span>
                  ))}
                </div>
                {SCHEDULED_JOB_EMPTY_WORK.map((row, index) => (
                  <div
                    key={row.label}
                    className={
                      "absolute left-[45%] z-[2] flex w-[55%] items-center gap-2.5 rounded-xl border px-2.5 py-1.5 [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text)] " +
                      (index === 0 ? "crons-float-b top-[4.35rem]" : index === 1 ? "crons-float-c top-[8rem]" : "crons-float-d top-[11.65rem]")
                    }
                  >
                    <span className="flex shrink-0 items-center gap-1" aria-hidden>
                      {row.connectors.map((id) => (
                        <ConnectorBrandMark key={id} connectorId={id} size="row" />
                      ))}
                    </span>
                    <span className="min-w-0 truncate text-xs font-medium">{row.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-6 pb-6 pt-5">
              <h3 className="crons-empty-enter-2 text-lg font-semibold [color:var(--atelier-text)]">Create your first scheduled job</h3>
              <p className="crons-empty-enter-3 mt-1 text-sm [color:var(--atelier-text-muted)]">
                Choose a routine, review its instructions and set a schedule. Each job can use the tools connected to your workspace.
              </p>
              <div className="crons-empty-enter-4 mt-4">
                <span className={pillPrimary}>Create scheduled job</span>
              </div>
            </div>
          </article>
          </div>
  );
}
