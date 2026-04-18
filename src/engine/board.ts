// src/engine/board.ts
import type { GameState, Move, Puzzle } from './types';
import { errorsOn, isSolved } from './rules';

export function createInitialState(puzzle: Puzzle, now: number): GameState {
  return {
    puzzleId: puzzle.id,
    values: { ...puzzle.givens },
    pencilMarks: {},
    history: [],
    historyIndex: 0,
    elapsedSec: 0,
    hintsUsed: 0,
    startedAt: now,
    completedAt: null,
  };
}

function cloneValues(obj: Record<number, number>): Record<number, number> {
  return { ...obj };
}
function cloneMarks(obj: Record<number, number[]>): Record<number, number[]> {
  const out: Record<number, number[]> = {};
  for (const [k, v] of Object.entries(obj)) out[Number(k)] = [...v];
  return out;
}

export function applyMove(state: GameState, puzzle: Puzzle, move: Move): GameState {
  if (move.kind === 'set' && puzzle.givens[move.cell] !== undefined) {
    throw new Error(`Cell ${move.cell} is a given and cannot be set`);
  }
  if (move.kind === 'mark' && state.values[move.cell] !== undefined) {
    throw new Error(`cannot mark cell ${move.cell} that already has a value`);
  }

  const values = cloneValues(state.values);
  const pencilMarks = cloneMarks(state.pencilMarks);

  if (move.kind === 'set') {
    if (move.next === null) delete values[move.cell];
    else values[move.cell] = move.next;
    delete pencilMarks[move.cell];
  } else {
    if (move.next.length === 0) delete pencilMarks[move.cell];
    else pencilMarks[move.cell] = [...move.next];
  }

  // truncate any "future" history then append
  const history = state.history.slice(0, state.historyIndex).concat(move);
  const next: GameState = {
    ...state,
    values,
    pencilMarks,
    history,
    historyIndex: history.length,
  };

  if (isSolved(next, puzzle) && next.completedAt === null) {
    next.completedAt = Date.now();
  }
  // sanity check: errorsOn is used by UI; not applied here.
  void errorsOn;

  return next;
}

export function undo(state: GameState): GameState {
  if (state.historyIndex === 0) return state;
  const move = state.history[state.historyIndex - 1];
  const values = cloneValues(state.values);
  const pencilMarks = cloneMarks(state.pencilMarks);

  if (move.kind === 'set') {
    if (move.prev === null) delete values[move.cell];
    else values[move.cell] = move.prev;
  } else {
    if (move.prev.length === 0) delete pencilMarks[move.cell];
    else pencilMarks[move.cell] = [...move.prev];
  }

  return { ...state, values, pencilMarks, historyIndex: state.historyIndex - 1 };
}

export function redo(state: GameState): GameState {
  if (state.historyIndex >= state.history.length) return state;
  const move = state.history[state.historyIndex];
  const values = cloneValues(state.values);
  const pencilMarks = cloneMarks(state.pencilMarks);

  if (move.kind === 'set') {
    if (move.next === null) delete values[move.cell];
    else values[move.cell] = move.next;
    delete pencilMarks[move.cell];
  } else {
    if (move.next.length === 0) delete pencilMarks[move.cell];
    else pencilMarks[move.cell] = [...move.next];
  }

  return { ...state, values, pencilMarks, historyIndex: state.historyIndex + 1 };
}
