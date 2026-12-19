import { createRoot } from "react-dom/client";
import { GenerationThumb, ImagineGenerationsBrowser } from "./CloudGallery";
import { ImagineInspirationGrid } from "./ImagineInspirationGrid";
import { IMAGINE_INSPIRATION } from "./imagineInspiration";
import type { LocalImage } from "./imageIndex";

type ImageRun = Pick<LocalImage, "id"|"prompt"|"status"> & {feature:string};
type ImagePage = {
  runs: ImageRun[];
  history: boolean;
  select: (id:string)=>void;
  suggest: (prompt:string)=>Promise<void>;
};
export function mountGallery(){
  const container = document.getElementById("runs")!;
  const history = document.getElementById("image-history")!;
  const inspiration = document.getElementById("image-inspiration")!;
  const recent = createRoot(container);
  const all = createRoot(history);
  const ideas = createRoot(inspiration);
  const narrow = matchMedia("(max-width: 639px)");
  let last: ImagePage | undefined;
  function refresh(page:ImagePage){
    last = page;
    const jobs:LocalImage[] = page.runs.filter(r=>r.feature==="imagine").map(r=>({
      id:r.id, prompt:r.prompt, status:r.status==="complete"?"completed":r.status,
      assetUrl:r.status==="complete"?"/api/runs/"+encodeURIComponent(r.id)+"/image":null
    }));
    const limit=narrow.matches ? 2 : 4;
    container.hidden=page.history;
    history.hidden=!page.history;
    inspiration.hidden=page.history;
    document.getElementById("recent-title")!.hidden=page.history||!jobs.length;
    recent.render(page.history ? null : jobs.slice(0,limit).map(job=>
      <button key={job.id} className="group min-w-0" type="button" aria-label={job.prompt} onClick={()=>page.select(job.id)}>
        <GenerationThumb job={job} className="aspect-square transition-transform group-hover:-translate-y-px"/>
        <span className="mt-1.5 line-clamp-2 text-sm">{job.prompt}</span>
      </button>));
    all.render(page.history ? <ImagineGenerationsBrowser jobs={jobs} onSelect={job=>page.select(job.id)}/> : null);
    ideas.render(page.history ? null : <>
      {jobs.length>limit&&<div className="mt-6 flex justify-center">
        <button type="button" className="inline-flex h-10 items-center justify-center rounded-full bg-[color:var(--atelier-field-bg)] px-5 text-sm font-semibold text-[color:var(--atelier-text)] hover:bg-[color:var(--atelier-hover-soft)]"
          onClick={()=>{const tab=document.getElementById("history-tab")!;tab.click();tab.focus()}}>See all</button>
      </div>}
      <ImagineInspirationGrid templates={IMAGINE_INSPIRATION} title="Image inspiration" onPick={template=>void page.suggest(template.prompt)}/>
    </>);
  }
  narrow.addEventListener("change",()=>{if(last)refresh(last)});
  return refresh
}
