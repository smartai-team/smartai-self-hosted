// One fresh, disposable worker per PDF. Only pass bytes, never a URL or a password.
import { getDocument } from "unpdf/pdfjs";

self.onmessage = async ({
  data,
}: MessageEvent<{ bytes: ArrayBuffer; limit: number }>) => {
  try {
    const pdf = await getDocument({
      data: new Uint8Array(data.bytes),
      disableFontFace: true,
      useSystemFonts: false,
      useWorkerFetch: false,
      useWasm: false,
      stopAtErrors: true,
      verbosity: 0,
    }).promise;
    if (pdf.numPages > 100) throw new RangeError();
    let text = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      for (const item of (await page.getTextContent()).items) {
        if (!("str" in item)) continue;
        text += item.str + (item.hasEOL ? "\n" : " ");
        if (text.length > data.limit + 1) throw new RangeError();
      }
      page.cleanup();
      text = text.trimEnd() + "\n";
    }
    self.postMessage({ text: text.trim() });
  } catch (err) {
    self.postMessage({
      failure: err instanceof RangeError ? "limit" : "invalid",
    });
  }
};
