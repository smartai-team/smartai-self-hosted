import { useEffect, useRef, useState } from "react";
import { AgentAvatar } from "../agents/AgentAvatar";
import { StoryPointsCheatSheet } from "../components/TaskFormProgressiveSteps";
import { MC_CTA_PRIMARY_PILL } from "../lib/mcCtaClasses";
import { readTask, writeTask, type TaskModalProps } from "./localTask";
import { TaskDetailProperties, TaskDetailIcon } from "./TaskDetailProperties";

// Only local fields are editable here. Commit title, description and links together
// against the revision that opened the dialog, including after a failed write.
export function TaskDetail({ item, entries, busy, save, error, remove, onClose }: TaskModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [initial] = useState(() => readTask(item));
  const [task, setTask] = useState(initial);
  const [attempted, setAttempted] = useState(false);
  const dirty = JSON.stringify(initial) !== JSON.stringify(task);
  const valid = !!task.title.trim() && task.title.trim().length <= 64 && task.description.length <= 6000;
  const waiting = useRef(false);
  const byId = (id: string) => entries.find(e => e.id === id);
  const update = (patch: Partial<typeof task>) => setTask(previous => ({...previous,...patch}));
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  async function close() {
    if (busy || waiting.current) return;
    const confirm = (window as Window & {satConfirm?: (message:string)=>Promise<boolean>}).satConfirm;
    if (dirty && !await confirm?.("Discard unsaved task changes?")) return;
    onClose();
  }
  async function persist(deleting=false) {
    if (busy || waiting.current || (deleting ? dirty : !dirty || !valid)) return;
    waiting.current = true;
    setAttempted(true);
    try {
      if (await (deleting ? remove(item) : save(writeTask(item,task)))) onClose();
    } finally { waiting.current = false; }
  }
  return <dialog ref={dialog} className="sat-dialog mc-task-detail-modal" aria-label="Task details"
    onCancel={e => {e.preventDefault(); void close();}}
    onClick={e => {if(e.target === dialog.current) void close();}}>
    <form id="editor" onSubmit={e=>{e.preventDefault();void persist();}}>
      <header className="task-detail-header">
        <div className="task-detail-breadcrumb" title={item.id}>
          Tasks / {byId(task.projectId)?.name || "Task details"}
        </div>
        <div className="task-detail-title-group">
          <div className="flex min-w-0 items-start gap-2 text-lg font-semibold leading-snug">
            <textarea id="sat-task-modal-title" rows={1} maxLength={64} aria-label="Task title" disabled={busy}
              value={task.title} onChange={e=>update({title:e.target.value})}
              onKeyDown={e=>{if(e.key==="Enter" && !e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.blur()}}}/>
            <button type="button" aria-label="Edit task title" disabled={busy}
              onClick={()=>dialog.current?.querySelector<HTMLTextAreaElement>("#sat-task-modal-title")?.select()}>
              <TaskDetailIcon kind="edit" className="w-4 h-4"/>
            </button>
          </div>
        </div>
        <div className="task-detail-participants">
          {task.assigneeIds.slice(0,4).map(id => id === "owner" ?
            <span key={id} aria-label="Owner" className="grid place-items-center h-7 w-7 rounded-full text-xs bg-slate-100 text-slate-900">O</span> :
            <AgentAvatar key={id} agentId={(byId(id) as {agent?:string})?.agent || id} size="sm" />)}
          {task.assigneeIds.length > 4 && <span>+{task.assigneeIds.length-4}</span>}
        </div>
        <div className="task-detail-actions">
          <button type="button" aria-label="Close" disabled={busy} onClick={()=>void close()}>
            <TaskDetailIcon kind="remove" />
          </button>
        </div>
      </header>
      <div data-task-scroll-body="">
        <div className="task-detail-layout">
          <aside className="task-detail-sidebar" aria-label="Task details">
            <TaskDetailProperties task={task} entries={entries} update={update} disabled={busy}/>
            <div className="task-detail-more-info-slot"><StoryPointsCheatSheet /></div>
          </aside>
          <article className="task-detail-main" aria-label="Task content">
            <section className="task-detail-description">
              <div className="task-detail-heading-row">
                <h3 className="task-detail-section-heading"><TaskDetailIcon kind="description"/>Description</h3>
                <button type="button" className="task-detail-description-edit" aria-label="Edit description" disabled={busy}
                  onClick={()=>dialog.current?.querySelector<HTMLTextAreaElement>("#body")?.focus()}><TaskDetailIcon kind="edit"/></button>
              </div>
              <textarea id="body" className="task-detail-description-copy" aria-label="Description" maxLength={6000}
                value={task.description} disabled={busy} placeholder="Add a description…" onChange={e=>update({description:e.target.value})}/>
            </section>
          </article>
        </div>
      </div>
      {attempted && error && <p className="px-5 pb-3" role="alert">{error}</p>}
      <footer>
        <button type="button" disabled={dirty || busy} className="text-sm text-rose-600" onClick={()=>void persist(true)}>Delete</button>
        <button type="submit" className={MC_CTA_PRIMARY_PILL} disabled={busy || !dirty || !valid}>Save</button>
      </footer>
    </form>
  </dialog>;
}
