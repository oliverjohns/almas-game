// tests/engine/board.test.ts
import { describe, it, expect } from 'vitest';
import { createInitialState, applyMove, undo, redo } from '$engine/board';
import type { Puzzle, Move } from '$engine/types';

const puzzle: Puzzle = {
  id: 'p',
  chapter: 1,
  rows: 2,
  cols: 2,
  cages: [[0, 1], [2, 3]],
  givens: { 0: 1 },
  parTimeSec: 60,
};

describe('createInitialState', () => {
  it('seeds values with givens', () => {
    const s = createInitialState(puzzle, 1000);
    expect(s.values).toEqual({ 0: 1 });
    expect(s.puzzleId).toBe('p');
    expect(s.startedAt).toBe(1000);
    expect(s.history).toEqual([]);
    expect(s.historyIndex).toBe(0);
  });
});

describe('applyMove — set', () => {
  it('writes a value and records history', () => {
    const s0 = createInitialState(puzzle, 0);
    const move: Move = { kind: 'set', cell: 2, prev: null, next: 1 };
    const s1 = applyMove(s0, puzzle, move);
    expect(s1.values[2]).toBe(1);
    expect(s1.history.length).toBe(1);
    expect(s1.historyIndex).toBe(1);
  });

  it('does not mutate input state', () => {
    const s0 = createInitialState(puzzle, 0);
    const snapshot = JSON.stringify(s0);
    applyMove(s0, puzzle, { kind: 'set', cell: 2, prev: null, next: 1 });
    expect(JSON.stringify(s0)).toBe(snapshot);
  });

  it('clears pencil marks when setting a value', () => {
    let s = createInitialState(puzzle, 0);
    s = applyMove(s, puzzle, { kind: 'mark', cell: 2, prev: [], next: [1, 2] });
    s = applyMove(s, puzzle, { kind: 'set', cell: 2, prev: null, next: 1 });
    expect(s.pencilMarks[2]).toBeUndefined();
  });

  it('refuses to modify a given cell', () => {
    const s0 = createInitialState(puzzle, 0);
    expect(() =>
      applyMove(s0, puzzle, { kind: 'set', cell: 0, prev: 1, next: 2 })
    ).toThrow(/given/);
  });

  it('truncates future history when applying after undo', () => {
    let s = createInitialState(puzzle, 0);
    s = applyMove(s, puzzle, { kind: 'set', cell: 2, prev: null, next: 1 });
    s = applyMove(s, puzzle, { kind: 'set', cell: 3, prev: null, next: 2 });
    s = undo(s);
    expect(s.historyIndex).toBe(1);
    expect(s.history.length).toBe(2);
    s = applyMove(s, puzzle, { kind: 'set', cell: 3, prev: null, next: 1 });
    expect(s.history.length).toBe(2);
    expect(s.historyIndex).toBe(2);
    expect(s.values[3]).toBe(1);
  });
});

describe('applyMove — mark', () => {
  it('sets pencil marks', () => {
    const s0 = createInitialState(puzzle, 0);
    const s1 = applyMove(s0, puzzle, { kind: 'mark', cell: 2, prev: [], next: [1, 2] });
    expect(s1.pencilMarks[2]).toEqual([1, 2]);
  });

  it('refuses to mark a cell with a value', () => {
    let s = createInitialState(puzzle, 0);
    s = applyMove(s, puzzle, { kind: 'set', cell: 2, prev: null, next: 1 });
    expect(() =>
      applyMove(s, puzzle, { kind: 'mark', cell: 2, prev: [], next: [2] })
    ).toThrow(/cannot mark/);
  });
});

describe('undo/redo', () => {
  it('undo reverses last move', () => {
    const s0 = createInitialState(puzzle, 0);
    const s1 = applyMove(s0, puzzle, { kind: 'set', cell: 2, prev: null, next: 1 });
    const s2 = undo(s1);
    expect(s2.values[2]).toBeUndefined();
    expect(s2.historyIndex).toBe(0);
  });

  it('undo is no-op at index 0', () => {
    const s = createInitialState(puzzle, 0);
    expect(undo(s)).toEqual(s);
  });

  it('redo reapplies undone move', () => {
    let s = createInitialState(puzzle, 0);
    s = applyMove(s, puzzle, { kind: 'set', cell: 2, prev: null, next: 1 });
    s = undo(s);
    s = redo(s);
    expect(s.values[2]).toBe(1);
  });

  it('redo is no-op at end of history', () => {
    let s = createInitialState(puzzle, 0);
    s = applyMove(s, puzzle, { kind: 'set', cell: 2, prev: null, next: 1 });
    expect(redo(s)).toEqual(s);
  });
});
