import { FactoryCards, FloorHeader, Metrics, TicketList } from "./factories/FactoryViews";
import { taskFactories } from "./tasks/localTask";
import { ArtifactLibrary } from "./artifacts/ArtifactLibrary";
import type { Output } from "./artifacts/adapter";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArtifactHeader,
  FactoryHeading,
} from "./components/CollectionViews";
import { MC_CTA_PRIMARY_PILL as primary } from "./lib/mcCtaClasses";
import { TaskViews } from "./taskViews";

export type RecordItem = {
  id: string;
  revision: number;
  kind: string;
  name: string;
  body?: string;
  status?: string;
  completedAt?: string;
  assignee?: string | null;
  color?: string;
  projectId?: string | null;
  factoryId?: string | null;
  factoryIds?: string[];
  assigneeIds?: string[];
  priority?: string;
  storyPoints?: number | null;
  dueAt?: string | null;
  needsApproval?: boolean;
  favorite?: boolean;
  archived?: boolean;
  published?: boolean;
  objective?: string;
  steps?: Array<{ agent: string; name: string }>;
};
export type Data = {
  outputs?: Output[];
  entries: RecordItem[];
  schedules: { operation: string; minutes: number }[];
};
export type Actions = {
  entries: RecordItem[];
  busy: boolean;
  error: string;
  save: (item: RecordItem) => Promise<boolean>;
  remove: (item: RecordItem) => Promise<boolean>;
};
export const fresh = (kind: string): RecordItem => ({
  id: crypto.randomUUID(),
  revision: 0,
  kind,
  name: "",
  body: "",
});
export const params = new URLSearchParams(location.search);

export function Dialog({
  title,
  onClose,
  children,
  busy = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="sat-dialog"
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <header className="flex justify-between items-center pb-4">
        <strong>{title}</strong>
        <button
          type="button"
          disabled={busy}
          className="px-2 text-2xl"
          aria-label="Close"
          onClick={onClose}
        >
          ×
        </button>
      </header>
      {children}
    </dialog>
  );
}

export function useRecords() {
  const [data, set] = useState<Data>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const lock = useRef(false);
  async function load(signal?: AbortSignal) {
    const response = await fetch(
      location.pathname === "/artifacts"
        ? "/api/operations?library=1"
        : "/api/operations",
      { signal },
    );
    if (!response.ok) throw Error();
    const result = await response.json();
    if (!signal?.aborted) set(result);
  }
  useEffect(() => {
    const c = new AbortController();
    load(c.signal).catch(() => {
      if (!c.signal.aborted)
        fail("Couldn't load your work. Reload to try again.");
    });
    const refresh = () => { load(c.signal).catch(()=>{if(!c.signal.aborted)fail("Refresh failed. Reload to see the latest saved work.")}) };
    window.addEventListener("sat:task-saved",refresh);
    return () => { c.abort(); window.removeEventListener("sat:task-saved",refresh); };
  }, []);
  async function mutate(item: RecordItem, deleting = false) {
    if (lock.current) return false;
    lock.current = true;
    wait(true);
    fail("");
    try {
      const { id, revision, completedAt, ...value } = item;
      const res = await fetch(
        "/api/operations/" + (deleting ? "delete" : "save"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id,
            revision,
            value: deleting ? undefined : value,
          }),
        },
      );
      if (!res.ok) {
        const code = (await res.json()).error;
        fail(
          code === "UNLINK_TASKS_FIRST"
            ? "Move the linked tasks first."
            : res.status === 409
              ? "This item changed. Reopen the latest version before retrying."
              : "Could not save. Check the fields and try again.",
        );
        if (res.status === 409) await load();
        return false;
      }
      const saved = await res.json();
      set(
        (current) =>
          current && {
            ...current,
            entries: deleting
              ? current.entries.filter((e) => e.id !== id)
              : revision === 0
                ? [saved, ...current.entries]
                : current.entries.map((e) => (e.id === id ? saved : e)),
          },
      );
      return true;
    } catch {
      fail("Could not confirm the change. Reload before retrying.");
      return false;
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  async function remove(item: RecordItem) {
    const confirm = (
      window as Window & { satConfirm?: (message: string) => Promise<boolean> }
    ).satConfirm;
    if (!confirm || !(await confirm("Delete " + item.name + "?"))) return false;
    return mutate(item, true);
  }
  return {
    data,
    error,
    busy,
    remove,
    save: (item: RecordItem) => mutate(item),
  };
}
export function Collection() {
  const { data, error, ...actions } = useRecords();
  if (!data) return <p role="status">{error || "Loading…"}</p>;
  const props = { entries: data.entries, error, ...actions };
  return location.pathname === "/artifacts" ? (
    <Artifacts {...props} outputs={data.outputs ?? []} />
  ) : (
    <TaskViews {...props} />
  );
}

function Artifacts(props: Actions & { outputs: Output[] }) {
  const { save, error, busy } = props;
  const [draft, edit] = useState<RecordItem>();
  return (
    <div className="artifacts-page space-y-8">
      <div className="flex flex-wrap justify-between gap-3 items-center">
        <ArtifactHeader />
        <button
          className={primary}
          onClick={() => edit({ ...fresh("artifact"), published: false })}
        >
          ＋ New artifact
        </button>
      </div>
      {error && !draft && <p role="alert">{error}</p>}
      <ArtifactLibrary {...props} edit={edit} />
      {draft && (
        <Dialog
          title={draft.revision ? "Edit artifact" : "New artifact"}
          busy={busy}
          onClose={() => edit(undefined)}
        >
          <form
            inert={busy}
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await save(draft)) edit(undefined);
            }}
          >
            <label>
              Name
              <input
                className="sat-field"
                required
                maxLength={64}
                value={draft.name}
                onChange={(e) => edit({ ...draft, name: e.target.value })}
              />
            </label>
            <label>
              Text
              <textarea
                className="sat-field"
                rows={8}
                maxLength={24000}
                value={draft.body}
                onChange={(e) => edit({ ...draft, body: e.target.value })}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={draft.published}
                onChange={(e) =>
                  edit({ ...draft, published: e.target.checked })
                }
              />{" "}
              Publish this text at a public link
            </label>
            {error && <p role="alert">{error}</p>}
            <button className={primary} disabled={busy}>
              {draft.published ? "Save and publish" : "Save"}
            </button>
          </form>
        </Dialog>
      )}
    </div>
  );
}

export function FactoryOverview() {
  const [data, set] = useState<Data>();
  useEffect(() => {
    const receive = (e: Event) => set((e as CustomEvent<Data>).detail);
    window.addEventListener("sat:factories", receive);
    window.dispatchEvent(new Event("sat:request-factories"));
    return () => window.removeEventListener("sat:factories", receive);
  }, []);
  if (!data) return null;
  const factories = data.entries.filter((e) => e.kind === "factory");
  const floor = params.get("floor");
  const active = factories.find((row) => row.id === floor);
  if (floor && !active) {
    return <p>Factory unavailable. <a href="/factories">Back to factories</a></p>;
  }

  // Each linked ticket counts once in the overview and once on each assigned floor.
  const tickets = data.entries.filter((item) => item.kind === "task" && taskFactories(item).length > 0);
  const assigned = (id: string) => tickets.filter((item) => taskFactories(item).includes(id));
  const visible = active ? assigned(active.id) : tickets;

  return (
    <div className="sf-shell sf-runtime">
      {active ? (
        <FloorHeader factory={active} entries={data.entries} />
      ) : (
        <FactoryHeading
          onCreate={() => window.dispatchEvent(new Event("sat:new-factory"))}
        />
      )}
      <Metrics tickets={visible} />
      {active ? (
        <TicketList factory={active} linked={visible} entries={data.entries} />
      ) : (
        <>
          <FactoryCards factories={factories.map((item) => {
            const schedule = data.schedules.find((s) => s.operation === item.id);
            return {
              item,
              tickets: assigned(item.id),
              schedule: schedule ? "Every " + schedule.minutes + " min" : "Manual",
            };
          })} />
          <a href="/factory" className="inline-block mt-6 text-sm underline">
            Run the built-in Factory
          </a>
        </>
      )}
    </div>
  );
}
