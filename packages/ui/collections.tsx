import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArtifactHeader,
  EmptyArtifacts,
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
  projectId?: string | null;
  factoryId?: string | null;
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
type Output = { id: string; feature: "build" | "imagine"; name: string };
const outputKind = (o: Output) => (o.feature === "build" ? "Website" : "Image");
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

function useRecords() {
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
    return () => c.abort();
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

function Artifacts({
  entries,
  save,
  remove,
  error,
  busy,
  outputs,
}: Actions & { outputs: Output[] }) {
  const [draft, edit] = useState<RecordItem>(),
    [preview, open] = useState<RecordItem>();
  const [query, search] = useState(""),
    [archived, include] = useState(false),
    [filter, select] = useState("All");
  const all = entries.filter((e) => e.kind === "artifact"),
    items = all.filter((e) => archived || !e.archived);
  const recent = outputs.slice(0, 50);
  const media = recent.filter(
    (o) =>
      (filter === "All" || filter === outputKind(o)) &&
      o.name.toLowerCase().includes(query.toLowerCase()),
  );
  const results = items.filter(
    (e) =>
      (filter === "All" ||
        filter === "Document" ||
        (filter === "Favorites" && e.favorite)) &&
      (e.name + " " + e.body).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="space-y-6">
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
      {!all.length && !recent.length ? (
        <EmptyArtifacts
          startArtifactsDemo={() => location.assign("/chat?demo=artifact")}
        />
      ) : (
        <>
          <div className="flex flex-wrap gap-4 items-center">
            <input
              type="search"
              className="sat-field grow"
              aria-label="Search artifacts"
              placeholder="Search by title or text…"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <label>
              <input
                type="checkbox"
                checked={archived}
                onChange={(e) => include(e.target.checked)}
              />{" "}
              Show archived
            </label>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-xs font-semibold uppercase">Type</span>
            {[
              "All",
              "Favorites",
              "Document",
              ...new Set(recent.map(outputKind)),
            ].map((key) => (
              <button
                key={key}
                aria-pressed={key === filter}
                className="sat-chip"
                onClick={() => select(key)}
              >
                {key} (
                {key === "Favorites"
                  ? items.filter((e) => e.favorite).length
                  : key === "All"
                    ? items.length + recent.length
                    : key === "Document"
                      ? items.length
                      : recent.filter((o) => outputKind(o) === key).length}
                )
              </button>
            ))}
          </div>
          <div className="sat-cards">
            {media.map((o) => (
              <a
                key={o.id}
                className="sat-card"
                href={"/" + o.feature + "?run=" + encodeURIComponent(o.id)}
              >
                <small>Private · {outputKind(o)}</small>
                {o.feature === "imagine" && (
                  <img
                    loading="lazy"
                    alt=""
                    className="rounded-lg w-full aspect-video object-cover"
                    src={"/api/runs/" + encodeURIComponent(o.id) + "/image"}
                  />
                )}
                <h2 className="text-xl font-bold">{o.name || outputKind(o)}</h2>
                <span className="text-sm font-semibold">
                  {o.feature === "build" ? "Open in Build" : "Open in Imagine"}{" "}
                  ↗
                </span>
              </a>
            ))}
            {results.map((e) => (
              <article key={e.id} className="sat-card">
                <div className="flex items-center justify-between">
                  <small>
                    {e.archived ? "Archived · " : ""}
                    {e.published ? "Public" : "Private"} · Document
                  </small>
                  <button
                    className="text-xl"
                    disabled={busy}
                    aria-label={"Favorite " + e.name}
                    aria-pressed={!!e.favorite}
                    onClick={() => save({ ...e, favorite: !e.favorite })}
                  >
                    {e.favorite ? "★" : "☆"}
                  </button>
                </div>
                <button
                  className="block w-full text-left space-y-3"
                  onClick={() => open(e)}
                >
                  <h2 className="text-xl font-bold">{e.name}</h2>
                  <p className="line-clamp-4 text-sm whitespace-pre-wrap">
                    {e.body}
                  </p>
                </button>
                <div className="sat-actions">
                  <button onClick={() => edit(e)}>Edit</button>
                  {e.published && (
                    <a href={"/published/" + e.id}>Public artifact</a>
                  )}
                  <button
                    disabled={busy}
                    onClick={() => save({ ...e, archived: !e.archived })}
                  >
                    {e.archived ? "Restore" : "Archive"}
                  </button>
                  <button disabled={busy} onClick={() => remove(e)}>
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
          {outputs.length > 50 && (
            <p>
              Showing the 50 most recent websites and images. See{" "}
              <a href="/build" className="underline">
                Build
              </a>{" "}
              or{" "}
              <a className="underline" href="/imagine">
                Imagine
              </a>{" "}
              for more.
            </p>
          )}
          {!results.length && !media.length && (
            <p>
              {filter === "Favorites"
                ? "No favorite artifacts yet"
                : "No matches for your filters"}
            </p>
          )}
        </>
      )}
      {preview && (
        <Dialog title={preview.name} onClose={() => open(undefined)}>
          <p className="whitespace-pre-wrap">{preview.body}</p>
          <button
            className={primary}
            onClick={() => {
              edit(preview);
              open(undefined);
            }}
          >
            Edit
          </button>
        </Dialog>
      )}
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
  const active = factories.find((row) => row.id === params.get("floor"));
  const tickets = data.entries.filter(
    (t) =>
      t.kind === "task" &&
      t.factoryId &&
      (!active || t.factoryId === active.id),
  );
  const done = tickets.filter((t) => t.status === "done");
  const metrics = [
    ["Tickets done", done.length],
    ["To do", tickets.filter((t) => t.status === "open").length],
    [
      "In review",
      tickets.filter((t) => ["review", "needs_approval"].includes(t.status!))
        .length,
    ],
    ["Blocked", tickets.filter((t) => t.status === "blocked").length],
  ];
  return (
    <div className="sf-shell sf-runtime">
      {active ? (
        <header className="mb-6 space-y-3">
          <a className="sat-chip" href="/factories">
            ← Back to factories
          </a>
          <h1 className="text-4xl font-bold">{active.name}</h1>
          <p>{active.objective}</p>
        </header>
      ) : (
        <FactoryHeading
          onCreate={() => window.dispatchEvent(new Event("sat:new-factory"))}
        />
      )}
      <div className="sf-metrics sf-runtime-metrics">
        {metrics.map(([label, count], i) => (
          <div key={label} className="sf-metric">
            <span>{label}</span>
            <strong>
              {count}
              {!i && <small> / {tickets.length}</small>}
            </strong>
          </div>
        ))}
      </div>
      {active ? (
        <section className="sf-card sf-panel">
          <div className="sf-section-heading">
            <h2>Factory tickets</h2>
            <a
              className="sf-primary"
              href={"/tasks?new=1&factory=" + active.id}
            >
              ＋ Add a task
            </a>
          </div>
          {tickets.map((t) => (
            <a key={t.id} className="sat-row" href={"/tasks?task=" + t.id}>
              {t.name} · {t.status!.replaceAll("_", " ")}
            </a>
          ))}
          {!tickets.length && <p>No tickets assigned yet.</p>}
          <p>Runs use the brief below. Ticket status is tracked manually.</p>
        </section>
      ) : (
        <>
          {!factories.length && (
            <p>Create a factory, then assign it workspace tickets.</p>
          )}
          <div className="sf-factories">
            {factories.map((f) => {
              const assigned = tickets.filter((t) => t.factoryId === f.id);
              const schedule = data.schedules.find((s) => s.operation === f.id);
              return (
                <a
                  key={f.id}
                  className="sf-card sf-factory"
                  href={"/factories?floor=" + f.id}
                >
                  <div className="sf-factory-top">
                    <span className="sf-state">
                      {schedule
                        ? "Every " + schedule.minutes + " min"
                        : "Manual"}
                    </span>
                  </div>
                  <h3>{f.name}</h3>
                  <p>
                    {f.objective || f.steps?.map((s) => s.name).join(" → ")}
                  </p>
                  <div className="sf-factory-bottom">
                    <span>
                      {assigned.filter((t) => t.status === "done").length} of{" "}
                      {assigned.length} tickets done
                    </span>
                    <strong>Open floor ↗</strong>
                  </div>
                </a>
              );
            })}
          </div>
          <a href="/factory" className="inline-block mt-6 text-sm underline">
            Run the built-in Factory
          </a>
        </>
      )}
    </div>
  );
}
