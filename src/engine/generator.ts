// src/engine/generator.ts
import type { CellIndex, Puzzle } from './types';
import { MAX_CAGE_SIZE } from './types';
import { indexOf } from './rules';
import { isUnique, solveRandom, solveWithTechniques } from './solver';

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

  // target average cage size ~3.3, biased heavily toward 3-4. Size-5 cages
  // crowd touching-rule constraints; size-1 cages are avoided entirely. Size-2
  // is rare because it forces a pair of distinct values with no slack.
  const sizeBag = [2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 5];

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
// Delegate to the solver with randomized value ordering. The solver's
// stronger propagation (hidden singles + constraint checks) makes this
// dramatically faster than a naive random-first backtracking fill on
// larger grids.

export function fill(puzzle: Puzzle, rng: Rng): Record<CellIndex, number> | null {
  // scale budget with cell count — larger grids need more search room
  const total = puzzle.rows * puzzle.cols;
  return solveRandom(puzzle, rng, Math.max(20_000, total * 1500));
}

// === dig ===

export function dig(
  puzzle: Puzzle,
  solved: Record<CellIndex, number>,
  rng: Rng,
  targetClueRatio = 0,
): Record<CellIndex, number> {
  const total = puzzle.rows * puzzle.cols;
  const givens: Record<CellIndex, number> = { ...solved };
  const order = shuffle(Array.from({ length: total }, (_, i) => i), rng);
  const minClues = Math.max(1, Math.ceil(total * targetClueRatio));

  for (const cell of order) {
    if (Object.keys(givens).length <= minClues) break;
    const v = givens[cell];
    delete givens[cell];
    const candidate: Puzzle = { ...puzzle, givens };
    // Tight node budget during dig: if isUnique exceeds it, treat as non-unique
    // and restore. Final generatePuzzle check uses the default budget.
    if (!isUnique(candidate, 2_000)) {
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
  targetClueRatio?: number;
}

// Target clue ratios per chapter — higher chapter = fewer clues = harder.
const DEFAULT_CLUE_RATIO: Record<number, number> = {
  1: 0.55,
  2: 0.48,
  3: 0.42,
  4: 0.38,
  5: 0.34,
  6: 0.30,
};

export function generatePuzzle(opts: GenerateOpts): Puzzle {
  const maxAttempts = opts.maxAttempts ?? 40;
  const clueRatio = opts.targetClueRatio ?? DEFAULT_CLUE_RATIO[opts.chapter] ?? 0.4;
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
    const givens = dig(scaffold, filled, opts.rng, clueRatio);
    const candidate: Puzzle = { ...scaffold, givens };
    const total = opts.rows * opts.cols;
    // Scale uniqueness budget with grid size for final verification
    if (!isUnique(candidate, Math.max(10_000, total * 600))) continue;
    const solvedCells = opts.rows * opts.cols - Object.keys(givens).length;
    const multipliers = [6, 8, 10, 14, 20, 28];
    const parTimeSec = Math.round(solvedCells * multipliers[opts.chapter - 1]);
    return { ...candidate, parTimeSec };
  }
  throw new Error(`Could not generate puzzle for ${opts.id} in ${maxAttempts} attempts`);
}
