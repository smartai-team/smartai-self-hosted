import { Unzip, UnzipInflate } from "fflate";
import type { RefObject } from "react";
import { createPortal } from "react-dom";

type FilePart = { name: string } & (
  { text: string; jpeg?: never } | { jpeg: string; text?: never }
);
type Bridge = {
  ready(): boolean;
  meeting(): string | undefined;
  images(): boolean;
};
const imageHint = "Switch to SAT Lightweight to attach images.";
const unsupported = "Choose JPEG, PNG, WebP, PDF, DOCX or UTF-8 text files.";
const textLimit = "Attach up to 24,000 characters of text in total.";
const imageLimit = "Choose smaller images or attach fewer at a time.";
const accept =
  "image/png,image/jpeg,image/webp,.pdf,.docx,text/*,.md,.csv,.json,.ts,.tsx,.py,.js,.yaml,.yml";
const decode = (bytes: Uint8Array) =>
  new TextDecoder("utf-8", { fatal: true }).decode(bytes);
class FileProblem extends Error {}

async function pdfText(bytes: ArrayBuffer, limit: number): Promise<string> {
  const worker = new Worker("/pdf.worker.mjs", { type: "module" });
  let timer: number | undefined;
  const invalid = new FileProblem(
    "Couldn’t read this PDF. Choose an unlocked PDF with selectable text.",
  );
  try {
    return await new Promise<string>((resolve, reject) => {
      timer = window.setTimeout(
        () =>
          reject(
            new FileProblem(
              "Reading this PDF took too long. Try a smaller file.",
            ),
          ),
        15000,
      );
      worker.onerror = () => reject(invalid);
      worker.onmessage = ({ data }) => {
        // The bundled PDF.js worker also sends a startup message.
        if (data.failure === "limit")
          reject(new FileProblem("Use PDFs of up to 100 pages. " + textLimit));
        else if (data.failure) reject(invalid);
        else if (typeof data.text === "string") resolve(data.text);
      };
      worker.postMessage({ bytes, limit }, [bytes]);
    });
  } finally {
    clearTimeout(timer);
    worker.terminate();
  }
}

// Inflate only the main document, in small chunks. Never follow relationships,
// process embedded media, or trust the archive's advertised uncompressed size.
function docxText(data: Uint8Array) {
  const xml = new Uint8Array(2 * 1024 * 1024);
  let used = 0,
    found = false,
    complete = false;
  const unzip = new Unzip((file) => {
    if (file.name !== "word/document.xml") return;
    if (found) throw Error();
    found = true;
    file.ondata = (err, chunk, final) => {
      if (err) throw err;
      if (used + chunk.length > xml.length)
        throw new FileProblem("Choose a smaller DOCX document.");
      xml.set(chunk, used);
      used += chunk.length;
      complete = final;
    };
    file.start();
  });
  unzip.register(UnzipInflate);
  for (let i = 0; i < data.length; i += 2048) {
    unzip.push(data.subarray(i, i + 2048), i + 2048 >= data.length);
  }
  if (!complete) throw Error();
  const source = decode(xml.subarray(0, used));
  if (/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(source)) throw Error();
  const doc = new DOMParser().parseFromString(source, "application/xml");
  const ns = doc.documentElement.namespaceURI;
  if (
    doc.querySelector("parsererror") ||
    !ns ||
    ![
      "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
      "http://purl.oclc.org/ooxml/wordprocessingml/main",
    ].includes(ns)
  )
    throw Error();
  const parts: string[] = [];
  for (const el of doc.getElementsByTagNameNS(ns, "*")) {
    if (el.localName === "p") parts.push("\n");
    if (el.localName === "tab") parts.push("\t");
    if (el.localName === "br") parts.push("\n");
    if (el.localName === "t") {
      if (el.childElementCount) throw Error();
      parts.push(el.textContent || "");
    }
  }
  return parts.join("").trim();
}

async function jpeg(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 32_000_000)
      throw new FileProblem(imageLimit);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw Error();
    for (const edge of [1536, 1152, 896]) {
      const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL("image/jpeg", 0.83);
      if (!url.startsWith("data:image/jpeg;base64,")) throw Error();
      const encoded = url.slice(url.indexOf(",") + 1);
      if (encoded.length <= 1_000_000) return encoded;
    }
    throw new FileProblem(imageLimit);
  } finally {
    bitmap.close();
  }
}

async function prepare(
  file: File,
  bridge: Bridge,
  remaining: number,
): Promise<FilePart> {
  const name = file.name.trim();
  if (
    !name ||
    name.length > 120 ||
    /[\\/\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(name)
  )
    throw new FileProblem("Rename the file using up to 120 characters.");
  if (!file.size) throw new FileProblem("This file is empty.");
  if (file.size > 8 * 1024 * 1024)
    throw new FileProblem("Choose files up to 8 MB each.");
  const header = String.fromCharCode(
    ...new Uint8Array(await file.slice(0, 12).arrayBuffer()),
  );
  if (
    header.startsWith("\xff\xd8\xff") ||
    header.startsWith("\x89PNG\r\n\x1a\n") ||
    (header.startsWith("RIFF") && header.endsWith("WEBP"))
  ) {
    if (!bridge.images()) throw new FileProblem(imageHint);
    return { name, jpeg: await jpeg(file) };
  }
  let text: string;
  if (header.startsWith("%PDF-")) {
    text = await pdfText(await file.arrayBuffer(), remaining);
  } else if (/\.docx$/i.test(name) && header.startsWith("PK\x03\x04")) {
    text = docxText(new Uint8Array(await file.arrayBuffer()));
  } else {
    if (
      file.type.startsWith("image/") ||
      (!file.type.startsWith("text/") &&
        !/\.(txt|md|csv|json|ts|tsx|py|js|yaml|yml)$/i.test(name))
    )
      throw new FileProblem(unsupported);
    if (file.size > 4 * remaining + 3) throw new FileProblem(textLimit);
    text = decode(new Uint8Array(await file.arrayBuffer()));
  }
  if (!text.trim())
    throw new FileProblem(
      "No readable text found. Choose a document with selectable text.",
    );
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text))
    throw new FileProblem(unsupported);
  if (text.length > remaining) throw new FileProblem(textLimit);
  return { name, text };
}

export function attachmentDraft(
  field: HTMLTextAreaElement,
  bridge: () => Bridge,
) {
  let parts: FilePart[] = [],
    status = "",
    busy = false,
    generation = 0;
  function update() {
    field.required = !parts.length;
    field.dispatchEvent(new Event("input"));
  }
  function clearAttachments() {
    generation++;
    parts = [];
    status = "";
    busy = false;
    update();
  }
  async function add(files: File[]) {
    if (!files.length) return;
    const b = bridge();
    if (!b?.ready() || field.readOnly || field.disabled || busy) return;
    if ((document.getElementById("submit") as HTMLButtonElement).disabled) {
      status = "Wait for the current message to send before adding files.";
      update();
      return;
    }
    const token = ++generation;
    busy = true;
    status = "";
    update();
    try {
      if (b.meeting())
        throw new FileProblem(
          "Files can only be attached in a single-agent chat.",
        );
      if (files.length + parts.length > 5)
        throw new FileProblem("Attach up to five files at a time.");
      const next = [...parts];
      let remaining =
        24000 - next.reduce((sum, p) => sum + (p.text?.length || 0), 0);
      for (const file of files) {
        const item = await prepare(file, b, remaining);
        if (token !== generation) return;
        remaining -= item.text?.length || 0;
        next.push(item);
      }
      if (next.reduce((sum, p) => sum + (p.jpeg?.length || 0), 0) > 2_000_000)
        throw new FileProblem(imageLimit);
      if (!b.ready() || b.meeting())
        throw new FileProblem("Chat changed. Choose your files again.");
      if (!b.images() && next.some((p) => p.jpeg))
        throw new FileProblem(imageHint);
      parts = next;
    } catch (error) {
      if (token === generation)
        status =
          error instanceof FileProblem
            ? error.message
            : "Couldn’t read the file. " + unsupported;
    } finally {
      if (token === generation) {
        busy = false;
        update();
      }
    }
  }
  const host = document.getElementById("workspace")!;
  field.addEventListener("paste", (event) => {
    const files = event.clipboardData?.files;
    if (!files?.length) return;
    event.preventDefault();
    void add(Array.from(files));
  });
  host.addEventListener("dragover", (event) => {
    if (!event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
    host.classList.add("file-over");
  });
  host.addEventListener("dragleave", (event) => {
    if (!host.contains(event.relatedTarget as Node | null))
      host.classList.remove("file-over");
  });
  host.addEventListener("drop", (event) => {
    host.classList.remove("file-over");
    if (!event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
    void add(Array.from(event.dataTransfer.files));
  });
  return {
    attachments: () => parts.slice(),
    attachmentsBusy: () => busy,
    clearAttachments,
    state: () => ({
      parts,
      status:
        parts.some((part) => part.jpeg) && !bridge().images()
          ? imageHint
          : status,
      busy,
      add,
      remove: (index: number) => {
        if (busy || field.readOnly) return;
        parts = parts.filter((_, i) => index !== i);
        status = "";
        update();
      },
    }),
  };
}

export type AttachmentState = ReturnType<
  ReturnType<typeof attachmentDraft>["state"]
>;
export function Attachments({
  file,
  draft,
  ready,
}: {
  file: RefObject<HTMLInputElement | null>;
  draft: AttachmentState;
  ready: boolean;
}) {
  const { parts, status, busy, add, remove } = draft;
  return (
    <>
      <input
        type="file"
        multiple
        accept={accept}
        hidden
        ref={file}
        disabled={!ready || busy}
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          e.target.value = "";
          void add(files);
        }}
      />
      {createPortal(
        <>
          {!!parts.length && (
            <ul aria-label="Attachments">
              {parts.map((part, i) => (
                <li key={i} title={part.name}>
                  {part.jpeg ? (
                    <img
                      src={"data:image/jpeg;base64," + part.jpeg}
                      alt={part.name}
                    />
                  ) : (
                    <span>Text</span>
                  )}
                  <bdi>{part.name}</bdi>
                  <button
                    type="button"
                    aria-label={"Remove " + part.name}
                    title="Remove attachment"
                    disabled={!ready || busy}
                    onClick={() => remove(i)}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
          {busy && <p role="status">Reading files…</p>}
          {!busy &&
            parts.some((p) => p.text && /\.(docx|pdf)$/i.test(p.name)) && (
              <p>
                Only extracted text from PDFs and Word documents will be sent.
              </p>
            )}
          {status && <p role="alert">{status}</p>}
        </>,
        document.getElementById("chat-attachments")!,
      )}
    </>
  );
}
