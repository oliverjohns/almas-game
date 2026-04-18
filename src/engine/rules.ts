// src/engine/rules.ts
import type { CellIndex, GameState, Puzzle } from './types';

export function rowColOf(cell: CellIndex, cols: number): [number, number] {
  return [Math.floor(cell / cols), cell % cols];
}

export function indexOf(row: number, col: number, cols: number): CellIndex {
  return row * cols + col;
}

export function neighborsOf(cell: CellIndex, rows: number, cols: number): Set<CellIndex> {
  const result = new Set<CellIndex>();
  const [r, c] = rowColOf(cell, cols);
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      result.add(indexOf(nr, nc, cols));
    }
  }
  return result;
}

export function cageOf(puzzle: Puzzle, cell: CellIndex): CellIndex[] {
  const cage = puzzle.cages.find((c) => c.includes(cell));
  if (!cage) throw new Error(`Cell ${cell} is not in any cage`);
  return cage;
}

export function isValidMove(
  state: GameState,
  puzzle: Puzzle,
  cell: CellIndex,
  value: number,
): boolean {
  const cage = cageOf(puzzle, cell);
  if (value < 1 || value > cage.length) return false;

  // cage: value cannot already appear in another cell of this cage
  for (const c of cage) {
    if (c === cell) continue;
    if (state.values[c] === value) return false;
  }

  // touching rule: value cannot appear in any of the 8 neighbors
  const neighbors = neighborsOf(cell, puzzle.rows, puzzle.cols);
  for (const n of neighbors) {
    if (state.values[n] === value) return false;
  }

  return true;
}
