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
): boolean {
  let changed = true;
  while (changed) {
    changed = false;
    for (let c = 0; c < cells.length; c++) {
      if (domains[c].size === 0) return false;
      if (domains[c].size === 1) {
        const [v] = domains[c];
        // eliminate v from cage mates and touching neighbors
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

function backtrack(
  domains: Set<number>[],
  cells: Cell[],
  countLimit: number,
  counter: { count: number },
  findAll: boolean,
): Set<number>[] | null {
  if (!propagate(domains, cells)) return null;

  const next = pickUnresolved(domains);
  if (next === -1) {
    counter.count++;
    return findAll ? null : domains;
  }

  let firstResult: Set<number>[] | null = null;
  const values = [...domains[next]];
  for (const v of values) {
    if (!findAll && firstResult) break;
    if (counter.count >= countLimit) break;
    const clone = cloneDomains(domains);
    clone[next] = new Set([v]);
    const r = backtrack(clone, cells, countLimit, counter, findAll);
    if (r && !firstResult) firstResult = r;
  }
  return firstResult;
}

export function solve(puzzle: Puzzle): Record<CellIndex, number> | null {
  const cells = buildCellTable(puzzle);
  const domains = initialDomains(puzzle, cells);
  const counter = { count: 0 };
  const result = backtrack(domains, cells, 1, counter, false);
  if (!result) return null;
  const out: Record<CellIndex, number> = {};
  for (let c = 0; c < result.length; c++) {
    const [v] = result[c];
    out[c] = v;
  }
  return out;
}

export function isUnique(puzzle: Puzzle): boolean {
  const cells = buildCellTable(puzzle);
  const domains = initialDomains(puzzle, cells);
  const counter = { count: 0 };
  backtrack(domains, cells, 2, counter, true);
  return counter.count === 1;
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
  const counter = { count: 0 };
  const result = backtrack(cloneDomains(domains), cells, 1, counter, false);
  if (!result) return { solved: false, techniques: counts };

  if (startStuck <= 2) counts.chain++;
  else counts.speculative++;

  return { solved: true, techniques: counts };
}
