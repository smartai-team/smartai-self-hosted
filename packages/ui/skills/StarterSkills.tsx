// Shared with the self-hosted composer. Drafts are visible, editable user text.
// Never install workspace files, grant tools or send a message on selection.
export const starterSkills = [
  { token: "create-task", title: "Create a task", description: "Turn a note into a board task",
    draft: "Create a task on the board from the following note. Keep the title short, include a clear completion criterion, and only assign a person or due date if specified. If you cannot save it, show me a draft instead.\n\n" },
  { token: "plan-work", title: "Plan work", description: "Break a goal into steps",
    draft: "Propose a step-by-step plan for the following goal. List dependencies, risks, and a clear first step. Leave the board unchanged.\n\n" },
  { token: "summarize-notes", title: "Summarize notes", description: "Extract decisions and action items",
    draft: "Summarize the following notes. Separate decisions, open questions, and next steps. Include owners and dates only when the notes name them.\n\n" },
  { token: "review-draft", title: "Review a draft", description: "Check clarity and missing details",
    draft: "Review the following draft for clarity, missing details, and unsupported claims. Suggest concrete edits and give me a revised version that keeps the original voice.\n\n" },
  { token: "prepare-handoff", title: "Prepare a handoff", description: "Capture progress and blockers",
    draft: "Prepare a short handoff from the following context. Separate completed work, blockers, and the next action. Flag anything that still needs verification.\n\n" },
] as const;

export function StarterSkills({search = ""}: {search?: string}) {
  const matches = starterSkills.filter(skill =>
    [skill.title, skill.token, skill.description].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  if (!matches.length) return null;
  return (
    <section aria-label="Built-in chat skills" className="space-y-3">
      <div>
        <h2 className="font-semibold text-[color:var(--atelier-text)]">Built-in chat skills</h2>
        <p className="text-sm text-[color:var(--atelier-text-muted)]">In chat, choose + → Skills to start a draft. Review it before sending.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {matches.map(skill => (
          <details key={skill.token} className="self-start rounded-xl bg-[color:var(--atelier-surface-muted)] p-3">
            <summary className="cursor-pointer text-sm font-semibold text-[color:var(--atelier-text)]">{skill.title}</summary>
            <p className="mt-2 text-sm text-[color:var(--atelier-text-muted)]">{skill.draft}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
