"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, UploadCloud } from "lucide-react";
import { setPendingFiles } from "@/lib/pending-files";

const MAX_FILE_BYTES = 50 * 1024 * 1024;

export function HeroUpload() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  function selectFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    if (!files.length) return;
    setPendingFiles([]);
    const unsupported = files.find((file) => {
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      const isJpeg =
        file.type === "image/jpeg" ||
        /\.(jpe?g)$/i.test(file.name);
      return !isPdf && !isJpeg;
    });
    if (unsupported) {
      setError(`${unsupported.name} is not supported yet. Choose a PDF or JPG image.`);
      return;
    }
    const tooLarge = files.find((file) => file.size > MAX_FILE_BYTES);
    if (tooLarge) {
      setError(`${tooLarge.name} is larger than the 50 MB per-file limit.`);
      return;
    }
    if (files.length > 20) {
      setError("Choose up to 20 files at a time.");
      return;
    }
    const allPdfs = files.every((file) => file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"));
    const allJpegs = files.every((file) => file.type === "image/jpeg" || /\.(jpe?g)$/i.test(file.name));
    if (!allPdfs && !allJpegs) {
      setError("Choose PDFs or JPG images of the same type at a time.");
      return;
    }
    setError("");
    setPendingFiles(files);
    router.push(allPdfs ? (files.length > 1 ? "/tools/merge-pdf" : "/tools/split-pdf") : "/tools/jpg-to-pdf");
  }

  return (
    <div className="hero-upload">
      <div
        className={`hero-upload-zone ${dragging ? "hero-upload-active" : ""}`}
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          selectFiles(event.dataTransfer.files);
        }}
      >
        <span className="hero-upload-icon"><UploadCloud size={19} /></span>
        <span className="hero-upload-copy">
          <strong>Drop a file to get started</strong>
          <small>PDF or JPG · up to 50 MB each</small>
        </span>
        <button className="hero-upload-button" type="button" onClick={() => inputRef.current?.click()}>
          Choose files <ArrowRight size={14} />
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf,image/jpeg,.jpg,.jpeg"
          multiple
          className="visually-hidden"
          aria-label="Choose PDF or JPG files"
          onChange={(event) => {
            if (event.target.files) selectFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>
      {error && <p className="hero-upload-error" role="alert">{error}</p>}
    </div>
  );
}
