// src/stores/game.ts
import { writable, get } from 'svelte/store';
import type { GameState, Puzzle, Move } from '$engine/types';
import { createInitialState, applyMove, undo as undoFn, redo as redoFn } from '$engine/board';
import { errorsOn, isSolved } from '$engine/rules';
import { solve } from '$engine/solver';
import { load, save, saveDebounced } from '$persistence/storage';
import { mergeResult } from '$engine/progress';
import { recordResult } from './campaign';

interface GameContext {
  puzzle: Puzzle | null;
  state: GameState | null;
}

const ctx = writable<GameContext>({ puzzle: null, state: null });

export const game = {
  subscribe: ctx.subscribe,
  start(puzzle: Puzzle): void {
    const all = load();
    const existing = all.inProgress[puzzle.id];
    const state = existing ?? createInitialState(puzzle, Date.now());
    ctx.set({ puzzle, state });
    save({ ...all, currentPuzzle: puzzle.id });
  },
  dispatch(move: Move): void {
    const c = get(ctx);
    if (!c.puzzle || !c.state) return;
    const next = applyMove(c.state, c.puzzle, move);
    ctx.set({ puzzle: c.puzzle, state: next });
    const all = load();
    all.inProgress = { ...all.inProgress, [c.puzzle.id]: next };
    saveDebounced(all);

    if (next.completedAt !== null && c.state.completedAt === null) {
      const result = mergeResult(all.completed[c.puzzle.id] ?? null, {
        elapsedSec: next.elapsedSec,
        hintsUsed: next.hintsUsed,
        parTimeSec: c.puzzle.parTimeSec,
        solvedAt: next.completedAt,
      });
      recordResult(c.puzzle.id, result);
      delete all.inProgress[c.puzzle.id];
      saveDebounced(all);
    }
  },
  undo(): void {
    const c = get(ctx);
    if (!c.puzzle || !c.state) return;
    const next = undoFn(c.state);
    ctx.set({ puzzle: c.puzzle, state: next });
  },
  redo(): void {
    const c = get(ctx);
    if (!c.puzzle || !c.state) return;
    const next = redoFn(c.state);
    ctx.set({ puzzle: c.puzzle, state: next });
  },
  tick(): void {
    const c = get(ctx);
    if (!c.state || c.state.completedAt) return;
    ctx.set({
      puzzle: c.puzzle,
      state: { ...c.state, elapsedSec: c.state.elapsedSec + 1 },
    });
  },
  useHint(): void {
    const c = get(ctx);
    if (!c.puzzle || !c.state) return;
    if (c.state.hintsUsed >= 3) return;
    const solved = solve(c.puzzle);
    if (!solved) return;
    const total = c.puzzle.rows * c.puzzle.cols;
    // prefer empty cells where the solver has most confidence (smallest current
    // domain). We approximate by picking any empty non-given cell.
    let target: number | null = null;
    for (let i = 0; i < total; i++) {
      if (c.puzzle.givens[i] !== undefined) continue;
      if (c.state.values[i] !== undefined) continue;
      target = i;
      break;
    }
    if (target === null) return;
    const value = solved[target];
    const move: Move = { kind: 'set', cell: target, prev: null, next: value, hint: true };
    const next = applyMove(c.state, c.puzzle, move);
    const newState = { ...next, hintsUsed: c.state.hintsUsed + 1 };
    ctx.set({ puzzle: c.puzzle, state: newState });
  },
  errors(): Set<number> {
    const c = get(ctx);
    if (!c.puzzle || !c.state) return new Set();
    return errorsOn(c.state, c.puzzle);
  },
  isSolved(): boolean {
    const c = get(ctx);
    if (!c.puzzle || !c.state) return false;
    return isSolved(c.state, c.puzzle);
  },
};
