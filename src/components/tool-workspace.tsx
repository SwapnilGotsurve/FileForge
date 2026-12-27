"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowDown, ArrowDownToLine, ArrowUp, Check, Eye, EyeOff, FileText, Image as ImageIcon, Link2, LoaderCircle, Plus, RotateCcw, ScanText, Trash2, Unlink2, UploadCloud } from "lucide-react";
import type { ToolDefinition } from "@/lib/tools";
import { processFiles, type ImageOutputFormat, type ProcessedFile } from "@/lib/process-pdf";
import { saveHistoryEntry } from "@/lib/history";
import { getEmptyPendingFiles, getPendingFiles, setPendingFiles, subscribePendingFiles } from "@/lib/pending-files";

const MAX_FILE_BYTES = 50 * 1024 * 1024;

function reportServiceUsage(service: string) {
  void fetch("/api/analytics/usage", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ service }),
  }).then((response) => {
    if (!response.ok) console.warn(`Aggregate usage report failed (${response.status}).`);
  }).catch((error: unknown) => {
    console.warn("Aggregate usage report could not reach the server:", error instanceof Error ? error.name : "UnknownError");
  });
}

function acceptsFile(file: File, accept: string) {
  const allowed = accept.split(",").map((value) => value.trim().toLowerCase());
  return allowed.some((value) =>
    value.startsWith(".")
      ? file.name.toLowerCase().endsWith(value)
      : file.type.toLowerCase() === value,
  );
}

function ImagePreview({
  file,
  onDimensions,
  onError,
  onRemove,
}: {
  file: File;
  onDimensions: (width: number, height: number) => void;
  onError: () => void;
  onRemove: () => void;
}) {
  const previewRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const preview = previewRef.current;
    if (!preview) return;
    const url = URL.createObjectURL(file);
    preview.src = url;
    return () => {
      preview.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [file]);

  return (
    <div className="image-preview-card">
      <div className="image-preview-frame">
        {/* Local blob previews should bypass Next's remote image optimizer. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={previewRef} alt="" onLoad={(event) => onDimensions(event.currentTarget.naturalWidth, event.currentTarget.naturalHeight)} onError={onError} />
      </div>
      <div className="image-preview-details">
        <strong>{file.name}</strong>
        <small>{file.size < 1024 * 1024 ? `${Math.max(1, Math.round(file.size / 1024))} KB` : `${(file.size / (1024 * 1024)).toFixed(2)} MB`}</small>
        <button className="icon-button subtle-icon" type="button" aria-label="Remove selected image" onClick={onRemove}><Trash2 size={16} /></button>
      </div>
    </div>
  );
}

export function ToolWorkspace({ tool, userId }: { tool: Omit<ToolDefinition, "icon">; userId?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const files = useSyncExternalStore(subscribePendingFiles, getPendingFiles, getEmptyPendingFiles);
  const [pageRange, setPageRange] = useState("1");
  const [compressionTargetMB, setCompressionTargetMB] = useState("");
  const [pdfPassword, setPdfPassword] = useState("");
  const [pdfPasswordConfirmation, setPdfPasswordConfirmation] = useState("");
  const [showPdfPassword, setShowPdfPassword] = useState(false);
  const [showPdfPasswordConfirmation, setShowPdfPasswordConfirmation] = useState(false);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);
  const [imageWidth, setImageWidth] = useState("");
  const [imageHeight, setImageHeight] = useState("");
  const [keepImageAspectRatio, setKeepImageAspectRatio] = useState(true);
  const [imageQuality, setImageQuality] = useState(82);
  const [imageFormat, setImageFormat] = useState<ImageOutputFormat>("webp");
  const [busy, setBusy] = useState(false);
  const [ocrLanguage, setOcrLanguage] = useState<"eng" | "spa" | "fra" | "deu" | "ita" | "por">("eng");
  const [processingProgress, setProcessingProgress] = useState<{ progress: number; status: string } | null>(null);
  const [result, setResult] = useState<ProcessedFile | null>(null);
  const [error, setError] = useState("");
  const [historyWarning, setHistoryWarning] = useState("");
  const [dragging, setDragging] = useState(false);

  function formatFileSize(bytes: number) {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  const usesCompressionTarget = ["compress-pdf", "compress-image"].includes(tool.slug);
  const compressionTargetValue = Number(compressionTargetMB);
  const compressionTargetValid =
    !usesCompressionTarget ||
    (files.length > 0 &&
      Number.isFinite(compressionTargetValue) &&
      compressionTargetValue > 0 &&
      compressionTargetValue <= files[0].size / 1_000_000);
  const pdfPasswordBytes = new TextEncoder().encode(pdfPassword).byteLength;
  const protectPasswordValid =
    tool.slug !== "protect-pdf" ||
    (pdfPassword.length > 0 &&
      pdfPasswordBytes <= 127 &&
      pdfPassword === pdfPasswordConfirmation);
  const unlockPasswordValid = tool.slug !== "unlock-pdf" || pdfPassword.length > 0;
  const isImageTool = ["compress-image", "resize-image", "convert-image"].includes(tool.slug);
  const imageWidthValue = Number(imageWidth);
  const imageHeightValue = Number(imageHeight);
  const outputImageWidth = tool.slug === "resize-image" ? imageWidthValue : imageDimensions?.width ?? 0;
  const outputImageHeight = tool.slug === "resize-image" ? imageHeightValue : imageDimensions?.height ?? 0;
  const imageDimensionsValid =
    !isImageTool ||
    (imageDimensions !== null &&
      Number.isSafeInteger(imageWidthValue) &&
      Number.isSafeInteger(imageHeightValue) &&
      outputImageWidth > 0 &&
      outputImageHeight > 0 &&
      outputImageWidth <= 12_000 &&
      outputImageHeight <= 12_000 &&
      outputImageWidth * outputImageHeight <= 40_000_000);
  const hasOptionsAside =
    files.length > 0 &&
    (isImageTool || ["split-pdf", "compress-pdf", "protect-pdf", "unlock-pdf", "ocr-pdf"].includes(tool.slug));

  function setCompressionTargetFromPercent(percent: number) {
    if (!files[0]) return;
    const targetBytes = Math.round(files[0].size * percent / 100);
    setCompressionTargetMB((targetBytes / 1_000_000).toFixed(6));
  }

  function addFiles(incoming: FileList | File[]) {
    setError("");
    setResult(null);
    const selected = Array.from(incoming);
    const invalid = selected.find((file) => !acceptsFile(file, tool.accept));
    if (invalid) {
      setError(`${invalid.name} is not a supported file type.`);
      return;
    }
    const tooLarge = selected.find((file) => file.size > MAX_FILE_BYTES);
    if (tooLarge) {
      setError(`${tooLarge.name} is larger than the 50 MB per-file limit.`);
      return;
    }
    const combined = tool.multiple ? [...files, ...selected] : selected.slice(0, 1);
    if (combined.length > 20) {
      setError("You can add up to 20 files at a time.");
      return;
    }
    if (tool.slug === "compress-pdf" && combined[0]) {
      setCompressionTargetMB((combined[0].size / 1_000_000).toFixed(6));
    }
    if (tool.slug === "compress-image" && combined[0]) {
      setCompressionTargetMB((combined[0].size * 0.75 / 1_000_000).toFixed(6));
    }
    if (isImageTool) {
      setImageDimensions(null);
      setImageWidth("");
      setImageHeight("");
      setImageQuality(tool.slug === "resize-image" ? 92 : 82);
      const extension = combined[0]?.name.toLowerCase().split(".").pop();
      setImageFormat(tool.slug === "convert-image" && extension === "webp" ? "jpeg" : "webp");
    }
    setPdfPassword("");
    setPdfPasswordConfirmation("");
    setShowPdfPassword(false);
    setShowPdfPasswordConfirmation(false);
    setPendingFiles(combined);
  }

  async function runTool() {
    setBusy(true);
    setProcessingProgress({ progress: 0, status: "Preparing your file" });
    setError("");
    setHistoryWarning("");
    setResult(null);
    try {
      const processed = await processFiles(tool, files, {
        pageRange,
        pdfPassword,
        pdfPasswordConfirmation,
        ocrLanguage,
        imageWidth: imageWidthValue,
        imageHeight: imageHeightValue,
        imageQuality,
        imageFormat,
        onProgress: (progress, status) => setProcessingProgress({ progress, status }),
        compressionTargetBytes: usesCompressionTarget && compressionTargetValid
          ? Math.round(compressionTargetValue * 1_000_000)
          : undefined,
      });
      setResult(processed);
      reportServiceUsage(tool.slug);
      setPdfPassword("");
      setPdfPasswordConfirmation("");
      if (userId) {
        try {
          saveHistoryEntry(userId, {
            id: crypto.randomUUID(),
            toolSlug: tool.slug,
            toolName: tool.name,
            createdAt: new Date().toISOString(),
            inputFiles: files.map(({ name, size }) => ({ name, size })),
            outputFilename: processed.filename,
            outputSize: processed.blob.size,
          });
        } catch {
          setHistoryWarning("Your file was processed, but this browser could not save its history.");
        }
      }
      setPendingFiles([]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The file could not be processed.");
    } finally {
      setBusy(false);
      setProcessingProgress(null);
    }
  }

  function downloadResult() {
    if (!result) return;
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = result.filename;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function reset() {
    setPendingFiles([]);
    setResult(null);
    setError("");
    setProcessingProgress(null);
    setPdfPassword("");
    setPdfPasswordConfirmation("");
    setShowPdfPassword(false);
    setShowPdfPasswordConfirmation(false);
    setImageDimensions(null);
    setImageWidth("");
    setImageHeight("");
    if (inputRef.current) inputRef.current.value = "";
  }

  function setWidth(value: string) {
    setImageWidth(value);
    const width = Number(value);
    if (keepImageAspectRatio && imageDimensions && Number.isSafeInteger(width) && width > 0) {
      setImageHeight(String(Math.max(1, Math.round(width * imageDimensions.height / imageDimensions.width))));
    }
  }

  function setHeight(value: string) {
    setImageHeight(value);
    const height = Number(value);
    if (keepImageAspectRatio && imageDimensions && Number.isSafeInteger(height) && height > 0) {
      setImageWidth(String(Math.max(1, Math.round(height * imageDimensions.width / imageDimensions.height))));
    }
  }

  function moveFile(index: number, offset: number) {
    const target = index + offset;
    if (target < 0 || target >= files.length) return;
    const reordered = [...files];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setPendingFiles(reordered);
  }

  return (
    <section className={`workspace-card ${isImageTool ? "workspace-image-card" : ""}`} aria-label={`${tool.name} workspace`}>
      {!result ? (
        <>
          <div className={`workspace-content ${hasOptionsAside ? "workspace-content-with-options" : ""}`}>
          <div className="workspace-upload-column">
          <div
            className={`upload-zone ${dragging ? "upload-zone-active" : ""} ${hasOptionsAside && !isImageTool ? "upload-zone-compact" : ""} ${isImageTool && files[0] ? "image-upload-zone-selected" : ""}`}
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              addFiles(event.dataTransfer.files);
            }}
          >
            {isImageTool && files[0] ? (
              <div className="image-source-toolbar">
                <span className="upload-symbol"><ImageIcon size={20} /></span>
                <div className="image-source-copy"><strong>Image ready</strong><small>Drop another image here or choose a replacement.</small></div>
                <button className="button button-secondary button-small" type="button" onClick={() => inputRef.current?.click()}>
                  <Plus size={15} /> Replace image
                </button>
              </div>
            ) : (
              <>
                <span className="upload-symbol"><UploadCloud size={25} /></span>
                <h2>{hasOptionsAside ? "PDF added" : `Drop your ${tool.slug === "jpg-to-pdf" ? "images" : "files"} here`}</h2>
                <p>{hasOptionsAside ? "Choose another PDF to replace this one." : "Or choose from your device. Files stay on your device while processing."}</p>
                <button className="button" type="button" onClick={() => inputRef.current?.click()}>
                  <Plus size={17} /> {hasOptionsAside ? "Choose another PDF" : "Choose files"}
                </button>
              </>
            )}
            <input
              ref={inputRef}
              type="file"
              accept={tool.accept}
              multiple={tool.multiple}
              className="visually-hidden"
              aria-label={`Choose files for ${tool.name}`}
              onChange={(event) => {
                if (event.target.files) addFiles(event.target.files);
                event.target.value = "";
              }}
            />
            {(!isImageTool || !files[0]) && <span className="upload-hint">{isImageTool ? "JPG · PNG · WebP · Up to 50 MB" : `Up to 50 MB per file · ${tool.multiple ? "Up to 20 files" : "1 file"}`}</span>}
          </div>

          {isImageTool && files[0] && (
            <ImagePreview
              file={files[0]}
              onDimensions={(width, height) => {
                setImageDimensions({ width, height });
                setImageWidth(String(width));
                setImageHeight(String(height));
              }}
              onError={() => {
                setImageDimensions(null);
                setError("This image could not be opened. Choose a valid JPG, PNG, or WebP image.");
              }}
              onRemove={reset}
            />
          )}

          {files.length > 0 && !(isImageTool && files.length === 1) && (
            <div className="selected-files">
              <div className="selected-heading">
                <strong>Your files <span className="file-count">{files.length}</span></strong>
                <button type="button" className="text-button" onClick={reset}>Clear all</button>
              </div>
              <ul className="file-list">
                {files.map((file, index) => (
                  <li className="file-row" key={`${file.name}-${file.lastModified}-${index}`}>
                    <span className="file-type-icon"><FileText size={18} /></span>
                    <span className="file-meta"><strong>{file.name}</strong><small>{(file.size / (1024 * 1024)).toFixed(2)} MB</small></span>
                    {tool.multiple && files.length > 1 && (
                      <>
                        <span className="file-order" aria-label={`File order ${index + 1}`}>{index + 1}</span>
                        <button
                          className="icon-button subtle-icon"
                          type="button"
                          aria-label={`Move ${file.name} up`}
                          disabled={index === 0}
                          onClick={() => moveFile(index, -1)}
                        ><ArrowUp size={15} /></button>
                        <button
                          className="icon-button subtle-icon"
                          type="button"
                          aria-label={`Move ${file.name} down`}
                          disabled={index === files.length - 1}
                          onClick={() => moveFile(index, 1)}
                        ><ArrowDown size={15} /></button>
                      </>
                    )}
                    <button
                      className="icon-button subtle-icon"
                      type="button"
                      aria-label={`Remove ${file.name}`}
                      onClick={() => setPendingFiles(files.filter((_, fileIndex) => fileIndex !== index))}
                    ><Trash2 size={17} /></button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          </div>
          <div className="workspace-options-column">
          {isImageTool && files[0] && (
            <div className="image-tool-panel">
              <div className="ocr-panel-heading">
                <span className="password-panel-icon"><ImageIcon size={19} /></span>
                <div>
                  <h2>{tool.name} settings</h2>
                  <p>{imageDimensions
                    ? `${imageDimensions.width.toLocaleString()} × ${imageDimensions.height.toLocaleString()} px · Original dimensions`
                    : "Loading image dimensions…"}</p>
                </div>
              </div>

              {tool.slug === "resize-image" && (
                <>
                  <div className="image-dimension-grid">
                    <label className="password-field-label" htmlFor="image-width">
                      Width (px)
                      <input id="image-width" className="text-input" type="number" min="1" max="12000" step="1" inputMode="numeric" value={imageWidth} disabled={busy || !imageDimensions} onChange={(event) => setWidth(event.target.value)} />
                    </label>
                    <label className="password-field-label" htmlFor="image-height">
                      Height (px)
                      <input id="image-height" className="text-input" type="number" min="1" max="12000" step="1" inputMode="numeric" value={imageHeight} disabled={busy || !imageDimensions} onChange={(event) => setHeight(event.target.value)} />
                    </label>
                  </div>
                  <button
                    className={`image-ratio-button ${keepImageAspectRatio ? "image-ratio-locked" : ""}`}
                    type="button"
                    aria-pressed={keepImageAspectRatio}
                    disabled={busy || !imageDimensions}
                    onClick={() => {
                      const nextValue = !keepImageAspectRatio;
                      setKeepImageAspectRatio(nextValue);
                      if (nextValue && imageDimensions) {
                        const width = Number(imageWidth);
                        if (Number.isSafeInteger(width) && width > 0) {
                          setImageHeight(String(Math.max(1, Math.round(width * imageDimensions.height / imageDimensions.width))));
                        }
                      }
                    }}
                  >
                    {keepImageAspectRatio ? <Link2 size={15} /> : <Unlink2 size={15} />}
                    {keepImageAspectRatio ? "Keep proportions" : "Proportions unlocked"}
                  </button>
                  {!imageDimensionsValid && imageDimensions && (
                    <p className="inline-error" role="alert">{tool.slug === "resize-image"
                      ? "Use dimensions up to 12,000 px per side and 40 megapixels total."
                      : "This image exceeds the supported size of 12,000 px per side or 40 megapixels."}</p>
                  )}
                  {tool.slug !== "resize-image" && !imageDimensions && <p className="image-tool-note" role="status">Reading image dimensions…</p>}
                  {files[0].type !== "image/png" && !files[0].name.toLowerCase().endsWith(".png") ? (
                    <label className="password-field-label" htmlFor="image-quality">
                      <span className="image-quality-heading"><span>Output quality</span><span className="image-quality-value">{imageQuality}%</span></span>
                      <input id="image-quality" className="compression-range" type="range" min="40" max="100" step="1" value={imageQuality} disabled={busy} onChange={(event) => setImageQuality(Number(event.target.value))} aria-valuetext={`${imageQuality}%`} />
                      <span className="image-quality-scale"><span>Smaller file</span><span>Higher quality</span></span>
                    </label>
                  ) : <p className="image-tool-note">PNG is lossless, so output quality is preserved.</p>}
                  <p className="image-tool-note">The original image stays untouched. Resizing keeps its current JPG, PNG, or WebP format.</p>
                </>
              )}

              {(tool.slug === "compress-image" || tool.slug === "convert-image") && (
                <>
                  <label className="password-field-label" htmlFor="image-format">
                    Output format
                    <select id="image-format" className="text-input" value={imageFormat} disabled={busy} onChange={(event) => setImageFormat(event.target.value as ImageOutputFormat)}>
                      <option value="webp">WebP · smaller files, transparency supported</option>
                      <option value="jpeg">JPG · works everywhere, no transparency</option>
                      <option value="png">PNG · lossless, transparency supported</option>
                    </select>
                  </label>
                  {tool.slug === "convert-image" && (
                    <label className="password-field-label" htmlFor="image-quality">
                      <span className="image-quality-heading"><span>Quality</span><span className="image-quality-value">{imageFormat === "png" ? "Lossless" : `${imageQuality}%`}</span></span>
                      <input id="image-quality" className="compression-range" type="range" min="40" max="100" step="1" value={imageQuality} disabled={busy || imageFormat === "png"} onChange={(event) => setImageQuality(Number(event.target.value))} aria-valuetext={imageFormat === "png" ? "Lossless PNG" : `${imageQuality}%`} />
                      <span className="image-quality-scale"><span>Smaller file</span><span>Higher quality</span></span>
                    </label>
                  )}
                  {imageFormat === "jpeg" && <p className="image-tool-note">JPG does not support transparency. Transparent areas will have a white background.</p>}
                  {imageFormat === "png" && tool.slug === "convert-image" && <p className="image-tool-note">PNG is lossless. The quality control is disabled because PNG ignores quality settings.</p>}
                  {imageFormat === "png" && tool.slug === "compress-image" && <p className="image-tool-note">PNG is lossless, so reducing quality will not help reach a smaller target.</p>}
                  {tool.slug === "compress-image" && imageFormat !== "png" && <p className="image-tool-note">The target size below adjusts output quality automatically to preserve as much detail as possible.</p>}
                </>
              )}
            </div>
          )}

          {tool.slug === "split-pdf" && files.length > 0 && (
            <label className="field-label" htmlFor="page-range">
              Pages to extract
              <input
                id="page-range"
                className="text-input"
                value={pageRange}
                onChange={(event) => setPageRange(event.target.value)}
                placeholder="For example, 2-5"
                aria-describedby="page-range-hint"
              />
              <small id="page-range-hint">Enter one page or a continuous range, such as 2-5.</small>
            </label>
          )}

          {usesCompressionTarget && files.length > 0 && (
            <div className="compression-panel">
              <div className="compression-heading">
                <div>
                  <strong>Target {tool.slug === "compress-image" ? "image" : "PDF"} size</strong>
                  <p>Set a target below the original size, or adjust it with the range.</p>
                </div>
              </div>
              <div className="compression-original">
                <label htmlFor="compression-target">Target size (MB)</label>
                <span>Original {tool.slug === "compress-image" ? "image" : "PDF"}: <strong>{formatFileSize(files[0].size)}</strong></span>
              </div>
              <input
                id="compression-target"
                className="text-input compression-target-input"
                type="number"
                min={Math.min(tool.slug === "compress-image" ? 0.000001 : 0.001, files[0].size / 1_000_000)}
                max={files[0].size / 1_000_000}
                step="0.000001"
                inputMode="decimal"
                value={compressionTargetMB}
                aria-label={`Target compressed ${tool.slug === "compress-image" ? "image" : "PDF"} size in megabytes`}
                aria-describedby="compression-hint"
                disabled={busy}
                onChange={(event) => setCompressionTargetMB(event.target.value)}
              />
              <input
                id="compression-target-range"
                className="compression-range"
                type="range"
                min="1"
                max="100"
                step="0.1"
                value={files[0].size > 0 && Number.isFinite(compressionTargetValue)
                  ? Math.min(100, Math.max(1, compressionTargetValue * 1_000_000 / files[0].size * 100))
                  : 100}
                aria-label={`Target ${tool.slug === "compress-image" ? "image" : "PDF"} size range`}
                aria-valuetext={`${Math.round(compressionTargetValue * 1_000_000)} bytes`}
                aria-describedby="compression-hint"
                disabled={busy}
                onChange={(event) => setCompressionTargetFromPercent(Number(event.target.value))}
              />
              <div className="compression-scale" aria-hidden="true">
                <span>1% of original</span>
                <span>Original size</span>
              </div>
              {!compressionTargetValid && (
                <p className="inline-error" role="alert">Enter a target greater than 0 and no larger than the original file size.</p>
              )}
              <p className="compression-note" id="compression-hint">
                {tool.slug === "compress-image"
                  ? imageFormat === "png"
                    ? "PNG is lossless, so the target may not be reachable by reducing quality. Switch to JPG or WebP for stronger compression."
                    : "FileForge automatically selects the highest supported image quality that reaches your target. Very small targets may require visible quality loss."
                  : "FileForge first tries lossless optimization. If it cannot reach your target, it uses high-quality page images; this can remove selectable text, links, and forms. Very small targets may not be achievable without substantial quality loss."}
              </p>
            </div>
          )}

          {tool.slug === "protect-pdf" && files.length > 0 && (
            <div className="password-tool-panel">
              <div className="password-panel-heading">
                <span className="password-panel-icon"><EyeOff size={18} /></span>
                <div>
                  <h2>Protect your PDF</h2>
                  <p>Set a password required to open this file.</p>
                </div>
              </div>
              <label className="password-field-label" htmlFor="protect-pdf-password">
                Create password
                <span className="password-field-wrap">
                  <input
                    id="protect-pdf-password"
                    className="text-input password-field-input"
                    type={showPdfPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={pdfPassword}
                    onChange={(event) => setPdfPassword(event.target.value)}
                    disabled={busy}
                    aria-describedby="protect-pdf-password-hint"
                  />
                  <button
                    className="password-visibility-button"
                    type="button"
                    onClick={() => setShowPdfPassword(!showPdfPassword)}
                    aria-label={showPdfPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPdfPassword}
                  >{showPdfPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                </span>
              </label>
              <small className="password-field-hint" id="protect-pdf-password-hint">
                Choose any password you prefer (up to 127 UTF-8 bytes). It is processed here and never saved.
              </small>
              <label className="password-field-label" htmlFor="protect-pdf-confirm-password">
                Confirm password
                <span className="password-field-wrap">
                  <input
                    id="protect-pdf-confirm-password"
                    className="text-input password-field-input"
                    type={showPdfPasswordConfirmation ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={pdfPasswordConfirmation}
                    onChange={(event) => setPdfPasswordConfirmation(event.target.value)}
                    disabled={busy}
                  />
                  <button
                    className="password-visibility-button"
                    type="button"
                    onClick={() => setShowPdfPasswordConfirmation(!showPdfPasswordConfirmation)}
                    aria-label={showPdfPasswordConfirmation ? "Hide confirmation password" : "Show confirmation password"}
                    aria-pressed={showPdfPasswordConfirmation}
                  >{showPdfPasswordConfirmation ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                </span>
              </label>
              {pdfPassword && pdfPasswordBytes > 127 && (
                <p className="inline-error" role="alert">The password must be 127 UTF-8 bytes or fewer.</p>
              )}
              {pdfPasswordConfirmation && pdfPassword !== pdfPasswordConfirmation && (
                <p className="inline-error" role="alert">The passwords do not match yet.</p>
              )}
              <div className="password-security-note" role="note">
                <strong>AES-256 encryption</strong>
                <span>Your PDF content stays intact. FileForge cannot recover a forgotten password.</span>
              </div>
            </div>
          )}

          {tool.slug === "unlock-pdf" && files.length > 0 && (
            <div className="password-tool-panel">
              <div className="password-panel-heading">
                <span className="password-panel-icon"><Eye size={18} /></span>
                <div>
                  <h2>Remove PDF password</h2>
                  <p>Enter the password you already use to open this PDF.</p>
                </div>
              </div>
              <label className="password-field-label" htmlFor="unlock-pdf-password">
                PDF password
                <span className="password-field-wrap">
                  <input
                    id="unlock-pdf-password"
                    className="text-input password-field-input"
                    type={showPdfPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={pdfPassword}
                    onChange={(event) => setPdfPassword(event.target.value)}
                    disabled={busy}
                    aria-describedby="unlock-pdf-password-hint"
                  />
                  <button
                    className="password-visibility-button"
                    type="button"
                    onClick={() => setShowPdfPassword(!showPdfPassword)}
                    aria-label={showPdfPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPdfPassword}
                  >{showPdfPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                </span>
              </label>
              <small className="password-field-hint" id="unlock-pdf-password-hint">
                This removes encryption only when you know the correct password. It does not crack or bypass passwords.
              </small>
              <div className="password-security-note" role="note">
                <strong>Private by design</strong>
                <span>The password and PDF are processed locally in your browser and are not uploaded.</span>
              </div>
            </div>
          )}
          {tool.slug === "ocr-pdf" && files.length > 0 && (
            <div className="ocr-panel">
              <div className="ocr-panel-heading">
                <span className="password-panel-icon"><ScanText size={19} /></span>
                <div>
                  <h2>Searchable text</h2>
                  <p>OCR scans each page and keeps existing selectable text intact.</p>
                </div>
              </div>
              <label className="password-field-label" htmlFor="ocr-language">
                Document language
                <select
                  id="ocr-language"
                  className="text-input"
                  value={ocrLanguage}
                  onChange={(event) => setOcrLanguage(event.target.value as typeof ocrLanguage)}
                  disabled={busy}
                >
                  <option value="eng">English</option>
                  <option value="spa">Spanish</option>
                  <option value="fra">French</option>
                  <option value="deu">German</option>
                  <option value="ita">Italian</option>
                  <option value="por">Portuguese</option>
                </select>
              </label>
              <p className="ocr-note">The language pack downloads from the OCR provider on first use. Your PDF stays on this device and is never uploaded.</p>
            </div>
          )}
          </div>
          </div>

          {error && <p className="inline-error" role="alert">{error}</p>}
          <div className="workspace-actions">
            {files.length > 1 && tool.multiple && (
              <span className="order-note">Files are processed in the order shown.</span>
            )}
            <button className="button process-button" type="button" onClick={runTool} disabled={!files.length || busy || !compressionTargetValid || !protectPasswordValid || !unlockPasswordValid || !imageDimensionsValid}>
              {busy ? <><LoaderCircle className="spin" size={18} /> Processing on this device…</> : <>Process {tool.name} <span aria-hidden="true">→</span></>}
            </button>
          </div>
          {busy && <p className="processing-note" role="status">Processing locally in your browser. Larger files may take a moment.</p>}
          {busy && tool.slug === "ocr-pdf" && processingProgress && (
            <div className="ocr-progress" role="status" aria-live="polite">
              <div className="ocr-progress-label">
                <span>{processingProgress.status}</span>
                <span>{Math.round(processingProgress.progress * 100)}%</span>
              </div>
              <progress value={processingProgress.progress} max="1" aria-label="OCR processing progress" />
            </div>
          )}
        </>
      ) : (
        <div className="result-state" role="status">
          <span className="success-mark"><Check size={25} /></span>
          <span className="eyebrow">PROCESSING COMPLETE</span>
          <h2>Your file is ready.</h2>
          <p>{result.message}</p>
          {result.compression && (
            <div className="compression-comparison" aria-label="Compression results" aria-live="polite">
              <div>
                <span>Before</span>
                <strong>{formatFileSize(result.compression.originalSize)}</strong>
              </div>
              <span className="compression-arrow" aria-hidden="true">→</span>
              <div>
                <span>After</span>
                <strong>{formatFileSize(result.compression.outputSize)}</strong>
              </div>
              <div className="compression-target-result">
                <span>Target</span>
                <strong>{formatFileSize(result.compression.targetSize)}</strong>
              </div>
              <span className={`compression-saved ${result.compression.targetReached ? "" : "compression-not-reached"}`}>
                {result.compression.targetReached
                  ? `${result.compression.savedPercent}% smaller · target reached`
                  : `Target ${formatFileSize(result.compression.targetSize)} not reached · best quality kept`}
              </span>
            </div>
          )}
          {result.image && (
            <div className="image-result-comparison" aria-label="Image processing results">
              <div><span>Dimensions</span><strong>{result.image.width.toLocaleString()} × {result.image.height.toLocaleString()} px</strong></div>
              <div><span>Before</span><strong>{formatFileSize(result.image.originalSize)}</strong></div>
              <div><span>After</span><strong>{formatFileSize(result.image.outputSize)}</strong></div>
              {result.image.targetSize !== undefined && (
                <>
                  <div><span>Target</span><strong>{formatFileSize(result.image.targetSize)}</strong></div>
                  <strong className={`image-result-saved ${result.image.targetReached ? "" : "compression-not-reached"}`}>
                    {result.image.targetReached
                      ? `${result.image.savedPercent}% smaller · target reached${result.image.quality ? ` · ${result.image.quality}% quality` : ""}`
                      : "Target not reached · best available quality kept"}
                  </strong>
                </>
              )}
            </div>
          )}
          <div className="result-file">
            <FileText size={20} />
            <strong>{result.filename}</strong>
            <span>{(result.blob.size / (1024 * 1024)).toFixed(2)} MB</span>
          </div>
          <button className="button" type="button" onClick={downloadResult}><ArrowDownToLine size={17} /> Download file</button>
          {historyWarning && <p className="processing-note" role="status">{historyWarning}</p>}
          <button className="text-button start-again" type="button" onClick={reset}><RotateCcw size={15} /> Process another file</button>
        </div>
      )}
      <div className="workspace-privacy"><span className="privacy-dot" /> Private by design <span>·</span> Your files never leave this browser</div>
    </section>
  );
}
