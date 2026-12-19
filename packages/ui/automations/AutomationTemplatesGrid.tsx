import { TemplateWaterfallGrid } from "./TemplateWaterfallGrid";
import { pulseTemplateCoverUrl, type AutomationTemplateItem, type PulseTemplate } from "./automationTemplates";
import { scheduledJobTemplateTileClass, type ScheduledJobTemplate } from "./scheduledJobTemplates";
import { SCHEDULED_JOB_TEMPLATE_TILE_CLASS, ScheduledJobTemplateTile, TemplateToolStack } from "./ScheduledJobTemplatesGrid";

function PulseTemplateTile(props: { template: PulseTemplate; onPick: (template: PulseTemplate) => void }) {
  const { template } = props;
  return (
    <button
      type="button"
      onClick={() => props.onPick(template)}
      className={SCHEDULED_JOB_TEMPLATE_TILE_CLASS}
      aria-label={`Use ${template.title} template. ${template.detail}. Uses Smart AI Teams`}
    >
      <span className={`relative block w-full shrink-0 overflow-hidden bg-[color:var(--atelier-surface-muted)] ${scheduledJobTemplateTileClass(template.coverAspect)}`}>
        <img
          src={pulseTemplateCoverUrl(template.id)}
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
        <span className="mt-1 block text-xs leading-snug text-[color:var(--atelier-text-soft)]">{template.detail}</span>
        <TemplateToolStack toolIds={[]} />
      </span>
    </button>
  );
}

export function AutomationTemplatesGrid(props: {
  items: readonly AutomationTemplateItem[];
  onPickPulse: (template: PulseTemplate) => void;
  onPickJob?: (template: ScheduledJobTemplate) => void;
  headingId?: string;
  className?: string;
}) {
  const headingId = props.headingId || "automation-templates-heading";
  return (
    <section className={props.className || "mt-10"} aria-labelledby={headingId}>
      <h2
        id={headingId}
        className="mb-4 text-center text-base font-semibold text-[color:var(--atelier-text)]"
      >
        Templates
      </h2>
      <div className="w-full overflow-visible px-5 py-3">
      <TemplateWaterfallGrid className="scheduled-job-templates-grid">
        {props.items.map((item) =>
          item.kind === "pulse" ? (
            <PulseTemplateTile
              key={`pulse-${item.template.id}`}
              template={item.template}
              onPick={props.onPickPulse}
            />
          ) : (
            <ScheduledJobTemplateTile
              key={`job-${item.template.id}`}
              template={item.template}
              onPick={(template) => props.onPickJob?.(template)}
            />
          ),
        )}
      </TemplateWaterfallGrid>
      </div>
    </section>
  );
}
