import { describe, it, expect } from 'vitest';
import { neighborsOf, cageOf, isValidMove, errorsOn, isSolved } from '$engine/rules';
import type { GameState, Puzzle } from '$engine/types';

// 2x2 puzzle with one cage of 4
const fourCellPuzzle: Puzzle = {
  id: 'test-2x2',
  chapter: 1,
  rows: 2,
  cols: 2,
  cages: [[0, 1, 2, 3]],
  givens: {},
  parTimeSec: 60,
};

function emptyState(p: Puzzle): GameState {
  return {
    puzzleId: p.id,
    values: { ...p.givens },
    pencilMarks: {},
    history: [],
    historyIndex: 0,
    elapsedSec: 0,
    hintsUsed: 0,
    startedAt: 0,
    completedAt: null,
  };
}

describe('neighborsOf', () => {
  it('returns 8 neighbors for center cell in 3x3', () => {
    const n = neighborsOf(4, 3, 3);
    expect([...n].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 5, 6, 7, 8]);
  });

  it('returns 3 neighbors for top-left corner in 3x3', () => {
    const n = neighborsOf(0, 3, 3);
    expect([...n].sort((a, b) => a - b)).toEqual([1, 3, 4]);
  });

  it('returns 5 neighbors for top-edge non-corner in 3x3', () => {
    const n = neighborsOf(1, 3, 3);
    expect([...n].sort((a, b) => a - b)).toEqual([0, 2, 3, 4, 5]);
  });
});

describe('cageOf', () => {
  it('finds the cage containing a cell', () => {
    const cage = cageOf(fourCellPuzzle, 2);
    expect(cage).toEqual([0, 1, 2, 3]);
  });

  it('throws for cell not in any cage', () => {
    expect(() => cageOf(fourCellPuzzle, 99)).toThrow();
  });
});

describe('isValidMove', () => {
  it('allows first placement in empty cage', () => {
    const s = emptyState(fourCellPuzzle);
    expect(isValidMove(s, fourCellPuzzle, 0, 1)).toBe(true);
  });

  it('rejects value greater than cage size', () => {
    const s = emptyState(fourCellPuzzle);
    expect(isValidMove(s, fourCellPuzzle, 0, 5)).toBe(false);
  });

  it('rejects duplicate in same cage', () => {
    const s = emptyState(fourCellPuzzle);
    s.values[0] = 1;
    expect(isValidMove(s, fourCellPuzzle, 3, 1)).toBe(false);
  });

  it('rejects duplicate in diagonal neighbor (touching rule)', () => {
    // split into two cages so it is not "same cage" rejection
    const p: Puzzle = {
      ...fourCellPuzzle,
      cages: [[0, 1], [2, 3]],
    };
    const s = emptyState(p);
    s.values[0] = 1;             // top-left
    expect(isValidMove(s, p, 3, 1)).toBe(false);  // bottom-right: diagonal neighbor
  });

  it('rejects value below 1', () => {
    const s = emptyState(fourCellPuzzle);
    expect(isValidMove(s, fourCellPuzzle, 0, 0)).toBe(false);
  });
});

describe('errorsOn', () => {
  const p: Puzzle = {
    id: 'err-test',
    chapter: 1,
    rows: 2,
    cols: 2,
    cages: [[0, 1], [2, 3]],
    givens: {},
    parTimeSec: 60,
  };

  it('returns empty set on empty board', () => {
    const s = emptyState(p);
    expect(errorsOn(s, p).size).toBe(0);
  });

  it('flags both cells when duplicate touching', () => {
    const s = emptyState(p);
    s.values[0] = 1;
    s.values[3] = 1;
    const errs = errorsOn(s, p);
    expect(errs.has(0)).toBe(true);
    expect(errs.has(3)).toBe(true);
    expect(errs.size).toBe(2);
  });

  it('flags both cells when duplicate in same cage', () => {
    const s = emptyState(p);
    s.values[0] = 1;
    s.values[1] = 1;
    const errs = errorsOn(s, p);
    expect(errs.size).toBe(2);
  });

  it('flags value out of cage range', () => {
    const s = emptyState(p);
    s.values[0] = 3;   // cage size is 2
    const errs = errorsOn(s, p);
    expect(errs.has(0)).toBe(true);
  });
});

describe('isSolved', () => {
  // single cage of 4: all values 1-4 must be distinct, so any unique fill
  // satisfies both the cage rule and the touching rule (different values never touch)
  const p: Puzzle = {
    id: 'solve-test',
    chapter: 1,
    rows: 2,
    cols: 2,
    cages: [[0, 1, 2, 3]],
    givens: {},
    parTimeSec: 60,
  };

  it('false on empty', () => {
    expect(isSolved(emptyState(p), p)).toBe(false);
  });

  it('true on valid full fill', () => {
    const s = emptyState(p);
    s.values = { 0: 1, 1: 2, 2: 3, 3: 4 };
    expect(isSolved(s, p)).toBe(true);
  });

  it('false when full but has errors', () => {
    const s = emptyState(p);
    s.values = { 0: 1, 1: 2, 2: 1, 3: 2 }; // 0 and 2 touch and share value 1
    expect(isSolved(s, p)).toBe(false);
  });
});
