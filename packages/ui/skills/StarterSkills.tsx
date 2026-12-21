// Shared by the Cloud and self-hosted Skills page and chat picker.
// Selecting a command never grants a permission or sends a message.
export const starterSkills = [
  { token: "goal", meta: "always available", description: "Describe the outcome you want and how to tell when it’s complete." },
  { token: "create-skill", meta: "always available", description: "Describe a repeatable workflow and when your agent should use it." },
  { token: "create-artifact", meta: "always available", description: "Specify the deliverable, its format and the intended audience." },
  { token: "create-task", meta: "always available", description: "Describe the work, who should own it and when it’s due." },
  { token: "create-agent", meta: "hire", description: "Describe the role, responsibilities and reporting line for a new agent." },
] as const;

export function StarterSkills({search = ""}: {search?: string}) {
  const matches = starterSkills.filter(skill =>
    [skill.meta, skill.token, skill.description].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  if (!matches.length) return null;
  return (
    <section aria-label="Built-in chat skills" className="space-y-3">
      <div>
        <h2 className="font-semibold text-[color:var(--atelier-text)]">Built-in chat skills</h2>
        <p className="text-sm text-[color:var(--atelier-text-muted)]">In chat, choose + → Skills to insert a command. Add details before sending.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {matches.map(skill => (
          <details key={skill.token} className="self-start rounded-xl bg-[color:var(--atelier-surface-muted)] p-3">
            <summary className="cursor-pointer text-sm font-semibold text-[color:var(--atelier-text)]">
              <span>{skill.token}</span>
              <span className="ml-2 text-xs font-medium text-[color:var(--atelier-text-muted)]">{skill.meta}</span>
            </summary>
            <p className="mt-2 text-sm text-[color:var(--atelier-text-muted)]">{skill.description}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
