"""Snapshot only Cloud presentation. Run from the public checkout with
python3 packages/ui/agents/import.py /path/to/multi-tenant-mclite [--check].
Review the complete diff before publishing. Data and local actions live in adapter.tsx.
"""
from pathlib import Path
import re
import sys

root = Path(sys.argv[1]) / 'src'
target = Path(__file__).parent
files = {}
styles = []


def source(path):
    return (root / path).read_text()


def part(text, start, end=None):
    i = text.index(start)
    return text[i:] if end is None else text[i:text.index(end, i)]


def swap(text, start, end, replacement=''):
    return text.replace(part(text, start, end), replacement)


def save(name, text):
    def style(match):
        styles.append(match[1].strip())
        return ''
    text = re.sub(r'<style>\{`(.*?)`\}</style>', style, text, flags=re.S)
    # The Cloud avatar SVGs reference only their own gradient definitions.
    checked = re.sub(r'url\(#[^()]+\)', '', text) if name == 'ProfileAgentGlyphs.tsx' else text
    if re.search(r'fetch\(|/api/|https?://|<style>|@import|url\s*\(', checked):
        raise SystemExit('Review external dependencies in ' + name)
    files[name] = '\n'.join(line.rstrip() for line in text.splitlines()).strip() + '\n'


# Keep self-hosted users' existing preference.
save('agentRosterBrowse.ts', source('lib/agentRosterBrowse.ts').replace('mc-agents-roster-layout-v1', 'sat.agent.layout'))
save('orgChartViewport.ts', source('lib/orgChartViewport.ts'))
save('PingSnakeRing.tsx', 'import type { ReactNode } from "react";\n' +
     part(source('components/PingSnakeRing.tsx'), '/**', '/** Snake that covers'))

# Local agents have stable handles but no hosted profile. Pick a Cloud character from that handle.
avatar = source('components/AgentAvatar.tsx')
profile=(root.parent/'lib/userProfile.ts').read_text()
save('profileColors.ts',part(profile,'export const USER_PROFILE_ICON_KIND_IDS','export type UserProfilePictureSource')+
     part(profile,'export const USER_PROFILE_ICON_META','/** Named body colors')+
     part(profile,'export function normalizeUserProfileIconHex','export function canonicalUserProfileIconColor')+
     part(profile,'function hexChannel','function mixProfileIconHex')+
     part(profile,'export function userProfileIconForeground','export function resolveUserProfileIconColorId'))
glyphs=source('components/ProfileAgentGlyphs.tsx').replace('../../lib/userProfile','./profileColors')
save('ProfileAgentGlyphs.tsx',glyphs)
save('AgentAvatar.tsx', '''import { cn } from "../components/ui";
import { AGENT_CHARACTER_IDS } from "./profileColors";
import { ProfileAgentGlyph } from "./ProfileAgentGlyphs";

const teammates = AGENT_CHARACTER_IDS.filter(id => id !== "antenna");
''' + part(avatar, 'type AgentAvatarSize', 'const PALETTES') + part(avatar,'function hashText','export function getAgentInitial') + '''
export function AgentAvatar({agentId, size = "md", className}: {
  agentId: string; size?: AgentAvatarSize; className?: string;
}) {
  const key = agentId.replace(/^@/,"").toLowerCase();
  const glyph = key === "main" ? "antenna" : teammates[hashText(key) % teammates.length];
  return <span role="img" aria-label={`Avatar for ${agentId}`}
    className={cn("inline-flex shrink-0 overflow-hidden rounded-full shadow-sm", SIZE_CLASS[size], className)}>
    <ProfileAgentGlyph glyph={glyph} />
  </span>;
}
''')

page = source('views/AgentsPage.tsx').replace(' | "marketplace"', '').replace(' || raw === "marketplace"', '')
page = page.replace('  { id: "marketplace", label: "Marketplace" },\n', '')
save('AgentTabs.tsx', '''import { MC_CTA_PRIMARY_SELECTED, MC_CTA_PRIMARY_PILL } from "../lib/mcCtaClasses";
export ''' + part(page, 'type AgentsTab', 'export function AgentsPage').replace('function normalizeAgentsTab', 'export function normalizeAgentsTab') +
     '''export function AgentTabs({tab, setTabAndUrl, openCreateAgentFlow, openCreateTeam}: {
  tab: AgentsTab; setTabAndUrl: (tab: AgentsTab) => void;
  openCreateAgentFlow: () => void; openCreateTeam: () => void;
}) {
''' + part(page, '  const tabClass =', '\n      {tab === "agents" ? (')
     .replace('<main className="agents-page space-y-4">', '<>')
     .replace('tab === "org-chart" ? openCreateAgentFlow : () => setOpenCreateAgentSignal((v) => v + 1)', 'openCreateAgentFlow')
     .replace('() => setOpenCreateTeamSignal((v) => v + 1)', 'openCreateTeam') + '''    </>
  );
}
''')

a = source('components/AgentList.tsx')
row = part(a, '  const isDisabled', 'function CloneAgentModal')
row = swap(row, '  const avatarUrl', '  const lastActiveAt', '  const displayName = agentDisplayName(a);\n')
row = re.sub(r'<AgentAvatar agentId=\{a.id\} .*?size=', '<AgentAvatar agentId={a.handle} size=', row)
row = row.replace('@${a.id}', '@${a.handle}').replace('@{a.id}', '@{a.handle}')
row = re.sub(r'title=\{`@.*?\}', 'title={`@${a.handle}', row)
row = row.replace('${a.sessionsCount ? ` · ${a.sessionsCount} session${a.sessionsCount === 1 ? "" : "s"}` : ""}', ' · ${a.model}')
row = row.replace('onOpenSidebar(a.id)', 'openAgent(a.id)')
row = row.replace('if (event.key === "Enter"', 'if (event.target !== event.currentTarget) return;\n          if (event.key === "Enter"')
row = row.replace('if (!a.connected) return { label: "Not connected"', 'if (!a.connected) return { label: "Model unavailable"')
row = row.replace('Working on ', 'Assigned to ')
# Keep the two Cloud menu triggers and route supported actions to the local bridge.
row, count = re.subn(r'(role="menu"\n +onClick=.*?\n +>\n).*?(\n +</div>\n +\) : null\})',
                     r'\1              <AgentMenu agent={a} close={() => setActionsMenuOpen(false)} />\2', row, flags=re.S)
assert count == 2
row = swap(row, '      {!a.connected ? (', '    </>\n  );\n  if (isList)', '''      <div className="mt-auto min-w-0 pt-4">
        <p className="mb-2 break-words text-xs text-[color:var(--atelier-text-muted)]" title={a.model}>{a.model}</p>
        <AgentLinks agent={a} />
      </div>
''')
row = swap(row, '        {!a.connected ? (', '        <div ref={actionsMenuRef}', '''        <div className="hidden sm:block"><AgentLinks agent={a} compact /></div>
''')
row = row.replace('        </div>\n        <div className="hidden sm:block">', '''          <p className="truncate text-xs text-[color:var(--atelier-text-muted)]">{a.model}</p>
        </div>
        <div className="hidden sm:block">''')
roster = '''import { useEffect, useMemo, useRef, useState } from "react";
import { PillDropdownSelect, type PillDropdownOption } from "../components/ui";
import { OverlaySnakeRing, PingSnakeRing } from "./PingSnakeRing";
import { AgentAvatar } from "./AgentAvatar";
import { AgentMenu, AgentLinks, openAgent, type AgentItem } from "./adapter";
''' + part(a, 'import {\n  browseAgentRoster', 'type AgentsResp').replace('../lib/', './') + part(a, 'type AgentActivity', 'function resolveAgentAvatarUrl') + part(a, 'const AGENT_ROSTER_SORT_OPTIONS', 'type OptionalCapability') + part(a, 'function agentDisplayName', 'function pickAgentActivity').replace('agent.id', 'agent.handle')
time = source('lib/taskActivityUi.tsx')
roster += re.search(r'export function formatTaskLastSeen.*?\n\}', time, re.S)[0] + '\n'
roster += '''function AgentRow({a, layout, enterIndex, animateEnter, activity}: {
  a: AgentItem; layout: AgentRosterLayout; enterIndex: number; animateEnter: boolean; activity: AgentActivity;
}) {
  const selected = false;
  const isPinging = a.working;
''' + row + '''export function AgentList({rosterAgents, requestCreateAgent}: {
  rosterAgents: AgentItem[]; requestCreateAgent: () => void;
}) {
  const activityByAgent = useMemo(() => Object.fromEntries(rosterAgents.map(a => [a.id, a.activity])), [rosterAgents]);
''' + part(a, '  const [rosterQuery', '  const rosterWasEmptyRef') + '''
  useEffect(() => {
    const timer = window.setTimeout(() => setRosterEnter(false), 1100);
    return () => window.clearTimeout(timer);
  }, []);
''' + part(a, '  function setRosterLayout', '  function loadRosterExtras') + part(a, '  const visibleAgents =', '    const disabled = Boolean(agent.disabled);') + '''    return <AgentRow key={agent.id} a={agent} layout={rosterLayout} enterIndex={index}
      animateEnter={rosterEnter} activity={activityByAgent[agent.id]} />;
  }

  return (
    <section className="space-y-4">
''' + part(a, '        <div className="space-y-4">\n          {rosterAgents.length', '      ) : null}\n    </section>\n  );\n}') + '''    </section>
  );
}
'''
save('AgentList.tsx', roster.replace('grid gap-4 sm:grid-cols-2 xl:grid-cols-3', 'sat-agent-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-3'))


# Keep Cloud's chart viewport and node presentation. Self-hosting has a single
# owner and no writable reporting hierarchy. The org chart shows direct reports.
chart = source('components/AgentsOrgChart.tsx')
nodes = part(chart, 'function OrgChartNode')
nodes = nodes.replace('<Link', '<a').replace('to={link}', 'href={link}').replace('</Link>', '</a>')
nodes = nodes.replace('agentId={id}', 'agentId={displayLabel(id, meta)}').replace('@{displayLabel(id)}', '@{displayLabel(id, meta)}')
nodes = nodes.replace('"Edit this agent\'s parent"', '"Open chat"')
nodes = nodes.replace('title={id === HUMAN_ID ? "Open notifications" : "Open agent page"}', 'title="Open chat"')
nodes = nodes.replace('onCardClick ? ', 'onCardClick && id !== HUMAN_ID ? ')
nodes = nodes.replace('if (!onCardClick) return;', 'if (!onCardClick || id === HUMAN_ID || event.target !== event.currentTarget) return;')
nodes = nodes.replace('onClick={() => onCardClick?.(id)}', 'onClick={() => id !== HUMAN_ID && onCardClick?.(id)}')
chartUI = part(chart, '        <div className="space-y-3">\n          <div className="space-y-3">', '      )}\n    </>,')
chartUI = swap(chartUI, '            <div className="px-1 py-2">', '            <div\n              ref={chartViewportRef}')
chartUI = chartUI.replace(' Changes auto-save.', '').replace('agents.activeIds.map', 'Array.from(agentMetaById.keys()).map')
chartUI = chartUI.replace('displayLabel(id)', 'displayLabel(id, agentMetaById.get(id))')
save('AgentsOrgChart.tsx', '''import { type PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { PillDropdownSelect } from "../components/ui";
import { AgentAvatar } from "./AgentAvatar";
import { fitOrgChart, orgChartOffset, clampOrgChartPan, zoomOrgChartAt } from "./orgChartViewport";
import { detailUrl, openAgent, type AgentItem } from "./adapter";

const HUMAN_ID = "human";
type AgentSummary = AgentItem & { type?: string; starterTeamRoot?: boolean };
function displayLabel(id: string, meta?: AgentSummary) {
  return meta?.handle ?? id;
}
function linkForId(id: string) {
  return id === HUMAN_ID ? null : detailUrl(id);
}
''' + part(chart, 'const MAX_CHART_ZOOM', 'function nowIso') + part(chart, 'function displayNameForAgent', 'function linkForId') + '''
export function AgentsOrgChart({rows}: {rows: AgentItem[]}) {
  const agentMetaById = useMemo(() => new Map(rows.map(a => [a.id, a])), [rows]);
  const tree = useMemo(() => ({
    roots: [HUMAN_ID],
    kidsBy: new Map([[HUMAN_ID, rows.map(a => a.id)]]),
  }), [rows]);
''' + part(chart, '  const chartViewportRef', '  async function reloadAll') + part(chart, '  const fitScale', '  function startCreateAgentFlow').replace('[tree, selectedAgentId]', '[tree]') + '''
  const renderedRoots = useMemo(() => tree.roots.map(id =>
    <OrgChartNode key={id} id={id} kidsBy={tree.kidsBy} metaById={agentMetaById} onCardClick={openAgent} />
  ), [tree, agentMetaById]);
  return (
''' + chartUI + '''  );
}

''' + nodes)

save('TeamNameHeading.tsx', source('components/TeamNameHeading.tsx'))
cards = source('components/TeamCardStructure.tsx')
cards = part(cards, 'export type TeamCardAgent').replace('<Link to={`/agents/${encodeURIComponent(id)}`}', '<a href={agent ? detailUrl(id) : undefined}')
cards = cards.replace('<Link to=', '<a href=').replace('</Link>', '</a>').replace('agentId={id}', 'agentId={agent?.role || id}')
save('TeamCardStructure.tsx', '''import { AgentAvatar } from "./AgentAvatar";
import { detailUrl } from "./adapter";

type OrgDoc = { nodes: Record<string,{parent:string|null}> };
''' + part(source('lib/teamCardStructure.ts'), '/** Keep every member', 'export function teamSecretAccess') + cards)

teams = source('components/TeamsPanel.tsx')
teamUI = part(teams, '          {teams.items.map((t)', '      {showMeetings ?')
teamUI = swap(teamUI, '                  <button type="button" onClick={() => setSecretsTeam', '                  <button\n                    type="button"\n                    onClick={() => openEdit(t)}')
teamUI = teamUI.replace('teams.items', 'teams').replace('!teams.loading && ', '').replace('agents.rows', 'agents')
teamUI = teamUI.replace('t.members || []', 't.memberIds').replace('org={org} error={orgError}', 'org={teamOrg(t)} error={null}')
teamUI = teamUI.replace('teamId={t.id}', 'key={t.revision}')
teamUI = teamUI.replace('              <TeamCardStructure', '''              {t.body ? <p className="mt-3 whitespace-pre-wrap break-words text-sm text-[color:var(--atelier-text-muted)]">{t.body}</p> : null}
              <TeamCardStructure''')
teamUI = teamUI.replace('Teams group agents with shared rules and make recurring coordination easier across meetings and execution flows.', 'Group agents by project, choose a lead and open a chat with any member.')
save('TeamsPanel.tsx', '''import { TeamCardStructure } from "./TeamCardStructure";
import { TeamNameHeading } from "./TeamNameHeading";
import { MC_CTA_PRIMARY_PILL } from "../lib/mcCtaClasses";
import { teamOrg, type Team, type AgentItem } from "./adapter";

export function TeamsPanel({teams, agents, openEdit, openCreate, renameTeam}: {
  teams: Team[]; agents: AgentItem[]; openEdit: (team: Team) => void;
  openCreate: () => void; renameTeam: (team: Team, name: string) => Promise<void>;
}) {
  return (
        <div className="space-y-3">
''' + teamUI[:teamUI.rindex('      ) : null}')] + '''  );
}
''')
if len(styles) != 1 or '${' in styles[0]:
    raise SystemExit('Review Teams styles')
# Cloud's detail header, navigation contract and overview panels, without hosted writes.
save('agentSubviews.ts',source('lib/agentSubviews.ts'))
detail=source('components/AgentDetail.tsx')
identity=part(detail,"  const showWorkingSnake =", "  return (\n    <main")
identity=swap(identity,'        name={displayName}', '        size="md"')
identity=swap(identity,'agentDisabled ? (', 'displayName && displayName.toLowerCase()')
header=part(detail,'      <header className="shrink-0 space-y-2">','          <div ref={menuRef}')
header=header.replace('<Link','<a').replace('to="/agents"','href={back}').replace('</Link>','</a>')
tabs=part(detail,'      <div className="flex min-h-9 min-w-0 shrink-0 items-center gap-2">','      {modalSheet === "config" ?')
tabs=tabs.replace('key={t.id}', 'key={t.id} aria-pressed={pageSubview===t.id}')
overview=source("components/AgentOverviewTab.tsx")
save('DetailChrome.tsx',"""import type { ReactNode } from "react";
import { AgentAvatar } from "./AgentAvatar";
import { PingSnakeRing } from "./PingSnakeRing";
import { AGENT_SUBVIEW_TABS, AGENT_CHAT_TOOLBAR_SLOT_ID, type AgentPageSubview } from "./agentSubviews";
export function DetailHeader({agentId,displayName,isWorking,pageSubview,setSubview,openSheet,actions,back}:{
 agentId:string; displayName:string; isWorking:boolean; pageSubview:AgentPageSubview; setSubview:(page:AgentPageSubview)=>void;
 openSheet:(id:"edit")=>void;actions:ReactNode;back:string;
}){
 const chatLayout=pageSubview==="chat";
"""+identity+"  return <>\n"+header+
"""          {actions}
        </div>
      </header>
"""+tabs+"  </>\n}\n"+
part(overview,'const PILL_SECONDARY','const SKILL_CHIP_ASSIGNED').replace('const ', 'export const ')+
part(overview,'const SKILL_CHIP_WORKSPACE','const OVERVIEW_TASK_LIMIT').replace('const ', 'export const ')+
part(overview,'function AgentOverviewWidget','function AgentOverviewTaskList').replace('function AgentOverviewWidget','export function AgentOverviewWidget'))
save('styles.css', styles[0] + '''
@media (prefers-reduced-motion: reduce) {
  .agents-page [class*="teams-"], .agents-page [class*="ping-snake"] { animation: none !important; }
}
.agents-page .teams-empty-enter-1 { container-type:inline-size; overflow:hidden; }
@container(max-width: 480px) {
  .agents-page .teams-empty-enter-1 > div.relative { width: 500px; zoom:.49; }
}
''')
files["styles.css"] += (target / "dialogs.css").read_text() + (target / "detail.css").read_text()
for name, content in files.items():
    path = target / name
    if '--check' in sys.argv:
        if path.read_bytes() != content.encode():
            raise SystemExit('Cloud snapshot differs: ' + name)
    else:
        path.write_bytes(content.encode())
