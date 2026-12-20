import { useEffect, useState } from "react";
import { PageTitleWithInfo } from "./PageTitleWithInfo";
import { SkillCollection, InstalledSkillCard } from "./SkillCollection";

type Skill = {id:string; name:string; skill:string; edit:()=>void; controls:HTMLElement};
export function Skills() {
  const [skills, setSkills] = useState<Skill[] | null>(null);
  useEffect(() => {
    const receive = (event: Event) => setSkills((event as CustomEvent<Skill[]>).detail);
    window.addEventListener("sat:skills", receive);
    window.dispatchEvent(new Event("sat:request-skills"));
    return () => window.removeEventListener("sat:skills", receive);
  }, []);
  return <section className="atelier-theme space-y-4">
    <PageTitleWithInfo title="Skills" info="Search and manage the skills linked to your workspace. Each skill uses a SKILL.md in your workspace/skills directory."/>
    {skills ? <SkillCollection installedCards={skills}
      onCreateSkill={() => window.dispatchEvent(new Event("sat:new-skill"))}
      renderInstalledCard={row => <article key={row.id} className="min-w-0">
        <InstalledSkillCard displayName={row.name} scopeLabel={"/" + row.skill} onCardClick={row.edit}/>
        <div className="skill-controls" ref={container => {
          // Retain the original editor's draft, confirmation and retry state across searches.
          if (container && container.firstChild !== row.controls) container.replaceChildren(row.controls);
        }}/>
      </article>}/> : <p role="status">Loading skills…</p>}
  </section>;
}
