export type Sort = "newest" | "oldest" | "prompt";
export type LocalImage = {
  id: string;
  status: string;
  prompt: string;
  assetUrl: string | null;
};

// Workspace returns newest first. Never synthesize times, model labels or origin.
export function sortImages(jobs: LocalImage[], query: string, sort: Sort) {
  const value = query.trim().toLowerCase();
  const results = jobs.filter(job=>job.prompt.toLowerCase().includes(value));
  if (sort==="oldest") results.reverse();
  if (sort==="prompt") results.sort((left,right)=>left.prompt.localeCompare(right.prompt, undefined, { sensitivity: "base" }));
  return results;
}
