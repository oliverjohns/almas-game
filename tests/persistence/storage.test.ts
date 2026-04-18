// tests/persistence/storage.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { load, save, reset, STORAGE_KEY } from '$persistence/storage';
import { DEFAULT_SETTINGS, type SaveFile } from '$engine/types';

const mem: Record<string, string> = {};
const fakeStorage: Storage = {
  get length() { return Object.keys(mem).length; },
  clear() { for (const k of Object.keys(mem)) delete mem[k]; },
  getItem(k) { return mem[k] ?? null; },
  key(i) { return Object.keys(mem)[i] ?? null; },
  removeItem(k) { delete mem[k]; },
  setItem(k, v) { mem[k] = v; },
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).localStorage = fakeStorage;

describe('storage', () => {
  beforeEach(() => {
    fakeStorage.clear();
  });

  it('returns defaults on empty storage', () => {
    const s = load();
    expect(s.version).toBe(1);
    expect(s.settings).toEqual(DEFAULT_SETTINGS);
    expect(s.currentPuzzle).toBeNull();
    expect(s.inProgress).toEqual({});
  });

  it('round-trips via save+load', () => {
    const f: SaveFile = {
      version: 1,
      settings: { errorHighlight: false, hintsEnabled: true, sound: false },
      inProgress: {},
      completed: { 'ch1-01': { bestTimeSec: 40, stars: 3, firstSolvedAt: 1, solveCount: 1 } },
      currentPuzzle: 'ch1-02',
    };
    save(f);
    const r = load();
    expect(r).toEqual(f);
  });

  it('resets on corrupt JSON', () => {
    fakeStorage.setItem(STORAGE_KEY, '{not-json');
    const s = load();
    expect(s.settings).toEqual(DEFAULT_SETTINGS);
  });

  it('resets on version mismatch', () => {
    fakeStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 99 }));
    const s = load();
    expect(s.version).toBe(1);
  });

  it('reset() clears the key', () => {
    save({
      version: 1,
      settings: DEFAULT_SETTINGS,
      inProgress: {},
      completed: {},
      currentPuzzle: null,
    });
    reset();
    expect(fakeStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
