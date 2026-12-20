import { useState } from "react";
import type { Actions, RecordItem } from "../collections";

export type Output = { id: string; feature: "build" | "imagine"; name: string };
export type LibraryProps = Actions & {
  outputs: Output[];
  edit: (record: RecordItem) => void;
};

export type Artifact = {
  id: string;
  title: string;
  kind: "Document" | "Image" | "Website";
  record?: RecordItem;
  publicUrl?: string;
  previewSrc?: string;
  downloadHref?: string;
  workspaceHref?: string;
  workspaceLabel?: string;
};

// Only saved documents are editable operations. Completed runs stay read-only
// in this gallery and use the same owner-only resources as Build and Imagine.
function documentArtifact(record: RecordItem): Artifact {
  return {
    id: "document:" + record.id,
    title: record.name,
    kind: "Document",
    record,
    publicUrl: record.published ? "/published/" + encodeURIComponent(record.id) : undefined,
  };
}

function runArtifact(output: Output): Artifact {
  const website = output.feature === "build";
  const kind = website ? "Website" : "Image";
  const id = encodeURIComponent(output.id);
  const base = "/api/runs/" + id;
  return {
    id: "run:" + output.id,
    title: output.name || kind,
    kind,
    previewSrc: base + (website ? "/preview" : "/image"),
    downloadHref: base + (website ? "/source" : "/image"),
    workspaceHref: (website ? "/build?run=" : "/imagine?run=") + id,
    workspaceLabel: website ? "Open in Build" : "Open in Imagine",
  };
}

export const FAVORITES_FILTER = "__favorites__";

export function useArtifactLibrary({ entries, outputs, save, remove, edit }: LibraryProps) {
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState<string | null>(null);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [viewerId, setViewerId] = useState<string>();
  const docs = entries.filter((record) => record.kind === "artifact");
  const artifacts = [
    ...outputs.slice(0, 50).map(runArtifact),
    ...docs.filter((doc) => includeArchived || !doc.archived).map(documentArtifact),
  ];
  const favoriteCount = artifacts.filter((a) => a.record?.favorite).length;
  const kinds = new Set<Artifact["kind"]>(["Document", ...artifacts.map((a) => a.kind)]);
  const kindFilterOptions = Array.from(kinds, (kind) => ({
    kind, label: kind, count: artifacts.filter((a) => a.kind === kind).length,
  }));
  const needle = query.trim().toLowerCase();
  const filtered = artifacts.filter((artifact) => {
    if (kindFilter === FAVORITES_FILTER && !artifact.record?.favorite) return false;
    if (kindFilter && kindFilter !== FAVORITES_FILTER && artifact.kind !== kindFilter) return false;
    return !needle || (artifact.title + " " + (artifact.record?.body || "")).toLowerCase().includes(needle);
  });
  const viewer = artifacts.find((a) => a.id === viewerId);
  const close = () => setViewerId(undefined);
  return {
    artifacts, filtered, favoriteCount, kindFilterOptions, query, setQuery, kindFilter, setKindFilter,
    includeArchived, setIncludeArchived, hasActiveFilters: !!(needle || kindFilter),
    hasAnyArtifacts: !!(docs.length || outputs.length), truncated: outputs.length > 50,
    viewer, close, open: (artifact: Artifact) => setViewerId(artifact.id),
    editDocument: (doc: RecordItem) => { close(); edit(doc); },
    toggleFavorite: (doc: RecordItem) => save({ ...doc, favorite: !doc.favorite }),
    toggleArchive: (doc: RecordItem) => save({ ...doc, archived: !doc.archived }),
    removeDocument: remove,
  };
}
