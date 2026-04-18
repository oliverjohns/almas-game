// src/engine/generator.ts
import type { CellIndex, Puzzle } from './types';
import { MAX_CAGE_SIZE } from './types';
import { indexOf } from './rules';
import { isUnique, solveWithTechniques } from './solver';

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

export type { Rng };

// === fill ===

export function fill(puzzle: Puzzle, rng: Rng): Record<CellIndex, number> | null {
  const total = puzzle.rows * puzzle.cols;
  const order = shuffle(Array.from({ length: total }, (_, i) => i), rng);
  const values: Record<CellIndex, number> = {};

  function valid(cell: CellIndex, v: number): boolean {
    const cage = puzzle.cages.find((cg) => cg.includes(cell))!;
    if (v < 1 || v > cage.length) return false;
    for (const other of cage) {
      if (other !== cell && values[other] === v) return false;
    }
    // touching check (orthogonal + diagonal)
    const r = Math.floor(cell / puzzle.cols);
    const c = cell % puzzle.cols;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= puzzle.rows || nc >= puzzle.cols) continue;
        if (values[nr * puzzle.cols + nc] === v) return false;
      }
    }
    return true;
  }

  function recurse(i: number): boolean {
    if (i === order.length) return true;
    const cell = order[i];
    const cage = puzzle.cages.find((cg) => cg.includes(cell))!;
    const choices = shuffle(
      Array.from({ length: cage.length }, (_, k) => k + 1),
      rng,
    );
    for (const v of choices) {
      if (valid(cell, v)) {
        values[cell] = v;
        if (recurse(i + 1)) return true;
        delete values[cell];
      }
    }
    return false;
  }

  return recurse(0) ? values : null;
}

// === dig ===

export function dig(
  puzzle: Puzzle,
  solved: Record<CellIndex, number>,
  rng: Rng,
): Record<CellIndex, number> {
  const total = puzzle.rows * puzzle.cols;
  const givens: Record<CellIndex, number> = { ...solved };
  const order = shuffle(Array.from({ length: total }, (_, i) => i), rng);

  for (const cell of order) {
    const v = givens[cell];
    delete givens[cell];
    const candidate: Puzzle = { ...puzzle, givens };
    if (!isUnique(candidate)) {
      givens[cell] = v; // restore
    }
  }
  return givens;
}

// === rate ===
// Returns a difficulty tier 1..6 matching chapter banding in the spec.

type TraceResult = ReturnType<typeof solveWithTechniques>;

const CHAPTER_BANDS: Array<(t: TraceResult) => boolean> = [
  (t) => t.solved && t.techniques.hiddenSingle === 0 && t.techniques.pairElim === 0 && t.techniques.chain === 0 && t.techniques.speculative === 0,
  (t) => t.solved && t.techniques.pairElim === 0 && t.techniques.chain === 0 && t.techniques.speculative === 0,
  (t) => t.solved && t.techniques.cageInteraction === 0 && t.techniques.chain === 0 && t.techniques.speculative === 0,
  (t) => t.solved && t.techniques.chain === 0 && t.techniques.speculative === 0,
  (t) => t.solved && t.techniques.speculative === 0,
  (t) => t.solved,
];

export function rate(puzzle: Puzzle): number {
  const trace = solveWithTechniques(puzzle);
  for (let i = 0; i < CHAPTER_BANDS.length; i++) {
    if (CHAPTER_BANDS[i](trace)) return i + 1;
  }
  return 6;
}

// === generatePuzzle ===

export interface GenerateOpts {
  rows: number;
  cols: number;
  chapter: number;
  id: string;
  rng: Rng;
  maxAttempts?: number;
}

export function generatePuzzle(opts: GenerateOpts): Puzzle {
  const maxAttempts = opts.maxAttempts ?? 40;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const cages = partition(opts.rows, opts.cols, opts.rng);
    const scaffold: Puzzle = {
      id: opts.id,
      chapter: opts.chapter,
      rows: opts.rows,
      cols: opts.cols,
      cages,
      givens: {},
      parTimeSec: 0,
    };
    const filled = fill(scaffold, opts.rng);
    if (!filled) continue;
    const givens = dig(scaffold, filled, opts.rng);
    const candidate: Puzzle = { ...scaffold, givens };
    if (!isUnique(candidate)) continue;
    const solvedCells = opts.rows * opts.cols - Object.keys(givens).length;
    const multipliers = [6, 8, 10, 14, 20, 28];
    const parTimeSec = Math.round(solvedCells * multipliers[opts.chapter - 1]);
    return { ...candidate, parTimeSec };
  }
  throw new Error(`Could not generate puzzle for ${opts.id} in ${maxAttempts} attempts`);
}
