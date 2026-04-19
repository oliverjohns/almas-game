import { describe, it, expect } from 'vitest';
import { colorCages, colorForCell } from '$engine/coloring';
import type { Puzzle } from '$engine/types';

function p(rows: number, cols: number, cages: number[][]): Puzzle {
  return { id: 't', chapter: 1, rows, cols, cages, givens: {}, parTimeSec: 60 };
}

describe('colorCages', () => {
  it('adjacent cages get different colors', () => {
    // 2x2, two cages of 2 cells each, diagonally touching
    const puzzle = p(2, 2, [[0, 1], [2, 3]]);
    const colors = colorCages(puzzle);
    expect(colors[0]).not.toBe(colors[1]);
  });

  it('non-touching cages may share a color', () => {
    // 1x5 row: cages [0], [1,2,3], [4] — first and last don't touch
    const puzzle = p(1, 5, [[0], [1, 2, 3], [4]]);
    const colors = colorCages(puzzle);
    expect(colors.length).toBe(3);
    // middle differs from both edges
    expect(colors[1]).not.toBe(colors[0]);
    expect(colors[1]).not.toBe(colors[2]);
  });

  it('never exceeds 4 colors on typical partitions', () => {
    // 5x5 with varied cages as a realistic tectonic partition
    const puzzle = p(5, 5, [
      [0, 1, 5, 6],
      [2, 3, 4],
      [7, 8, 12, 13],
      [9, 14],
      [10, 11, 15, 16, 20],
      [17, 18, 19, 24],
      [21, 22, 23],
    ]);
    const colors = colorCages(puzzle);
    const distinct = new Set(colors);
    expect(distinct.size).toBeLessThanOrEqual(4);
  });
});

describe('colorForCell', () => {
  it('cells in the same cage get the same color index', () => {
    const puzzle = p(2, 2, [[0, 1], [2, 3]]);
    const map = colorForCell(puzzle);
    expect(map[0]).toBe(map[1]);
    expect(map[2]).toBe(map[3]);
    expect(map[0]).not.toBe(map[2]);
  });

  it('produces one entry per cell', () => {
    const puzzle = p(3, 3, [[0, 1, 2], [3, 4, 5], [6, 7, 8]]);
    const map = colorForCell(puzzle);
    expect(map.length).toBe(9);
  });
});
