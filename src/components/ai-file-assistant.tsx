"use client";

import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clipboard,
  FileImage,
  FileText,
  LoaderCircle,
  LockKeyhole,
  RotateCcw,
  Sparkles,
  UploadCloud,
  WandSparkles,
  X,
} from "lucide-react";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ACCEPTED_EXTENSIONS = new Set(["pdf", "docx", "txt", "md", "csv", "json", "png", "jpg", "jpeg"]);
const ACCEPT_ATTRIBUTE = ".pdf,.docx,.txt,.md,.csv,.json,.png,.jpg,.jpeg";
const PROMPT_EXAMPLES = [
  "Summarize the key points",
  "Rewrite this in a clearer tone",
  "Extract the action items",
];

function getFileExtension(file: File) {
  return file.name.toLowerCase().split(".").pop() ?? "";
}

function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object");
}

function safePdfText(value: string, font: Awaited<ReturnType<PDFDocument["embedFont"]>>) {
  const replacements: Record<string, string> = {
    "\u2018": "'",
    "\u2019": "'",
    "\u201c": "\"",
    "\u201d": "\"",
    "\u2013": "-",
    "\u2014": "-",
    "\u2026": "...",
    "\u2022": "-",
  };
  return Array.from(value, (character) => {
    const replacement = replacements[character] ?? character;
    try {
      font.encodeText(replacement);
      return replacement;
    } catch {
      return "?";
    }
  }).join("");
}

async function createResultPdf(text: string, fileName: string) {
  const document = await PDFDocument.create();
  const bodyFont = await document.embedFont(StandardFonts.Helvetica);
  const titleFont = await document.embedFont(StandardFonts.HelveticaBold);
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 54;
  const bodySize = 10.5;
  const bodyLineHeight = 15;
  const safeText = safePdfText(text, bodyFont);
  let page = document.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  page.drawText("FileForge AI result", {
    x: margin,
    y,
    size: 17,
    font: titleFont,
    color: rgb(0.12, 0.32, 0.29),
  });
  y -= 25;
  page.drawText(safePdfText(fileName.slice(0, 100), bodyFont), {
    x: margin,
    y,
    size: 9,
    font: bodyFont,
    color: rgb(0.38, 0.43, 0.42),
  });
  y -= 31;

  const addLine = (line: string) => {
    if (y < margin) {
      page = document.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
    page.drawText(line || " ", { x: margin, y, size: bodySize, font: bodyFont });
    y -= bodyLineHeight;
  };

  for (const paragraph of safeText.split(/\r?\n/)) {
    if (!paragraph.trim()) {
      y -= bodyLineHeight / 2;
      continue;
    }
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (bodyFont.widthOfTextAtSize(candidate, bodySize) <= pageWidth - margin * 2) {
        line = candidate;
        continue;
      }
      if (line) addLine(line);
      line = "";
      for (const character of word) {
        const next = line + character;
        if (bodyFont.widthOfTextAtSize(next, bodySize) > pageWidth - margin * 2 && line) {
          addLine(line);
          line = character;
        } else {
          line = next;
        }
      }
    }
    if (line) addLine(line);
    y -= bodyLineHeight / 2;
  }

  document.setTitle("FileForge AI result");
  const savedBytes = await document.save();
  const blobBytes = new ArrayBuffer(savedBytes.byteLength);
  new Uint8Array(blobBytes).set(savedBytes);
  return new Blob([blobBytes], { type: "application/pdf" });
}

export function AIFileAssistant() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [prompt, setPrompt] = useState("");
  const [consent, setConsent] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");

  function chooseFile(candidate?: File) {
    setError("");
    setResult("");
    setCopyState("idle");
    if (!candidate) return;
    if (!ACCEPTED_EXTENSIONS.has(getFileExtension(candidate))) {
      setError("Choose a PDF, DOCX, TXT, MD, CSV, JSON, PNG, or JPG file.");
      return;
    }
    if (candidate.size === 0 || candidate.size > MAX_FILE_BYTES) {
      setError("Choose a non-empty file under 10 MB.");
      return;
    }
    setFile(candidate);
  }

  function removeFile() {
    setFile(null);
    setConsent(false);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  async function runAssistant() {
    if (!file || !prompt.trim() || !consent || busy) return;
    setBusy(true);
    setError("");
    setResult("");
    setCopyState("idle");

    try {
      const form = new FormData();
      form.set("file", file);
      form.set("prompt", prompt.trim());
      form.set("consent", "true");
      const response = await fetch("/api/ai/process", { method: "POST", body: form });
      const payload: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : "The file could not be processed. Please try again.",
        );
      }
      if (!isRecord(payload) || typeof payload.result !== "string" || !payload.result.trim()) {
        throw new Error("Google Gemini returned an invalid result. Please try again.");
      }
      setResult(payload.result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The file could not be processed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copyResult() {
    try {
      await navigator.clipboard.writeText(result);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  async function downloadResult() {
    try {
      const baseName = file?.name.replace(/\.[^.]+$/, "").replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "") || "file";
      const pdf = await createResultPdf(result, file?.name ?? "Your document");
      const url = URL.createObjectURL(pdf);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${baseName}-ai-result.pdf`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch {
      setError("Could not create the PDF download. You can still copy your result.");
    }
  }

  function startOver() {
    setFile(null);
    setResult("");
    setError("");
    setConsent(false);
    setCopyState("idle");
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <main className="page-shell ai-page">
      <section className="ai-hero">
        <div className="ai-hero-copy">
          <span className="eyebrow"><Sparkles size={13} /> YOUR FILE, YOUR INSTRUCTIONS</span>
          <h1>Give your files<br />a little <span>AI magic.</span></h1>
          <p>Upload a document or image, tell Google Gemini what you need, and get a useful result you can copy or download as a PDF.</p>
          <div className="ai-hero-meta">
            <span><CheckCircle2 size={15} /> PDF, Word, text & images</span>
            <span><LockKeyhole size={14} /> You choose when to send</span>
          </div>
        </div>
        <div className="ai-hero-art" aria-hidden="true">
          <div className="ai-art-glow" />
          <div className="ai-art-file"><FileText size={33} /><span>YOUR FILE</span><i /><i /><i /></div>
          <div className="ai-art-sparkle"><WandSparkles size={24} /></div>
          <div className="ai-art-output"><Sparkles size={15} /> Made just for you</div>
        </div>
      </section>

      <section className="ai-workspace" aria-label="AI file assistant">
        {!result ? (
          <div className="ai-workspace-grid">
            <div className="ai-input-column">
              <div className="ai-section-heading">
                <span className="ai-step">01</span>
                <div><h2>Start with a file</h2><p>One file at a time · up to 10 MB</p></div>
              </div>

              {file ? (
                <div className="ai-selected-file">
                  <span className="ai-file-icon">
                    {["png", "jpg", "jpeg"].includes(getFileExtension(file))
                      ? <FileImage size={21} />
                      : <FileText size={21} />}
                  </span>
                  <span className="ai-file-details"><strong>{file.name}</strong><small>{formatSize(file.size)}</small></span>
                  <button
                    className="icon-button"
                    type="button"
                    onClick={removeFile}
                    aria-label="Remove selected file"
                    disabled={busy}
                  ><X size={18} /></button>
                </div>
              ) : (
                <div
                  className={`ai-dropzone ${dragging ? "ai-dropzone-active" : ""}`}
                  onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDragging(false);
                    chooseFile(event.dataTransfer.files[0]);
                  }}
                >
                  <span className="ai-upload-icon"><UploadCloud size={24} /></span>
                  <strong>Drop your file here</strong>
                  <span>or choose one from your device</span>
                  <button className="button button-secondary" type="button" onClick={() => inputRef.current?.click()}>
                    Browse files
                  </button>
                  <input
                    ref={inputRef}
                    className="visually-hidden"
                    type="file"
                    accept={ACCEPT_ATTRIBUTE}
                    aria-label="Choose a file for the AI assistant"
                    onChange={(event) => {
                      chooseFile(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                  <small>PDF · DOCX · TXT · MD · CSV · JSON · PNG · JPG</small>
                </div>
              )}

              <div className="ai-privacy-note">
                <LockKeyhole size={16} />
                <p>Your file is sent to Google Gemini only after you agree and submit. Gemini 4 Neon may require a paid API plan; Google charges for usage. If Neon is rate-limited, FileForge retries once with Gemini 4 Hydrogen. FileForge doesn’t save your file, prompt, or result.</p>
              </div>
            </div>

            <div className="ai-prompt-column">
              <div className="ai-section-heading">
                <span className="ai-step">02</span>
                <div><h2>What should Gemini do?</h2><p>Be specific. You can ask questions or request changes.</p></div>
              </div>
              <label className="ai-prompt-label" htmlFor="ai-prompt">Your instruction</label>
              <textarea
                id="ai-prompt"
                className="ai-prompt-input"
                value={prompt}
                maxLength={4_000}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="For example: Summarize this document in five clear bullet points…"
                disabled={busy}
              />
              <div className="ai-prompt-footer">
                <span>{prompt.length}/4,000</span>
                <span>Try an idea</span>
              </div>
              <div className="ai-prompt-chips">
                {PROMPT_EXAMPLES.map((example) => (
                  <button
                    key={example}
                    type="button"
                    className="ai-prompt-chip"
                    onClick={() => setPrompt(example)}
                    disabled={busy}
                  >{example}</button>
                ))}
              </div>
            </div>

            <div className="ai-submit-area">
              <label className="ai-consent">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(event) => setConsent(event.target.checked)}
                  disabled={busy}
                />
                <span>I agree to send this file and instruction to Google Gemini for AI processing.</span>
              </label>
              <button
                className="button ai-submit-button"
                type="button"
                onClick={runAssistant}
                disabled={!file || !prompt.trim() || !consent || busy}
              >
                {busy
                  ? <><LoaderCircle className="spin" size={18} /> Working on your file…</>
                  : <><Sparkles size={17} /> Create my result <span aria-hidden="true">→</span></>}
              </button>
              {busy && <p className="ai-progress-note" role="status" aria-live="polite">Sending your file securely to Google Gemini. Larger documents may take a moment.</p>}
            </div>
          </div>
        ) : (
          <div className="ai-result">
            <div className="ai-result-heading">
              <span className="ai-result-check"><Check size={22} /></span>
              <div><span className="eyebrow">YOUR RESULT IS READY</span><h2>Made from your file.</h2><p>Review it here, copy it, or save a PDF.</p></div>
            </div>
            <div className="ai-result-source"><FileText size={16} /><span>Based on <strong>{file?.name}</strong></span></div>
            <div className="ai-result-content">{result}</div>
            <div className="ai-result-actions">
              <button className="button" type="button" onClick={downloadResult}><FileText size={17} /> Download PDF</button>
              <button className="button button-secondary" type="button" onClick={copyResult}>
                {copyState === "copied" ? <Check size={17} /> : <Clipboard size={17} />}
                {copyState === "copied" ? "Copied" : "Copy result"}
              </button>
              <button className="text-button ai-start-over" type="button" onClick={startOver}><RotateCcw size={15} /> Start with another file</button>
            </div>
            {copyState === "failed" && <p className="ai-inline-note" role="status">Clipboard access was blocked. Select and copy the result above.</p>}
          </div>
        )}
        {error && <p className="ai-error" role="alert"><AlertCircle size={17} />{error}</p>}
      </section>

      {!result && (
        <section className="ai-how-it-works">
          <div><span className="eyebrow">A FEW THINGS TO KNOW</span><h2>Useful, with you in control.</h2></div>
          <div className="ai-promise-grid">
            <article><span>01</span><h3>Your instruction leads</h3><p>Ask for a summary, a rewrite, extracted details, or something tailored to your task.</p></article>
            <article><span>02</span><h3>You approve the upload</h3><p>The file and prompt go to Google Gemini only after you check the consent box and submit.</p></article>
            <article><span>03</span><h3>Keep what you need</h3><p>Copy the answer or download a clean PDF. FileForge doesn’t retain your input or result.</p></article>
          </div>
        </section>
      )}
    </main>
  );
}
