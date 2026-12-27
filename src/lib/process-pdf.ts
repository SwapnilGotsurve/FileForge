import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";
import type { ToolDefinition } from "./tools";

export type ProcessedFile = {
  blob: Blob;
  filename: string;
  message: string;
};

type ProcessableTool = Omit<ToolDefinition, "icon">;

const safeBaseName = (filename: string) =>
  filename.replace(/\.[^.]+$/, "").replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "") || "file";

const pdfBlob = (bytes: Uint8Array) => {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: "application/pdf" });
};

export async function processFiles(
  tool: ProcessableTool,
  files: File[],
  pageRange?: string,
): Promise<ProcessedFile> {
  if (!files.length) throw new Error("Choose a file before continuing.");
  const inputBytes = await Promise.all(files.map((file) => file.arrayBuffer()));

  switch (tool.slug) {
    case "merge-pdf": {
      if (files.length < 2) throw new Error("Add at least two PDFs to merge.");
      const output = await PDFDocument.create();
      for (const bytes of inputBytes) {
        const source = await PDFDocument.load(bytes);
        const pages = await output.copyPages(source, source.getPageIndices());
        pages.forEach((page) => output.addPage(page));
      }
      return {
        blob: pdfBlob(await output.save()),
        filename: "merged.pdf",
        message: `${files.length} PDFs combined successfully.`,
      };
    }
    case "split-pdf": {
      const source = await PDFDocument.load(inputBytes[0]);
      const count = source.getPageCount();
      const range = pageRange?.trim();
      if (!range) throw new Error("Enter a page or range, such as 2 or 2-5.");
      const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(range);
      if (!match) throw new Error("Enter a page or range, such as 2 or 2-5.");
      const first = Number(match[1]);
      const last = Number(match[2] || first);
      if (first < 1 || last < first || last > count) {
        throw new Error(`Choose a range between page 1 and ${count}.`);
      }
      const output = await PDFDocument.create();
      const pages = await output.copyPages(
        source,
        Array.from({ length: last - first + 1 }, (_, index) => first - 1 + index),
      );
      pages.forEach((page) => output.addPage(page));
      return {
        blob: pdfBlob(await output.save()),
        filename: `${safeBaseName(files[0].name)}-pages-${first}-${last}.pdf`,
        message: `Pages ${first}${first === last ? "" : `–${last}`} are ready.`,
      };
    }
    case "compress-pdf": {
      const source = await PDFDocument.load(inputBytes[0]);
      const originalSize = files[0].size;
      const optimized = await source.save({ useObjectStreams: true, addDefaultPage: false });
      const output = optimized.byteLength < originalSize ? optimized : new Uint8Array(inputBytes[0]);
      const saved = originalSize - output.byteLength;
      return {
        blob: pdfBlob(output),
        filename: `${safeBaseName(files[0].name)}-optimized.pdf`,
        message:
          saved > 0
            ? `Optimized PDF is ${Math.round((saved / originalSize) * 100)}% smaller.`
            : "The PDF was already compact. Its pages were preserved without reducing image quality.",
      };
    }
    case "jpg-to-pdf": {
      const output = await PDFDocument.create();
      for (const [index, bytes] of inputBytes.entries()) {
        const image = await output.embedJpg(bytes);
        const page = output.addPage([image.width, image.height]);
        page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
        if (index === 0) output.setTitle("FileForge image conversion");
      }
      return {
        blob: pdfBlob(await output.save()),
        filename: "images.pdf",
        message: `${files.length} ${files.length === 1 ? "image converted" : "images converted"} to PDF.`,
      };
    }
    case "pdf-to-jpg": {
      const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      const pdfDocument = await pdfjs.getDocument({ data: new Uint8Array(inputBytes[0]) }).promise;
      const zip = new JSZip();
      for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
        const page = await pdfDocument.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = globalThis.document.createElement("canvas");
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Your browser could not create an image canvas.");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: context, viewport, canvas }).promise;
        const imageBlob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(
            (blob: Blob | null) => (blob ? resolve(blob) : reject(new Error("Could not export a PDF page."))),
            "image/jpeg",
            0.9,
          ),
        );
        zip.file(`page-${String(pageNumber).padStart(3, "0")}.jpg`, imageBlob);
        canvas.width = 0;
        canvas.height = 0;
      }
      const blob = await zip.generateAsync({ type: "blob" });
      return {
        blob,
        filename: `${safeBaseName(files[0].name)}-pages.zip`,
        message: `${pdfDocument.numPages} pages exported as JPG images.`,
      };
    }
    default:
      throw new Error("This tool is not available yet.");
  }
}
