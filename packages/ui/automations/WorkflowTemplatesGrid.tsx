import { TemplateWaterfallGrid } from "./TemplateWaterfallGrid";
import { SatBrandMark } from "./SatBrandMark";
import { WorkflowNodeKindIcon } from "./WorkflowNodeKindIcon";
import {
  WORKFLOW_STARTER_TEMPLATES,
  workflowStarterCoverUrl,
  workflowStarterTileClass,
  type WorkflowStarterTemplate,
} from "./workflowStarterTemplates";
import { workflowTemplateNodeMarks } from "./workflowNodeKind";

function TemplateNodeStack({ template }: { template: WorkflowStarterTemplate }) {
  const marks = workflowTemplateNodeMarks(template);
  return (
    <span className="mt-2 flex items-center" aria-hidden>
      <span className="relative z-10 rounded-full shadow-[0_3px_8px_rgba(15,23,42,0.18)]" title="Smart AI Teams">
        <SatBrandMark className="h-[27px] w-[27px] rounded-full" />
      </span>
      {marks.map((mark, index) => (
        <span
          key={mark.key}
          className="relative rounded-full shadow-[0_3px_8px_rgba(15,23,42,0.18)] ring-2 ring-[color:color-mix(in_srgb,var(--atelier-text)_18%,var(--atelier-surface))]"
          style={{ marginLeft: -8, zIndex: marks.length - index }}
        >
          <WorkflowNodeKindIcon kind={mark.kind} refId={mark.refId} label={mark.label} size="stack" />
        </span>
      ))}
    </span>
  );
}

export function WorkflowTemplatesGrid(props: {
  templates?: readonly WorkflowStarterTemplate[];
  onPick: (template: WorkflowStarterTemplate) => void;
  disabled?: boolean;
  className?: string;
}) {
  const templates = props.templates || WORKFLOW_STARTER_TEMPLATES;
  return (
    <section className={props.className || "mt-10"} aria-labelledby="workflow-templates-heading">
      <h2
        id="workflow-templates-heading"
        className="mb-4 text-center text-base font-semibold text-[color:var(--atelier-text)]"
      >
        Templates
      </h2>
      <div className="w-full overflow-visible px-5 py-3">
      <TemplateWaterfallGrid className="workflow-templates-grid">
        {templates.map((template) => {
          const marks = workflowTemplateNodeMarks(template);
          return (
            <button
              key={template.id}
              type="button"
              disabled={props.disabled}
              onClick={() => props.onPick(template)}
              className="workflow-templates-tile group overflow-hidden rounded-[0.95rem] bg-[color:color-mix(in_srgb,var(--atelier-text)_18%,var(--atelier-surface))] text-left transition-all duration-150 hover:-translate-y-[1px] active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300/60 disabled:pointer-events-none disabled:opacity-60"
              aria-label={`Use ${template.title} template. Uses Smart AI Teams. Nodes: ${marks.map((mark) => mark.label).join(", ")}`}
            >
              <span className={`relative block w-full shrink-0 overflow-hidden bg-[color:var(--atelier-surface-muted)] ${workflowStarterTileClass(template.coverAspect)}`}>
                <img
                  src={workflowStarterCoverUrl(template.id)}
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
                <TemplateNodeStack template={template} />
              </span>
            </button>
          );
        })}
      </TemplateWaterfallGrid>
      </div>
    </section>
  );
}
