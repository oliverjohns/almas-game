// tests/engine/solver.test.ts
import { describe, it, expect } from 'vitest';
import { solve, isUnique, solveWithTechniques } from '$engine/solver';
import type { Puzzle } from '$engine/types';

// Smallest meaningful puzzle: 2x2 with one cage of 4
// Only solutions are permutations of 1..4 such that no two touching equal.
// For a 4-cell cage covering a 2x2, all four cells touch each other (diagonally),
// so the cage must contain 1, 2, 3, 4 in some arrangement (all distinct).
// There are 4! = 24 solutions.
const fourCellPuzzle: Puzzle = {
  id: 'p1',
  chapter: 1,
  rows: 2,
  cols: 2,
  cages: [[0, 1, 2, 3]],
  givens: {},
  parTimeSec: 60,
};

const uniquePuzzle: Puzzle = {
  ...fourCellPuzzle,
  id: 'p2',
  givens: { 0: 1, 1: 2, 2: 3 }, // forces 3rd cell
};

describe('solve', () => {
  it('returns a valid full solution for unique puzzle', () => {
    const result = solve(uniquePuzzle);
    expect(result).not.toBeNull();
    expect(result![0]).toBe(1);
    expect(result![1]).toBe(2);
    expect(result![2]).toBe(3);
    expect(result![3]).toBe(4);
  });

  it('returns a solution for multi-solution puzzle', () => {
    const result = solve(fourCellPuzzle);
    expect(result).not.toBeNull();
    const values = Object.values(result!);
    expect(values.sort()).toEqual([1, 2, 3, 4]);
  });

  it('returns null for unsolvable puzzle', () => {
    const bad: Puzzle = {
      ...fourCellPuzzle,
      givens: { 0: 1, 1: 1 },
    };
    expect(solve(bad)).toBeNull();
  });
});

describe('isUnique', () => {
  it('true for a puzzle with only one solution', () => {
    expect(isUnique(uniquePuzzle)).toBe(true);
  });

  it('false for multi-solution puzzle', () => {
    expect(isUnique(fourCellPuzzle)).toBe(false);
  });
});

describe('solveWithTechniques', () => {
  it('records which techniques were needed', () => {
    const result = solveWithTechniques(uniquePuzzle);
    expect(result.solved).toBe(true);
    expect(result.techniques.nakedSingle).toBeGreaterThanOrEqual(1);
  });
});
