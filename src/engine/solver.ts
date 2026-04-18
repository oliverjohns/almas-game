// src/engine/solver.ts
import type { CellIndex, Puzzle } from './types';
import { neighborsOf } from './rules';

export interface TechniqueCounts {
  nakedSingle: number;
  hiddenSingle: number;
  pairElim: number;
  cageInteraction: number;
  chain: number;
  speculative: number;
}

interface Cell {
  cage: number;         // index into puzzle.cages
  cageSize: number;
  neighbors: CellIndex[];
  cageMates: CellIndex[];
}

function buildCellTable(puzzle: Puzzle): Cell[] {
  const total = puzzle.rows * puzzle.cols;
  const cellCage: number[] = new Array(total).fill(-1);
  puzzle.cages.forEach((cage, i) => cage.forEach((c) => (cellCage[c] = i)));

  const result: Cell[] = [];
  for (let c = 0; c < total; c++) {
    const ci = cellCage[c];
    const cage = puzzle.cages[ci];
    result.push({
      cage: ci,
      cageSize: cage.length,
      neighbors: [...neighborsOf(c, puzzle.rows, puzzle.cols)],
      cageMates: cage.filter((x) => x !== c),
    });
  }
  return result;
}

function initialDomains(puzzle: Puzzle, cells: Cell[]): Set<number>[] {
  const domains: Set<number>[] = [];
  for (let c = 0; c < cells.length; c++) {
    const d = new Set<number>();
    for (let v = 1; v <= cells[c].cageSize; v++) d.add(v);
    domains.push(d);
  }
  // Apply givens
  for (const [cellStr, value] of Object.entries(puzzle.givens)) {
    const c = Number(cellStr);
    domains[c] = new Set([value]);
  }
  return domains;
}

function propagate(
  domains: Set<number>[],
  cells: Cell[],
  cages: CellIndex[][],
): boolean {
  let changed = true;
  while (changed) {
    changed = false;
    // naked singles: cell with domain of size 1 forces elimination in cage mates + neighbors
    for (let c = 0; c < cells.length; c++) {
      if (domains[c].size === 0) return false;
      if (domains[c].size === 1) {
        const [v] = domains[c];
        for (const m of cells[c].cageMates) {
          if (domains[m].delete(v)) changed = true;
          if (domains[m].size === 0) return false;
        }
        for (const n of cells[c].neighbors) {
          if (domains[n].delete(v)) changed = true;
          if (domains[n].size === 0) return false;
        }
      }
    }
    // hidden singles in cage: a value that can fit in only one cell of a cage
    for (let ci = 0; ci < cages.length; ci++) {
      const cage = cages[ci];
      for (let v = 1; v <= cage.length; v++) {
        let onlyCell = -1;
        let count = 0;
        for (const cell of cage) {
          if (domains[cell].has(v)) {
            onlyCell = cell;
            count++;
            if (count > 1) break;
          }
        }
        if (count === 0) return false;
        if (count === 1 && domains[onlyCell].size > 1) {
          domains[onlyCell] = new Set([v]);
          changed = true;
        }
      }
    }
  }
  return true;
}

function cloneDomains(domains: Set<number>[]): Set<number>[] {
  return domains.map((d) => new Set(d));
}

function pickUnresolved(domains: Set<number>[]): number {
  // MRV: smallest domain > 1
  let best = -1;
  let bestSize = Infinity;
  for (let c = 0; c < domains.length; c++) {
    const s = domains[c].size;
    if (s > 1 && s < bestSize) {
      best = c;
      bestSize = s;
    }
  }
  return best;
}

// Hard cap on search nodes explored. If exceeded, search returns null and
// callers treat the puzzle as non-unique / unsolvable under the budget. This
// prevents pathological puzzles from hanging the generator.
const DEFAULT_NODE_LIMIT = 10_000;

interface SearchState {
  solutions: number;
  nodes: number;
  nodeLimit: number;
  aborted: boolean;
}

function backtrack(
  domains: Set<number>[],
  cells: Cell[],
  cages: CellIndex[][],
  solutionLimit: number,
  state: SearchState,
  findAll: boolean,
  rng?: () => number,
): Set<number>[] | null {
  if (state.aborted) return null;
  state.nodes++;
  if (state.nodes > state.nodeLimit) {
    state.aborted = true;
    return null;
  }
  if (!propagate(domains, cells, cages)) return null;

  const next = pickUnresolved(domains);
  if (next === -1) {
    state.solutions++;
    return findAll ? null : domains;
  }

  let firstResult: Set<number>[] | null = null;
  let values = [...domains[next]];
  if (rng) {
    // Fisher-Yates shuffle for randomized solution search
    for (let i = values.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [values[i], values[j]] = [values[j], values[i]];
    }
  }
  for (const v of values) {
    if (!findAll && firstResult) break;
    if (state.solutions >= solutionLimit) break;
    if (state.aborted) break;
    const clone = cloneDomains(domains);
    clone[next] = new Set([v]);
    const r = backtrack(clone, cells, cages, solutionLimit, state, findAll, rng);
    if (r && !firstResult) firstResult = r;
  }
  return firstResult;
}

function newSearchState(nodeLimit = DEFAULT_NODE_LIMIT): SearchState {
  return { solutions: 0, nodes: 0, nodeLimit, aborted: false };
}

export function solve(puzzle: Puzzle): Record<CellIndex, number> | null {
  const cells = buildCellTable(puzzle);
  const domains = initialDomains(puzzle, cells);
  const state = newSearchState();
  const result = backtrack(domains, cells, puzzle.cages, 1, state, false);
  if (!result) return null;
  const out: Record<CellIndex, number> = {};
  for (let c = 0; c < result.length; c++) {
    const [v] = result[c];
    out[c] = v;
  }
  return out;
}

export function isUnique(puzzle: Puzzle, nodeLimit = DEFAULT_NODE_LIMIT): boolean {
  const cells = buildCellTable(puzzle);
  const domains = initialDomains(puzzle, cells);
  const state = newSearchState(nodeLimit);
  backtrack(domains, cells, puzzle.cages, 2, state, true);
  if (state.aborted) return false; // treat unresolved as non-unique
  return state.solutions === 1;
}

export function solveRandom(puzzle: Puzzle, rng: () => number, nodeLimit = DEFAULT_NODE_LIMIT): Record<CellIndex, number> | null {
  const cells = buildCellTable(puzzle);
  const domains = initialDomains(puzzle, cells);
  const state = newSearchState(nodeLimit);
  const result = backtrack(domains, cells, puzzle.cages, 1, state, false, rng);
  if (!result) return null;
  const out: Record<CellIndex, number> = {};
  for (let c = 0; c < result.length; c++) {
    const [v] = result[c];
    out[c] = v;
  }
  return out;
}

export interface SolveTrace {
  solved: boolean;
  techniques: TechniqueCounts;
}

function emptyCounts(): TechniqueCounts {
  return {
    nakedSingle: 0,
    hiddenSingle: 0,
    pairElim: 0,
    cageInteraction: 0,
    chain: 0,
    speculative: 0,
  };
}

/**
 * A technique-instrumented solver used by the generator for difficulty rating.
 * Walks logical eliminations step by step, falling back to speculative search
 * only when logical techniques get stuck.
 */
export function solveWithTechniques(puzzle: Puzzle): SolveTrace {
  const cells = buildCellTable(puzzle);
  const domains = initialDomains(puzzle, cells);
  const counts = emptyCounts();

  let progress = true;
  while (progress) {
    progress = false;

    // naked singles: cell with only one candidate
    for (let c = 0; c < cells.length; c++) {
      if (domains[c].size === 1) {
        const [v] = domains[c];
        for (const m of cells[c].cageMates) if (domains[m].delete(v)) progress = true;
        for (const n of cells[c].neighbors) if (domains[n].delete(v)) progress = true;
        if (progress) counts.nakedSingle++;
      }
    }

    // hidden singles in cage: a value that can only fit in one cell of the cage
    for (let cgIdx = 0; cgIdx < puzzle.cages.length; cgIdx++) {
      const cage = puzzle.cages[cgIdx];
      for (let v = 1; v <= cage.length; v++) {
        const candidates = cage.filter((c) => domains[c].has(v));
        if (candidates.length === 1 && domains[candidates[0]].size > 1) {
          domains[candidates[0]] = new Set([v]);
          counts.hiddenSingle++;
          progress = true;
        }
      }
    }

    if (!progress) {
      // pair elimination within cage: if two cells share the same two-value
      // domain, remove those values from other cells in the cage
      for (let cgIdx = 0; cgIdx < puzzle.cages.length; cgIdx++) {
        const cage = puzzle.cages[cgIdx];
        for (let i = 0; i < cage.length; i++) {
          if (domains[cage[i]].size !== 2) continue;
          for (let j = i + 1; j < cage.length; j++) {
            if (domains[cage[j]].size !== 2) continue;
            const [a1, a2] = [...domains[cage[i]]];
            const [b1, b2] = [...domains[cage[j]]];
            if ((a1 === b1 && a2 === b2) || (a1 === b2 && a2 === b1)) {
              for (const other of cage) {
                if (other === cage[i] || other === cage[j]) continue;
                if (domains[other].delete(a1)) { counts.pairElim++; progress = true; }
                if (domains[other].delete(a2)) { counts.pairElim++; progress = true; }
              }
            }
          }
        }
      }
    }
  }

  // all decided?
  const stuck = cells.some((_, c) => domains[c].size > 1);
  if (!stuck) {
    return {
      solved: cells.every((_, c) => domains[c].size === 1),
      techniques: counts,
    };
  }

  // fall back to search, record as chain if it resolves without branch;
  // speculative if it branches
  const startStuck = cells.filter((_, c) => domains[c].size > 1).length;
  const state = newSearchState();
  const result = backtrack(cloneDomains(domains), cells, puzzle.cages, 1, state, false);
  if (!result) return { solved: false, techniques: counts };

  if (startStuck <= 2) counts.chain++;
  else counts.speculative++;

  return { solved: true, techniques: counts };
}
