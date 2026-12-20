import { useRef, useState } from 'react';

export function TeamNameHeading({ name, teamId, onSave, onChange, disabled = false, startEditing = false }: {
  name?: string; teamId?: string; onSave: (name: string) => Promise<void> | void;
  onChange?: (name: string) => void; disabled?: boolean; startEditing?: boolean;
}) {
  const [editing, setEditing] = useState(startEditing);
  const [value, setValue] = useState(name || '');
  const original = useRef(name || '');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  async function commit() {
    if (savingRef.current || disabled) return;
    savingRef.current = true; setSaving(true); setError(null);
    try { await onSave(value.trim()); setEditing(false); }
    catch (e) { setError(String((e as Error).message || e)); }
    finally { savingRef.current = false; setSaving(false); }
  }
  function cancel() { setValue(original.current); onChange?.(original.current); setEditing(false); setError(null); }
  return <div className="min-w-0 flex-1">
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {editing ? <input autoFocus aria-label="Team name" value={value} disabled={saving || disabled}
        onFocus={event => event.target.select()}
        onChange={event => { setValue(event.target.value); onChange?.(event.target.value); }}
        onKeyDown={event => {
          if (event.key === 'Enter') { event.preventDefault(); void commit(); }
          if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); cancel(); }
        }}
        onBlur={() => { if (!savingRef.current) void commit(); }}
        placeholder="Team name" className="min-w-0 max-w-full flex-1 rounded-lg border border-[color:var(--atelier-border-strong)] bg-[color:var(--atelier-field-bg)] px-2 py-1 font-serif text-2xl font-semibold text-[color:var(--atelier-text)] outline-none focus:ring-2 focus:ring-indigo-400/30" />
        : <h2 className="min-w-0 break-words font-serif text-2xl font-semibold tracking-tight text-[color:var(--atelier-text)]">{name || teamId || 'New team'}</h2>}
      {!editing ? <button type="button" disabled={disabled || saving} aria-label="Edit team name" title="Edit team name" onClick={() => { original.current = name || ''; setValue(name || ''); setError(null); setEditing(true); }} className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[color:var(--atelier-text-muted)] transition-colors hover:bg-[color:var(--atelier-hover-soft)] disabled:opacity-50">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.7"><path d="m15 5 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15z" /></svg>
      </button> : null}
      {teamId ? <span className="max-w-full break-all font-mono text-xs text-[color:var(--atelier-text-soft)]">({teamId})</span> : null}
      {saving ? <span role="status" className="text-xs text-[color:var(--atelier-text-muted)]">Saving…</span> : null}
    </div>
    {error ? <p role="alert" className="mt-1 text-xs text-[color:var(--atelier-danger)]">{error}</p> : null}
  </div>;
}
