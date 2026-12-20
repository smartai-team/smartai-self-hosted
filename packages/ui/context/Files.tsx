import { useEffect, useRef, useState } from "react";
import { RuntimeEmptyState } from "../components/RuntimeEmptyState";
import { UiButton } from "../components/ui";
import { MC_CTA_PRIMARY_BADGE, MC_CTA_PRIMARY_ICON_BTN } from "../lib/mcCtaClasses";

// UserFilesPanel presentation. Local operations store versioned text files only.
type FilesView = "list" | "grid";
const FILES_VIEW_STORAGE_KEY = "mc.context.user-files.view";
function readFilesView(key:string): FilesView {
  try {
    return window.localStorage.getItem(key) === "grid" ? "grid" : "list";
  } catch {
    return "list";
  }
}

function FolderPlusGraphic() {
  return (
    <div className="relative mx-auto flex h-[15.5rem] w-full max-w-[28rem] items-center justify-center">
      <div className="runtime-empty-float-a absolute left-6 top-8 hidden rounded-2xl border px-3 py-2 text-xs font-semibold sm:block [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text)]">
        Brief.pdf
      </div>
      <div className="runtime-empty-float-b absolute right-4 top-14 hidden rounded-2xl border px-3 py-2 text-xs font-semibold sm:block [border-color:var(--atelier-border)] [background:var(--atelier-surface)] [color:var(--atelier-text)]">
        Moodboard
      </div>
      <div className="runtime-empty-float-c relative flex h-28 w-28 items-center justify-center rounded-[1.6rem] border shadow-sm [border-color:color-mix(in_srgb,var(--atelier-primary)_32%,var(--atelier-border))] [background:var(--atelier-surface)]">
        <svg viewBox="0 0 48 48" className="h-14 w-14" aria-hidden="true">
          <path
            d="M8 14.5A3.5 3.5 0 0 1 11.5 11h8.2c.7 0 1.4.3 1.9.8l2.2 2.2c.5.5 1.2.8 1.9.8H36.5A3.5 3.5 0 0 1 40 18.3v15.2A3.5 3.5 0 0 1 36.5 37h-25A3.5 3.5 0 0 1 8 33.5V14.5Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            className="text-[color:var(--atelier-primary)]"
          />
          <circle cx="35" cy="15" r="8" fill="color-mix(in srgb, var(--atelier-primary) 92%, white)" />
          <path d="M35 11.5v7M31.5 15h7" fill="none" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}

function ViewIcon({ name }: { name: "grid" | "list" }) {
  const common = "h-4 w-4 shrink-0 fill-none stroke-current";
  if (name === "grid") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={common} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.2" />
        <rect x="14" y="3" width="7" height="7" rx="1.2" />
        <rect x="3" y="14" width="7" height="7" rx="1.2" />
        <rect x="14" y="14" width="7" height="7" rx="1.2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={common} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 6h13M8 12h13M8 18h13" />
      <path d="M3 6h.01M3 12h.01M3 18h.01" />
    </svg>
  );
}

type FileRow = { path: string; revision: number; size: number };
type Document = Omit<FileRow,"size"> & { text: string };
const confirmChange = (message:string) =>
  (window as Window & { satConfirm?: (message:string)=>Promise<boolean> }).satConfirm?.(message) ?? Promise.resolve(false);

async function request<T>(agent:string|undefined, suffix:string, body?: Document): Promise<T> {
  const url = new URL((agent===undefined ? "/api/project" : "/api/agent-files")+suffix, location.origin);
  if(agent!==undefined && !body)url.searchParams.set("agent",agent);
  const response = await fetch(url, body ? {
    method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(agent===undefined ? body : {...body,agent})
  } : {cache:"no-store"});
  const data = await response.json();
  if (!response.ok) {
    if(data?.error==="REVISION_CHANGED")throw Error("The file changed. Copy your edits before closing, then reopen the file to see the latest revision.");
    if(data?.error==="AGENT_NOT_FOUND")throw Error("Agent unavailable. Copy your edits before closing.");
    if(data?.error==="PROJECT_FULL")throw Error("The project has reached its file limit.");
    if(data?.error==="INVALID_FILE")throw Error("Use a valid project path. MEMORY.md is reserved.");
    throw Error("Could not complete this file operation.");
  }
  if(agent!==undefined){
    if(data?.agent!==agent)throw Error("Could not verify the agent for this file.");
    if(!body)return suffix ? data.file : data.files;
  }
  return data;
}

function Editor({agent,file,finish}:{agent?:string;file: Document;finish:(notice?:string)=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  const [draft,set]=useState(file);
  const [busy,lock]=useState(false);
  const [error,fail]=useState("");
  const dirty=draft.path!==file.path||draft.text!==file.text;
  useEffect(()=>{
    const el=ref.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  useEffect(()=>{
    if(!dirty&&!busy)return;
    const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=true};
    window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[dirty,busy]);
  async function close(){
    if(!busy && (!dirty || await confirmChange("Discard local file edits?")))finish();
  }
  async function save(remove=false){
    if(busy||(!remove&&!draft.path.trim()))return;
    lock(true);
    fail("");
    try{
      if(remove&&!await confirmChange("Delete "+file.path+"?"+(dirty?" Unsaved edits will also be lost.":"")))return;
      const result=await request<Omit<Document,"text">&{deleted?:boolean}>(agent,remove?"/delete":"/save",remove?{...file,text:""}:draft);
      if(result?.path!==draft.path||(remove&&agent!==undefined ? result.deleted!==true : !(result.revision>file.revision)))throw Error("The change could not be verified. Check the file before retrying.");
      finish(remove?"File deleted":"File saved");
    }catch(err){fail(err instanceof Error&&err.name==="Error"?err.message:"Could not verify the file change. Your edits are still here.")}
    finally{lock(false)}
  }
  return <dialog className="sat-dialog" ref={ref} aria-labelledby="file-heading" onCancel={e=>{e.preventDefault();void close()}}>
    <form className="space-y-4" onSubmit={e=>{e.preventDefault();void save()}}>
      <header className="flex items-center justify-between gap-2">
        <h2 id="file-heading" className="text-lg font-semibold">{file.revision?"Edit file":"New file"}</h2>
        <UiButton type="button" disabled={busy} onClick={close}>Close</UiButton>
      </header>
      <label>File name<input className="sat-field" required disabled={busy||!!file.revision} value={draft.path} placeholder="report.py" maxLength={180} onChange={e=>set({...draft,path:e.target.value})}/></label>
      <label>Content<textarea aria-label="Content" className="sat-field font-mono" rows={12} maxLength={64000} spellCheck={false} disabled={busy} value={draft.text} onChange={e=>set({...draft,text:e.target.value})}/></label>
      {error&&<p role="alert">{error}</p>}
      <footer className="flex flex-wrap justify-end gap-3">
        {!!file.revision&&<UiButton type="button" variant="danger" disabled={busy} onClick={()=>save(true)}>Delete file</UiButton>}
        <UiButton type="submit" variant="primary" disabled={busy||!draft.path.trim()}>Save file</UiButton>
      </footer>
    </form>
  </dialog>
}

export function Files({agent}:{agent?:string}){
  return <FileList key={agent??"shared"} agent={agent}/>;
}

function FileList({agent}:{agent?:string}){
  const viewKey=agent===undefined ? FILES_VIEW_STORAGE_KEY : "mc-agent-files-view-v1:"+agent;
  const [rows,setRows]=useState<FileRow[]>();
  const [query,search]=useState("");
  const [view,choose]=useState<FilesView>(()=>readFilesView(viewKey));
  const [active,edit]=useState<Document>();
  const [busy,lock]=useState(true);
  const [error,fail]=useState("");
  const [notice,report]=useState("");
  const [refresh,reload]=useState(0);
  useEffect(()=>{
    let current=true;
    lock(true);fail("");
    request<FileRow[]>(agent,"").then(data=>{if(current)setRows(data)})
      .catch(()=>{if(current)fail("Could not refresh your files.")})
      .finally(()=>{if(current)lock(false)});
    return ()=>{current=false};
  },[agent,refresh]);
  async function open(path=""){
    if(busy)return;
    report("");fail("");lock(true);
    try{
      const file=path?await request<Document|null>(agent,"/file?path="+encodeURIComponent(path)):{path:"",text:"",revision:0};
      if(!file||file.path!==path)fail("File unavailable. Refresh your files.");
      else edit(file);
    }catch{fail("Unable to open this file.")}
    finally{lock(false)}
  }
  const entries=(rows??[]).filter(file=>file.path.toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="min-w-0 space-y-4">
    {(agent!==undefined||!!rows?.length)&&<input type="search" aria-label="Search files" placeholder={agent===undefined?"Search files":"Search by file or folder name..."} value={query} onChange={e=>search(e.target.value)}
      className="w-full rounded-full bg-[color:var(--atelier-field-bg)] px-4 py-2 text-sm font-medium text-[color:var(--atelier-text)]"/>}
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="text-sm font-semibold">{agent===undefined?"Your files":"Workspace"}</div>
      <div className="flex flex-wrap items-center gap-2">
        <button className={MC_CTA_PRIMARY_ICON_BTN} aria-label="New file" disabled={busy} onClick={()=>open()}>+</button>
        {!!rows?.length&&<>
          <div className="flex rounded-full bg-[color:var(--atelier-field-bg)] p-1">
            {(["list","grid"] as const).map(layout=>
              <button key={layout} aria-pressed={layout===view} className={"inline-flex items-center gap-1.5 "+(layout===view?MC_CTA_PRIMARY_BADGE:"rounded-full px-2.5 py-1 text-xs font-semibold text-[color:var(--atelier-text-muted)]")}
                onClick={()=>{choose(layout);try{localStorage.setItem(viewKey,layout)}catch{ /* Keep the in-memory preference. */ }}}>
                <ViewIcon name={layout}/>{layout==="grid"?"Grid":"List"}
              </button>)}
          </div>
          <span className="text-xs text-[color:var(--atelier-text-muted)]">{entries.length} {entries.length===1?"item":"items"}</span>
        </>}
      </div>
    </div>
    {notice&&<p role="status">{notice}</p>}
    {error&&<p role="alert">{error} <UiButton onClick={()=>reload(n=>n+1)}>Refresh</UiButton></p>}
    {busy&&<p role="status">Loading files…</p>}
    {!busy&&!error&&rows?.length===0&&<div className="flex min-h-[42vh] items-center justify-center py-2">
      <RuntimeEmptyState title="No files yet" description={agent===undefined?"Create a text file here or save one from your project in Chat.":"Create a text file for this agent’s workspace."} ctaLabel="Create file" graphic={<FolderPlusGraphic/>} onAction={()=>open()}/>
    </div>}
    {!busy&&!!rows?.length&&!entries.length&&<p>No files match that search.</p>}
    <ul className={view==="grid"?"grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4":"divide-y divide-[color:var(--atelier-border)]"}>
      {entries.map(row=><li key={row.path} className="min-w-0">
        <button disabled={busy} onClick={()=>open(row.path)} className={"w-full text-left "+(view==="list"?"flex items-center gap-3 py-3":"space-y-2")}>
          <span className={"flex items-center justify-center rounded-2xl bg-[color:var(--atelier-primary-soft)] text-[color:var(--atelier-primary-strong)] "+(view==="list"?"h-10 w-10 shrink-0":"aspect-[4/3]")}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden width={view==="grid"?45:21}><path d="M5 3H14L19 8V21H5ZM13 3V9H19M8 13H16M8 17H14"/></svg>
          </span>
          <span className="block min-w-0"><span className="block truncate text-sm font-semibold">{row.path}</span>
            <span className="block truncate text-sm text-[color:var(--atelier-text-muted)]">{row.size} characters</span>
          </span>
        </button>
      </li>)}
    </ul>
    {active&&<Editor agent={agent} file={active} finish={message=>{edit(undefined);if(message){report(message);search("");reload(n=>n+1);}}}/>}
  </section>
}
