import { useState } from "react";
import {
  Dialog,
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
import {
  TaskFormStepIndicator,
  TaskFormStepPanel,
  type TaskFormStep,
} from "./components/TaskFormProgressiveSteps";
import { TaskDatePicker } from "./components/TaskDatePicker";
import {
  taskCalendarDateKey,
  taskDateFromDueAt,
  taskDueAtFromDate,
  shiftTaskCalendarMonth,
} from "./lib/taskDueDate";
import { PillDropdownSelect } from "./components/ui";
import { MC_CTA_PRIMARY_PILL as primary } from "./lib/mcCtaClasses";
import {
  DISPLAY_COLUMNS,
  taskColumnAccentClassName,
} from "./lib/taskBoardDisplayColumns";

const tab = location.pathname.split("/")[2] || "board";
const columns = DISPLAY_COLUMNS.map((c) => ({
  ...c,
  value:
    c.displayKey === "to_do"
      ? "open"
      : c.displayKey === "in_progress"
        ? "doing"
        : c.displayKey,
}));
const priorities = ["P0 — Critical", "P1 — High", "P2 — Normal", "P3 — Low"];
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
function TaskEditor({
  item,
  entries,
  onClose,
  save,
  busy,
  error,
}: { item: RecordItem; onClose: () => void } & Actions) {
  const [draft, set] = useState(item);
  const [step, go] = useState<TaskFormStep>(1),
    [max, unlock] = useState<TaskFormStep>(item.revision ? 3 : 1);
  function update(fields: Partial<RecordItem>) {
    set({ ...draft, ...fields });
  }
  function relation(
    key: "assignee" | "projectId" | "factoryId",
    kind: string,
    title: string,
    placeholder: string,
  ) {
    return (
      <label>
        {title}
        <select
          className="sat-field"
          value={draft[key] || ""}
          onChange={(e) => update({ [key]: e.target.value || null })}
        >
          <option value="">{placeholder}</option>
          {key === "assignee" && <option value="owner">Owner</option>}
          {entries
            .filter((row) => row.kind === kind)
            .map((row) => (
              <option value={row.id} key={row.id}>
                {row.name}
              </option>
            ))}
        </select>
      </label>
    );
  }
  const editing = !!draft.revision;
  const isTask = draft.kind === "task";
  const canSave = !!draft.name.trim() && !busy;
  const title = (editing ? "Edit " : "Create ") + draft.kind;
  const description = (
    <label>
      Description
      <textarea
        id="body"
        className="sat-field"
        placeholder="Links, acceptance criteria, context…"
        rows={4}
        value={draft.body}
        maxLength={6000}
        onChange={(e) => update({ body: e.target.value })}
      />
    </label>
  );
  const name = (
    <label>
      {isTask ? "What is this task?" : "Project name"}
      <input
        id="name"
        autoFocus
        className="sat-field"
        placeholder="Write a clear, short title…"
        maxLength={64}
        required
        value={draft.name}
        onChange={(e) => update({ name: e.target.value })}
      />
    </label>
  );
  return (
    <Dialog title={title} onClose={onClose} busy={busy}>
      <form
        inert={busy}
        id="editor"
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (canSave && (await save(draft))) onClose();
        }}
      >
        {!isTask ? (
          <>
            {name}
            {description}
          </>
        ) : (
          <>
            <TaskFormStepIndicator
              currentStep={step}
              maxUnlockedStep={max}
              onStepClick={go}
            />
            <TaskFormStepPanel
              step={1}
              currentStep={step}
              title="What needs to get done?"
              helper="Start with the task, who owns it, and which project it belongs to."
            >
              {name}
              {relation(
                "assignee",
                "delegation",
                "Who should work on it?",
                "Unassigned",
              )}
              {relation(
                "projectId",
                "project",
                "Which project is it for?",
                "No project",
              )}
              {entries.some((e) => e.kind === "factory") &&
                relation("factoryId", "factory", "Factory", "No factory")}
            </TaskFormStepPanel>
            <TaskFormStepPanel step={2} currentStep={step} title="">
              <div className="grid sm:grid-cols-2 gap-3">
                <label>
                  Status
                  <select
                    className="sat-field"
                    value={draft.status}
                    onChange={(e) => update({ status: e.target.value })}
                  >
                    {columns.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Priority
                  <select
                    className="sat-field"
                    value={draft.priority || "p2"}
                    onChange={(e) => update({ priority: e.target.value })}
                  >
                    {priorities.map((p, i) => (
                      <option key={i} value={"p" + i}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Story points
                <select
                  className="sat-field"
                  value={draft.storyPoints ?? ""}
                  onChange={(e) =>
                    update({ storyPoints: Number(e.target.value) || null })
                  }
                >
                  <option value="">Unestimated</option>
                  {[1, 2, 3, 5, 8, 13, 21].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              {description}
            </TaskFormStepPanel>
            <TaskFormStepPanel step={3} currentStep={step} title="">
              <div>
                Due date
                <TaskDatePicker
                  value={taskDateFromDueAt(draft.dueAt)}
                  onChange={(v) => update({ dueAt: taskDueAtFromDate(v) })}
                />
              </div>
              <label>
                <input
                  type="checkbox"
                  checked={!!draft.needsApproval}
                  onChange={(e) => update({ needsApproval: e.target.checked })}
                />{" "}
                Needs your OK before done
              </label>
            </TaskFormStepPanel>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <footer className="flex flex-wrap justify-end gap-3 items-center">
          <button
            className="sat-chip"
            disabled={busy}
            type="button"
            onClick={onClose}
          >
            Cancel
          </button>
          {step > 1 && (
            <button
              type="button"
              className="sat-chip"
              onClick={() => go((step - 1) as TaskFormStep)}
            >
              Back
            </button>
          )}
          <button
            disabled={!canSave}
            type="submit"
            className={step === 3 || !isTask ? primary : "sat-chip"}
          >
            {editing
              ? "Save"
              : !isTask
                ? "Create project"
                : step === 3
                  ? "Create task"
                  : "Create now"}
          </button>
          {isTask && step < 3 && (
            <button
              type="button"
              className={primary}
              disabled={!canSave}
              onClick={() => {
                const next = (step + 1) as TaskFormStep;
                go(next);
                if (max < next) unlock(next);
              }}
            >
              Continue
            </button>
          )}
        </footer>
      </form>
    </Dialog>
  );
}

function Calendar({
  project,
  items,
  edit,
}: {
  project: string;
  items: RecordItem[];
  edit: (item: RecordItem) => void;
}) {
  const [month, show] = useState(new Date()),
    [mode, switchMode] = useState("month");
  function shift(dir: number) {
    if (mode === "month") show(shiftTaskCalendarMonth(month, dir));
    else {
      const next = new Date(month);
      next.setDate(next.getDate() + dir * (mode === "week" ? 7 : 1));
      show(next);
    }
  }
  const first = new Date(month.getFullYear(), month.getMonth(), 1),
    today = taskCalendarDateKey(new Date());
  if (mode !== "month") first.setDate(month.getDate());
  const offset = mode === "day" ? 0 : first.getDay();
  const days =
    mode === "day"
      ? 1
      : mode === "week"
        ? 7
        : Math.ceil(
            (offset +
              new Date(
                month.getFullYear(),
                month.getMonth() + 1,
                0,
              ).getDate()) /
              7,
          ) * 7;
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">
          {month.toLocaleString(undefined, { month: "long", year: "numeric" })}
        </h2>
        <div className="flex gap-2 flex-wrap">
          {["day", "week", "month"].map((key) => (
            <button
              key={key}
              className="sat-chip capitalize"
              aria-pressed={mode === key}
              onClick={() => switchMode(key)}
            >
              {key}
            </button>
          ))}
          <button
            className="sat-chip"
            aria-label={"Previous " + mode}
            onClick={() => shift(-1)}
          >
            ‹
          </button>
          <button className="sat-chip" onClick={() => show(new Date())}>
            Today
          </button>
          <button
            className="sat-chip"
            aria-label={"Next " + mode}
            onClick={() => shift(1)}
          >
            ›
          </button>
        </div>
      </div>
      <div className="sat-month" data-mode={mode}>
        {(mode === "day"
          ? [first.toLocaleString(undefined, { weekday: "long" })]
          : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
        ).map((d) => (
          <strong key={d}>{d}</strong>
        ))}
        {Array.from({ length: days }, (_, i) => {
          const date = new Date(
            first.getFullYear(),
            first.getMonth(),
            first.getDate() - offset + i,
          );
          const day = taskCalendarDateKey(date);
          return (
            <section key={day} data-today={day === today}>
              <button
                className={
                  date.getMonth() === month.getMonth()
                    ? "font-semibold"
                    : "opacity-50"
                }
                aria-label={"Add task on " + day}
                onClick={() =>
                  edit(newTask("open", taskDueAtFromDate(day), project || null))
                }
              >
                {date.getDate()}
              </button>
              {items
                .filter((t) => taskDateFromDueAt(t.dueAt) === day)
                .map((t) => (
                  <button
                    key={t.id}
                    className="sat-event"
                    onClick={() => edit(t)}
                  >
                    {t.name}
                  </button>
                ))}
            </section>
          );
        })}
      </div>
      <details>
        <summary>Unscheduled ({items.filter((t) => !t.dueAt).length})</summary>
        {items
          .filter((t) => !t.dueAt)
          .map((t) => (
            <button className="sat-row" key={t.id} onClick={() => edit(t)}>
              {t.name}
            </button>
          ))}
      </details>
    </section>
  );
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
      (!agent || t.assignee === agent) &&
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
  const owner = (t: RecordItem) =>
    t.assignee === "owner" ? "Owner" : find(t.assignee)?.name;
  function card(t: RecordItem) {
    return (
      <article
        key={t.id}
        className="sat-card"
        draggable={!busy}
        onDragStart={(e) =>
          e.dataTransfer.setData("application/x-sat-task", t.id)
        }
      >
        <button
          type="button"
          className="text-left space-y-2 w-full"
          onClick={() => edit(t)}
        >
          <h3 className="font-semibold">{t.name}</h3>
          {t.body && (
            <p className="line-clamp-3 text-sm whitespace-pre-wrap">{t.body}</p>
          )}
          <small>
            {[
              owner(t),
              find(t.projectId)?.name,
              find(t.factoryId)?.name,
              t.priority?.toUpperCase(),
              t.storyPoints && t.storyPoints + " pts",
              t.dueAt && new Date(t.dueAt).toLocaleDateString(),
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        </button>
        <div className="sat-actions">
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
          <header className="sat-tools">
            <h2 className="text-2xl font-bold">Projects</h2>
            <button className={primary} onClick={() => edit(fresh("project"))}>
              ＋ New project
            </button>
          </header>
          {!projects.length && <p>Create a project to group related tasks.</p>}
          <div className="sat-cards">
            {projects.map((p) => {
              const assigned = tasks.filter((t) => t.projectId === p.id);
              return (
                <article key={p.id} className="sat-card">
                  <h3 className="text-xl font-bold">{p.name}</h3>
                  <p>{p.body}</p>
                  <a href={"/tasks/list?project=" + p.id}>
                    {assigned.filter((t) => t.status === "done").length} of{" "}
                    {assigned.length} tasks done ↗
                  </a>
                  <div className="sat-actions">
                    <button onClick={() => edit(newTask("open", null, p.id))}>
                      Add task
                    </button>
                    <button onClick={() => edit(p)}>Edit</button>
                    <button disabled={busy} onClick={() => remove(p)}>
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <header className="sat-tools">
            <p className="text-sm font-medium text-slate-500">
              Managing {items.length} task{items.length === 1 ? "" : "s"} across{" "}
              {new Set(items.map((t) => t.assignee).filter(Boolean)).size}{" "}
              assignees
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
              <Calendar project={project} items={items} edit={edit} />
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
            <section className="sat-list">
              {items.length ? (
                items.map(card)
              ) : (
                <p>
                  {tasks.length
                    ? "No matching tasks"
                    : "Create your first task"}
                </p>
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
            <div id="board" className="flex gap-4 overflow-x-auto pb-3">
              {columns.map((c) => {
                const visible = items.filter((t) => t.status === c.value);
                return (
                  <section
                    key={c.value}
                    aria-label={c.label}
                    className="w-80 max-w-[88%] lg:max-w-[31%] shrink-0 space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const item = tasks.find(
                        (t) =>
                          t.id ===
                          e.dataTransfer.getData("application/x-sat-task"),
                      );
                      if (item && !busy && item.status !== c.value)
                        void save({ ...item, status: c.value });
                    }}
                  >
                    <h2 className="flex gap-2 items-center font-semibold">
                      <span
                        className={
                          "h-2 w-2 rounded-full " +
                          taskColumnAccentClassName(c.displayKey)
                        }
                      />
                      {c.label} <small>{visible.length}</small>
                    </h2>
                    {visible.map(card)}
                    <button
                      className="sat-chip"
                      aria-label={"Add task to " + c.label}
                      onClick={() =>
                        edit(newTask(c.value, null, project || null))
                      }
                    >
                      ＋ Add task
                    </button>
                  </section>
                );
              })}
            </div>
          )}
        </>
      )}
      {draft && (
        <TaskEditor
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
