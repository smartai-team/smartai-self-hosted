import { useEffect, useRef, useState } from "react";
import type { Actions, RecordItem } from "../collections";
import { taskDateFromDueAt, taskDueAtFromDate } from "../lib/taskDueDate";
import { DISPLAY_COLUMNS } from "../lib/taskBoardDisplayColumns";
import type { TaskFormStep } from "../components/TaskFormProgressiveSteps";
import type { TaskFormSnapshot } from "./TaskCreateModal";

export type TaskModalProps = Actions & { item: RecordItem; onClose: () => void };

export const columns = DISPLAY_COLUMNS.map((column) => ({
  ...column,
  value: column.displayKey === "to_do" ? "open"
    : column.displayKey === "in_progress" ? "doing" : column.displayKey,
}));

// Records predating multi-select may contain only the primary link.
export const taskAssignees = (item: RecordItem) =>
  item.assigneeIds ?? (item.assignee ? [item.assignee] : []);
export const taskFactories = (item: RecordItem) =>
  item.factoryIds ?? (item.factoryId ? [item.factoryId] : []);

export function taskDirectory(entries: (RecordItem & { memberIds?: string[] })[]) {
  const agents = new Map([["main", "Main"]]);
  for (const entry of entries) {
    if (entry.kind === "delegation") agents.set(entry.id, entry.name);
  }
  return {
    agents: Array.from(agents.keys()),
    agentNames: agents,
    workspacePeople: [{ email: "owner", displayName: "Owner" }],
    teams: entries.filter((e) => e.kind === "team" && e.memberIds?.length)
      .map((e) => ({ id: e.id, name: e.name, members: e.memberIds ?? [] })),
    projects: entries.filter((e) => e.kind === "project")
      .sort((a, b) => a.name.localeCompare(b.name)),
    factoryAssignments: { options: entries.filter((e) => e.kind === "factory") },
  };
}

export function readTask(item: RecordItem): TaskFormSnapshot {
  return {
    title: item.name,
    description: item.body ?? "",
    assigneeIds: taskAssignees(item),
    factoryIds: taskFactories(item),
    dueAt: taskDateFromDueAt(item.dueAt),
    priority: (item.priority ?? "p2") as TaskFormSnapshot["priority"],
    status: columns.find((c) => c.value === item.status)?.defaultStatus ?? "inbox",
    requiresApproval: item.needsApproval ?? false,
    storyPoints: String(item.storyPoints ?? ""),
    projectId: item.projectId ?? "",
  };
}

export function writeTask(item: RecordItem, form: TaskFormSnapshot): RecordItem {
  return {
    ...item,
    name: form.title.trim(),
    body: form.description,
    assigneeIds: form.assigneeIds,
    assignee: form.assigneeIds[0] ?? null,
    factoryIds: form.factoryIds,
    factoryId: form.factoryIds[0] ?? null,
    dueAt: form.dueAt === taskDateFromDueAt(item.dueAt)
      ? item.dueAt ?? null : taskDueAtFromDate(form.dueAt),
    priority: form.priority,
    status: columns.find((c) => c.statuses.includes(form.status))?.value ?? "open",
    needsApproval: form.requiresApproval,
    storyPoints: form.storyPoints ? Number(form.storyPoints) : null,
    projectId: form.projectId || null,
  };
}

// Mount a new form per task. A failed save retains the draft and its original revision.
export function useLocalTask({ item, save, busy, onClose, error }: TaskModalProps) {
  const [initial] = useState(() => readTask(item));
  const [snapshot, update] = useState(initial);
  const [animated, setAnimated] = useState(false);
  const [pendingCloseConfirm, setPendingCloseConfirm] = useState(false);
  const [formStep, setFormStep] = useState<TaskFormStep>(1);
  const [maxFormStep, setMaxFormStep] = useState<TaskFormStep>(item.revision ? 3 : 1);
  const [activeDropdownKey, setActiveDropdownKey] = useState<string | null>(null);
  const saving = useRef(false);
  const [attempted, setAttempted] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setAnimated(true));
    const previous = document.activeElement;
    const background = Array.from(document.querySelectorAll<HTMLElement>("main, #navigation"))
      .filter((element) => !element.inert);
    background.forEach((element) => { element.inert = true; });
    return () => {
      cancelAnimationFrame(frame);
      background.forEach((element) => { element.inert = false; });
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);

  async function createTask() {
    if (busy || saving.current || !snapshot.title.trim()) return;
    saving.current = true;
    setAttempted(true);
    try {
      if (await save(writeTask(item, snapshot))) onClose();
    } finally {
      saving.current = false;
    }
  }

  function field<K extends keyof TaskFormSnapshot>(key: K) {
    return (value: TaskFormSnapshot[K]) => update((old) => ({ ...old, [key]: value }));
  }

  return {
    initial, snapshot, animated, createTask, creating: busy, saving,
    editing: Boolean(item.revision), saveError: attempted && error,
    pendingCloseConfirm, setPendingCloseConfirm, formStep, setFormStep,
    maxFormStep, setMaxFormStep, activeDropdownKey, setActiveDropdownKey,
    setTitle: field("title"), setDescription: field("description"),
    setStatus: field("status"), setPriority: field("priority"), setDueAt: field("dueAt"),
    setStoryPoints: field("storyPoints"), setProjectId: field("projectId"),
    setRequiresApproval: field("requiresApproval"), setAssigneeIds: field("assigneeIds"),
    setFactoryIds: field("factoryIds"),
  };
}
