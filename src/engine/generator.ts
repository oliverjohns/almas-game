// src/engine/generator.ts
import type { CellIndex } from './types';
import { MAX_CAGE_SIZE } from './types';
import { indexOf } from './rules';

type Rng = () => number;

function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function orthogonalNeighbors(cell: CellIndex, rows: number, cols: number): CellIndex[] {
  const r = Math.floor(cell / cols);
  const c = cell % cols;
  const out: CellIndex[] = [];
  if (r > 0) out.push(indexOf(r - 1, c, cols));
  if (r < rows - 1) out.push(indexOf(r + 1, c, cols));
  if (c > 0) out.push(indexOf(r, c - 1, cols));
  if (c < cols - 1) out.push(indexOf(r, c + 1, cols));
  return out;
}

export function partition(rows: number, cols: number, rng: Rng): CellIndex[][] {
  const total = rows * cols;
  const owner = new Array<number>(total).fill(-1); // cage index per cell
  const cages: CellIndex[][] = [];

  // target average cage size ~3.5, with size drawn from a small bag
  const sizeBag = [2, 3, 3, 3, 4, 4, 4, 5, 5]; // biased toward 3-4

  const order = shuffle(
    Array.from({ length: total }, (_, i) => i),
    rng,
  );

  for (const seed of order) {
    if (owner[seed] !== -1) continue;

    const targetSize = Math.min(
      sizeBag[Math.floor(rng() * sizeBag.length)],
      MAX_CAGE_SIZE,
      total - cages.flat().length,
    );
    const cageIdx = cages.length;
    const cage: CellIndex[] = [seed];
    owner[seed] = cageIdx;

    // frontier grow
    while (cage.length < targetSize) {
      const frontier: CellIndex[] = [];
      for (const c of cage) {
        for (const n of orthogonalNeighbors(c, rows, cols)) {
          if (owner[n] === -1) frontier.push(n);
        }
      }
      if (frontier.length === 0) break;
      const pick = frontier[Math.floor(rng() * frontier.length)];
      owner[pick] = cageIdx;
      cage.push(pick);
    }
    cages.push(cage);
  }

  // merge singletons into smallest adjacent cage (prevents too many 1-cages)
  for (let i = 0; i < cages.length; i++) {
    if (cages[i].length !== 1) continue;
    const cell = cages[i][0];
    const adjacentCageIndices = new Set<number>();
    for (const n of orthogonalNeighbors(cell, rows, cols)) {
      const ci = owner[n];
      if (ci !== i && cages[ci].length < MAX_CAGE_SIZE) adjacentCageIndices.add(ci);
    }
    if (adjacentCageIndices.size === 0) continue;
    const target = [...adjacentCageIndices].reduce((a, b) =>
      cages[a].length <= cages[b].length ? a : b,
    );
    cages[target].push(cell);
    owner[cell] = target;
    cages[i] = [];
  }
  const cleaned = cages.filter((c) => c.length > 0);
  return cleaned.map((c) => [...c].sort((a, b) => a - b));
}

// The remaining generator functions (fill, dig, rate, generatePuzzle) are added in later tasks.
export type { Rng };
