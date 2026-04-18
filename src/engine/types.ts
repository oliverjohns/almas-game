// src/engine/types.ts

export type CellIndex = number;

export interface Puzzle {
  id: string;
  chapter: number;
  rows: number;
  cols: number;
  cages: CellIndex[][];
  givens: Record<CellIndex, number>;
  parTimeSec: number;
}

export type Move =
  | { kind: 'set'; cell: CellIndex; prev: number | null; next: number | null; hint?: boolean }
  | { kind: 'mark'; cell: CellIndex; prev: number[]; next: number[] };

export interface GameState {
  puzzleId: string;
  values: Record<CellIndex, number>;
  pencilMarks: Record<CellIndex, number[]>;
  history: Move[];
  historyIndex: number;
  elapsedSec: number;
  hintsUsed: number;
  startedAt: number;
  completedAt: number | null;
}

export interface LevelResult {
  bestTimeSec: number;
  stars: 1 | 2 | 3;
  firstSolvedAt: number;
  solveCount: number;
}

export interface Settings {
  errorHighlight: boolean;
  hintsEnabled: boolean;
  sound: boolean;
}

export interface SaveFile {
  version: 1;
  settings: Settings;
  inProgress: Record<string, GameState>;
  completed: Record<string, LevelResult>;
  currentPuzzle: string | null;
}

export const DEFAULT_SETTINGS: Settings = {
  errorHighlight: true,
  hintsEnabled: true,
  sound: true,
};

export const HINT_LIMIT = 3;
export const MAX_CAGE_SIZE = 5;
