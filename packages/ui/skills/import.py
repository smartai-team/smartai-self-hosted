"""Allowlisted Cloud Skills components for the local workspace.
Run python3 packages/ui/skills/import.py /path/to/multi-tenant-mclite [--check].
Local operations and dialog handling belong to index.tsx and operations.js.
"""
from pathlib import Path
import re
import sys

root = Path(sys.argv[1]) / 'src/components'
target = Path(__file__).parent
source = (root / 'SkillsMarketplace.tsx').read_text()


def fragment(start, end):
    a = source.index(start)
    return source[a:source.index(end, a)]


header = fragment('          <button\n            type="button"\n            onClick={openCreateSkillModal}', '\n        </header>')
search = fragment('        <div className="space-y-3">\n          <label className="block max-w-2xl">', '          {visibleFilterChips.length')
search += fragment('          {filtersActive ? (\n            <p className="text-sm font-medium', '      <SkillsSyncIssuesBanner')
search = search.replace('Search by name, id, agent, or team…', 'Search by name or directory…')
search = search.replace('Search installed skills', 'Search skills')

# A local operation refers to a directory. It does not install files or grant access.
empty = fragment('      {!hasAnySkills ? (', '                {discoverEnabled ? "Install a custom skill"')
style = re.search(r'<style>\{`(.*?)`\}</style>', empty, re.S)
empty = empty.replace(style[0], '')
empty += '''                Link a custom skill
              </h2>
              <p className="skills-installed-enter-3 mt-1 text-sm [color:var(--atelier-text-muted)]">
                Link a SKILL.md in your workspace to run its instructions on demand or on a schedule.
              </p>
              <div className="skills-installed-enter-4 mt-4 flex flex-wrap items-center gap-2">
''' + fragment('                  <button type="button" onClick={onCreateSkill} className={SKILLS_PILL_PRIMARY_CLASS}>', '                )}\n              </div>') + '''              </div>
            </div>
          </section>
        </div>
      ) : null}
'''

# Use the workspace variant of the installed card, keeping the local run controls
# outside the clickable heading so typing in a brief never opens the editor.
card = fragment('  const borderClass = isPrivate', '  const interactive = Boolean(onCardClick')
card = re.sub(r'  const (borderClass|pillClass) = .*?\n +: ("border-emerald-.*?";)', r'  const \1 = \2', card, flags=re.S)
card += '''  const interactive = true;
''' + fragment('  function handleCardClick() {\n    onCardClick?.();', '          {isUnregistered ? (').replace('Click to preview', 'Edit skill')
card += fragment('              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${pillClass}`}>{scopeLabel}</span>', '\n            )\n          ) : scope === "none"')
card += '''
        </div>
      </div>
    </div>
  );
}
'''
view = '''import { StarterSkills } from "./StarterSkills";
import { useState, type ReactNode } from "react";
import { MC_CTA_PRIMARY_PILL } from "../lib/mcCtaClasses";
''' + fragment('const SKILLS_PILL_PRIMARY_CLASS =', 'const SKILLS_PILL_SECONDARY_CLASS') + fragment('const SKILLS_SEARCH_FIELD_CLASS =', 'const INSTALLED_FILTER_CHIP_IDLE_CLASS') + '''
export function InstalledSkillCard({displayName, scopeLabel, onCardClick}: {
  displayName: string; scopeLabel: string; onCardClick: () => void;
}) {
''' + card + '''
export function SkillCollection<T extends {name:string; skill:string}>({installedCards, renderInstalledCard, onCreateSkill}: {
  installedCards: T[]; renderInstalledCard: (row:T) => ReactNode; onCreateSkill: () => void;
}) {
  const [installedSearch, setInstalledSearch] = useState("");
  const query = installedSearch.trim().toLowerCase();
  const filteredCards = installedCards.filter(row => (row.name + " " + row.skill).toLowerCase().includes(query));
  const filtersActive = !!query;
  const hasAnySkills = !!installedCards.length;
  const clearInstalledFilters = () => setInstalledSearch("");
  const openCreateSkillModal = onCreateSkill;
  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-start justify-end gap-3">
''' + header + '''
      </header>
      <StarterSkills search={installedSearch} />
      {hasAnySkills ? (
''' + search + empty + '''
    </section>
  );
}
'''

files = {
    'StarterSkills.tsx': (root / 'StarterSkills.tsx').read_text(),
    'PageTitleWithInfo.tsx': (root / 'PageTitleWithInfo.tsx').read_text(),
    'SkillCollection.tsx': view,
    'styles.css': style[1].strip() + '\n' + (target / 'local.css').read_text(),
}
for name, value in files.items():
    if re.search(r'fetch\(|/api/|https?://|<style>|@import|url\s*\(', value):
        raise SystemExit('Review external dependencies in ' + name)
    path = target / name
    content = ('\n'.join(line.rstrip() for line in value.splitlines()).strip() + '\n').encode()
    if '--check' in sys.argv:
        if path.read_bytes() != content:
            raise SystemExit('Cloud Skills snapshot differs: ' + name)
    else:
        path.write_bytes(content)
