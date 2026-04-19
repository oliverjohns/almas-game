import type { Puzzle, CellIndex } from './types';
import { neighborsOf } from './rules';

/**
 * Assigns each cage a color index such that any two cages that touch
 * (share an 8-directional adjacency) get different indices. Tectonic
 * cages on a grid form a planar adjacency graph, so four colors always
 * suffice. We use greedy coloring with a largest-degree-first heuristic
 * which in practice stays within 4 indices on these partition shapes.
 *
 * Returns an array of length puzzle.cages.length where entry i is the
 * color index (0..k-1) for cage i.
 */
export function colorCages(puzzle: Puzzle): number[] {
  const n = puzzle.cages.length;
  const adj = buildCageAdjacency(puzzle);

  // Order cages by descending degree (Welsh-Powell heuristic).
  const order = Array.from({ length: n }, (_, i) => i)
    .sort((a, b) => adj[b].size - adj[a].size);

  const colors = new Array<number>(n).fill(-1);
  for (const cage of order) {
    const used = new Set<number>();
    for (const nb of adj[cage]) {
      if (colors[nb] !== -1) used.add(colors[nb]);
    }
    let c = 0;
    while (used.has(c)) c++;
    colors[cage] = c;
  }
  return colors;
}

function buildCageAdjacency(puzzle: Puzzle): Set<number>[] {
  const { rows, cols } = puzzle;
  const total = rows * cols;
  const cellCage = new Array<number>(total).fill(-1);
  puzzle.cages.forEach((cage, i) => cage.forEach((c: CellIndex) => (cellCage[c] = i)));

  const adj: Set<number>[] = Array.from({ length: puzzle.cages.length }, () => new Set<number>());
  for (let c = 0; c < total; c++) {
    const myCage = cellCage[c];
    for (const nb of neighborsOf(c, rows, cols)) {
      const otherCage = cellCage[nb];
      if (otherCage !== myCage) {
        adj[myCage].add(otherCage);
        adj[otherCage].add(myCage);
      }
    }
  }
  return adj;
}

/**
 * Builds a flat Array<number> of length rows*cols mapping each cell to the
 * color index of its cage. Convenient for UI code.
 */
export function colorForCell(puzzle: Puzzle): number[] {
  const cageColors = colorCages(puzzle);
  const total = puzzle.rows * puzzle.cols;
  const out = new Array<number>(total).fill(0);
  for (let i = 0; i < puzzle.cages.length; i++) {
    for (const cell of puzzle.cages[i]) {
      out[cell] = cageColors[i];
    }
  }
  return out;
}
