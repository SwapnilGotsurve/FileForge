const emptyFiles: File[] = [];
const listeners = new Set<() => void>();
let pendingFiles: File[] = emptyFiles;

export function getPendingFiles() {
  return pendingFiles;
}

export function getEmptyPendingFiles() {
  return emptyFiles;
}

export function subscribePendingFiles(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setPendingFiles(files: File[]) {
  pendingFiles = files;
  listeners.forEach((listener) => listener());
}
