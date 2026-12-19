import { useState } from "react";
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
  const items = tasks.filter(
    (t) =>
      (!agent || taskAssignees(t).includes(agent)) &&
      (!project || t.projectId === project) &&
      (t.name + " " + t.body).toLowerCase().includes(query.toLowerCase()),
  );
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
  const Editor = draft?.kind === "project" ? ProjectEditor : TaskCreateModal;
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
          openTaskDetail={() => edit(t)}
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
          {(tasks.length > 0 || tab === "board") && (
          <header className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm font-medium text-slate-500">
              Managing {items.length} task{items.length === 1 ? "" : "s"} across{" "}
              {assignedCount} assignee{assignedCount === 1 ? "" : "s"}
            </p>
            {(tasks.length > 0 || tab !== "board") && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  className="sat-chip"
                  aria-pressed={filter || !!(project || query || agent)}
                  onClick={() => filtering(!filter)}
                >
                  Filter
                </button>
                {tab !== "calendar" && (
                  <>
                    <PillDropdownSelect
                      placement="auto"
                      keyboardNavigation
                      aria-label="Sort tasks by"
                      value={sort}
                      onChange={order}
                      options={["Recent", "Priority", "Title", "Due date"].map(
                        (v) => ({ value: v, label: "Sort by " + v }),
                      )}
                    />
                    <button
                      className="sat-chip"
                      aria-label="Reverse sort"
                      onClick={() => flip(!reverse)}
                    >
                      {reverse ? "↑" : "↓"}
                    </button>
                  </>
                )}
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
            <div className="sat-tools">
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
              <button
                className="sat-chip"
                onClick={() => {
                  assign("");
                  search("");
                  choose("");
                }}
              >
                Clear
              </button>
            </div>
          )}
          {tab === "calendar" ? (
            tasks.length ? (
              <CalendarTab
                items={items}
                edit={edit}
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
                  edit={edit}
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
            edit(undefined);
            history.replaceState(null, "", location.pathname);
          }}
        />
      )}
    </div>
  );
}
