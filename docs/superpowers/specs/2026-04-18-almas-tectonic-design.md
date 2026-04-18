# Almas — Tectonic PWA Design

**Date:** 2026-04-18
**Status:** Approved in brainstorming, pending implementation plan
**Audience:** Implementation agent (next step: writing-plans)

## 1. Goal

A tectonic (Suguru) puzzle game delivered as a Progressive Web App, hostable on GitHub Pages. Primary user is a single player who wants a calm, elegant, offline-first experience. The project is a gift and should feel considered rather than generic.

## 2. Product decisions (locked)

- **Game variant:** Tectonic / Suguru / Nanbaburokku. Grid is divided into irregular cages of varying size. Each cage must be filled 1..N where N is the cage size. No two equal numbers may touch in any of the eight neighboring cells (orthogonal or diagonal).
- **Content source:** Pre-generated static bundle — 120 puzzles shipped as JSON. No runtime generator.
- **Campaign structure:** Linear. 6 chapters × 20 levels. Complete level N to unlock N+1. No tier unlocks; strict sequence.
- **Difficulty / punishment philosophy:** Hybrid — player choices honored via settings. Error highlight, optional hints (max 3 per level), and sound are all toggleable.
- **Visual style:** Calm paper. Off-white canvas, thin ink lines, subtle pencil-like texture, monochrome ink with a single accent color.
- **Accent color:** Indigo (deep blue-violet). Used for selected cell, progress indication, and completion bloom.
- **Language:** English only.
- **Gamification scope:** Stars (1–3) per level + quiet completion ritual (ink-bloom animation and single soft chime). Pencil marks, undo, and redo are baseline playability, not gamification.
- **Tech stack:** Svelte + Vite, TypeScript, vite-plugin-pwa, vitest.
- **Hosting:** GitHub Pages, deployed via GitHub Actions from `main`.
- **Architecture split:** Pure TypeScript engine module (no Svelte imports) + thin Svelte UI layer that consumes it.

## 3. Architecture

### 3.1 File layout

```
almas-game/
├── index.html
├── vite.config.ts                      # `base` set for GH Pages subpath
├── public/
│   ├── manifest.webmanifest
│   ├── icons/                          # paper-style diamond icon, maskable variants
│   └── puzzles/
│       └── campaign.json               # 120 pre-generated puzzles
├── src/
│   ├── engine/                         # pure TS, zero Svelte imports
│   │   ├── types.ts
│   │   ├── board.ts                    # applyMove, undo, redo
│   │   ├── rules.ts                    # tectonic rule checks
│   │   ├── solver.ts                   # constraint propagation, unique-solution check
│   │   ├── generator.ts                # used only by offline script
│   │   └── progress.ts                 # star computation from elapsed/hints
│   ├── persistence/
│   │   └── storage.ts                  # localStorage adapter, versioned schema
│   ├── ui/
│   │   ├── App.svelte                  # top-level, mode switcher (map | board | settings)
│   │   ├── ChapterMap.svelte
│   │   ├── Board.svelte
│   │   ├── Cell.svelte
│   │   ├── NumberPad.svelte
│   │   ├── CompletionOverlay.svelte
│   │   └── Settings.svelte
│   ├── stores/
│   │   ├── game.ts                     # current puzzle state (Svelte writable)
│   │   └── campaign.ts                 # progress, unlocks
│   ├── styles/
│   │   ├── paper.css                   # design tokens
│   │   └── global.css
│   └── main.ts                         # mount + service worker registration
├── scripts/
│   └── generate-campaign.ts            # node script, not shipped
└── tests/
    └── engine/                         # vitest, no DOM
```

### 3.2 Module boundaries

- `engine/` never imports from `ui/`, `stores/`, or `persistence/`. It is pure TypeScript operating on plain data.
- `stores/` is a thin Svelte wrapper: a writable holding a `GameState`, with a `dispatch(move)` method that delegates to `engine/board.ts` and writes the returned new state.
- `persistence/` is called by `stores/` after state changes (debounced).
- `ui/` subscribes to stores and emits input events that stores translate into `Move` objects.

This separation lets the engine be unit-tested with vitest in a pure Node environment, with no JSDOM or component mounting.

## 4. Data model

```ts
// engine/types.ts

type CellIndex = number;   // flat index, row * cols + col

interface Puzzle {
  id: string;                            // e.g. "ch2-07"
  chapter: number;                       // 1..6
  rows: number;
  cols: number;
  cages: CellIndex[][];                  // each cage = array of cell indices
  givens: Record<CellIndex, number>;     // pre-filled clues
  parTimeSec: number;                    // threshold for 3 stars
}

interface GameState {
  puzzleId: string;
  values: Record<CellIndex, number>;     // includes givens; missing = empty
  pencilMarks: Record<CellIndex, number[]>;
  history: Move[];
  historyIndex: number;                  // points past last applied move
  elapsedSec: number;
  hintsUsed: number;
  startedAt: number;                     // epoch ms (for UI timer accuracy)
  completedAt: number | null;
}

type Move =
  | { kind: "set"; cell: CellIndex; prev: number | null; next: number | null }
  | { kind: "mark"; cell: CellIndex; prev: number[]; next: number[] };

// persistence/storage.ts

interface SaveFile {
  version: 1;
  settings: {
    errorHighlight: boolean;             // default: true
    hintsEnabled: boolean;               // default: true
    sound: boolean;                      // default: true
  };
  inProgress: Record<string, GameState>; // one per puzzle
  completed: Record<string, LevelResult>;
  currentPuzzle: string | null;
}

interface LevelResult {
  bestTimeSec: number;
  stars: 1 | 2 | 3;
  firstSolvedAt: number;
  solveCount: number;
}
```

### 4.1 Rule engine

`engine/rules.ts` exposes:

- `createInitialState(puzzle): GameState` — builds a fresh state: `values = { ...puzzle.givens }`, empty pencil marks, empty history, `startedAt = Date.now()`.
- `isValidMove(state, puzzle, cell, value)` — returns `true` if placing `value` in `cell` violates no tectonic rule. Checks: value in range `[1, cageSize]`, no equal value in the 8 touching neighbors whether inside or outside the same cage. Also checks cage cannot already contain `value` (since cage must be filled with distinct 1..N, any duplicate fails).
- `errorsOn(state, puzzle): Set<CellIndex>` — returns all cells currently violating rules. Used for the error-highlight toggle.
- `isSolved(state, puzzle)` — every cell filled and `errorsOn` is empty.

`engine/board.ts` exposes:

- `applyMove(state, puzzle, move): GameState` — returns a new state with the move appended. If `historyIndex < history.length`, future history is truncated before appending (standard undo/redo behavior).
- `undo(state): GameState` — reverts the last applied move, decrements `historyIndex`.
- `redo(state): GameState` — reapplies the next move, increments `historyIndex`.

### 4.2 Star computation

Determined at completion time. Assume `elapsed` seconds and `hintsUsed`:

- **3 stars:** `hintsUsed === 0 && elapsed <= parTimeSec`
- **2 stars:** `hintsUsed === 0 || elapsed <= parTimeSec` (but not both)
- **1 star:** otherwise (still counts as a completion)

On re-play, the best result wins: `stars = max(prevStars, newStars)`, `bestTimeSec = min(prevBest, elapsed)`.

## 5. Components & data flow

### 5.1 Screens

The app has no router. `App.svelte` holds a `mode` state: `"map" | "board" | "settings"`. Transitions are function calls on the store.

- **ChapterMap.svelte** — horizontally scrollable strip; each chapter is a vertical column of 20 tiles. Tile shows level id, 0–3 ink-drawn stars (hollow for unearned, filled ink for earned). Locked tiles appear grayed with a thin lock glyph. Tap → set `currentPuzzle` → switch to board.
- **Board.svelte** — header (back, level id, timer, undo/redo, hint button when enabled), grid area, footer (NumberPad on mobile). Desktop shows number pad as a sidebar.
- **Settings.svelte** — reached from a small gear icon on ChapterMap. Three toggles. Changes apply immediately.
- **CompletionOverlay.svelte** — mounted on top of Board when `state.completedAt !== null`. Shows elapsed time, stars earned, "Next level" button.

### 5.2 Input

- **Tap cell** — select it. Tapping selected cell deselects.
- **Number key 1–5 / tap pad number** — emits `set` move on selected cell. Valid numbers are `1..maxCageSize` (5 in this game).
- **Pencil mode** — toggle button (or Shift+num / long-press pad number on mobile) emits `mark` move.
- **Delete / Backspace / 0** — clears the selected cell (`set` with `next: null`).
- **Ctrl/Cmd+Z** — undo. **Ctrl/Cmd+Shift+Z** — redo.
- **Arrow keys** — moves selection within grid bounds.

The numeric pad shows 1..N where N is the largest cage size present in the current puzzle (always ≤ 5 in this game).

**Givens vs entered values.** Given cells render with slightly heavier ink weight (CSS `font-weight: 600`) and are not editable — tapping them selects (for highlighting relationships) but number input is ignored. Player-entered values use normal ink weight and are editable/clearable.

**Hint behavior** (when `hintsEnabled` is on and `hintsUsed < 3`): tapping the hint button reveals one correct value in a currently empty non-given cell. Selection rule: pick the empty cell whose correct value is most deducible from current state (solver's next logical step). The revealed cell is filled via a `set` move so undo reverses it, but `hintsUsed` does not decrement on undo (hints are spent). Hint button is disabled when all 3 are used or when puzzle has no empty cells.

### 5.3 Data flow

```
User input (pointer or keydown)
     ↓
Board.svelte event handler
     ↓
gameStore.dispatch(move)
     ↓
engine/board.ts applyMove(state, move) → newState
     ↓
gameStore.set(newState)   — reactive, Svelte re-renders
     ↓
persistence/storage.ts debouncedSave (500ms idle)
     ↓
localStorage
```

### 5.4 Grid rendering

CSS grid for cell positions. Each `Cell.svelte` shows value (ink glyph) or pencil marks (tiny 1–N grid in corners). A single `<svg>` overlay sits on top of the grid and draws cage borders: for each cage, walk its perimeter edges and render them as thicker indigo strokes. Internal cell borders are a single faint CSS grid gap. This avoids computing per-cell border sides.

### 5.5 Completion flow

`applyMove` checks `isSolved` after each move. If solved: sets `completedAt`, stops the timer, and the store emits a `completed` signal. CompletionOverlay animates a radial SVG ink bloom outward from the center cell (~1.5s), plays a single soft chime (Web Audio API, sine-wave pluck with short envelope — no asset file needed), and displays the results. "Next level" returns to ChapterMap with the new level unlocked and scrolled into view.

## 6. Puzzle generation (offline)

`scripts/generate-campaign.ts` runs once (or whenever we regenerate) via `pnpm generate`. Output is committed as `public/puzzles/campaign.json`. The script is node-only and not part of the app bundle.

### 6.1 Pipeline

1. **Partition.** Given rows × cols, flood-fill random cages of sizes 1–5 until the grid is covered. Constraints: no cage exceeds 5, target mean cage size ~3.5. Retry partitions that produce too many singletons or lopsided distributions.
2. **Fill.** Use the solver in reverse: for each cell, pick a random value in `[1, cageSize]` satisfying tectonic rules; backtrack on conflict. Produces one fully valid solved grid.
3. **Dig.** Shuffle cell order. For each cell: tentatively remove it; run solver; if the puzzle still has exactly one solution, keep it removed; otherwise restore. Continues until no further removals preserve uniqueness.
4. **Rate.** Re-run the solver instrumented to count which techniques were used: naked singles, hidden singles, cage pair elimination, multi-cage interaction, and whether any speculative branching was required. Technique depth maps to chapter tier.
5. **Curate.** Generate ~10× the target per chapter. Filter by required technique band. Pick 20 per chapter using a heuristic that rewards cage-size variety and roughly symmetric clue placement (tie-breaker only).
6. **Par time.** `parTimeSec = solvedCells × chapterMultiplier`, where multipliers are `[6, 8, 10, 14, 20, 28]` for chapters 1–6. Adjusted after first real playthrough.

### 6.2 Chapter curve

| Ch | Grid | % Given | Techniques required      |
| -- | ---- | ------- | ------------------------ |
| 1  | 5×5  | ~60%    | naked singles            |
| 2  | 5×6  | ~50%    | + hidden singles         |
| 3  | 6×6  | ~45%    | + pair elimination       |
| 4  | 6×7  | ~40%    | + cage interaction       |
| 5  | 7×7  | ~35%    | + multi-cell chains      |
| 6  | 7×8  | ~30%    | + speculative branching  |

### 6.3 Bundle size

120 puzzles at ~500 bytes of JSON each is ~60 KB raw, ~15 KB gzipped. No paging or chunk loading needed — all puzzles ship in one file, read once on app start.

## 7. Persistence

- Single localStorage key: `almas:save:v1`. Value is the `SaveFile` JSON.
- `storage.ts` exposes `load(): SaveFile`, `save(partial: DeepPartial<SaveFile>)`, and `reset()`.
- Writes are debounced 500ms during play. Writes are immediate on completion or when navigating away from the board.
- Schema guard: if `JSON.parse` throws or `version` does not match, we reset to defaults, log once, and continue. No modal.
- Migration hook exists for v2+ but is a no-op for v1.

## 8. Offline / PWA

- `vite-plugin-pwa` with `registerType: 'autoUpdate'`.
- Precache list: HTML, JS, CSS, icons, `campaign.json`. Expected total ~150 KB gzipped.
- Manifest: `name: "Almas"`, `short_name: "Almas"`, `display: "standalone"`, `theme_color: indigo`, `background_color: off-white`, maskable icons provided.
- Runtime makes zero network calls beyond the initial precache fetch.

## 9. Error handling

Minimal by design, matching the app's small surface area.

- Corrupt save → reset to defaults, log once, continue.
- Unknown `puzzleId` in save (old build) → drop that entry, keep the rest.
- Invalid move attempted by the engine → returns the input state unchanged. The UI layer prevents this from happening in practice (disabled input outside grid, number pad scoped to valid digits).
- No global error boundary beyond Svelte's default. The codebase is small enough to audit; a production error would be treated as a bug to fix, not routed around.

## 10. Testing

Vitest, targeting the engine only. UI is exercised by playing.

- `rules.test.ts` — table-driven: valid/invalid placements across cage boundaries, all 8 directions for touching-equal check, full-grid validation.
- `board.test.ts` — `applyMove`, `undo`, `redo` symmetry; pencil-mark idempotence; history truncation when making a move after undo.
- `solver.test.ts` — solves a small known puzzle; detects unique vs multi-solution cases.
- `generator.test.ts` — smoke test: generate a 5×5, verify it is uniquely solvable.
- `progress.test.ts` — star computation edge cases (exact par time, zero hints with over-par, repeated solves keep the best).

Coverage target: engine modules 90%+. No UI tests.

## 11. CI / Deploy

- GitHub Actions workflow on push to `main`: `pnpm install` → `pnpm test` → `pnpm build` → deploy `dist/` to the `gh-pages` branch (peaceiris/actions-gh-pages or the official Pages action).
- `vite.config.ts` sets `base: '/almas-game/'` so asset URLs resolve under the repo subpath.
- No preview deployments. No custom domain for v1.

## 12. Out of scope (explicit YAGNI)

- Accounts, cloud sync, leaderboards
- Multiplayer
- Dark mode (calm paper is inherently light)
- Localization (English only)
- Analytics
- Daily puzzle, stats page, achievements, chapter-transition screens
- Custom puzzle editor
- Runtime puzzle generator

## 13. Success criteria

1. Player can open the site on phone or laptop, install it as a PWA, and play fully offline.
2. All 120 campaign puzzles are solvable with a unique solution.
3. Progress persists across sessions and is resilient to corrupt saves.
4. Engine module test coverage ≥ 90%.
5. Lighthouse PWA audit passes on a clean install.
6. No layout jank at viewports from 320px wide to 1920px wide.
