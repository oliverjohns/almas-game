// tests/engine/generator.test.ts
import { describe, it, expect } from 'vitest';
import { partition, fill, dig, rate, generatePuzzle } from '$engine/generator';
import type { Puzzle } from '$engine/types';
import { errorsOn } from '$engine/rules';
import { isUnique } from '$engine/solver';

function makeRng(seed: number): () => number {
  // deterministic LCG for repeatable tests
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('partition', () => {
  it('covers every cell exactly once', () => {
    const rng = makeRng(1);
    const cages = partition(5, 5, rng);
    const flat = cages.flat();
    expect(flat.length).toBe(25);
    expect(new Set(flat).size).toBe(25);
  });

  it('no cage exceeds size 5', () => {
    const rng = makeRng(2);
    const cages = partition(5, 6, rng);
    for (const cage of cages) {
      expect(cage.length).toBeLessThanOrEqual(5);
      expect(cage.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('is deterministic for a given seed', () => {
    const a = partition(5, 5, makeRng(42));
    const b = partition(5, 5, makeRng(42));
    expect(a).toEqual(b);
  });
});

function simplePuzzle(cages: number[][], rows: number, cols: number): Puzzle {
  return {
    id: 't',
    chapter: 1,
    rows,
    cols,
    cages,
    givens: {},
    parTimeSec: 60,
  };
}

describe('fill', () => {
  it('produces a fully valid solved grid for a 2x2 four-cell cage', () => {
    const p = simplePuzzle([[0, 1, 2, 3]], 2, 2);
    const rng = makeRng(10);
    const values = fill(p, rng);
    expect(values).not.toBeNull();
    const state = {
      puzzleId: 't',
      values: values!,
      pencilMarks: {},
      history: [],
      historyIndex: 0,
      elapsedSec: 0,
      hintsUsed: 0,
      startedAt: 0,
      completedAt: null,
    };
    expect(errorsOn(state, p).size).toBe(0);
    expect(Object.keys(values!).length).toBe(4);
  });
});

describe('dig', () => {
  it('result preserves unique solvability', () => {
    const p = simplePuzzle([[0, 1, 2, 3]], 2, 2);
    const rng = makeRng(99);
    const values = fill(p, rng)!;
    const dug = dig(p, values, rng);
    const puzzleWithGivens: Puzzle = { ...p, givens: dug };
    expect(isUnique(puzzleWithGivens)).toBe(true);
  });
});

describe('rate', () => {
  it('classifies a near-trivial puzzle as easy', () => {
    // 3 givens out of 4 → only one cell left, naked single only
    const p = simplePuzzle([[0, 1, 2, 3]], 2, 2);
    const values = fill(p, makeRng(3))!;
    const dug = { ...values };
    delete dug[0];
    const puzzle: Puzzle = { ...p, givens: dug };
    const tier = rate(puzzle);
    expect(tier).toBeLessThanOrEqual(2);
  });
});

describe('generatePuzzle', () => {
  it('returns a uniquely solvable tectonic', () => {
    const rng = makeRng(7);
    const p = generatePuzzle({ rows: 3, cols: 3, chapter: 1, id: 'g1', rng });
    expect(isUnique(p)).toBe(true);
  });
});
