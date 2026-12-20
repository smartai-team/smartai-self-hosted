import { useState, useEffect, useRef } from "react";
import {
  fresh,
  params,
  type RecordItem,
  type Actions,
} from "./collections";
import {
  TaskTabs,
  EmptyBoard,
  EmptyCalendar,
} from "./components/CollectionViews";
import { ProjectCard, ProjectEditor } from "./tasks/ProjectsPanel";
import { CalendarTab } from "./tasks/CalendarTab";
import { TaskList } from "./tasks/TaskList";
import { BoardTools } from "./tasks/BoardTools";
import { TaskDetail } from "./tasks/TaskDetail";
import { TaskCreateModal } from "./tasks/TaskCreateModal";
import { columns, taskAssignees, taskFactories, taskDirectory } from "./tasks/localTask";
import {
  taskCalendarDateKey,
  taskDueAtFromDate,
} from "./lib/taskDueDate";
import { PillDropdownSelect } from "./components/ui";
import { MC_CTA_PRIMARY_PILL as primary } from "./lib/mcCtaClasses";
import { BoardCard, BoardColumn, EmptyTaskList, EmptyProjects } from "./tasks/TaskBoard";

const tab = location.pathname.split("/")[2] || "board";
function newTask(
  status = "open",
  dueAt: string | null = null,
  projectId: string | null = null,
): RecordItem {
  return {
    ...fresh("task"),
    status,
    dueAt,
    projectId,
    priority: "p2",
    needsApproval: false,
  };
}
export function TaskViews(actions: Actions) {
  const { entries, save, remove, error, busy } = actions;
  const projects = entries.filter((t) => t.kind === "project");
  const initialProject =
    projects.find((p) => p.id === params.get("project"))?.id || null;
  const tasks = entries.filter((t) => t.kind === "task");
  const find = (id?: string | null) => entries.find((t) => t.id === id);
  const [details, setDetails] = useState(!!params.get("task"));
  const [draft, edit] = useState<RecordItem | undefined>(() => {
    const existing = tasks.find((t) => t.id === params.get("task"));
    if (existing) return existing;
    if (params.get("new") === "1" || params.get("create") === "1") {
      const key = params.get("taskStatus") || "";
      const status = columns.find(
        (c) => c.value === key || c.statuses.some((v) => v === key),
      )?.value;
      const factory = entries.find(
        (f) => f.kind === "factory" && f.id === params.get("factory"),
      );
      return {
        ...newTask(status, null, initialProject),
        factoryId: factory?.id ?? null,
      };
    }
  });
  const [filter, filtering] = useState(false),
    [project, choose] = useState(initialProject || ""),
    [agent, assign] = useState("");
  const [query, search] = useState(""),
    [sort, order] = useState("Recent"),
    [reverse, flip] = useState(false);
  const [team,selectTeam]=useState("");
  const [showOld,setShowOld]=useState(false);
  const {teams}=taskDirectory(entries);
  const members=teams.find(t=>t.id===team)?.members;
  const filters=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    if (!filter || !filters.current) return;
    const modal=filters.current;
    modal.showModal();
    return ()=>modal.close();
  },[filter]);
  const today=new Date().setHours(0,0,0,0);
  const scope = tasks.filter(
    (t) =>
      (tab!=="board" || showOld || t.status!=="done" || !t.completedAt || !(Date.parse(t.completedAt)<today)) &&
      (!members || taskAssignees(t).some(id=>members.includes(id))) &&
      (!project || t.projectId === project) &&
      (t.name + " " + t.body).toLowerCase().includes(query.toLowerCase()),
  );
  const items = scope.filter(t=>!agent || taskAssignees(t).includes(agent));
  if (sort !== "Recent")
    items.sort((a, b) =>
      sort === "Title"
        ? a.name.localeCompare(b.name)
        : sort === "Priority"
          ? (a.priority || "p2").localeCompare(b.priority || "p2")
          : (a.dueAt || "z").localeCompare(b.dueAt || "z"),
    );
  if (reverse) items.reverse();
  const assignedCount = new Set(items.flatMap(taskAssignees)).size;
  const Editor = draft?.kind === "project" ? ProjectEditor : details && draft?.revision ? TaskDetail : TaskCreateModal;
  function showDetails(t: RecordItem) {
    setDetails(true);
    edit(t);
    const url = new URL(location.href);
    url.searchParams.set("task", t.id);
    history.replaceState(null, "", url);
  }
  const { agentNames } = taskDirectory(entries);
  const resolveName = (id: string) => id === "owner" ? "Owner" : agentNames.get(id) ?? id;
  const owners = (t: RecordItem) => taskAssignees(t).map(resolveName);
  const factories = (t: RecordItem) => taskFactories(t).map((id) => find(id)?.name ?? id);
  function move(id: string, status: string) {
    const item = tasks.find((t) => t.id === id);
    if (item && !busy && item.status !== status) void save({ ...item, status });
  }
  function renderActions(t: RecordItem) {
    return (
        <div className={tab === "list" ? "sat-actions pt-2 xl:pt-0 xl:shrink-0 xl:!mt-0" : "sat-actions pt-2"}>
          <PillDropdownSelect
            placement="auto"
            keyboardNavigation
            aria-label={"Move " + t.name}
            value={t.status!}
            size="sm"
            disabled={busy}
            options={columns}
            onChange={(status) => void save({ ...t, status })}
          />
          <button onClick={() => edit(t)}>Edit</button>
          <button disabled={busy} onClick={() => remove(t)}>
            Delete
          </button>
        </div>
    );
  }
  function card(t: RecordItem) {
    return (
      <article
        key={t.id}
        className="cursor-grab rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:border-slate-300 active:cursor-grabbing"
        draggable={!busy}
        onDragStart={(e) => e.dataTransfer.setData("application/x-sat-task", t.id)}
      >
        <BoardCard
          task={t}
          assignees={owners(t)}
          factories={factories(t)}
          projectName={find(t.projectId)?.name}
          openTaskDetail={() => showDetails(t)}
        />
        {renderActions(t)}
      </article>
    );
  }
  return (
    <div className="tasks-page space-y-8">
      <h1 className="sr-only">Tasks</h1>
      <TaskTabs subTab={tab} />
      {!draft && error && <p role="alert">{error}</p>}
      {tab === "projects" ? (
        <>
          {!projects.length ? (
            <EmptyProjects focusCreateProject={() => edit(fresh("project"))} />
          ) : (
          <header className="mb-1 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-[color:var(--atelier-text)]">Projects</h2>
            <button className={primary} onClick={() => edit(fresh("project"))}>
              + Create Project
            </button>
          </header>
          )}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {projects.map((p) => {
              const assigned = tasks.filter((t) => t.projectId === p.id);
              return (
                <ProjectCard
                  key={p.id}
                  p={p}
                  assigned={assigned}
                  busy={busy}
                  edit={() => edit(p)}
                  add={() => edit(newTask("open", null, p.id))}
                  remove={() => void remove(p)}
                />
              );
            })}
          </div>
        </>
      ) : (
        <>
          {(tab === "list" && tasks.length > 0 || tab === "board") && (
          <header className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm font-medium text-slate-500">
              Managing {items.length} task{items.length === 1 ? "" : "s"} across{" "}
              {assignedCount} assignee{assignedCount === 1 ? "" : "s"}
            </p>
            {(tasks.length > 0 || tab !== "board") && (
              <div className="flex flex-wrap items-center justify-end gap-3">
                <BoardTools items={scope} entries={entries} agent={agent} assign={assign}
                  activeFilterCount={[agent,project,query,team,showOld].filter(Boolean).length}
                  openFilterModal={()=>filtering(true)} sortKey={sort} order={order} reverse={reverse} flip={flip} />
                <button
                  className={primary}
                  onClick={() => edit(newTask("open", null, project || null))}
                >
                  ＋ Create task
                </button>
              </div>
            )}
          </header>
          )}
          {filter && (
            <dialog ref={filters} aria-label="Board filters" className="sat-dialog" onCancel={()=>filtering(false)}>
              <header className="flex items-center justify-between">
                <h3 className="text-base font-bold tracking-tight">Board filters</h3>
                <button type="button" className="sat-chip" onClick={()=>filtering(false)}>Close</button>
              </header>
              <div className="grid grid-cols-1 gap-4 py-4">
              <label>Team
                <select className="sat-field" value={team} onChange={e=>selectTeam(e.target.value)}>
                  <option value="">All teams</option>
                  {teams.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </label>
              <input
                className="sat-field"
                type="search"
                aria-label="Search tasks"
                placeholder="Search tasks"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <select
                className="sat-field"
                aria-label="Filter project"
                value={project}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">All projects</option>
                {projects.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                className="sat-field"
                aria-label="Filter assignee"
                value={agent}
                onChange={(e) => assign(e.target.value)}
              >
                <option value="">All assignees</option>
                <option value="owner">Owner</option>
                <option value="main">Main</option>
                {entries
                  .filter((e) => e.kind === "delegation")
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
              </select>
              {tab==="board" && <label className="flex items-center">
                <input type="checkbox" checked={!showOld} onChange={e=>setShowOld(!e.target.checked)}/> Hide done before today
              </label>}
              </div>
              <footer className="flex flex-wrap justify-end gap-2">
              <button
                className="sat-chip"
                onClick={() => {
                  selectTeam("");
                  setShowOld(false);
                  assign("");
                  search("");
                  choose("");
                }}
              >
                Reset
              </button>
              <button className={primary} onClick={()=>filtering(false)}>Apply filters</button>
              </footer>
            </dialog>
          )}
          {tab === "calendar" ? (
            tasks.length ? (
              <CalendarTab entries={entries}
                items={items}
                edit={showDetails}
                create={(date) => edit(newTask("open", taskDueAtFromDate(date), project || null))}
              />
            ) : (
              <EmptyCalendar
                onCreate={() =>
                  edit(
                    newTask(
                      "open",
                      taskDueAtFromDate(taskCalendarDateKey(new Date())),
                      project || null,
                    ),
                  )
                }
              />
            )
          ) : tab === "list" ? (
            <section className="min-w-0">
              {items.length ? (
                <TaskList
                  items={items}
                  projects={projects}
                  resolveName={resolveName}
                  edit={showDetails}
                  create={(status) => edit(newTask(status, null, project || null))}
                  renderActions={renderActions}
                  move={move}
                />
              ) : (
                tasks.length ? <p>No matching tasks</p> : <EmptyTaskList />
              )}
            </section>
          ) : !tasks.length ? (
            <div className="flex min-h-[42vh] items-center justify-center py-2">
              <EmptyBoard
                openCreateModal={() =>
                  edit(newTask("open", null, project || null))
                }
              />
            </div>
          ) : (
            <div id="board" className="task-board flex max-w-none gap-4 overflow-x-auto pb-3">
              {columns.map((c) => {
                const visible = items.filter((t) => t.status === c.value);
                return (
                  <section
                    key={c.value}
                    aria-label={c.label}
                    className="relative flex w-80 shrink-0 flex-col overflow-hidden rounded-xl border bg-slate-50/80 border-slate-200"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      move(e.dataTransfer.getData("application/x-sat-task"), c.value);
                    }}
                  >
                    <BoardColumn
                      c={c}
                      count={visible.length}
                      add={() => edit(newTask(c.value, null, project || null))}
                    >
                      {visible.map(card)}
                    </BoardColumn>
                  </section>
                );
              })}
            </div>
          )}
        </>
      )}
      {draft && (
        <Editor
          key={draft.id}
          {...actions}
          item={draft}
          onClose={() => {
            setDetails(false);
            edit(undefined);
            const url = new URL(location.href);
            for (const key of ["task","create","new","taskStatus","factory"]) url.searchParams.delete(key);
            history.replaceState(null, "", url);
          }}
        />
      )}
    </div>
  );
}
