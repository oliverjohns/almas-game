// scripts/import-campaign.ts
// One-off: import pre-generated 8x15 boards (regions + solution) and emit
// a single-chapter campaign. Givens are derived per-puzzle by dig().
import { dig } from '../src/engine/generator';
import type { CellIndex, Puzzle } from '../src/engine/types';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

interface SourcePuzzle {
  width: number;
  height: number;
  seed: number;
  regions: number[][];
  solution: number[][];
}

const INPUT = 'levels_8x15_60.json';
const OUTPUT = 'public/puzzles/campaign.json';
const CHAPTER = 1;
const CLUE_RATIO = 0.42;
// Seconds per empty cell for par time. 8x15 is larger than any prior chapter,
// so bump past the old chapter-3 rate (42) for more generous 3-star windows.
const PAR_MULTIPLIER = 60;

function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function cagesFromRegions(regions: number[][], cols: number): CellIndex[][] {
  const byId = new Map<number, CellIndex[]>();
  for (let r = 0; r < regions.length; r++) {
    for (let c = 0; c < cols; c++) {
      const id = regions[r][c];
      const idx = r * cols + c;
      const arr = byId.get(id) ?? [];
      arr.push(idx);
      byId.set(id, arr);
    }
  }
  return [...byId.values()].map((c) => c.sort((a, b) => a - b));
}

function solutionToMap(solution: number[][], cols: number): Record<CellIndex, number> {
  const out: Record<CellIndex, number> = {};
  for (let r = 0; r < solution.length; r++) {
    for (let c = 0; c < cols; c++) {
      out[r * cols + c] = solution[r][c];
    }
  }
  return out;
}

function padLevel(n: number): string {
  return n.toString().padStart(2, '0');
}

function main() {
  const src: SourcePuzzle[] = JSON.parse(readFileSync(INPUT, 'utf8'));
  const puzzles: Puzzle[] = [];

  for (let i = 0; i < src.length; i++) {
    const s = src[i];
    const rows = s.height;
    const cols = s.width;
    const id = `ch${CHAPTER}-${padLevel(i + 1)}`;
    const t0 = Date.now();

    const cages = cagesFromRegions(s.regions, cols);
    const solved = solutionToMap(s.solution, cols);
    const scaffold: Puzzle = {
      id,
      chapter: CHAPTER,
      rows,
      cols,
      cages,
      givens: {},
      parTimeSec: 0,
    };
    const rng = seeded(s.seed);
    const givens = dig(scaffold, solved, rng, CLUE_RATIO);
    const solvedCells = rows * cols - Object.keys(givens).length;
    const parTimeSec = Math.round(solvedCells * PAR_MULTIPLIER);
    puzzles.push({ ...scaffold, givens, parTimeSec });

    console.log(
      `  ${id}: ${Object.keys(givens).length}/${rows * cols} givens, par=${parTimeSec}s (${Date.now() - t0}ms)`,
    );
  }

  const out = { version: 1, puzzles };
  mkdirSync(dirname(OUTPUT), { recursive: true });
  writeFileSync(OUTPUT, JSON.stringify(out, null, 0));
  console.log(`Wrote ${puzzles.length} puzzles to ${OUTPUT}`);
}

main();
