"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { ArrowDown, ArrowDownToLine, ArrowUp, Check, FileText, LoaderCircle, Plus, RotateCcw, Trash2, UploadCloud } from "lucide-react";
import type { ToolDefinition } from "@/lib/tools";
import { processFiles, type ProcessedFile } from "@/lib/process-pdf";
import { getEmptyPendingFiles, getPendingFiles, setPendingFiles, subscribePendingFiles } from "@/lib/pending-files";

const MAX_FILE_BYTES = 50 * 1024 * 1024;

function acceptsFile(file: File, accept: string) {
  const allowed = accept.split(",").map((value) => value.trim().toLowerCase());
  return allowed.some((value) =>
    value.startsWith(".")
      ? file.name.toLowerCase().endsWith(value)
      : file.type.toLowerCase() === value,
  );
}

export function ToolWorkspace({ tool }: { tool: Omit<ToolDefinition, "icon"> }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const files = useSyncExternalStore(subscribePendingFiles, getPendingFiles, getEmptyPendingFiles);
  const [pageRange, setPageRange] = useState("1");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ProcessedFile | null>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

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
    setPendingFiles(combined);
  }

  async function runTool() {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      setResult(await processFiles(tool, files, pageRange));
      setPendingFiles([]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The file could not be processed.");
    } finally {
      setBusy(false);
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
    if (inputRef.current) inputRef.current.value = "";
  }

  function moveFile(index: number, offset: number) {
    const target = index + offset;
    if (target < 0 || target >= files.length) return;
    const reordered = [...files];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setPendingFiles(reordered);
  }

  return (
    <section className="workspace-card" aria-label={`${tool.name} workspace`}>
      {!result ? (
        <>
          <div
            className={`upload-zone ${dragging ? "upload-zone-active" : ""}`}
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              addFiles(event.dataTransfer.files);
            }}
          >
            <span className="upload-symbol"><UploadCloud size={25} /></span>
            <h2>Drop your {tool.category === "Convert PDF" && tool.slug === "jpg-to-pdf" ? "images" : "files"} here</h2>
            <p>Or choose from your device. Files stay on your device while processing.</p>
            <button className="button" type="button" onClick={() => inputRef.current?.click()}>
              <Plus size={17} /> Choose files
            </button>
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
            <span className="upload-hint">Up to 50 MB per file · {tool.multiple ? "Up to 20 files" : "1 file"}</span>
          </div>

          {files.length > 0 && (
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

          {error && <p className="inline-error" role="alert">{error}</p>}
          <div className="workspace-actions">
            {files.length > 1 && tool.multiple && (
              <span className="order-note">Files are processed in the order shown.</span>
            )}
            <button className="button process-button" type="button" onClick={runTool} disabled={!files.length || busy}>
              {busy ? <><LoaderCircle className="spin" size={18} /> Processing on this device…</> : <>Process {tool.name} <span aria-hidden="true">→</span></>}
            </button>
          </div>
          {busy && <p className="processing-note" role="status">Processing locally in your browser. Larger files may take a moment.</p>}
        </>
      ) : (
        <div className="result-state" role="status">
          <span className="success-mark"><Check size={25} /></span>
          <span className="eyebrow">PROCESSING COMPLETE</span>
          <h2>Your file is ready.</h2>
          <p>{result.message}</p>
          <div className="result-file">
            <FileText size={20} />
            <strong>{result.filename}</strong>
            <span>{(result.blob.size / (1024 * 1024)).toFixed(2)} MB</span>
          </div>
          <button className="button" type="button" onClick={downloadResult}><ArrowDownToLine size={17} /> Download file</button>
          <button className="text-button start-again" type="button" onClick={reset}><RotateCcw size={15} /> Process another file</button>
        </div>
      )}
      <div className="workspace-privacy"><span className="privacy-dot" /> Private by design <span>·</span> Your files never leave this browser</div>
    </section>
  );
}
