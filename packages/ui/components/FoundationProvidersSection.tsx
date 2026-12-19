type CodingPlanUsageStatus = {tone:"expired"|"blocked"};
import { useEffect, useState } from "react";

import { MC_CTA_PRIMARY_BADGE, MC_CTA_PRIMARY_PILL } from "../lib/mcCtaClasses";
import { ModelProviderLogo } from "./ModelProviderLogo";
import { cn } from "./ui";

export type FoundationProviderItem = {
  id: string;
  label: string;
  supercharge?: boolean;
  byokConnected: boolean;
  models: string[];
  error: string;
  onConnect: () => void;
  control?: React.ReactNode;
  subtitle?: string;
  localStatus?: string;
};

type ModelsLayout = "list" | "grid";

const MODELS_LAYOUT_STORAGE_KEY = "mc.settings.models.layout";

const SECONDARY_PILL =
  "inline-flex items-center justify-center rounded-full border border-[color:var(--atelier-pill-secondary-border)] bg-[color:var(--atelier-pill-secondary-bg)] px-4 py-2 text-sm font-semibold text-[color:var(--atelier-pill-secondary-text)] shadow-sm transition-colors hover:bg-[color:var(--atelier-pill-secondary-hover-bg)] disabled:cursor-not-allowed disabled:opacity-60";

function readModelsLayout(): ModelsLayout {
  try {
    return window.localStorage.getItem(MODELS_LAYOUT_STORAGE_KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

function LayoutIcon({ name }: { name: "grid" | "list" }) {
  const common = "h-4 w-4 shrink-0 fill-none stroke-current";
  if (name === "grid") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={common} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.2" />
        <rect x="14" y="3" width="7" height="7" rx="1.2" />
        <rect x="3" y="14" width="7" height="7" rx="1.2" />
        <rect x="14" y="14" width="7" height="7" rx="1.2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={common} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 6h13M8 12h13M8 18h13" />
      <path d="M3 6h.01M3 12h.01M3 18h.01" />
    </svg>
  );
}

function providerSubtitle(provider: FoundationProviderItem): string | null {
  if (provider.subtitle) return provider.subtitle;
  if (provider.supercharge) return "OpenAI subscription";

  return null;
}

function providerStatus(provider: FoundationProviderItem, usage: CodingPlanUsageStatus | null | undefined) {
  const usageSummary = usage;
  const statusLabel =
    usageSummary?.tone === "expired"
      ? "Expired"
      : usageSummary?.tone === "blocked"
        ? "Paused"
        : provider.id === "codex"
          ? provider.byokConnected
            ? "Connected"
            : "Inactive"
          : provider.byokConnected
            ? "Active"
            : "Inactive";
  const statusClass =
    usageSummary?.tone === "expired"
      ? "text-[color:var(--atelier-danger)]"
      : usageSummary?.tone === "blocked"
        ? "text-[color:var(--atelier-warning)]"
        : provider.byokConnected
          ? "text-[color:var(--atelier-success)]"
          : "text-[color:var(--atelier-text-muted)]";
  const statusDotClass =
    usageSummary?.tone === "expired"
      ? "bg-[color:var(--atelier-danger)]"
      : usageSummary?.tone === "blocked"
        ? "bg-[color:var(--atelier-warning)]"
        : provider.byokConnected
          ? "bg-[color:var(--atelier-success)]"
          : "bg-[color:color-mix(in_srgb,var(--atelier-text-muted)_45%,transparent)]";
  return { statusLabel, statusClass, statusDotClass };
}

function ProviderAction({
  connected,
  busy,
  onConnect,
  fullWidth = false,
}: {
  connected: boolean;
  busy: boolean;
  onConnect: () => void;
  fullWidth?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={busy}
      onClick={(event) => {
        event.stopPropagation();
        onConnect();
      }}
      className={cn(connected ? SECONDARY_PILL : MC_CTA_PRIMARY_PILL, fullWidth && "w-full")}
    >
      {connected ? "Configure" : "Connect"}
    </button>
  );
}

function ProviderIdentity({
  provider,
  compact = false,
}: {
  provider: FoundationProviderItem;
  compact?: boolean;
}) {
  const subtitle = providerSubtitle(provider);
  return (
    <div className="min-w-0">
      <div
        className={cn(
          compact ? "text-sm font-semibold" : "text-base font-semibold",
          provider.byokConnected
            ? "text-[color:var(--atelier-text)]"
            : "text-[color:var(--atelier-text-muted)]",
        )}
      >
        {provider.label}
      </div>
      {subtitle ? (
        <div className="mt-0.5 truncate text-sm text-[color:var(--atelier-text-muted)]">{subtitle}</div>
      ) : null}
      {provider.error ? (
        <div className="mt-1 text-sm text-[color:var(--atelier-warning)]">Model catalog error: {provider.error}</div>
      ) : null}
    </div>
  );
}

function ProviderStatus({
  provider,
  usage,
  align = "start",
}: {
  provider: FoundationProviderItem;
  usage: CodingPlanUsageStatus | null | undefined;
  align?: "start" | "end";
}) {
  const { statusLabel, statusClass, statusDotClass } = providerStatus(provider, usage);
  const modelCount = provider.byokConnected ? provider.models.length : 0;
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1", align === "end" && "justify-end text-right")}>
      <div className={cn("inline-flex items-center gap-1.5 text-sm font-semibold", statusClass)}>
        <span className={cn("h-2 w-2 rounded-full", statusDotClass)} />
        {provider.localStatus ?? statusLabel}
      </div>
      {modelCount > 0 ? (
        <div className="text-sm text-[color:var(--atelier-text-muted)]">
          {modelCount} model{modelCount === 1 ? "" : "s"}
        </div>
      ) : null}
    </div>
  );
}

export function FoundationProvidersSection({
  providers,
  connectBusy,
  codexUsage,
  claudeUsage,
}: {
  providers: FoundationProviderItem[];
  connectBusy: boolean;
  codexUsage?: CodingPlanUsageStatus | null;
  claudeUsage?: CodingPlanUsageStatus | null;
}) {
  const [layout, setLayout] = useState<ModelsLayout>(readModelsLayout);

  useEffect(() => {
    try {
      window.localStorage.setItem(MODELS_LAYOUT_STORAGE_KEY, layout);
    } catch {
      // ignore quota / private mode
    }
  }, [layout]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-[color:var(--atelier-text)]">Connect Your Own Keys</h3>
        <div
          className="inline-flex rounded-full border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface-muted)] p-0.5"
          role="group"
          aria-label="Provider layout"
        >
          <button
            type="button"
            aria-pressed={layout === "list"}
            onClick={() => setLayout("list")}
            className={
              "inline-flex items-center gap-1.5 " +
              (layout === "list"
                ? MC_CTA_PRIMARY_BADGE
                : "rounded-full px-2.5 py-1 text-sm font-semibold text-[color:var(--atelier-text-muted)] transition-colors hover:text-[color:var(--atelier-text)]")
            }
          >
            <LayoutIcon name="list" />
            List
          </button>
          <button
            type="button"
            aria-pressed={layout === "grid"}
            onClick={() => setLayout("grid")}
            className={
              "inline-flex items-center gap-1.5 " +
              (layout === "grid"
                ? MC_CTA_PRIMARY_BADGE
                : "rounded-full px-2.5 py-1 text-sm font-semibold text-[color:var(--atelier-text-muted)] transition-colors hover:text-[color:var(--atelier-text)]")
            }
          >
            <LayoutIcon name="grid" />
            Grid
          </button>
        </div>
      </div>

      {layout === "grid" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {providers.map((provider) => {
            const usage = provider.id === "codex" ? codexUsage : provider.id === "anthropic" ? claudeUsage : null;
            return (
              <section
                key={provider.id}
                onClick={() => {
                  if (!connectBusy && !provider.control) provider.onConnect();
                }}
                className="flex h-full min-w-0 flex-col gap-4 rounded-xl border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface)] p-4 shadow-sm transition-all duration-150 hover:-translate-y-[1px] hover:shadow"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <ModelProviderLogo provider={provider.id==="claude-code"?"anthropic":provider.id} />
                    <ProviderIdentity provider={provider} />
                  </div>
                  <ProviderStatus provider={provider} usage={usage} align="end" />
                </div>
                <div className="mt-auto">
                  {provider.control ?? (<ProviderAction
                    connected={provider.byokConnected}
                    busy={connectBusy}
                    onConnect={provider.onConnect}
                    fullWidth
                  />)}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="divide-y divide-[color:var(--atelier-border)]">
          {providers.map((provider) => {
            const usage = provider.id === "codex" ? codexUsage : provider.id === "anthropic" ? claudeUsage : null;
            return (
              <div key={provider.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <ModelProviderLogo provider={provider.id==="claude-code"?"anthropic":provider.id} />
                  <ProviderIdentity provider={provider} compact />
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <ProviderStatus provider={provider} usage={usage} />
                  {provider.control ?? (<ProviderAction connected={provider.byokConnected} busy={connectBusy} onConnect={provider.onConnect} />)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
