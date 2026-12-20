import { TemplateWaterfallGrid } from "./TemplateWaterfallGrid";
import { SatBrandMark } from "./SatBrandMark";
import { ConnectorBrandMark } from "../components/connectors/ConnectorBrandMark";
import {
  SCHEDULED_JOB_TEMPLATES,
  scheduledJobTemplateCoverUrl,
  scheduledJobTemplateTileClass,
  type ScheduledJobTemplate,
} from "./scheduledJobTemplates";

export function TemplateToolStack({ toolIds }: { toolIds: readonly string[] }) {
  return (
    <span className="mt-2 flex items-center" aria-hidden>
      <span className="relative z-10 rounded-full shadow-[0_3px_8px_rgba(15,23,42,0.18)]" title="Smart AI Teams">
        <SatBrandMark className="h-[27px] w-[27px] rounded-full" />
      </span>
      {toolIds.map((id, index) => (
        <span
          key={id}
          className="relative rounded-full shadow-[0_3px_8px_rgba(15,23,42,0.18)] ring-2 ring-[color:color-mix(in_srgb,var(--atelier-text)_18%,var(--atelier-surface))]"
          style={{ marginLeft: -8, zIndex: toolIds.length - index }}
        >
          <ConnectorBrandMark connectorId={id} glyph={id.slice(0, 1)} size="stack" />
        </span>
      ))}
    </span>
  );
}

export const SCHEDULED_JOB_TEMPLATE_TILE_CLASS =
  "scheduled-job-templates-tile group overflow-hidden rounded-[0.95rem] bg-[color:color-mix(in_srgb,var(--atelier-text)_18%,var(--atelier-surface))] text-left transition-all duration-150 hover:-translate-y-[1px] active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/60";

export function ScheduledJobTemplateTile(props: {
  template: ScheduledJobTemplate;
  onPick: (template: ScheduledJobTemplate) => void;
}) {
  const { template } = props;
  return (
    <button
      type="button"
      onClick={() => props.onPick(template)}
      className={SCHEDULED_JOB_TEMPLATE_TILE_CLASS}
      aria-label={`Use ${template.title} template. Tools: Smart AI Teams, ${template.toolIds.join(", ")}`}
    >
      <span className={`relative block w-full shrink-0 overflow-hidden bg-[color:var(--atelier-surface-muted)] ${scheduledJobTemplateTileClass(template.coverAspect)}`}>
        <img
          src={scheduledJobTemplateCoverUrl(template.id)}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-150 group-hover:scale-[1.04]"
        />
      </span>
      <span className="flex flex-col border-t border-[color:var(--atelier-border)] px-3 pb-2.5 pt-2.5">
        <span className="block text-sm font-semibold leading-snug text-[color:var(--atelier-text)]">
          {template.title}
        </span>
        <TemplateToolStack toolIds={template.toolIds} />
      </span>
    </button>
  );
}

export function ScheduledJobTemplatesGrid(props: {
  templates?: readonly ScheduledJobTemplate[];
  onPick: (template: ScheduledJobTemplate) => void;
  className?: string;
}) {
  const templates = props.templates || SCHEDULED_JOB_TEMPLATES;
  return (
    <section className={props.className || "mt-10"} aria-labelledby="scheduled-job-templates-heading">
      <h2
        id="scheduled-job-templates-heading"
        className="mb-4 text-center text-base font-semibold text-[color:var(--atelier-text)]"
      >
        Templates
      </h2>
      <div className="w-full overflow-visible px-5 py-3">
      <TemplateWaterfallGrid className="scheduled-job-templates-grid">
        {templates.map((template) => (
          <ScheduledJobTemplateTile key={template.id} template={template} onPick={props.onPick} />
        ))}
      </TemplateWaterfallGrid>
      </div>
    </section>
  );
}
