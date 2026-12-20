"""One-way Cloud automation presentation import. Local drafts live in drafts.ts."""
from pathlib import Path
import re
import sys

root = Path(sys.argv[1]) / "src"
dest = Path(__file__).parent
pending = {}
styles = []


def source(file):
    return (root / file).read_text()


def between(text, first, stop):
    begin = text.index(first)
    return text[begin:text.index(stop, begin)]


def replace(text, old, new):
    if text.count(old) != 1:
        raise SystemExit(f"Review Cloud automation source near {old[:75]!r}")
    return text.replace(old, new)


def extract_style(match):
    styles.append(match[1].strip())
    return ""


def emit(filename, text):
    if filename.endswith(".tsx"):
        text = re.sub(r"<style>\{`(.*?)`\}</style>", extract_style, text, flags=re.S)
        text = text.replace('from "../lib/', 'from "./')
        text = text.replace('from "./mcCtaClasses"', 'from "../lib/mcCtaClasses"')
        text = text.replace('from "./RuntimeEmptyState"', 'from "../components/RuntimeEmptyState"')
        text = text.replace('from "./connectors/', 'from "../components/connectors/')
    if any(token in text for token in ["<style>", "fetch(", "/api/", "https://", "apiUrl(", "@import"]):
        raise SystemExit(f"Review external dependency in {filename}")
    data = "\n".join(row.rstrip() for row in text.strip().splitlines()) + "\n"
    file = dest / filename
    if "--check" in sys.argv:
        if not file.is_file() or file.read_text() != data:
            raise SystemExit(f"Shared automation UI differs: {filename}")
    else:
        pending[file] = data


for component in ["TemplateWaterfallGrid", "AutomationTemplatesGrid", "WorkflowTemplatesGrid",
                  "ScheduledJobTemplatesGrid", "PulsesEmptyCard"]:
    text = source(f"components/{component}.tsx")
    if component == "PulsesEmptyCard":
        text = replace(text, "Pulses wake an agent on schedule, run startup scripts, and execute against your task board without manual nudges.",
                       "Set up a recurring check-in for your agent to review the task board and flag work that needs attention.")
    emit(component + ".tsx", text)
emit("SatBrandMark.tsx", replace(source("components/SatBrandMark.tsx"),
                                 "/brand/sat-logo-square-sage-glow.png", "/logo.png"))
emit("SkillBrandMark.tsx", source("components/skills/SkillBrandMark.tsx"))
emit("workflowNodeKind.ts", source("lib/workflowNodeKind.ts"))
icon = source("components/WorkflowNodeKindIcon.tsx")
icon = replace(icon, 'import { useState, type ReactNode }', 'import { type ReactNode }')
icon = replace(icon, 'import { connectorBrandMarkSpec } from "../lib/connectorBrandIcon";',
               'import { ConnectorBrandMark } from "./connectors/ConnectorBrandMark";')
icon = replace(icon, './skills/SkillBrandMark', './SkillBrandMark')
icon = replace(icon, between(icon, '  const [brokenBrand', '  if (kind === "skill")'), """
  if (kind === "connector" && refId) {
    return <span title={label || nodeKindLabel(kind)}><ConnectorBrandMark connectorId={refId} size={size} /></span>;
  }
""")
icon = replace(icon, between(icon, '      {connectorSpec &&', '\n    </span>\n  );\n}'),
               '      <WorkflowNodeKindGlyph kind={kind} refId={refId} size={size} />')
emit("WorkflowNodeKindIcon.tsx", icon)

# Extract only display, template and cadence data. Exclude Cloud job creation,
# automatic activation, plan gating and delivery defaults.
jobs = source("lib/scheduledJobTemplates.ts")
jobs = replace(jobs, between(jobs, "export type ScheduledJobDraft", "const COVER_DIR"), "")
jobs = replace(jobs, between(jobs, "function draftAgentId", "export const SCHEDULED_JOB_TEMPLATES"), "")
emit("scheduledJobTemplates.ts", jobs)
workflow = source("lib/workflowStarterTemplates.ts")
workflow = replace(workflow, between(workflow, "export type WorkflowStarterCreateBody", "const COVER_DIR"), "")
workflow = replace(workflow, between(workflow, "export function workflowCreateBodyFromTemplate", "export const WORKFLOW_STARTER_TEMPLATES"), "")
emit("workflowStarterTemplates.ts", workflow)
pulse = source("lib/automationTemplates.ts").split("function pulseTemplate(id:")[0]
emit("automationTemplates.ts", replace(pulse, "  SCHEDULED_JOB_TEMPLATES,\n", ""))
emit("pulseIntervals.ts", source("lib/pulseIntervals.ts").split("export const DEFAULT_PULSE_INTERVAL_EXPR")[0])

cron = source("components/CronJobs.tsx")
card = """import { ConnectorBrandMark } from "./connectors/ConnectorBrandMark";
import { MC_CTA_PRIMARY_PILL } from "../lib/mcCtaClasses";
import { RUNTIME_EMPTY_STATE_GUTTER_CLASS } from "./RuntimeEmptyState";

""" + between(cron, "const pillPrimary =", "export function CronJobs")
card += """export function ScheduledJobEmptyCard({ requestCreate }: { requestCreate: () => void }) {
  return (
""" + between(cron, "          <div className={RUNTIME_EMPTY_STATE_GUTTER_CLASS}>", "\n        ) : null}") + """
  );
}
"""
card = replace(card, "One clock, many tools. Jobs pull calendar, inbox, chat, and files into the same routine so it runs without you chasing it.",
               "Choose a routine, review its instructions and set a schedule. Each job can use the tools connected to your workspace.")
emit("ScheduledJobEmptyCard.tsx", card)
page = source("views/AutomationsPage.tsx")
header = """import { MC_CTA_PRIMARY_PILL, MC_CTA_PRIMARY_SELECTED } from "../lib/mcCtaClasses";
export type AutomationsTab = "pulses" | "scheduled-jobs" | "workflows";
""" + between(page, "const TABS:", "export function AutomationsPage")
header += """export function AutomationHeader({ tab, onCreate }: { tab: AutomationsTab; onCreate: () => void }) {
  const visibleTabs = TABS;
  const setTabAndUrl = (next: AutomationsTab) => location.assign("/automations?tab=" + next);
""" + between(page, "  const tabClass =", '      {tab === "pulses" ?')
header = replace(header, '    <main className="space-y-4">', '')
header = replace(header, 'onClick={() => setOpenCreateSignal((v) => v + 1)}', 'onClick={onCreate}')
for name in ['automationRunHistory','automationTableSort']:
    emit(name+'.ts',source('lib/'+name+'.ts'))
history=source('components/AutomationRunHistory.tsx')
history=history.replace('from "./ui"', 'from "../components/ui"')
history=history.replace('import { TableRowSnakeRing } from "./PingSnakeRing";', '').replace('{run.outcome === "running" ? <TableRowSnakeRing /> : null}', '')
emit('RunHistoryPanel.tsx',history)
controls=source('components/AutomationRowControls.tsx')
emit('AutomationRowControls.tsx',controls[controls.index("export function AutomationSortHeader"):])
emit("AutomationHeader.tsx", header + "  );\n}\n")
if len(styles) != 2:
    raise SystemExit("Review changed automation card styles")
emit("styles.css", "\n\n".join(styles) + """

/* Keep the operations shell from overriding shared Cloud card styles. */
#workflow-intro article { padding: 0; margin: 0; }
#workflow-intro h2 { margin: 0 0 1rem; font-size: 1rem; }
#workflow-intro p { margin: .25rem 0 0; line-height: 1.25rem; }
#automation-header { margin-bottom: 1rem; }
#schedule-dialog { max-height: 90dvh; overflow-y: auto; }
#schedule-dialog select { text-overflow: ellipsis; }
#schedule-dialog [role="alert"] { color: var(--atelier-danger); }
#schedule-dialog h2 { margin-top: 0; }
#automation-header [role="tab"]:not([aria-selected="true"]) {
  background-color: var(--atelier-surface);
  border-color: var(--atelier-border);
  color: var(--atelier-text);
}

/* Fit the shared illustrations without overflowing the mobile shell. */
:is(.pulses-empty-enter-1,.crons-empty-enter-1) { container-type: inline-size; overflow: hidden; }
@container (max-width: 539px) {
  :is(.pulses-empty-enter-1,.crons-empty-enter-1) > div.relative {
    width: 544px;
    transform-origin: top left;
    zoom: .42;
  }
}
@container (min-width: 275px) and (max-width: 539px) {
  :is(.pulses-empty-enter-1,.crons-empty-enter-1) > div.relative { zoom: .50; }
}
@container (min-width: 340px) and (max-width: 539px) {
  :is(.pulses-empty-enter-1,.crons-empty-enter-1) > div.relative { zoom: .62; }
}
@container (min-width: 420px) and (max-width: 539px) {
  :is(.pulses-empty-enter-1,.crons-empty-enter-1) > div.relative { zoom: .77; }
}
@media (prefers-reduced-motion: reduce) {
  :is(.pulses-empty-enter-1,.crons-empty-enter-1), :is(.pulses-empty-enter-1,.crons-empty-enter-1) * { animation: none !important; }
  :is(.pulses-signal-flow,.pulses-signal-orb,.crons-signal-flow) { display: none; }
}
""")

for file, data in pending.items():
    file.write_text(data)
