// Dev-only console helpers. Imported only when import.meta.env.DEV.
import { get } from 'svelte/store';
import { puzzles, completed, recordResult } from '$stores/campaign';
import { game } from '$stores/game';
import { solve } from '$engine/solver';
import { errorsOn, isSolved } from '$engine/rules';
import type { Move } from '$engine/types';
import { load, save } from '$persistence/storage';

function jumpTo(id: string): void {
  const list = get(puzzles);
  const p = list.find((x) => x.id === id);
  if (!p) {
    console.warn(`[almasDev] no puzzle with id ${id}. have ${list.length} puzzles loaded`);
    return;
  }
  // Mark prior level complete so unlocks cascade (doesn't matter for dev
  // purposes, but keeps the map display consistent).
  const idx = list.findIndex((x) => x.id === p.id);
  for (let i = 0; i < idx; i++) {
    if (!get(completed)[list[i].id]) {
      recordResult(list[i].id, {
        bestTimeSec: 30,
        stars: 3,
        firstSolvedAt: Date.now(),
        solveCount: 1,
      });
    }
  }
  const goBoard = (window as any).__almasGoToBoard as ((p: typeof list[number]) => void) | undefined;
  if (goBoard) goBoard(p);
  else {
    console.warn('[almasDev] App bridge not installed yet — reload and retry');
  }
  console.info(`[almasDev] opened ${p.id}`);
}

function currentSnapshot(): { puzzle: any; state: any } | null {
  let snap: { puzzle: any; state: any } | null = null;
  const un = game.subscribe((c) => { snap = c; });
  un();
  return snap;
}

function autoSolve(): void {
  const snap = currentSnapshot();
  if (!snap || !snap.puzzle || !snap.state) {
    console.warn('[almasDev] no active puzzle. Use almasDev.jumpTo("ch1-01") first.');
    return;
  }
  const { puzzle, state } = snap;
  const solution = solve(puzzle);
  if (!solution) {
    console.warn('[almasDev] solver returned null — puzzle is broken');
    return;
  }
  const total = puzzle.rows * puzzle.cols;
  const empties: number[] = [];
  for (let i = 0; i < total; i++) {
    if (puzzle.givens[i] !== undefined) continue;
    if (state.values[i] !== undefined) continue;
    empties.push(i);
  }
  if (empties.length === 0) {
    console.info('[almasDev] puzzle already filled');
    return;
  }
  const toFill = empties.slice(0, -1);
  for (const cell of toFill) {
    const move: Move = { kind: 'set', cell, prev: null, next: solution[cell] };
    game.dispatch(move);
  }
  const last = empties[empties.length - 1];
  console.info(
    `[almasDev] filled ${toFill.length} cells. Tap cell ${last} (row ${Math.floor(last / puzzle.cols)}, col ${last % puzzle.cols}) and enter ${solution[last]} to trigger completion.`,
  );
}

function solveInstantly(): void {
  const snap = currentSnapshot();
  if (!snap || !snap.puzzle || !snap.state) {
    console.warn('[almasDev] no active puzzle');
    return;
  }
  const { puzzle, state } = snap;
  const solution = solve(puzzle);
  if (!solution) return;
  const total = puzzle.rows * puzzle.cols;
  for (let i = 0; i < total; i++) {
    if (puzzle.givens[i] !== undefined) continue;
    if (state.values[i] === solution[i]) continue;
    const move: Move = { kind: 'set', cell: i, prev: state.values[i] ?? null, next: solution[i] };
    game.dispatch(move);
  }
  console.info('[almasDev] solved. Completion overlay should appear.');
}

function unlockAll(): void {
  const list = get(puzzles);
  const now = Date.now();
  for (const p of list) {
    recordResult(p.id, {
      bestTimeSec: 30,
      stars: 3,
      firstSolvedAt: now,
      solveCount: 1,
    });
  }
  console.info(`[almasDev] marked all ${list.length} levels 3-star complete.`);
}

function diagnose(): void {
  const snap = currentSnapshot();
  if (!snap || !snap.puzzle || !snap.state) {
    console.warn('[almasDev] no active puzzle');
    return;
  }
  const { puzzle, state } = snap;
  const total = puzzle.rows * puzzle.cols;
  const emptyCells: number[] = [];
  for (let i = 0; i < total; i++) {
    if (state.values[i] === undefined) emptyCells.push(i);
  }
  const errs = errorsOn(state, puzzle);
  console.info('[almasDev] diagnose', {
    puzzleId: puzzle.id,
    rows: puzzle.rows,
    cols: puzzle.cols,
    totalCells: total,
    filledCells: total - emptyCells.length,
    emptyCells,
    errors: [...errs],
    completedAt: state.completedAt,
    isSolved: isSolved(state, puzzle),
  });
}

function resetAll(): void {
  const all = load();
  save({
    version: 2,
    settings: all.settings,
    inProgress: {},
    completed: {},
    currentPuzzle: null,
  });
  console.info('[almasDev] progress wiped. Reload the page.');
}

export function installDevHelpers(): void {
  (window as any).almasDev = { jumpTo, autoSolve, solveInstantly, unlockAll, resetAll, diagnose };
  console.info(
    '[almasDev] installed. Try: almasDev.jumpTo("ch3-01"), almasDev.autoSolve(), almasDev.solveInstantly(), almasDev.unlockAll(), almasDev.resetAll(), almasDev.diagnose()',
  );
}
