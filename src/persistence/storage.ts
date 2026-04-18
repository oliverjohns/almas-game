// src/persistence/storage.ts
import { DEFAULT_SETTINGS, type SaveFile } from '$engine/types';

export const STORAGE_KEY = 'almas:save:v1';
export const CURRENT_VERSION = 1;

function defaults(): SaveFile {
  return {
    version: CURRENT_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    inProgress: {},
    completed: {},
    currentPuzzle: null,
  };
}

export function load(): SaveFile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults();
    const parsed = JSON.parse(raw);
    if (parsed?.version !== CURRENT_VERSION) return defaults();
    return parsed as SaveFile;
  } catch {
    return defaults();
  }
}

export function save(data: SaveFile): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function reset(): void {
  localStorage.removeItem(STORAGE_KEY);
}

// Debounced saver — a single pending write.
let pendingTimer: ReturnType<typeof setTimeout> | null = null;
let pendingData: SaveFile | null = null;

export function saveDebounced(data: SaveFile, delayMs = 500): void {
  pendingData = data;
  if (pendingTimer) clearTimeout(pendingTimer);
  pendingTimer = setTimeout(() => {
    if (pendingData) save(pendingData);
    pendingTimer = null;
    pendingData = null;
  }, delayMs);
}

export function flushDebounced(): void {
  if (pendingTimer) clearTimeout(pendingTimer);
  if (pendingData) save(pendingData);
  pendingTimer = null;
  pendingData = null;
}
