// Generated from Cloud presentation components by import.py. Edit the adapter separately.
import { useEffect, useRef, useState } from "react";
import { EmptyArtifacts } from "../components/CollectionViews";
import { FAVORITES_FILTER, useArtifactLibrary, type Artifact, type LibraryProps } from "./adapter";
import { MC_CTA_ACCENT_PILL, MC_CTA_PRIMARY_PILL } from "../lib/mcCtaClasses";

const ICON_BTN =
  "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface)] text-[color:var(--atelier-text-muted)] leading-none shadow-sm transition-all duration-150 hover:-translate-y-px hover:border-[color:var(--atelier-border-strong)] hover:text-[color:var(--atelier-text)] hover:shadow active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60";

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="block h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" className="block h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 5v12" />
      <path d="M7 13l5 5 5-5" />
    </svg>
  );
}

function EditAgentIcon() {
  return (
    <svg viewBox="0 0 24 24" className="block h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

function ArtifactDocumentViewerModal({ artifact, onClose, onEdit }: {
  artifact: Artifact;
  onClose: () => void;
  onEdit?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const { title, previewSrc, downloadHref, record } = artifact;
  const wide = artifact.kind === "Website";
  const content = record?.body || "";

  return (
    <dialog ref={ref} className="sat-dialog artifact-viewer"
      aria-labelledby="artifact-document-title"
      onCancel={onClose}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={
          "flex max-h-[min(92vh,56rem)] w-full flex-col overflow-hidden rounded-2xl border border-[color:var(--atelier-border-strong)] bg-[color:var(--atelier-surface)] shadow-[0_24px_80px_rgba(2,6,23,0.45)] " +
          (wide ? "max-w-[min(88rem,calc(100vw-1.5rem))]" : "max-w-5xl")
        }
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-center gap-3 border-b border-[color:var(--atelier-border)] px-4 py-3 sm:px-5">
          <button type="button" onClick={onClose} className={ICON_BTN} aria-label="Close" title="Close">
            <CloseIcon />
          </button>
          <div className="min-w-0 flex-1">
            <div id="artifact-document-title" className="truncate text-base font-semibold text-[color:var(--atelier-text)]">
              {title}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm font-medium text-[color:var(--atelier-text-muted)]">
              <span>{artifact.kind}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {onEdit ? (
              <button
                type="button"
                className={ICON_BTN}
                onClick={onEdit}
                aria-label="Edit" title="Edit"
              >
                <EditAgentIcon />
              </button>
            ) : null}
            {artifact.workspaceHref && (
              <a href={artifact.workspaceHref} className={ICON_BTN} aria-label={artifact.workspaceLabel} title={artifact.workspaceLabel}>
                <EditAgentIcon />
              </a>
            )}
            {downloadHref ? (
              <a download href={downloadHref} className={ICON_BTN} aria-label="Download" title="Download">
                <DownloadIcon />
              </a>
            ) : null}
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-hidden bg-[color:var(--atelier-surface-muted)]">
          {wide ? (
            <iframe
              title={title}
              src={previewSrc}
              sandbox="" referrerPolicy="no-referrer"
              className="h-[min(78vh,48rem)] w-full bg-white"
            />
          ) : artifact.kind === "Image" ? (
            <div className="flex min-h-[40vh] w-full items-center justify-center overflow-auto p-6">
              <img
                src={previewSrc}
                alt={title}
                className="h-auto max-h-[min(78vh,48rem)] w-auto max-w-full rounded-xl"
              />
            </div>
          ) : (
            <div className="h-[min(78vh,48rem)] overflow-auto px-6 py-8 sm:px-10 sm:py-10">
                <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-sm leading-7 text-[color:var(--atelier-text)]">
                  {content}
                </pre>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}

function PreviewMedia({ artifact }: { artifact: Artifact }) {
  const { title, previewSrc, record } = artifact;
  const content = record?.body?.slice(0, 1600) || "";
  const pad = "px-5 py-4";
  const showIframe = artifact.kind === "Website";
  if (showIframe && previewSrc) {
    return (
      <iframe
        title={`Preview: ${title}`}
        src={previewSrc}
        className="pointer-events-none h-[200%] w-[200%] origin-top-left scale-50 select-none"
        loading="lazy"
        sandbox="" tabIndex={-1} aria-hidden
        referrerPolicy="no-referrer"
      />
    );
  }
  if (artifact.kind === "Image") return (
    <img
      src={previewSrc} loading="lazy"
      alt={title}
      className="pointer-events-none h-full w-full object-cover"
    />
  );
  return (
    <div className={`pointer-events-none h-full overflow-hidden bg-[color:var(--atelier-surface)] ${pad}`}>
      <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[color:var(--atelier-text-muted)] [mask-image:linear-gradient(to_bottom,black_78%,transparent_100%)]">
        {content}
      </pre>
    </div>
  );
}

function ArtifactLivePreviewPanel({ artifact, activatePreview }: {
  artifact: Artifact;
  activatePreview: () => void;
}) {
  const title = artifact.title;
  const previewAction = "Open preview";
  const previewHeightClass = "h-[13.5rem]";
  return (
    <div className="overflow-hidden border-b border-[color:var(--atelier-border)]">
      <div className="flex items-center justify-between gap-2 border-b border-[color:color-mix(in_srgb,var(--atelier-border)_85%,transparent)] px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex gap-1.5" aria-hidden>
            <span className="h-2 w-2 rounded-full bg-rose-400/90" />
            <span className="h-2 w-2 rounded-full bg-amber-400/90" />
            <span className="h-2 w-2 rounded-full bg-emerald-400/90" />
          </span>
          <span className="truncate text-[10px] font-semibold uppercase tracking-[0.1em] text-[color:var(--atelier-text-soft)]">
            Preview
          </span>
        </div>
      </div>
      <div
        role={previewAction ? "button" : undefined}
        tabIndex={previewAction ? 0 : undefined}
        aria-label={previewAction ? `${previewAction}: ${title}` : undefined}
        className={
          `relative w-full overflow-hidden bg-[color:color-mix(in_srgb,var(--atelier-text)_4%,var(--atelier-surface))] outline-none ${previewHeightClass} ` +
          (previewAction ? "cursor-pointer focus-visible:ring-2 focus-visible:ring-[color:var(--atelier-primary)]" : "")
        }
        onClick={(e) => {
          e.stopPropagation();
          activatePreview();
        }}
        onKeyDown={(e) => {
          if (!previewAction) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            activatePreview();
          }
        }}
      >
        <PreviewMedia artifact={artifact} />
      </div>
    </div>
  );
}

function ArtifactOverflowMenu({ onArchive, onDelete, archived, busy }: {
  onArchive: () => void;
  onDelete: () => void;
  archived: boolean;
  busy: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc, true);
    return () => document.removeEventListener("mousedown", onDoc, true);
  }, [open]);

  const btnClass =
    "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface)] text-[color:var(--atelier-text-muted)] shadow-sm transition-colors hover:bg-[color:var(--atelier-surface-muted)] hover:text-[color:var(--atelier-text)]";

  return (
    <div ref={ref}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          ref.current?.querySelector("button")?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }} className="relative z-10 shrink-0">
      <button
        type="button"
        className={btnClass} disabled={busy}
        aria-label="Artifact actions"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={(e) => {
          e.stopPropagation();
          e.preventDefault();
          setOpen((v) => !v);
        }}
      >
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
          <circle cx="12" cy="6" r="1.5" />
          <circle cx="12" cy="12" r="1.5" />
          <circle cx="12" cy="18" r="1.5" />
        </svg>
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full mt-1 min-w-[11.5rem] rounded-xl border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface)] py-1 shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            role="menuitem"
            className="flex w-full items-center px-3 py-2.5 text-left text-sm font-semibold text-[color:var(--atelier-text)] transition-colors hover:bg-[color:var(--atelier-surface-muted)]"
            onClick={() => {
              setOpen(false);
              onArchive();
            }}
          >
            {archived ? "Restore" : "Archive"}
          </button>
          <button
            type="button"
            role="menuitem"
            className="flex w-full items-center px-3 py-2.5 text-left text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-500/10"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
          >
            Delete…
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function ArtifactLibrary(props: LibraryProps) {
  const { busy } = props;
  const {
    artifacts, filtered, query, setQuery, kindFilter, setKindFilter,
    kindFilterOptions, favoriteCount, includeArchived, setIncludeArchived,
    hasActiveFilters, hasAnyArtifacts, truncated, viewer, open, close,
    editDocument, toggleFavorite, toggleArchive, removeDocument,
  } = useArtifactLibrary(props);
  const fieldClass =
    "min-w-[16rem] flex-1 rounded-full border-0 px-4 py-2.5 text-sm font-medium outline-none transition-all " +
    "[background:var(--atelier-field-bg)] text-[color:var(--atelier-text)] placeholder:text-[color:var(--atelier-placeholder)] " +
    "focus:[box-shadow:var(--atelier-field-ring)]";

  const kindFilterClass = (active: boolean) =>
    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-sm transition-all duration-150 " +
    (active
      ? "[border-color:color-mix(in_srgb,var(--atelier-primary)_45%,var(--atelier-border))] [background:var(--atelier-segment-active-bg)] [color:var(--atelier-segment-active-text)] hover:-translate-y-[1px] hover:[border-color:var(--atelier-primary)] hover:shadow active:translate-y-px"
      : "[border-color:var(--atelier-pill-secondary-border)] [background:var(--atelier-pill-secondary-bg)] [color:var(--atelier-pill-secondary-text)] hover:[background:var(--atelier-pill-secondary-hover-bg)] hover:[color:var(--atelier-text)]");

  return (
      <section className="space-y-4">
        {viewer && (
          <ArtifactDocumentViewerModal
            artifact={viewer} onClose={close}
            onEdit={viewer.record ? () => editDocument(viewer.record!) : undefined}
          />
        )}
        {!hasAnyArtifacts && (
          <EmptyArtifacts startArtifactsDemo={() => location.assign("/chat?demo=artifact")} />
        )}
        {hasAnyArtifacts ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                type="search" aria-label="Search artifacts" placeholder="Search by title or text…"
                className={fieldClass}
              />
              <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface-muted)] px-4 py-2 text-sm font-semibold text-[color:var(--atelier-text-muted)] shadow-sm transition-colors hover:border-[color:var(--atelier-border-strong)] hover:text-[color:var(--atelier-text)]">
                <input
                  type="checkbox"
                  checked={includeArchived}
                  onChange={(event) => setIncludeArchived(event.target.checked)}
                  className="h-4 w-4 rounded border-[color:var(--atelier-field-border)] text-indigo-600 focus:ring-indigo-500/40"
                />
                Show archived
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[color:var(--atelier-text-soft)]">
                Type
              </span>
              <button type="button" aria-pressed={kindFilter === null} className={kindFilterClass(kindFilter === null)} onClick={() => setKindFilter(null)}>
                All
                <span className="opacity-75">({artifacts.length})</span>
              </button>
              <button
                type="button"
                aria-pressed={kindFilter === FAVORITES_FILTER} className={kindFilterClass(kindFilter === FAVORITES_FILTER)}
                onClick={() => setKindFilter(FAVORITES_FILTER)}
              >
                Favorites
                <span className="opacity-75">({favoriteCount})</span>
              </button>
              {kindFilterOptions.map((option) => (
                <button
                  key={option.kind}
                  type="button"
                  aria-pressed={kindFilter === option.kind} className={kindFilterClass(kindFilter === option.kind)}
                  onClick={() => setKindFilter(option.kind)}
                >
                  {option.label}
                  <span className="opacity-75">({option.count})</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {hasAnyArtifacts && filtered.length === 0 ? (
          <div className="relative overflow-hidden rounded-[1.25rem_0.9rem_1.15rem_1rem] border border-[color:var(--atelier-border)] bg-[color:color-mix(in_srgb,var(--atelier-primary)_5%,var(--atelier-surface-muted))] px-5 py-6 shadow-sm">
            <div
              className="pointer-events-none absolute -right-6 top-1/2 h-24 w-24 -translate-y-1/2 rounded-full opacity-60 bg-[color:color-mix(in_srgb,var(--atelier-primary)_28%,transparent)] blur-2xl"
            />
            <p className="relative text-sm font-semibold text-[color:var(--atelier-text)]">
              {kindFilter === FAVORITES_FILTER && !query.trim() ? "No favorite artifacts yet" : "No matches for your filters"}
            </p>
            <p className="relative mt-1 text-sm text-[color:var(--atelier-text-muted)]">
              {kindFilter === FAVORITES_FILTER && !query.trim()
                ? "Star a document to pin it here for quick access."
                : hasActiveFilters
                  ? "Try another type, keyword, or clear the search and filters."
                  : "Try another keyword or clear the search field."}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                className="relative mt-3 text-sm font-semibold text-[color:var(--atelier-primary)] transition hover:text-[color:var(--atelier-primary-strong)]"
                onClick={() => {
                  setQuery("");
                  setKindFilter(null);
                }}
              >
                Clear filters
              </button>
            ) : null}
          </div>
        ) : null}

        {filtered.length > 0 ? (
          <div className="artifacts-gallery">
            {filtered.map((artifact) => {
              const { record, publicUrl } = artifact;
              const isFavorite = !!record?.favorite;
              const isPublic = !!publicUrl;
              const openArtifactPreview = () => open(artifact);
              return (
                <article
                  key={artifact.id}
                  className="dashboard-widget-card group relative overflow-hidden rounded-[1.35rem_0.95rem_1.2rem_1rem] p-0 transition-all duration-150 hover:-translate-y-[1px]"
                >
                  <div className="relative overflow-hidden">
                    {record && (
                    <div className="absolute right-0 top-0 z-10 flex items-center gap-2 border-b border-l border-[color:color-mix(in_srgb,var(--atelier-border)_85%,transparent)] bg-[color:color-mix(in_srgb,var(--atelier-surface-muted)_92%,transparent)] px-2 py-1.5 sm:px-3">
                      <button
                        type="button"
                        className={
                          "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border shadow-sm transition-colors " +
                          (isFavorite
                            ? "border-[color:color-mix(in_srgb,var(--atelier-warning)_45%,var(--atelier-border))] bg-[color:color-mix(in_srgb,var(--atelier-warning)_14%,var(--atelier-surface))] text-[color:var(--atelier-warning)] hover:bg-[color:color-mix(in_srgb,var(--atelier-warning)_22%,var(--atelier-surface))]"
                            : "border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface)] text-[color:var(--atelier-text-muted)] hover:bg-[color:var(--atelier-surface-muted)] hover:text-[color:var(--atelier-text)]")
                        }
                        disabled={busy} aria-label={"Favorite " + artifact.title}
                        aria-pressed={isFavorite}
                        title={isFavorite ? "Remove from favorites" : "Add to favorites"}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          toggleFavorite(record);
                        }}
                      >
                        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden>
                          <path
                            d="M12 3.6l2.35 4.76 5.25.76-3.8 3.7.9 5.23L12 15.9l-4.7 2.47.9-5.23-3.8-3.7 5.25-.76L12 3.6z"
                            fill={isFavorite ? "currentColor" : "none"}
                            stroke="currentColor"
                            strokeWidth="1.75"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                      <ArtifactOverflowMenu
                        archived={!!record.archived} busy={busy}
                        onArchive={() => toggleArchive(record)}
                        onDelete={() => removeDocument(record)}
                      />
                    </div>
                    )}
                    <ArtifactLivePreviewPanel artifact={artifact} activatePreview={openArtifactPreview} />
                  </div>
                  <div className="relative px-5 pb-5 pt-4 sm:px-6">
                    <div className="mb-2 flex flex-wrap items-start gap-2">
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <h2 className="font-serif text-lg font-bold leading-snug tracking-tight text-[color:var(--atelier-text)]">
                          <button type="button" className="text-left" onClick={openArtifactPreview}>{artifact.title}</button>
                        </h2>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center rounded-full border border-indigo-500/25 bg-[color:color-mix(in_srgb,var(--atelier-primary)_14%,var(--atelier-surface))] px-3 py-1 text-xs font-semibold text-[color:var(--atelier-primary-strong)] shadow-sm">
                            {artifact.kind}
                          </span>
                          {record?.archived ? (
                            <span className="inline-flex items-center rounded-full border border-[color:color-mix(in_srgb,var(--atelier-warning)_45%,transparent)] bg-[color:color-mix(in_srgb,var(--atelier-warning)_14%,var(--atelier-surface))] px-3 py-1 text-xs font-semibold text-[color:var(--atelier-warning)] shadow-sm">
                              Archived
                            </span>
                          ) : null}
                          <span
                            className={
                              "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold shadow-sm " +
                              (isPublic
                                ? "border-[color:color-mix(in_srgb,var(--atelier-primary)_42%,transparent)] bg-[color:color-mix(in_srgb,var(--atelier-primary)_12%,var(--atelier-surface))] text-[color:var(--atelier-primary-strong)]"
                                : "border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface-muted)] text-[color:var(--atelier-text-muted)]")
                            }
                          >
                            {isPublic ? "Public" : "Private"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {record ? (
                      <button
                        type="button"
                        className={MC_CTA_PRIMARY_PILL}
                        disabled={busy} onClick={() => editDocument(record)}
                      >
                        Edit
                      </button>
                      ) : (
                        <a href={artifact.workspaceHref} className={MC_CTA_PRIMARY_PILL}>
                          {artifact.workspaceLabel}
                        </a>
                      )}
                          <button
                            type="button"
                            className={MC_CTA_ACCENT_PILL}
                            onClick={(e) => {
                              e.stopPropagation();
                              openArtifactPreview();
                            }}
                          >
                            Open artifact
                          </button>
                      {publicUrl ? (
                        <>
                          <a
                            href={publicUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center rounded-full border border-[color:var(--atelier-border)] bg-[color:var(--atelier-surface)] px-4 py-2 text-sm font-semibold text-[color:var(--atelier-text)] shadow-sm transition-all hover:-translate-y-px hover:border-[color:var(--atelier-border-strong)]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            Public artifact
                          </a>
                        </>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : null}
        {truncated && (
          <p className="text-sm text-[color:var(--atelier-text-muted)]">
            Showing the 50 most recent completed websites and images.
            Search and filters apply to those results and your saved documents.
          </p>
        )}
    </section>
  );
}
