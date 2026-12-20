import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { TemplateGrid, type BuildTemplate } from "./BuildTemplates";

export function BuildPicker() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => dialog.current?.close();

  async function apply(template: BuildTemplate, name: string) {
    const field = document.querySelector<HTMLTextAreaElement>("#prompt");
    if (!field) return;
    const before = field.value;
    const confirm = (window as Window & { satConfirm?: (message: string) => Promise<boolean> }).satConfirm;
    if (before && !await confirm?.("Replace the current brief with this template?")) return;
    if (!dialog.current?.open || field.value !== before) return;
    field.value = [
      "Build " + name + " using the " + template.title + " template.",
      template.description, template.visualPrompt,
      "Sections: " + template.sections.join(", "),
      "Palette: " + [template.accent, template.accent2, template.accent3].join(", "),
      "Call to action: " + template.cta,
    ].join("\n");
    close();
    field.focus();
  }

  return <>
    <button type="button" className="rounded-full bg-[color:var(--atelier-primary)] px-4 py-2 text-sm font-semibold text-white"
      onClick={() => { setOpen(true); dialog.current?.showModal(); }}>Choose template</button>
    {createPortal(
      <dialog className="sat-build-picker" ref={dialog} aria-labelledby="blank-build-title"
        onClick={(event) => { if (event.target === dialog.current) close(); }}
        onClose={() => setOpen(false)}>
        {open && <TemplateGrid onClose={close} onApply={apply} />}
      </dialog>, document.body)}
  </>;
}
