import { PDFDocument, StandardFonts } from "pdf-lib";
import JSZip from "jszip";
import type { ToolDefinition } from "./tools";

export type ProcessedFile = {
  blob: Blob;
  filename: string;
  message: string;
  compression?: {
    originalSize: number;
    outputSize: number;
    targetSize: number;
    targetReached: boolean;
    savedBytes: number;
    savedPercent: number;
  };
  ocr?: {
    pagesProcessed: number;
    pagesSkipped: number;
  };
  image?: {
    originalSize: number;
    outputSize: number;
    originalWidth: number;
    originalHeight: number;
    width: number;
    height: number;
    savedPercent: number;
    targetSize?: number;
    targetReached?: boolean;
    quality?: number;
  };
};
export type ImageOutputFormat = "jpeg" | "png" | "webp";
type ProcessableTool = Omit<ToolDefinition, "icon">;
type ProcessOptions = {
  pageRange?: string;
  compressionTargetBytes?: number;
  pdfPassword?: string;
  pdfPasswordConfirmation?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageQuality?: number;
  imageFormat?: ImageOutputFormat;
  ocrLanguage?: "eng" | "spa" | "fra" | "deu" | "ita" | "por";
  onProgress?: (progress: number, status: string) => void;
};

const safeBaseName = (filename: string) =>
  filename.replace(/\.[^.]+$/, "").replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "") || "file";

const pdfBlob = (bytes: Uint8Array) => {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: "application/pdf" });
};

async function canvasJpegBytes(canvas: HTMLCanvasElement, quality: number) {
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (value) => (value ? resolve(value) : reject(new Error("Could not compress a PDF page."))),
      "image/jpeg",
      quality,
    ),
  );
  return new Uint8Array(await blob.arrayBuffer());
}

async function canvasImageBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number) {
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (value) => (value ? resolve(value) : reject(new Error("Could not create the image. Try a smaller size."))),
      mimeType,
      quality,
    ),
  );
  if (blob.type !== mimeType) {
    throw new Error(`Your browser cannot export ${mimeType.replace("image/", "").toUpperCase()} images.`);
  }
  return blob;
}

function imageMimeType(file: File): ImageOutputFormat {
  const extension = file.name.toLowerCase().split(".").pop();
  if (file.type === "image/png" || extension === "png") return "png";
  if (file.type === "image/webp" || extension === "webp") return "webp";
  return "jpeg";
}

function imageExtension(format: ImageOutputFormat) {
  return format === "jpeg" ? "jpg" : format;
}

async function processImage(
  tool: ProcessableTool,
  file: File,
  bytes: ArrayBuffer,
  options: ProcessOptions,
): Promise<ProcessedFile> {
  const sourceFormat = imageMimeType(file);
  const outputFormat = tool.slug === "resize-image"
    ? sourceFormat
    : options.imageFormat ?? "webp";
  const requestedWidth = tool.slug === "resize-image" ? options.imageWidth : undefined;
  const requestedHeight = tool.slug === "resize-image" ? options.imageHeight : undefined;
  const requestedQuality = Math.min(100, Math.max(1, options.imageQuality ?? 82));
  const targetSize = tool.slug === "compress-image" ? options.compressionTargetBytes : undefined;
  if (
    targetSize !== undefined &&
    (!Number.isSafeInteger(targetSize) || targetSize < 1 || targetSize > file.size)
  ) {
    throw new Error("Choose a target size above 0 and no larger than the original image.");
  }
  const image = await createImageBitmap(new Blob([bytes], { type: `image/${sourceFormat}` }));

  try {
    const width = requestedWidth ?? image.width;
    const height = requestedHeight ?? image.height;
    if (
      !Number.isSafeInteger(width) ||
      !Number.isSafeInteger(height) ||
      width < 1 ||
      height < 1 ||
      width > 12_000 ||
      height > 12_000 ||
      width * height > 40_000_000
    ) {
      throw new Error("Choose image dimensions up to 12,000 px per side and 40 megapixels total.");
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    try {
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Your browser could not create an image canvas.");
      if (outputFormat === "jpeg") {
        context.fillStyle = "#fff";
        context.fillRect(0, 0, width, height);
      }
      context.drawImage(image, 0, 0, width, height);
      const mimeType = `image/${outputFormat}`;
      let quality = outputFormat === "png" ? undefined : requestedQuality;
      let blob: Blob;
      if (targetSize && outputFormat !== "png") {
        let lowerQuality = 40;
        let upperQuality = 100;
        let bestBlob: Blob | null = null;
        let bestQuality = 40;
        const minimumQualityBlob = await canvasImageBlob(canvas, mimeType, 0.4);
        if (minimumQualityBlob.size <= targetSize) bestBlob = minimumQualityBlob;

        for (let attempt = 0; attempt < 8 && lowerQuality <= upperQuality; attempt += 1) {
          const candidateQuality = Math.floor((lowerQuality + upperQuality) / 2);
          const candidate = await canvasImageBlob(canvas, mimeType, candidateQuality / 100);
          if (candidate.size <= targetSize) {
            bestBlob = candidate;
            bestQuality = candidateQuality;
            lowerQuality = candidateQuality + 1;
          } else {
            upperQuality = candidateQuality - 1;
          }
        }

        blob = bestBlob ?? minimumQualityBlob;
        quality = bestBlob ? bestQuality : 40;
      } else {
        blob = await canvasImageBlob(canvas, mimeType, (quality ?? 100) / 100);
      }
      const filename = `${safeBaseName(file.name)}-${tool.slug.replace("-image", "")}.${imageExtension(outputFormat)}`;
      const savedPercent = file.size > 0 ? Math.round(((file.size - blob.size) / file.size) * 100) : 0;
      const message = tool.slug === "resize-image"
        ? `Resized to ${width} × ${height} px.`
        : tool.slug === "compress-image"
          ? outputFormat === "png" && targetSize && blob.size > targetSize
            ? "PNG is lossless, so its target size could not be reached by reducing quality."
            : targetSize && blob.size > targetSize
              ? "The target could not be reached at the minimum supported quality. The best available result is ready."
              : savedPercent > 0
                ? `Image optimized and reduced by ${savedPercent}%.`
                : "Image exported successfully. This format and quality did not reduce the original file size."
          : `Converted to ${outputFormat === "jpeg" ? "JPG" : outputFormat.toUpperCase()}.`;

      const targetReached = targetSize === undefined ? undefined : blob.size <= targetSize;
      return {
        blob,
        filename,
        message,
        image: {
          originalSize: file.size,
          outputSize: blob.size,
          originalWidth: image.width,
          originalHeight: image.height,
          width,
          height,
          savedPercent,
          targetSize,
          targetReached,
          quality,
        },
      };
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  } finally {
    image.close();
  }
}

export function compressionQualityForTarget(targetBytes: number, originalSize: number) {
  const ratio = Math.min(1, Math.max(0, targetBytes / originalSize));
  const reduction = Math.sqrt(1 - ratio);
  return {
    scale: 1.75,
    quality: Math.max(0.78, 0.96 - reduction * 0.18),
  };
}

async function rasterizePdf(bytes: ArrayBuffer, quality: number, scale: number) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(bytes) });
  const document = await loadingTask.promise;
  const output = await PDFDocument.create();

  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const sourcePage = await document.getPage(pageNumber);
      const viewport = sourcePage.getViewport({ scale });
      const pageSize = sourcePage.getViewport({ scale: 1 });
      const canvas = globalThis.document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      try {
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Your browser could not create a PDF canvas.");
        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        await sourcePage.render({ canvasContext: context, viewport, canvas }).promise;
        const image = await output.embedJpg(await canvasJpegBytes(canvas, quality));
        const outputPage = output.addPage([pageSize.width, pageSize.height]);
        outputPage.drawImage(image, {
          x: 0,
          y: 0,
          width: pageSize.width,
          height: pageSize.height,
        });
      } finally {
        canvas.width = 0;
        canvas.height = 0;
      }
    }
  } finally {
    await loadingTask.destroy();
  }

  return output.save();
}

export async function processFiles(
  tool: ProcessableTool,
  files: File[],
  options: ProcessOptions = {},
): Promise<ProcessedFile> {
  if (!files.length) throw new Error("Choose a file before continuing.");
  const inputBytes = await Promise.all(files.map((file) => file.arrayBuffer()));

  switch (tool.slug) {
    case "compress-image":
    case "resize-image":
    case "convert-image":
      return processImage(tool, files[0], inputBytes[0], options);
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
      const range = options.pageRange?.trim();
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
      const originalSize = files[0].size;
      const requestedTarget = options.compressionTargetBytes ?? originalSize;
      if (
        !Number.isSafeInteger(requestedTarget) ||
        requestedTarget < 1 ||
        requestedTarget > originalSize
      ) {
        throw new Error("Choose a target size above 0 and no larger than the original PDF.");
      }

      const source = await PDFDocument.load(inputBytes[0]);
      const lossless = await source.save({ useObjectStreams: true, addDefaultPage: false });
      const losslessOutput = lossless.byteLength < originalSize
        ? lossless
        : new Uint8Array(inputBytes[0]);
      let output = losslessOutput;
      let rasterized = false;

      if (losslessOutput.byteLength > requestedTarget) {
        const settings = compressionQualityForTarget(requestedTarget, originalSize);
        const imageCompressed = await rasterizePdf(inputBytes[0], settings.quality, settings.scale);
        if (imageCompressed.byteLength <= requestedTarget) {
          output = imageCompressed;
          rasterized = true;
        }
      }

      const saved = originalSize - output.byteLength;
      const savedPercent = saved > 0 ? Math.round((saved / originalSize) * 100) : 0;
      const targetReached = output.byteLength <= requestedTarget;
      return {
        blob: pdfBlob(output),
        filename: `${safeBaseName(files[0].name)}-optimized.pdf`,
        message: rasterized
          ? "Reached your target with high-quality page images. Text selection, links, and forms are not preserved in this version."
          : targetReached
            ? saved > 0
              ? "The PDF was optimized without changing page quality or removing selectable content."
              : "The original already meets your target size."
            : "The target could not be reached without more quality loss. The best-quality, non-rasterized version was kept.",
        compression: {
          originalSize,
          outputSize: output.byteLength,
          targetSize: requestedTarget,
          targetReached,
          savedBytes: saved,
          savedPercent,
        },
      };
    }
    case "protect-pdf": {
      const password = options.pdfPassword ?? "";
      if (!password) throw new Error("Enter a password to protect this PDF.");
      if (new TextEncoder().encode(password).byteLength > 127) {
        throw new Error("The PDF password must be 127 UTF-8 bytes or fewer.");
      }
      if (password !== options.pdfPasswordConfirmation) {
        throw new Error("The password and confirmation do not match.");
      }
      if (!globalThis.crypto?.subtle) {
        throw new Error("AES-256 PDF protection requires a secure browser context (HTTPS or localhost).");
      }

      try {
        const { encryptPDF } = await import("@pdfsmaller/pdf-encrypt");
        const protectedBytes = await encryptPDF(new Uint8Array(inputBytes[0]), password, {
          algorithm: "AES-256",
        });
        return {
          blob: pdfBlob(protectedBytes),
          filename: `${safeBaseName(files[0].name)}-protected.pdf`,
          message: "Your PDF is protected with AES-256 encryption. Keep your password safe; it cannot be recovered.",
        };
      } catch (cause) {
        if (
          cause instanceof Error &&
          (cause.name === "AlreadyEncryptedError" || cause.message.includes("already password-protected"))
        ) {
          throw new Error("This PDF is already password-protected. Remove its existing password before protecting it again.");
        }
        throw cause;
      }
    }
    case "unlock-pdf": {
      const password = options.pdfPassword ?? "";
      if (!password) throw new Error("Enter the password that opens this PDF.");
      try {
        const { decryptPDF, isEncrypted } = await import("@pdfsmaller/pdf-decrypt");
        const input = new Uint8Array(inputBytes[0]);
        const encryption = await isEncrypted(input);
        if (!encryption.encrypted) {
          throw new Error("This PDF is not password-protected.");
        }
        const unlockedBytes = await decryptPDF(input, password);
        return {
          blob: pdfBlob(unlockedBytes),
          filename: `${safeBaseName(files[0].name)}-unlocked.pdf`,
          message: "Password removed. This unlocked copy can be opened without a password.",
        };
      } catch (cause) {
        if (cause instanceof Error) {
          if (cause.message.includes("Incorrect password")) {
            throw new Error("That password is incorrect. Enter the password you use to open this PDF.");
          }
          if (cause.message.includes("Unsupported encryption")) {
            throw new Error("This PDF uses an encryption type that FileForge cannot remove yet (AES-128 is not supported).");
          }
        }
        throw cause;
      }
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
    case "ocr-pdf": {
      const language = options.ocrLanguage ?? "eng";
      const { createWorker, OEM } = await import("tesseract.js");
      const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      const pdfLoadingTask = pdfjs.getDocument({
        data: new Uint8Array(inputBytes[0].slice(0)),
      });
      try {
        const pdfDocument = await pdfLoadingTask.promise;
        const totalPages = pdfDocument.numPages;
        const pagesToRecognize: number[] = [];
        for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
          options.onProgress?.(
            (pageNumber - 1) / totalPages,
            `Checking page ${pageNumber} of ${totalPages}`,
          );
          const sourcePage = await pdfDocument.getPage(pageNumber);
          const existingText = await sourcePage.getTextContent();
          const existingTextLength = existingText.items.reduce(
            (length, item) => length + ("str" in item ? item.str.trim().length : 0),
            0,
          );
          if (existingTextLength < 30) pagesToRecognize.push(pageNumber);
        }

        if (pagesToRecognize.length === 0) {
          return {
            blob: pdfBlob(new Uint8Array(inputBytes[0])),
            filename: `${safeBaseName(files[0].name)}-searchable.pdf`,
            message: `All ${totalPages} pages already contain selectable text. No OCR changes were needed.`,
            ocr: { pagesProcessed: 0, pagesSkipped: totalPages },
          };
        }

        const output = await PDFDocument.load(inputBytes[0]);
        const outputFont = await output.embedFont(StandardFonts.Helvetica);
        let currentPageIndex = 0;
        const worker = await createWorker(language, OEM.LSTM_ONLY, {
          logger: ({ progress, status }) => {
            if (status === "recognizing text") {
              options.onProgress?.(
                (currentPageIndex + progress) / pagesToRecognize.length,
                `Recognizing page ${pagesToRecognize[currentPageIndex]} of ${totalPages}`,
              );
            } else if (status.includes("load")) {
              options.onProgress?.(0, "Preparing OCR engine");
            }
          },
        });

        try {
          for (const [pageIndex, pageNumber] of pagesToRecognize.entries()) {
            currentPageIndex = pageIndex;
            options.onProgress?.(
              pageIndex / pagesToRecognize.length,
              `Preparing page ${pageNumber} of ${totalPages}`,
            );
            const sourcePage = await pdfDocument.getPage(pageNumber);
            const baseViewport = sourcePage.getViewport({ scale: 1 });
            const renderScale = Math.min(2, 2400 / Math.max(baseViewport.width, baseViewport.height));
            const viewport = sourcePage.getViewport({ scale: renderScale });
            const canvas = globalThis.document.createElement("canvas");
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);

            try {
              const context = canvas.getContext("2d");
              if (!context) throw new Error("Your browser could not create an OCR canvas.");
              await sourcePage.render({ canvasContext: context, viewport, canvas }).promise;
              const { data } = await worker.recognize(canvas, {}, { blocks: true });
              const outputPage = output.getPage(pageNumber - 1);

              for (const block of data.blocks ?? []) {
                for (const paragraph of block.paragraphs) {
                  for (const line of paragraph.lines) {
                    const text = line.text.trim();
                    if (!text) continue;
                    const lowerLeft = viewport.convertToPdfPoint(line.bbox.x0, line.bbox.y1);
                    const upperRight = viewport.convertToPdfPoint(line.bbox.x1, line.bbox.y0);
                    const fontSize = Math.max(
                      3,
                      Math.abs(upperRight[1] - lowerLeft[1]),
                    );

                    try {
                      outputFont.encodeText(text);
                    } catch {
                      const compatibleText = text
                        .normalize("NFKD")
                        .replace(/[\u0300-\u036f]/g, "")
                        .replace(/[^\x20-\xFF]/g, "");
                      if (!compatibleText.trim()) continue;
                      outputPage.drawText(compatibleText, {
                        x: Math.min(lowerLeft[0], upperRight[0]),
                        y: Math.min(lowerLeft[1], upperRight[1]),
                        size: fontSize,
                        font: outputFont,
                        opacity: 0,
                      });
                      continue;
                    }
                    outputPage.drawText(text, {
                      x: Math.min(lowerLeft[0], upperRight[0]),
                      y: Math.min(lowerLeft[1], upperRight[1]),
                      size: fontSize,
                      font: outputFont,
                      opacity: 0,
                    });
                  }
                }
              }
            } finally {
              canvas.width = 0;
              canvas.height = 0;
            }
            options.onProgress?.(
              (pageIndex + 1) / pagesToRecognize.length,
              `Processed page ${pageNumber} of ${totalPages}`,
            );
          }
        } finally {
          await worker.terminate();
        }

        const pagesSkipped = totalPages - pagesToRecognize.length;
        return {
          blob: pdfBlob(await output.save()),
          filename: `${safeBaseName(files[0].name)}-searchable.pdf`,
          message: `${pagesToRecognize.length} ${pagesToRecognize.length === 1 ? "scanned page was" : "scanned pages were"} made searchable${pagesSkipped ? `; ${pagesSkipped} existing text ${pagesSkipped === 1 ? "page was" : "pages were"} preserved` : ""}.`,
          ocr: { pagesProcessed: pagesToRecognize.length, pagesSkipped },
        };
      } finally {
        await pdfLoadingTask.destroy();
      }
    }
    default:
      throw new Error("This tool is not available yet.");
  }
}
