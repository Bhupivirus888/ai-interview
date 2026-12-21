import "server-only";

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export type ResumeKind = "pdf" | "docx";

export function detectKind(fileName: string, mime: string): ResumeKind | null {
  const name = fileName.toLowerCase();
  if (name.endsWith(".pdf") || mime === "application/pdf") return "pdf";
  if (name.endsWith(".docx") || mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return "docx";
  return null;
}

/** Checks magic bytes so a renamed file can't pretend to be a PDF/DOCX. */
export function looksValid(kind: ResumeKind, buf: Buffer): boolean {
  if (kind === "pdf") return buf.subarray(0, 5).toString("latin1") === "%PDF-";
  return buf[0] === 0x50 && buf[1] === 0x4b; // DOCX is a ZIP container ("PK")
}

export async function extractText(kind: ResumeKind, buf: Buffer): Promise<string> {
  let text: string;
  if (kind === "pdf") {
    // On serverless hosts (Vercel) PDF.js cannot find its worker file or the canvas
    // globals it needs. pdf-parse/worker ships both: the worker inlined as data, and
    // DOMMatrix/ImageData/Path2D from @napi-rs/canvas. It must load before pdf-parse.
    const { CanvasFactory, getData } = await import("pdf-parse/worker");
    const { PDFParse } = await import("pdf-parse");
    PDFParse.setWorker(getData());
    const parser = new PDFParse({ data: new Uint8Array(buf), CanvasFactory });
    try {
      text = (await parser.getText()).text;
    } finally {
      await parser.destroy();
    }
  } else {
    const mammoth = await import("mammoth");
    text = (await mammoth.extractRawText({ buffer: buf })).value;
  }
  return text
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
