"""Import reviewed Cloud presentation ranges only. Re-review ranges before changing pins."""
import argparse
import hashlib
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("cloud", type=Path)
parser.add_argument("--check", action="store_true")
args = parser.parse_args()


def allowlist(path, expected):
    raw = (args.cloud / "src" / path).read_bytes()
    if hashlib.sha256(raw).hexdigest() != expected:
        raise SystemExit(f"Review changed Cloud source before importing {path}")
    lines = raw.decode("utf-8").splitlines()

    def select(first, last=None):
        return "\n".join(lines[first - 1:last or first])

    return select


page = allowlist("views/ArtifactsPage.tsx", "b2761d27a9790b33f3cb2ad57aa1bb149fefe2df79f5f417abb89b7626f326d6")
panel = allowlist("components/ArtifactLivePreview.tsx", "ccfa5e3331095e813112c2a5e9bd4257cde04148a73c9d526d5e614674108ff0")
modal = allowlist("components/ArtifactDocumentViewerModal.tsx", "475655b3c6d17c3404330f3e2b9e6a26932036084992eeb6b88ae6ebc584be96")

# The viewer uses native dialog focus management. Omit remote fetch, markdown,
# scripts, form permissions, Cloud navigation and account-specific integrations.
viewer = [
    modal(36, 64),
    '''function ArtifactDocumentViewerModal({ artifact, onClose, onEdit }: {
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
      onCancel={onClose}''',
    modal(170, 190).replace("Close document viewer", "Close"),
    modal(197, 204).replace("onEditWithAgent", "onEdit"),
    '                aria-label="Edit" title="Edit"',
    modal(208, 211),
    '''            {artifact.workspaceHref && (
              <a href={artifact.workspaceHref} className={ICON_BTN} aria-label={artifact.workspaceLabel} title={artifact.workspaceLabel}>
                <EditAgentIcon />
              </a>
            )}''',
    modal(212, 220).replace("<a href={downloadHref}", "<a download href={downloadHref}"),
    '          {wide ? (',
    modal(233, 235),
    '              sandbox="" referrerPolicy="no-referrer"',
    modal(237, 246).replace('viewMode === "image"', 'artifact.kind === "Image"'),
    modal(280, 281),
    modal(287, 289),
    modal(291, 294),
    '''    </dialog>
  );
}
''',
]

# The same local URL is used in both sizes. Never include Cloud's sandbox flags.
preview = [
    '''function PreviewMedia({ artifact }: { artifact: Artifact }) {
  const { title, previewSrc, record } = artifact;
  const content = record?.body?.slice(0, 1600) || "";
  const pad = "px-5 py-4";
  const showIframe = artifact.kind === "Website";''',
    panel(167, 173),
    '        sandbox="" tabIndex={-1} aria-hidden',
    panel(175, 178),
    '  if (artifact.kind === "Image") return (',
    panel(107, 110).replace("src={shown}", 'src={previewSrc} loading="lazy"'),
    panel(114, 115),
    panel(90, 98),
    '''function ArtifactLivePreviewPanel({ artifact, activatePreview }: {
  artifact: Artifact;
  activatePreview: () => void;
}) {
  const title = artifact.title;
  const previewAction = "Open preview";
  const previewHeightClass = "h-[13.5rem]";''',
    panel(266, 299),
    '        <PreviewMedia artifact={artifact} />',
    panel(310, 313),
]

menu = [
    '''function ArtifactOverflowMenu({ onArchive, onDelete, archived, busy }: {
  onArchive: () => void;
  onDelete: () => void;
  archived: boolean;
  busy: boolean;
}) {''',
    page(614, 630).replace('ref={ref}', '''ref={ref}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          ref.current?.querySelector("button")?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}'''),
    page(631, 654).replace("className={btnClass}", "className={btnClass} disabled={busy}"),
    page(668, 676).replace("onEditVisibility()", "onArchive()"),
    '            {archived ? "Restore" : "Archive"}',
    page(678, 694),
]

# Use the local editor, explicit publication, and existing run links. Runs don't
# expose operation writes. Omit unreported metadata such as dates and agent IDs.
cards = [
    '        {filtered.length > 0 ? (',
    page(1489, 1490),
    '''              const { record, publicUrl } = artifact;
              const isFavorite = !!record?.favorite;
              const isPublic = !!publicUrl;
              const openArtifactPreview = () => open(artifact);''',
    page(1519, 1524),
    '                    {record && (',
    page(1525, 1533),
    '                        disabled={busy} aria-label={"Favorite " + artifact.title}',
    page(1535, 1553).replace("toggleFavorite(artifact.id)", "toggleFavorite(record)"),
    '''                        archived={!!record.archived} busy={busy}
                        onArchive={() => toggleArchive(record)}
                        onDelete={() => removeDocument(record)}''',
    page(1559, 1560),
    '''                    )}
                    <ArtifactLivePreviewPanel artifact={artifact} activatePreview={openArtifactPreview} />''',
    page(1571, 1575),
    '                          <button type="button" className="text-left" onClick={openArtifactPreview}>{artifact.title}</button>',
    page(1577, 1599).replace('status === "archived"', 'record?.archived'),
    page(1625),
    '                      {record ? (',
    page(1626, 1628),
    '''                        disabled={busy} onClick={() => editDocument(record)}
                      >
                        Edit
                      </button>
                      ) : (
                        <a href={artifact.workspaceHref} className={MC_CTA_PRIMARY_PILL}>
                          {artifact.workspaceLabel}
                        </a>
                      )}''',
    page(1639, 1648),
    page(1663, 1673).replace("Open public", "Public artifact"),
    page(1684, 1692),
]

library = [
    '''export function ArtifactLibrary(props: LibraryProps) {
  const { busy } = props;
  const {
    artifacts, filtered, query, setQuery, kindFilter, setKindFilter,
    kindFilterOptions, favoriteCount, includeArchived, setIncludeArchived,
    hasActiveFilters, hasAnyArtifacts, truncated, viewer, open, close,
    editDocument, toggleFavorite, toggleArchive, removeDocument,
  } = useArtifactLibrary(props);''',
    page(1133, 1144),
    page(1218),
    '''        {viewer && (
          <ArtifactDocumentViewerModal
            artifact={viewer} onClose={close}
            onEdit={viewer.record ? () => editDocument(viewer.record!) : undefined}
          />
        )}
        {!hasAnyArtifacts && (
          <EmptyArtifacts startArtifactsDemo={() => location.assign("/chat?demo=artifact")} />
        )}''',
    page(1219, 1267)
    .replace('placeholder="Search by title, tag, path, or agent…"', 'type="search" aria-label="Search artifacts" placeholder="Search by title or text…"')
    .replace('className={kindFilterClass(', 'aria-pressed={kindFilter === null} className={kindFilterClass(', 1)
    .replace('className={kindFilterClass(kindFilter === FAVORITES_FILTER)}', 'aria-pressed={kindFilter === FAVORITES_FILTER} className={kindFilterClass(kindFilter === FAVORITES_FILTER)}')
    .replace('className={kindFilterClass(kindFilter === option.kind)}', 'aria-pressed={kindFilter === option.kind} className={kindFilterClass(kindFilter === option.kind)}'),
    page(1457, 1460).replace("!loading && !error && ", "").replace("opacity-60", "opacity-60 bg-[color:color-mix(in_srgb,var(--atelier-primary)_28%,transparent)]"),
    page(1462, 1487).replace("Star an artifact", "Star a document"),
    *cards,
    '''        {truncated && (
          <p className="text-sm text-[color:var(--atelier-text-muted)]">
            Showing the 50 most recent completed websites and images.
            Search and filters apply to those results and your saved documents.
          </p>
        )}
    </section>
  );
}''',
]

output = "\n".join([
    '// Generated from Cloud presentation components by import.py. Edit the adapter separately.',
    'import { useEffect, useRef, useState } from "react";',
    'import { EmptyArtifacts } from "../components/CollectionViews";',
    'import { FAVORITES_FILTER, useArtifactLibrary, type Artifact, type LibraryProps } from "./adapter";',
    page(20, 21),
    *viewer, *preview, "", *menu, "", *library, "",
]).replace("artifactKindLabel(artifact.kind)", "artifact.kind").encode("utf-8")

target = Path(__file__).with_name("ArtifactLibrary.tsx")
if args.check:
    if target.read_bytes() != output:
        raise SystemExit("ArtifactLibrary.tsx differs from the reviewed Cloud extraction")
else:
    target.write_bytes(output)
