"use client";

import Link from "next/link";
import { useCallback, useSyncExternalStore } from "react";
import {
  clearHistory,
  getEmptyHistorySnapshot,
  getHistorySnapshot,
  subscribeHistory,
} from "@/lib/history";

function formatSize(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function HistoryList({ userId }: { userId: string }) {
  const subscribe = useCallback((listener: () => void) => subscribeHistory(userId, listener), [userId]);
  const getSnapshot = useCallback(() => getHistorySnapshot(userId), [userId]);
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getEmptyHistorySnapshot);

  function handleClear() {
    try {
      clearHistory(userId);
    } catch {
      window.alert("History could not be cleared. Check this browser's storage settings.");
    }
  }

  return (
    <>
      {snapshot.error && <p className="inline-error" role="alert">History is unavailable because this browser blocked local storage.</p>}
      {snapshot.entries.length === 0 ? (
        <div className="simple-card">
          <h2>No saved history</h2>
          <p>Completed tools will appear here on this browser. FileForge stores only operation details, never your documents.</p>
          <Link className="button" href="/tools">Choose a tool</Link>
        </div>
      ) : (
        <section className="simple-card history-card" aria-label="Recent processing history">
          <div className="history-heading">
            <h2>Recent processing</h2>
            <button className="text-button" type="button" onClick={handleClear}>Clear history</button>
          </div>
          <ul className="history-list">
            {snapshot.entries.map((entry) => (
              <li key={entry.id}>
                <div>
                  <strong>{entry.toolName}</strong>
                  <span>{entry.inputFiles.map((file) => file.name).join(", ")}</span>
                  <time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString()}</time>
                </div>
                <div className="history-output">
                  <strong>{entry.outputFilename}</strong>
                  <span>{formatSize(entry.outputSize)}</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="history-privacy">History is stored only in this browser. Output files are not saved.</p>
        </section>
      )}
    </>
  );
}
