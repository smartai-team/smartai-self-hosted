import { useEffect, useRef, useState } from "react";
import { UiButton } from "../components/ui";

type Model = { id: string; configured: boolean; additional?: boolean };
type Source = "workspace" | "additional";

const messages = {
  model: "The provider returned this model. Sending a message may require additional access.",
  account: "OpenRouter recognized the key. Model access is still unverified.",
  missing: "This key is no longer configured. Reload Settings to check again.",
  key: "The key format is invalid or the provider rejected the key. Check the server configuration.",
  access: "Could not confirm access. Check the selected model and the key’s permissions.",
  limit: "The provider rate limit was reached. Try again later.",
  network: "Could not complete the check. Try again later.",
  timeout: "The provider check timed out. Try again later.",
  busy: "Another check is in progress. Try again when it finishes.",
  invalid: "This selection is unavailable. Reload Settings and try again.",
};

export function ProviderCheck({ models }: { models: Model[] }) {
  const workspace = models.filter(m => m.configured);
  const additional = models.filter(m => m.additional);
  if (!workspace.length && !additional.length) return null;
  return <CheckForm key={JSON.stringify([workspace.map(m => m.id), additional.map(m => m.id)])}
    workspace={workspace} additional={additional}/>;
}

function CheckForm({workspace, additional}: {workspace: Model[]; additional: Model[]}) {
  const [source, setSource] = useState<Source>(workspace.length ? "workspace" : "additional");
  const options = source === "workspace" ? workspace : additional;
  const [model, setModel] = useState(options[0].id);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function check() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setMessage("");
    const timer = window.setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch("/api/providers/check", {
        method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({source, model}), signal: controller.signal, redirect: "error",
      });
      const { status } = await response.json();
      setMessage(response.ok && typeof status === "string" && Object.hasOwn(messages, status)
        ? messages[status as keyof typeof messages] : response.status === 400 ? messages.invalid : messages.network);
    } catch {
      setMessage(controller.signal.aborted ? messages.timeout : messages.network);
    } finally {
      window.clearTimeout(timer);
      request.current = null;
      setBusy(false);
    }
  }

  return <div className="my-3 flex min-w-0 flex-col gap-3">
    <label>Configured key
      <select className="sat-field w-full" disabled={busy || !workspace.length || !additional.length}
        value={source} onChange={event => {
          const next = event.target.value as Source;
          setSource(next);
          setModel((next === "workspace" ? workspace : additional)[0].id);
          setMessage("");
        }}>
        {!!workspace.length && <option value="workspace">Workspace API key</option>}
        {!!additional.length && <option value="additional">Additional agent API key</option>}
      </select>
    </label>
    {!model.startsWith("openrouter/") &&
      <label>Model to check
        <select className="sat-field w-full" value={model} disabled={busy}
          onChange={event => { setModel(event.target.value); setMessage(""); }}>
          {options.map(row => <option key={row.id} value={row.id}>{row.id}</option>)}
        </select>
      </label>}
    <p className="text-sm">{model.startsWith("openrouter/")
      ? "Checks the OpenRouter key only." : "Checks model information with the provider."} No prompt is sent.</p>
    <UiButton type="button" disabled={busy} onClick={check}>{busy ? "Checking…" : "Test connection"}</UiButton>
    <p role="status" className="empty:hidden text-sm">{message}</p>
  </div>;
}
