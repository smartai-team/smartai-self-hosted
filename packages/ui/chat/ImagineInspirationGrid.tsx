import { useEffect, useId, useMemo, useRef, useState } from "react";
import { filterImagineInspirationTemplates, imagineInspirationCoverUrl, imagineInspirationTileClass, type ImagineInspirationTemplate } from "./imagineInspiration";

export function ImagineInspirationGrid(props: {
  templates: readonly ImagineInspirationTemplate[];
  onPick: (template: ImagineInspirationTemplate) => void;
  className?: string;
  title?: string;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchButtonRef = useRef<HTMLButtonElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const searchId = useId();
  const visibleTemplates = useMemo(() => filterImagineInspirationTemplates(props.templates, query), [props.templates, query]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus({ preventScroll: true });
  }, [searchOpen]);

  const closeSearch = () => {
    setQuery("");
    setSearchOpen(false);
    searchButtonRef.current?.focus();
  };

  return (
    <section className={props.className || "mt-10"} aria-labelledby="imagine-inspiration-heading">
      <div className="mb-3 flex items-center justify-center gap-1">
        <h2 id="imagine-inspiration-heading" className="text-base font-semibold text-[color:var(--atelier-text)]">
          {props.title || "Inspiration"}
        </h2>
        <button
          ref={searchButtonRef}
          type="button"
          aria-label="Search templates"
          aria-expanded={searchOpen}
          aria-controls={searchId}
          onClick={() => searchOpen ? closeSearch() : setSearchOpen(true)}
          className={`flex h-10 w-10 items-center justify-center rounded-full text-[color:var(--atelier-text-muted)] transition-colors hover:bg-[color:var(--atelier-hover-soft)] hover:text-[color:var(--atelier-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--atelier-primary)] ${searchOpen ? "bg-[color:var(--atelier-primary-soft)] text-[color:var(--atelier-primary-strong)]" : ""}`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" />
          </svg>
        </button>
      </div>
      <div id={searchId} aria-hidden={!searchOpen} data-open={searchOpen}
        className="imagine-inspiration-search mx-auto w-full max-w-md px-2">
        <div className="imagine-inspiration-search-clip">
          <div className="imagine-inspiration-search-content">
            <div className="relative">
              <input
                ref={searchRef}
                disabled={!searchOpen}
                role="searchbox"
                aria-label="Search templates"
                value={query}
                maxLength={120}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeSearch(); }
                }}
                placeholder="Find a template…"
                className="w-full rounded-full bg-[color:var(--atelier-field-bg)] py-2.5 pl-4 pr-11 text-sm text-[color:var(--atelier-text)] outline-none placeholder:text-[color:var(--atelier-placeholder)] focus-visible:ring-2 focus-visible:ring-[color:var(--atelier-primary)]"
              />
              {query ? (
                <button type="button" disabled={!searchOpen} aria-label="Clear template search" onClick={() => { setQuery(""); searchRef.current?.focus(); }}
                  className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[color:var(--atelier-text-muted)] hover:bg-[color:var(--atelier-hover-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--atelier-primary)]">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
                </button>
              ) : null}
            </div>
            <p role="status" className="mt-2 text-center text-xs text-[color:var(--atelier-text-muted)]">
              {visibleTemplates.length} {visibleTemplates.length === 1 ? "template" : "templates"}
            </p>
          </div>
        </div>
      </div>
      {!visibleTemplates.length ? (
        <div className="py-8 text-center">
          <p className="text-sm text-[color:var(--atelier-text-muted)]">No templates found. Try another word.</p>
          <button type="button" onClick={() => { setQuery(""); searchRef.current?.focus(); }} className="mt-3 rounded-full px-4 py-2 text-sm font-medium text-[color:var(--atelier-primary-strong)] hover:bg-[color:var(--atelier-hover-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--atelier-primary)]">
            Show all templates
          </button>
        </div>
      ) : null}
      <div className="imagine-inspiration-grid">
        {visibleTemplates.map((template) => (
          <button
            key={template.id}
            type="button"
            onClick={() => props.onPick(template)}
            className="imagine-inspiration-tile group text-left transition-all duration-150 hover:-translate-y-[1px] active:translate-y-px"
            aria-label={`Use ${template.title}`}
          >
            <span className={`relative block overflow-hidden rounded-[0.9rem] bg-[color:var(--atelier-surface-muted)] ${imagineInspirationTileClass(template.coverAspect)}`}>
              <img
                src={imagineInspirationCoverUrl(template.id)}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-150 group-hover:scale-[1.04]"
              />
              <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,color-mix(in_srgb,black_62%,transparent))] px-3 pb-2.5 pt-10 text-left text-sm font-semibold text-[#f8fafc]">
                {template.title}
              </span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
