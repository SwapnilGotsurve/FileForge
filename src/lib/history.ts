export type HistoryEntry = {
  id: string;
  toolSlug: string;
  toolName: string;
  createdAt: string;
  inputFiles: { name: string; size: number }[];
  outputFilename: string;
  outputSize: number;
};

export type HistorySnapshot = {
  entries: HistoryEntry[];
  error: boolean;
};

const MAX_HISTORY_ENTRIES = 50;
const emptyEntries: HistoryEntry[] = [];
const emptySnapshot: HistorySnapshot = { entries: emptyEntries, error: false };
const snapshots = new Map<string, HistorySnapshot>();
const listeners = new Map<string, Set<() => void>>();

function storageKey(userId: string) {
  return `fileforge:history:${userId}`;
}

function isHistoryEntry(value: unknown): value is HistoryEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Partial<HistoryEntry>;
  return (
    typeof entry.id === "string" &&
    typeof entry.toolSlug === "string" &&
    typeof entry.toolName === "string" &&
    typeof entry.createdAt === "string" &&
    Array.isArray(entry.inputFiles) &&
    entry.inputFiles.every(
      (file) =>
        file &&
        typeof file.name === "string" &&
        typeof file.size === "number" &&
        Number.isFinite(file.size),
    ) &&
    typeof entry.outputFilename === "string" &&
    typeof entry.outputSize === "number" &&
    Number.isFinite(entry.outputSize)
  );
}

function loadSnapshot(userId: string): HistorySnapshot {
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return emptySnapshot;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return emptySnapshot;
    return { entries: parsed.filter(isHistoryEntry).slice(0, MAX_HISTORY_ENTRIES), error: false };
  } catch {
    return { entries: emptyEntries, error: true };
  }
}

function notify(userId: string) {
  listeners.get(userId)?.forEach((listener) => listener());
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    for (const userId of listeners.keys()) {
      if (event.key === null || event.key === storageKey(userId)) {
        snapshots.delete(userId);
        notify(userId);
      }
    }
  });
}

export function getHistorySnapshot(userId: string) {
  let snapshot = snapshots.get(userId);
  if (!snapshot) {
    snapshot = loadSnapshot(userId);
    snapshots.set(userId, snapshot);
  }
  return snapshot;
}

export function getEmptyHistorySnapshot() {
  return emptySnapshot;
}

export function subscribeHistory(userId: string, listener: () => void) {
  let userListeners = listeners.get(userId);
  if (!userListeners) {
    userListeners = new Set();
    listeners.set(userId, userListeners);
  }
  userListeners.add(listener);
  return () => {
    userListeners?.delete(listener);
    if (userListeners?.size === 0) listeners.delete(userId);
  };
}

export function readHistory(userId: string) {
  return getHistorySnapshot(userId).entries;
}

export function saveHistoryEntry(userId: string, entry: HistoryEntry) {
  const entries = [entry, ...readHistory(userId)].slice(0, MAX_HISTORY_ENTRIES);
  window.localStorage.setItem(storageKey(userId), JSON.stringify(entries));
  snapshots.set(userId, { entries, error: false });
  notify(userId);
}

export function clearHistory(userId: string) {
  window.localStorage.removeItem(storageKey(userId));
  snapshots.set(userId, emptySnapshot);
  notify(userId);
}
