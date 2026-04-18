# Almas — Tectonic PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a tectonic (Suguru) puzzle PWA with 120 pre-generated levels, linear campaign, pencil marks, undo/redo, stars, and offline-first behavior — hostable on GitHub Pages.

**Architecture:** Svelte + Vite SPA with a pure TypeScript engine (no Svelte imports) consumed by a thin UI layer. All puzzle logic (rules, solver, generator) is unit-tested in Node. Puzzles are pre-generated once via a script and shipped as JSON.

**Tech Stack:** Svelte 5, Vite, TypeScript, vite-plugin-pwa, vitest, bun. Deployed to GitHub Pages via GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-04-18-almas-tectonic-design.md`

---

## File Structure

**Created by this plan:**

| Path | Responsibility |
| ---- | -------------- |
| `package.json` | deps, scripts (`dev`, `build`, `test`, `generate`) |
| `bun.lock` | bun lockfile (produced by `bun install`) |
| `tsconfig.json` | TS config, strict |
| `vite.config.ts` | Vite, Svelte plugin, vite-plugin-pwa, `base` for GH Pages |
| `svelte.config.js` | Svelte config (vitePreprocess) |
| `vitest.config.ts` | vitest, node env for engine tests |
| `index.html` | SPA entry |
| `.gitignore` | node_modules, dist, etc. |
| `.github/workflows/deploy.yml` | CI: test + build + deploy to Pages |
| `public/manifest.webmanifest` | PWA manifest |
| `public/icons/*.png` | app icons |
| `public/puzzles/campaign.json` | 120 generated puzzles (built via script, committed) |
| `src/main.ts` | mount + register SW |
| `src/engine/types.ts` | `Puzzle`, `GameState`, `Move`, `LevelResult`, etc. |
| `src/engine/rules.ts` | `isValidMove`, `errorsOn`, `isSolved`, `neighborsOf`, `cageOf` |
| `src/engine/board.ts` | `createInitialState`, `applyMove`, `undo`, `redo` |
| `src/engine/solver.ts` | `solve`, `isUnique`, `solveWithTechniques` |
| `src/engine/generator.ts` | `partition`, `fill`, `dig`, `rate`, `generatePuzzle` |
| `src/engine/progress.ts` | `computeStars`, `mergeResult` |
| `src/persistence/storage.ts` | `load`, `save`, `reset`, debounce |
| `src/stores/game.ts` | current puzzle state (Svelte writable + dispatcher) |
| `src/stores/campaign.ts` | campaign/progress loading, unlock logic |
| `src/stores/settings.ts` | settings store |
| `src/ui/App.svelte` | mode switcher |
| `src/ui/ChapterMap.svelte` | level select |
| `src/ui/Board.svelte` | grid + SVG cage overlay + input |
| `src/ui/Cell.svelte` | single cell |
| `src/ui/NumberPad.svelte` | touch input |
| `src/ui/CompletionOverlay.svelte` | ink-bloom + chime |
| `src/ui/Settings.svelte` | three toggles |
| `src/ui/StarRow.svelte` | shared star renderer |
| `src/styles/paper.css` | design tokens (colors, spacing, typography) |
| `src/styles/global.css` | resets, body styles |
| `src/audio/chime.ts` | Web Audio chime |
| `scripts/generate-campaign.ts` | node script: generates 120 puzzles, writes JSON |
| `tests/engine/rules.test.ts` | rule tests |
| `tests/engine/board.test.ts` | move/undo/redo tests |
| `tests/engine/solver.test.ts` | solver tests |
| `tests/engine/generator.test.ts` | generator smoke tests |
| `tests/engine/progress.test.ts` | star tests |
| `tests/persistence/storage.test.ts` | storage tests |

---

## Task 1: Initialize git and package manifest

**Files:**
- Create: `.gitignore`
- Create: `package.json`
- Create: `README.md`

- [ ] **Step 1: Init git and set default branch**

Run (from `/Users/o2k/kod/almas-game/`):

```bash
git init -b main
```

Expected: `Initialized empty Git repository ...`

- [ ] **Step 2: Create `.gitignore`**

```
node_modules/
dist/
.DS_Store
*.log
.env
.env.*
coverage/
.vite/
```

- [ ] **Step 3: Create `package.json`**

```json
{
  "name": "almas-game",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit && svelte-check",
    "generate": "tsx scripts/generate-campaign.ts"
  },
  "devDependencies": {
    "@sveltejs/vite-plugin-svelte": "^4.0.0",
    "@tsconfig/svelte": "^5.0.4",
    "svelte": "^5.0.0",
    "svelte-check": "^4.0.0",
    "tsx": "^4.19.0",
    "typescript": "^5.6.0",
    "vite": "^5.4.0",
    "vite-plugin-pwa": "^0.20.0",
    "vitest": "^2.1.0"
  }
}
```

- [ ] **Step 4: Create minimal README**

```markdown
# Almas

A tectonic (Suguru) puzzle game. PWA, offline-first.

## Develop

    bun install
    bun run dev

## Test

    bun run test

## Generate campaign puzzles

    bun run generate

## Build + preview

    bun run build
    bun run preview
```

- [ ] **Step 5: Install deps**

Run:

```bash
bun install
```

Expected: lockfile `bun.lock` created, `node_modules/` populated.

- [ ] **Step 6: Commit**

```bash
git add .gitignore package.json bun.lock README.md
git commit -m "chore: init project with bun and base deps"
```

---

## Task 2: TypeScript + Vite + Svelte configuration

**Files:**
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `svelte.config.js`
- Create: `vitest.config.ts`
- Create: `index.html`
- Create: `src/main.ts`
- Create: `src/app.d.ts`

- [ ] **Step 1: Create `tsconfig.json`**

```json
{
  "extends": "@tsconfig/svelte/tsconfig.json",
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "isolatedModules": true,
    "allowImportingTsExtensions": false,
    "resolveJsonModule": true,
    "skipLibCheck": true,
    "baseUrl": ".",
    "paths": {
      "$engine/*": ["src/engine/*"],
      "$stores/*": ["src/stores/*"],
      "$ui/*": ["src/ui/*"],
      "$persistence/*": ["src/persistence/*"],
      "$audio/*": ["src/audio/*"]
    }
  },
  "include": ["src/**/*", "scripts/**/*", "tests/**/*"]
}
```

- [ ] **Step 2: Create `tsconfig.node.json`**

```json
{
  "compilerOptions": {
    "composite": true,
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "allowSyntheticDefaultImports": true,
    "strict": true
  },
  "include": ["vite.config.ts", "vitest.config.ts"]
}
```

- [ ] **Step 3: Create `svelte.config.js`**

```js
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

export default {
  preprocess: vitePreprocess(),
};
```

- [ ] **Step 4: Create `vite.config.ts`**

```ts
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';
import { resolve } from 'node:path';

export default defineConfig({
  base: '/almas-game/',
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png', 'puzzles/campaign.json'],
      manifest: {
        name: 'Almas',
        short_name: 'Almas',
        description: 'A calm tectonic puzzle game',
        theme_color: '#3f3cbb',
        background_color: '#faf7f2',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/almas-game/',
        scope: '/almas-game/',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,webmanifest,json}'],
      },
    }),
  ],
  resolve: {
    alias: {
      $engine: resolve(__dirname, 'src/engine'),
      $stores: resolve(__dirname, 'src/stores'),
      $ui: resolve(__dirname, 'src/ui'),
      $persistence: resolve(__dirname, 'src/persistence'),
      $audio: resolve(__dirname, 'src/audio'),
    },
  },
});
```

- [ ] **Step 5: Create `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/engine/**', 'src/persistence/**'],
      thresholds: { lines: 90, functions: 90, branches: 85, statements: 90 },
    },
  },
  resolve: {
    alias: {
      $engine: resolve(__dirname, 'src/engine'),
      $persistence: resolve(__dirname, 'src/persistence'),
    },
  },
});
```

- [ ] **Step 6: Create `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#3f3cbb" />
    <title>Almas</title>
    <link rel="icon" type="image/png" href="/almas-game/icons/icon-192.png" />
    <link rel="stylesheet" href="/src/styles/global.css" />
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

- [ ] **Step 7: Create `src/app.d.ts`**

```ts
/// <reference types="svelte" />
/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />
```

- [ ] **Step 8: Create `src/main.ts` stub**

```ts
import './styles/global.css';
import './styles/paper.css';

const el = document.getElementById('app');
if (el) el.textContent = 'almas boot';
```

(We will replace this with the Svelte mount once App.svelte exists in Task 19.)

- [ ] **Step 9: Create stub styles files so import does not fail**

`src/styles/global.css`:

```css
*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
```

`src/styles/paper.css`:

```css
/* will be populated in Task 4 */
```

- [ ] **Step 10: Verify typecheck + dev server**

Run:

```bash
bun run typecheck
```

Expected: no errors.

Run:

```bash
bun run dev
```

Expected: server starts. Visit the printed URL. Should see "almas boot". Stop with Ctrl+C.

- [ ] **Step 11: Commit**

```bash
git add tsconfig.json tsconfig.node.json svelte.config.js vite.config.ts vitest.config.ts index.html src/main.ts src/app.d.ts src/styles/
git commit -m "chore: add vite + svelte + typescript + vitest config"
```

---

## Task 3: Design tokens (paper.css)

**Files:**
- Modify: `src/styles/paper.css`

- [ ] **Step 1: Write the tokens**

Replace `src/styles/paper.css` contents with:

```css
:root {
  /* palette */
  --paper: #faf7f2;
  --paper-soft: #f2ede4;
  --ink: #24211d;
  --ink-soft: #5a554d;
  --ink-faint: #a29a8d;
  --accent: #3f3cbb;          /* indigo */
  --accent-soft: #7a78d4;
  --accent-wash: #edecff;
  --error: #b4414b;
  --lock: #c4bdb0;

  /* typography */
  --font-body: 'Iowan Old Style', 'Palatino Linotype', 'Georgia', serif;
  --font-ui: 'Inter', system-ui, sans-serif;

  /* sizing */
  --grid-gap: 1px;
  --cage-stroke: 2.5px;
  --radius: 10px;

  /* motion */
  --ease: cubic-bezier(0.22, 0.61, 0.36, 1);
  --dur-fast: 140ms;
  --dur-med: 280ms;
  --dur-slow: 1400ms;
}

body {
  background: var(--paper);
  color: var(--ink);
  font-family: var(--font-body);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

/* subtle paper texture via layered gradients — cheap and no asset */
body::before {
  content: '';
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: -1;
  background-image:
    radial-gradient(circle at 20% 30%, rgba(0,0,0,0.015) 0px, transparent 2px),
    radial-gradient(circle at 70% 60%, rgba(0,0,0,0.015) 0px, transparent 2px),
    radial-gradient(circle at 40% 80%, rgba(0,0,0,0.010) 0px, transparent 2px);
  background-size: 3px 3px, 5px 5px, 7px 7px;
  opacity: 0.7;
}

/* utility */
.visually-hidden {
  position: absolute;
  width: 1px; height: 1px;
  padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/styles/paper.css
git commit -m "feat: add paper design tokens and subtle texture"
```

---

## Task 4: Engine types

**Files:**
- Create: `src/engine/types.ts`

- [ ] **Step 1: Write the types**

```ts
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
```

- [ ] **Step 2: Typecheck**

Run:

```bash
bun run typecheck
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/engine/types.ts
git commit -m "feat(engine): core puzzle and game types"
```

---

## Task 5: Rule checks — `neighborsOf`, `cageOf`, `isValidMove`

**Files:**
- Create: `src/engine/rules.ts`
- Create: `tests/engine/rules.test.ts`

- [ ] **Step 1: Write failing tests**

`tests/engine/rules.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { neighborsOf, cageOf, isValidMove } from '$engine/rules';
import type { GameState, Puzzle } from '$engine/types';

// 2x2 puzzle with one cage of 4
const fourCellPuzzle: Puzzle = {
  id: 'test-2x2',
  chapter: 1,
  rows: 2,
  cols: 2,
  cages: [[0, 1, 2, 3]],
  givens: {},
  parTimeSec: 60,
};

function emptyState(p: Puzzle): GameState {
  return {
    puzzleId: p.id,
    values: { ...p.givens },
    pencilMarks: {},
    history: [],
    historyIndex: 0,
    elapsedSec: 0,
    hintsUsed: 0,
    startedAt: 0,
    completedAt: null,
  };
}

describe('neighborsOf', () => {
  it('returns 8 neighbors for center cell in 3x3', () => {
    const n = neighborsOf(4, 3, 3);
    expect([...n].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 5, 6, 7, 8]);
  });

  it('returns 3 neighbors for top-left corner in 3x3', () => {
    const n = neighborsOf(0, 3, 3);
    expect([...n].sort((a, b) => a - b)).toEqual([1, 3, 4]);
  });

  it('returns 5 neighbors for top-edge non-corner in 3x3', () => {
    const n = neighborsOf(1, 3, 3);
    expect([...n].sort((a, b) => a - b)).toEqual([0, 2, 3, 4, 5]);
  });
});

describe('cageOf', () => {
  it('finds the cage containing a cell', () => {
    const cage = cageOf(fourCellPuzzle, 2);
    expect(cage).toEqual([0, 1, 2, 3]);
  });

  it('throws for cell not in any cage', () => {
    expect(() => cageOf(fourCellPuzzle, 99)).toThrow();
  });
});

describe('isValidMove', () => {
  it('allows first placement in empty cage', () => {
    const s = emptyState(fourCellPuzzle);
    expect(isValidMove(s, fourCellPuzzle, 0, 1)).toBe(true);
  });

  it('rejects value greater than cage size', () => {
    const s = emptyState(fourCellPuzzle);
    expect(isValidMove(s, fourCellPuzzle, 0, 5)).toBe(false);
  });

  it('rejects duplicate in same cage', () => {
    const s = emptyState(fourCellPuzzle);
    s.values[0] = 1;
    expect(isValidMove(s, fourCellPuzzle, 3, 1)).toBe(false);
  });

  it('rejects duplicate in diagonal neighbor (touching rule)', () => {
    // split into two cages so it is not "same cage" rejection
    const p: Puzzle = {
      ...fourCellPuzzle,
      cages: [[0, 1], [2, 3]],
    };
    const s = emptyState(p);
    s.values[0] = 1;             // top-left
    expect(isValidMove(s, p, 3, 1)).toBe(false);  // bottom-right: diagonal neighbor
  });

  it('rejects value below 1', () => {
    const s = emptyState(fourCellPuzzle);
    expect(isValidMove(s, fourCellPuzzle, 0, 0)).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests — expect failure**

```bash
bun run test rules
```

Expected: module-not-found or "is not a function" failures.

- [ ] **Step 3: Implement `rules.ts`**

```ts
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
```

- [ ] **Step 4: Run tests — expect pass**

```bash
bun run test rules
```

Expected: all 9 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/engine/rules.ts tests/engine/rules.test.ts
git commit -m "feat(engine): cell neighbors, cage lookup, move validation"
```

---

## Task 6: `errorsOn` and `isSolved`

**Files:**
- Modify: `src/engine/rules.ts`
- Modify: `tests/engine/rules.test.ts`

- [ ] **Step 1: Add failing tests**

Append to `tests/engine/rules.test.ts`:

```ts
import { errorsOn, isSolved } from '$engine/rules';

describe('errorsOn', () => {
  const p: Puzzle = {
    id: 'err-test',
    chapter: 1,
    rows: 2,
    cols: 2,
    cages: [[0, 1], [2, 3]],
    givens: {},
    parTimeSec: 60,
  };

  it('returns empty set on empty board', () => {
    const s = emptyState(p);
    expect(errorsOn(s, p).size).toBe(0);
  });

  it('flags both cells when duplicate touching', () => {
    const s = emptyState(p);
    s.values[0] = 1;
    s.values[3] = 1;
    const errs = errorsOn(s, p);
    expect(errs.has(0)).toBe(true);
    expect(errs.has(3)).toBe(true);
    expect(errs.size).toBe(2);
  });

  it('flags both cells when duplicate in same cage', () => {
    const s = emptyState(p);
    s.values[0] = 1;
    s.values[1] = 1;
    const errs = errorsOn(s, p);
    expect(errs.size).toBe(2);
  });

  it('flags value out of cage range', () => {
    const s = emptyState(p);
    s.values[0] = 3;   // cage size is 2
    const errs = errorsOn(s, p);
    expect(errs.has(0)).toBe(true);
  });
});

describe('isSolved', () => {
  const p: Puzzle = {
    id: 'solve-test',
    chapter: 1,
    rows: 2,
    cols: 2,
    cages: [[0, 1], [2, 3]],
    givens: {},
    parTimeSec: 60,
  };

  it('false on empty', () => {
    expect(isSolved(emptyState(p), p)).toBe(false);
  });

  it('true on valid full fill', () => {
    const s = emptyState(p);
    s.values = { 0: 1, 1: 2, 2: 2, 3: 1 };
    expect(isSolved(s, p)).toBe(true);
  });

  it('false when full but has errors', () => {
    const s = emptyState(p);
    s.values = { 0: 1, 1: 2, 2: 1, 3: 2 }; // 0 and 2 touch and share value 1
    expect(isSolved(s, p)).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests — expect failure**

```bash
bun run test rules
```

- [ ] **Step 3: Implement**

Append to `src/engine/rules.ts`:

```ts
export function errorsOn(state: GameState, puzzle: Puzzle): Set<CellIndex> {
  const errs = new Set<CellIndex>();
  const total = puzzle.rows * puzzle.cols;
  for (let cell = 0; cell < total; cell++) {
    const v = state.values[cell];
    if (v === undefined) continue;

    const cage = cageOf(puzzle, cell);
    if (v < 1 || v > cage.length) {
      errs.add(cell);
      continue;
    }

    // cage duplicate
    for (const c of cage) {
      if (c === cell) continue;
      if (state.values[c] === v) {
        errs.add(cell);
        errs.add(c);
      }
    }

    // touching duplicate
    const neighbors = neighborsOf(cell, puzzle.rows, puzzle.cols);
    for (const n of neighbors) {
      if (state.values[n] === v) {
        errs.add(cell);
        errs.add(n);
      }
    }
  }
  return errs;
}

export function isSolved(state: GameState, puzzle: Puzzle): boolean {
  const total = puzzle.rows * puzzle.cols;
  for (let i = 0; i < total; i++) {
    if (state.values[i] === undefined) return false;
  }
  return errorsOn(state, puzzle).size === 0;
}
```

- [ ] **Step 4: Run tests — expect pass**

```bash
bun run test rules
```

- [ ] **Step 5: Commit**

```bash
git add src/engine/rules.ts tests/engine/rules.test.ts
git commit -m "feat(engine): errorsOn and isSolved"
```

---

## Task 7: Board — `createInitialState`, `applyMove`, `undo`, `redo`

**Files:**
- Create: `src/engine/board.ts`
- Create: `tests/engine/board.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
// tests/engine/board.test.ts
import { describe, it, expect } from 'vitest';
import { createInitialState, applyMove, undo, redo } from '$engine/board';
import type { Puzzle, Move } from '$engine/types';

const puzzle: Puzzle = {
  id: 'p',
  chapter: 1,
  rows: 2,
  cols: 2,
  cages: [[0, 1], [2, 3]],
  givens: { 0: 1 },
  parTimeSec: 60,
};

describe('createInitialState', () => {
  it('seeds values with givens', () => {
    const s = createInitialState(puzzle, 1000);
    expect(s.values).toEqual({ 0: 1 });
    expect(s.puzzleId).toBe('p');
    expect(s.startedAt).toBe(1000);
    expect(s.history).toEqual([]);
    expect(s.historyIndex).toBe(0);
  });
});

describe('applyMove — set', () => {
  it('writes a value and records history', () => {
    const s0 = createInitialState(puzzle, 0);
    const move: Move = { kind: 'set', cell: 2, prev: null, next: 1 };
    const s1 = applyMove(s0, puzzle, move);
    expect(s1.values[2]).toBe(1);
    expect(s1.history.length).toBe(1);
    expect(s1.historyIndex).toBe(1);
  });

  it('does not mutate input state', () => {
    const s0 = createInitialState(puzzle, 0);
    const snapshot = JSON.stringify(s0);
    applyMove(s0, puzzle, { kind: 'set', cell: 2, prev: null, next: 1 });
    expect(JSON.stringify(s0)).toBe(snapshot);
  });

  it('clears pencil marks when setting a value', () => {
    let s = createInitialState(puzzle, 0);
    s = applyMove(s, puzzle, { kind: 'mark', cell: 2, prev: [], next: [1, 2] });
    s = applyMove(s, puzzle, { kind: 'set', cell: 2, prev: null, next: 1 });
    expect(s.pencilMarks[2]).toBeUndefined();
  });

  it('refuses to modify a given cell', () => {
    const s0 = createInitialState(puzzle, 0);
    expect(() =>
      applyMove(s0, puzzle, { kind: 'set', cell: 0, prev: 1, next: 2 })
    ).toThrow(/given/);
  });

  it('truncates future history when applying after undo', () => {
    let s = createInitialState(puzzle, 0);
    s = applyMove(s, puzzle, { kind: 'set', cell: 2, prev: null, next: 1 });
    s = applyMove(s, puzzle, { kind: 'set', cell: 3, prev: null, next: 2 });
    s = undo(s);
    expect(s.historyIndex).toBe(1);
    expect(s.history.length).toBe(2);
    s = applyMove(s, puzzle, { kind: 'set', cell: 3, prev: null, next: 1 });
    expect(s.history.length).toBe(2);
    expect(s.historyIndex).toBe(2);
    expect(s.values[3]).toBe(1);
  });
});

describe('applyMove — mark', () => {
  it('sets pencil marks', () => {
    const s0 = createInitialState(puzzle, 0);
    const s1 = applyMove(s0, puzzle, { kind: 'mark', cell: 2, prev: [], next: [1, 2] });
    expect(s1.pencilMarks[2]).toEqual([1, 2]);
  });

  it('refuses to mark a cell with a value', () => {
    let s = createInitialState(puzzle, 0);
    s = applyMove(s, puzzle, { kind: 'set', cell: 2, prev: null, next: 1 });
    expect(() =>
      applyMove(s, puzzle, { kind: 'mark', cell: 2, prev: [], next: [2] })
    ).toThrow(/cannot mark/);
  });
});

describe('undo/redo', () => {
  it('undo reverses last move', () => {
    const s0 = createInitialState(puzzle, 0);
    const s1 = applyMove(s0, puzzle, { kind: 'set', cell: 2, prev: null, next: 1 });
    const s2 = undo(s1);
    expect(s2.values[2]).toBeUndefined();
    expect(s2.historyIndex).toBe(0);
  });

  it('undo is no-op at index 0', () => {
    const s = createInitialState(puzzle, 0);
    expect(undo(s)).toEqual(s);
  });

  it('redo reapplies undone move', () => {
    let s = createInitialState(puzzle, 0);
    s = applyMove(s, puzzle, { kind: 'set', cell: 2, prev: null, next: 1 });
    s = undo(s);
    s = redo(s);
    expect(s.values[2]).toBe(1);
  });

  it('redo is no-op at end of history', () => {
    let s = createInitialState(puzzle, 0);
    s = applyMove(s, puzzle, { kind: 'set', cell: 2, prev: null, next: 1 });
    expect(redo(s)).toEqual(s);
  });
});
```

- [ ] **Step 2: Run tests — expect failure**

```bash
bun run test board
```

- [ ] **Step 3: Implement `board.ts`**

```ts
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
    throw new Error(`Cannot mark cell ${move.cell} that already has a value`);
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
```

- [ ] **Step 4: Run tests — expect pass**

```bash
bun run test board
```

- [ ] **Step 5: Commit**

```bash
git add src/engine/board.ts tests/engine/board.test.ts
git commit -m "feat(engine): initial state, applyMove, undo/redo"
```

---

## Task 8: Solver — `solve`, `isUnique`, technique-instrumented solve

**Files:**
- Create: `src/engine/solver.ts`
- Create: `tests/engine/solver.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
// tests/engine/solver.test.ts
import { describe, it, expect } from 'vitest';
import { solve, isUnique, solveWithTechniques } from '$engine/solver';
import type { Puzzle } from '$engine/types';

// Smallest meaningful puzzle: 2x2 with one cage of 4
// Only solutions are permutations of 1..4 such that no two touching equal.
// For a 4-cell cage covering a 2x2, all four cells touch each other (diagonally),
// so the cage must contain 1, 2, 3, 4 in some arrangement (all distinct).
// There are 4! = 24 solutions.
const fourCellPuzzle: Puzzle = {
  id: 'p1',
  chapter: 1,
  rows: 2,
  cols: 2,
  cages: [[0, 1, 2, 3]],
  givens: {},
  parTimeSec: 60,
};

const uniquePuzzle: Puzzle = {
  ...fourCellPuzzle,
  id: 'p2',
  givens: { 0: 1, 1: 2, 2: 3 }, // forces 3rd cell
};

describe('solve', () => {
  it('returns a valid full solution for unique puzzle', () => {
    const result = solve(uniquePuzzle);
    expect(result).not.toBeNull();
    expect(result![0]).toBe(1);
    expect(result![1]).toBe(2);
    expect(result![2]).toBe(3);
    expect(result![3]).toBe(4);
  });

  it('returns a solution for multi-solution puzzle', () => {
    const result = solve(fourCellPuzzle);
    expect(result).not.toBeNull();
    const values = Object.values(result!);
    expect(values.sort()).toEqual([1, 2, 3, 4]);
  });

  it('returns null for unsolvable puzzle', () => {
    const bad: Puzzle = {
      ...fourCellPuzzle,
      givens: { 0: 1, 1: 1 },
    };
    expect(solve(bad)).toBeNull();
  });
});

describe('isUnique', () => {
  it('true for a puzzle with only one solution', () => {
    expect(isUnique(uniquePuzzle)).toBe(true);
  });

  it('false for multi-solution puzzle', () => {
    expect(isUnique(fourCellPuzzle)).toBe(false);
  });
});

describe('solveWithTechniques', () => {
  it('records which techniques were needed', () => {
    const result = solveWithTechniques(uniquePuzzle);
    expect(result.solved).toBe(true);
    expect(result.techniques.nakedSingle).toBeGreaterThanOrEqual(1);
  });
});
```

- [ ] **Step 2: Run tests — expect failure**

```bash
bun run test solver
```

- [ ] **Step 3: Implement `solver.ts`**

```ts
// src/engine/solver.ts
import type { CellIndex, Puzzle } from './types';
import { neighborsOf, rowColOf, indexOf as cellIndex } from './rules';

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
```

- [ ] **Step 4: Run tests — expect pass**

```bash
bun run test solver
```

- [ ] **Step 5: Commit**

```bash
git add src/engine/solver.ts tests/engine/solver.test.ts
git commit -m "feat(engine): constraint-propagation solver with uniqueness check and technique trace"
```

---

## Task 9: Generator — `partition`

**Files:**
- Create: `src/engine/generator.ts`
- Create: `tests/engine/generator.test.ts`

- [ ] **Step 1: Write failing test**

```ts
// tests/engine/generator.test.ts
import { describe, it, expect } from 'vitest';
import { partition } from '$engine/generator';

function makeRng(seed: number): () => number {
  // deterministic LCG for repeatable tests
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('partition', () => {
  it('covers every cell exactly once', () => {
    const rng = makeRng(1);
    const cages = partition(5, 5, rng);
    const flat = cages.flat();
    expect(flat.length).toBe(25);
    expect(new Set(flat).size).toBe(25);
  });

  it('no cage exceeds size 5', () => {
    const rng = makeRng(2);
    const cages = partition(5, 6, rng);
    for (const cage of cages) {
      expect(cage.length).toBeLessThanOrEqual(5);
      expect(cage.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('is deterministic for a given seed', () => {
    const a = partition(5, 5, makeRng(42));
    const b = partition(5, 5, makeRng(42));
    expect(a).toEqual(b);
  });
});
```

- [ ] **Step 2: Run tests — expect failure**

```bash
bun run test generator
```

- [ ] **Step 3: Implement `partition`**

Create `src/engine/generator.ts`:

```ts
// src/engine/generator.ts
import type { CellIndex, Puzzle } from './types';
import { MAX_CAGE_SIZE } from './types';
import { isUnique, solve, solveWithTechniques } from './solver';
import { indexOf } from './rules';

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

  // target average cage size ~3.5, with size drawn from a small bag
  const sizeBag = [2, 3, 3, 3, 4, 4, 4, 5, 5]; // biased toward 3-4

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

// The remaining generator functions (fill, dig, rate, generatePuzzle) are added in later tasks.
export { Rng };
```

- [ ] **Step 4: Run tests — expect pass**

```bash
bun run test generator
```

- [ ] **Step 5: Commit**

```bash
git add src/engine/generator.ts tests/engine/generator.test.ts
git commit -m "feat(engine): grid partition for cages"
```

---

## Task 10: Generator — `fill`, `dig`, `rate`, `generatePuzzle`

**Files:**
- Modify: `src/engine/generator.ts`
- Modify: `tests/engine/generator.test.ts`

- [ ] **Step 1: Add failing tests**

Append to `tests/engine/generator.test.ts`:

```ts
import { fill, dig, rate, generatePuzzle } from '$engine/generator';
import type { Puzzle } from '$engine/types';
import { errorsOn } from '$engine/rules';
import { isUnique } from '$engine/solver';

function simplePuzzle(cages: number[][], rows: number, cols: number): Puzzle {
  return {
    id: 't',
    chapter: 1,
    rows,
    cols,
    cages,
    givens: {},
    parTimeSec: 60,
  };
}

describe('fill', () => {
  it('produces a fully valid solved grid for a 2x2 four-cell cage', () => {
    const p = simplePuzzle([[0, 1, 2, 3]], 2, 2);
    const rng = makeRng(10);
    const values = fill(p, rng);
    expect(values).not.toBeNull();
    const state = {
      puzzleId: 't',
      values: values!,
      pencilMarks: {},
      history: [],
      historyIndex: 0,
      elapsedSec: 0,
      hintsUsed: 0,
      startedAt: 0,
      completedAt: null,
    };
    expect(errorsOn(state, p).size).toBe(0);
    expect(Object.keys(values!).length).toBe(4);
  });
});

describe('dig', () => {
  it('result preserves unique solvability', () => {
    const p = simplePuzzle([[0, 1, 2, 3]], 2, 2);
    const rng = makeRng(99);
    const values = fill(p, rng)!;
    const dug = dig(p, values, rng);
    const puzzleWithGivens: Puzzle = { ...p, givens: dug };
    expect(isUnique(puzzleWithGivens)).toBe(true);
  });
});

describe('rate', () => {
  it('classifies a near-trivial puzzle as easy', () => {
    // 3 givens out of 4 → only one cell left, naked single only
    const p = simplePuzzle([[0, 1, 2, 3]], 2, 2);
    const values = fill(p, makeRng(3))!;
    const dug = { ...values };
    delete dug[0];
    const puzzle: Puzzle = { ...p, givens: dug };
    const tier = rate(puzzle);
    expect(tier).toBeLessThanOrEqual(2);
  });
});

describe('generatePuzzle', () => {
  it('returns a uniquely solvable tectonic', () => {
    const rng = makeRng(7);
    const p = generatePuzzle({ rows: 3, cols: 3, chapter: 1, id: 'g1', rng });
    expect(isUnique(p)).toBe(true);
  });
});
```

- [ ] **Step 2: Run tests — expect failure**

```bash
bun run test generator
```

- [ ] **Step 3: Implement remaining generator functions**

Replace the export stub in `src/engine/generator.ts` (the `export { Rng }` line) with:

```ts
// === fill ===

export function fill(puzzle: Puzzle, rng: Rng): Record<CellIndex, number> | null {
  const total = puzzle.rows * puzzle.cols;
  const order = shuffle(Array.from({ length: total }, (_, i) => i), rng);
  const values: Record<CellIndex, number> = {};

  function valid(cell: CellIndex, v: number): boolean {
    const cage = puzzle.cages.find((cg) => cg.includes(cell))!;
    if (v < 1 || v > cage.length) return false;
    for (const other of cage) {
      if (other !== cell && values[other] === v) return false;
    }
    // touching check
    const r = Math.floor(cell / puzzle.cols);
    const c = cell % puzzle.cols;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= puzzle.rows || nc >= puzzle.cols) continue;
        if (values[nr * puzzle.cols + nc] === v) return false;
      }
    }
    return true;
  }

  function recurse(i: number): boolean {
    if (i === order.length) return true;
    const cell = order[i];
    const cage = puzzle.cages.find((cg) => cg.includes(cell))!;
    const choices = shuffle(
      Array.from({ length: cage.length }, (_, k) => k + 1),
      rng,
    );
    for (const v of choices) {
      if (valid(cell, v)) {
        values[cell] = v;
        if (recurse(i + 1)) return true;
        delete values[cell];
      }
    }
    return false;
  }

  return recurse(0) ? values : null;
}

// === dig ===

export function dig(
  puzzle: Puzzle,
  solved: Record<CellIndex, number>,
  rng: Rng,
): Record<CellIndex, number> {
  const total = puzzle.rows * puzzle.cols;
  const givens: Record<CellIndex, number> = { ...solved };
  const order = shuffle(Array.from({ length: total }, (_, i) => i), rng);

  for (const cell of order) {
    const v = givens[cell];
    delete givens[cell];
    const candidate: Puzzle = { ...puzzle, givens };
    if (!isUnique(candidate)) {
      givens[cell] = v; // restore
    }
  }
  return givens;
}

// === rate ===
// Returns a difficulty tier 1..6 matching chapter banding in the spec.

const CHAPTER_BANDS: Array<(t: ReturnType<typeof rateTechniques>) => boolean> = [
  (t) => t.solved && t.techniques.hiddenSingle === 0 && t.techniques.pairElim === 0 && t.techniques.chain === 0 && t.techniques.speculative === 0,
  (t) => t.solved && t.techniques.pairElim === 0 && t.techniques.chain === 0 && t.techniques.speculative === 0,
  (t) => t.solved && t.techniques.cageInteraction === 0 && t.techniques.chain === 0 && t.techniques.speculative === 0,
  (t) => t.solved && t.techniques.chain === 0 && t.techniques.speculative === 0,
  (t) => t.solved && t.techniques.speculative === 0,
  (t) => t.solved,
];

function rateTechniques(puzzle: Puzzle) {
  return solveWithTechniques(puzzle);
}

export function rate(puzzle: Puzzle): number {
  const trace = rateTechniques(puzzle);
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
}

export function generatePuzzle(opts: GenerateOpts): Puzzle {
  const maxAttempts = opts.maxAttempts ?? 40;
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
    const givens = dig(scaffold, filled, opts.rng);
    const candidate: Puzzle = { ...scaffold, givens };
    if (!isUnique(candidate)) continue;
    const solvedCells = opts.rows * opts.cols - Object.keys(givens).length;
    const multipliers = [6, 8, 10, 14, 20, 28];
    const parTimeSec = Math.round(solvedCells * multipliers[opts.chapter - 1]);
    return { ...candidate, parTimeSec };
  }
  throw new Error(`Could not generate puzzle for ${opts.id} in ${maxAttempts} attempts`);
}
```

- [ ] **Step 4: Run tests — expect pass**

```bash
bun run test generator
```

Expected: all generator tests pass. (Generator tests may be slower — allow a few seconds.)

- [ ] **Step 5: Commit**

```bash
git add src/engine/generator.ts tests/engine/generator.test.ts
git commit -m "feat(engine): puzzle fill, dig, rate, and full generatePuzzle"
```

---

## Task 11: Progress — `computeStars`, `mergeResult`

**Files:**
- Create: `src/engine/progress.ts`
- Create: `tests/engine/progress.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
// tests/engine/progress.test.ts
import { describe, it, expect } from 'vitest';
import { computeStars, mergeResult } from '$engine/progress';
import type { LevelResult } from '$engine/types';

describe('computeStars', () => {
  it('3 stars for under-par with no hints', () => {
    expect(computeStars({ elapsedSec: 50, hintsUsed: 0, parTimeSec: 60 })).toBe(3);
  });
  it('2 stars for under-par but with hints', () => {
    expect(computeStars({ elapsedSec: 50, hintsUsed: 1, parTimeSec: 60 })).toBe(2);
  });
  it('2 stars for over-par but no hints', () => {
    expect(computeStars({ elapsedSec: 120, hintsUsed: 0, parTimeSec: 60 })).toBe(2);
  });
  it('1 star for over-par and with hints', () => {
    expect(computeStars({ elapsedSec: 120, hintsUsed: 2, parTimeSec: 60 })).toBe(1);
  });
  it('exact par time counts as under-par', () => {
    expect(computeStars({ elapsedSec: 60, hintsUsed: 0, parTimeSec: 60 })).toBe(3);
  });
});

describe('mergeResult', () => {
  it('creates new result when none exists', () => {
    const r = mergeResult(null, { elapsedSec: 50, hintsUsed: 0, parTimeSec: 60, solvedAt: 100 });
    expect(r.stars).toBe(3);
    expect(r.bestTimeSec).toBe(50);
    expect(r.firstSolvedAt).toBe(100);
    expect(r.solveCount).toBe(1);
  });
  it('keeps best star and best time on replay', () => {
    const prev: LevelResult = { bestTimeSec: 40, stars: 3, firstSolvedAt: 10, solveCount: 2 };
    const r = mergeResult(prev, { elapsedSec: 80, hintsUsed: 1, parTimeSec: 60, solvedAt: 999 });
    expect(r.stars).toBe(3);                 // prior higher
    expect(r.bestTimeSec).toBe(40);          // prior better
    expect(r.firstSolvedAt).toBe(10);        // prior first
    expect(r.solveCount).toBe(3);
  });
});
```

- [ ] **Step 2: Run tests — expect failure**

```bash
bun run test progress
```

- [ ] **Step 3: Implement `progress.ts`**

```ts
// src/engine/progress.ts
import type { LevelResult } from './types';

export interface SolveEvent {
  elapsedSec: number;
  hintsUsed: number;
  parTimeSec: number;
  solvedAt: number;
}

export function computeStars(e: Omit<SolveEvent, 'solvedAt'>): 1 | 2 | 3 {
  const underPar = e.elapsedSec <= e.parTimeSec;
  const noHints = e.hintsUsed === 0;
  if (underPar && noHints) return 3;
  if (underPar || noHints) return 2;
  return 1;
}

export function mergeResult(prev: LevelResult | null, e: SolveEvent): LevelResult {
  const stars = computeStars(e);
  if (!prev) {
    return {
      bestTimeSec: e.elapsedSec,
      stars,
      firstSolvedAt: e.solvedAt,
      solveCount: 1,
    };
  }
  return {
    bestTimeSec: Math.min(prev.bestTimeSec, e.elapsedSec),
    stars: (Math.max(prev.stars, stars) as 1 | 2 | 3),
    firstSolvedAt: prev.firstSolvedAt,
    solveCount: prev.solveCount + 1,
  };
}
```

- [ ] **Step 4: Run tests — expect pass**

```bash
bun run test progress
```

- [ ] **Step 5: Commit**

```bash
git add src/engine/progress.ts tests/engine/progress.test.ts
git commit -m "feat(engine): star computation and result merging"
```

---

## Task 12: Persistence — localStorage adapter

**Files:**
- Create: `src/persistence/storage.ts`
- Create: `tests/persistence/storage.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
// tests/persistence/storage.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { load, save, reset, STORAGE_KEY } from '$persistence/storage';
import { DEFAULT_SETTINGS, type SaveFile } from '$engine/types';

const mem: Record<string, string> = {};
const fakeStorage: Storage = {
  get length() { return Object.keys(mem).length; },
  clear() { for (const k of Object.keys(mem)) delete mem[k]; },
  getItem(k) { return mem[k] ?? null; },
  key(i) { return Object.keys(mem)[i] ?? null; },
  removeItem(k) { delete mem[k]; },
  setItem(k, v) { mem[k] = v; },
};
// @ts-expect-error inject
globalThis.localStorage = fakeStorage;

describe('storage', () => {
  beforeEach(() => {
    fakeStorage.clear();
  });

  it('returns defaults on empty storage', () => {
    const s = load();
    expect(s.version).toBe(1);
    expect(s.settings).toEqual(DEFAULT_SETTINGS);
    expect(s.currentPuzzle).toBeNull();
    expect(s.inProgress).toEqual({});
  });

  it('round-trips via save+load', () => {
    const f: SaveFile = {
      version: 1,
      settings: { errorHighlight: false, hintsEnabled: true, sound: false },
      inProgress: {},
      completed: { 'ch1-01': { bestTimeSec: 40, stars: 3, firstSolvedAt: 1, solveCount: 1 } },
      currentPuzzle: 'ch1-02',
    };
    save(f);
    const r = load();
    expect(r).toEqual(f);
  });

  it('resets on corrupt JSON', () => {
    fakeStorage.setItem(STORAGE_KEY, '{not-json');
    const s = load();
    expect(s.settings).toEqual(DEFAULT_SETTINGS);
  });

  it('resets on version mismatch', () => {
    fakeStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 99 }));
    const s = load();
    expect(s.version).toBe(1);
  });

  it('reset() clears the key', () => {
    save({
      version: 1,
      settings: DEFAULT_SETTINGS,
      inProgress: {},
      completed: {},
      currentPuzzle: null,
    });
    reset();
    expect(fakeStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests — expect failure**

```bash
bun run test storage
```

- [ ] **Step 3: Implement `storage.ts`**

```ts
// src/persistence/storage.ts
import { DEFAULT_SETTINGS, type SaveFile } from '$engine/types';

export const STORAGE_KEY = 'almas:save:v1';
export const CURRENT_VERSION = 1;

function defaults(): SaveFile {
  return {
    version: CURRENT_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    inProgress: {},
    completed: {},
    currentPuzzle: null,
  };
}

export function load(): SaveFile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults();
    const parsed = JSON.parse(raw);
    if (parsed?.version !== CURRENT_VERSION) return defaults();
    return parsed as SaveFile;
  } catch {
    return defaults();
  }
}

export function save(data: SaveFile): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function reset(): void {
  localStorage.removeItem(STORAGE_KEY);
}

// Debounced saver — a single pending write.
let pendingTimer: ReturnType<typeof setTimeout> | null = null;
let pendingData: SaveFile | null = null;

export function saveDebounced(data: SaveFile, delayMs = 500): void {
  pendingData = data;
  if (pendingTimer) clearTimeout(pendingTimer);
  pendingTimer = setTimeout(() => {
    if (pendingData) save(pendingData);
    pendingTimer = null;
    pendingData = null;
  }, delayMs);
}

export function flushDebounced(): void {
  if (pendingTimer) clearTimeout(pendingTimer);
  if (pendingData) save(pendingData);
  pendingTimer = null;
  pendingData = null;
}
```

- [ ] **Step 4: Run tests — expect pass**

```bash
bun run test storage
```

- [ ] **Step 5: Commit**

```bash
git add src/persistence/storage.ts tests/persistence/storage.test.ts
git commit -m "feat(persistence): versioned localStorage adapter with debounce"
```

---

## Task 13: Offline script — generate and commit the 120-puzzle campaign

**Files:**
- Create: `scripts/generate-campaign.ts`
- Create: `public/puzzles/campaign.json` (via script)

- [ ] **Step 1: Create the script**

```ts
// scripts/generate-campaign.ts
import { generatePuzzle } from '../src/engine/generator';
import type { Puzzle } from '../src/engine/types';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

interface ChapterSpec {
  chapter: number;
  rows: number;
  cols: number;
  count: number;
}

const CHAPTERS: ChapterSpec[] = [
  { chapter: 1, rows: 5, cols: 5, count: 20 },
  { chapter: 2, rows: 5, cols: 6, count: 20 },
  { chapter: 3, rows: 6, cols: 6, count: 20 },
  { chapter: 4, rows: 6, cols: 7, count: 20 },
  { chapter: 5, rows: 7, cols: 7, count: 20 },
  { chapter: 6, rows: 7, cols: 8, count: 20 },
];

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function padLevel(n: number): string {
  return n.toString().padStart(2, '0');
}

async function main() {
  const all: Puzzle[] = [];
  let seedBase = 1;
  for (const ch of CHAPTERS) {
    console.log(`Generating chapter ${ch.chapter} (${ch.rows}x${ch.cols}) ...`);
    const chapterPuzzles: Puzzle[] = [];
    let attempts = 0;
    while (chapterPuzzles.length < ch.count && attempts < ch.count * 30) {
      attempts++;
      const id = `ch${ch.chapter}-${padLevel(chapterPuzzles.length + 1)}`;
      const rng = seeded(seedBase + attempts * 17);
      try {
        const p = generatePuzzle({
          rows: ch.rows,
          cols: ch.cols,
          chapter: ch.chapter,
          id,
          rng,
        });
        chapterPuzzles.push(p);
      } catch {
        // retry with different seed
      }
    }
    if (chapterPuzzles.length < ch.count) {
      throw new Error(`Chapter ${ch.chapter}: only produced ${chapterPuzzles.length}/${ch.count}`);
    }
    all.push(...chapterPuzzles);
    seedBase += 10_000;
  }

  const out = { version: 1, puzzles: all };
  const path = 'public/puzzles/campaign.json';
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(out, null, 0));
  console.log(`Wrote ${all.length} puzzles to ${path}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
```

- [ ] **Step 2: Run the generator**

```bash
bun run generate
```

Expected: script prints a line per chapter, ends with `Wrote 120 puzzles to public/puzzles/campaign.json`. This may take 1-3 minutes.

If it fails on a chapter with "only produced N/20", increase `attempts < ch.count * 30` to `* 60` and retry.

- [ ] **Step 3: Spot-check the output**

```bash
node -e "const d=require('./public/puzzles/campaign.json'); console.log(d.puzzles.length, d.puzzles[0].id, d.puzzles[119].id);"
```

Expected: `120 ch1-01 ch6-20`.

- [ ] **Step 4: Commit both script and generated bundle**

```bash
git add scripts/generate-campaign.ts public/puzzles/campaign.json
git commit -m "feat(content): pre-generated 120-puzzle campaign bundle"
```

---

## Task 14: Stores — `settings`, `campaign`, `game`

**Files:**
- Create: `src/stores/settings.ts`
- Create: `src/stores/campaign.ts`
- Create: `src/stores/game.ts`

- [ ] **Step 1: Create `settings.ts`**

```ts
// src/stores/settings.ts
import { writable } from 'svelte/store';
import { DEFAULT_SETTINGS, type Settings } from '$engine/types';
import { load, save } from '$persistence/storage';

const initial = load().settings ?? DEFAULT_SETTINGS;

export const settings = writable<Settings>(initial);

settings.subscribe((s) => {
  const all = load();
  save({ ...all, settings: s });
});
```

- [ ] **Step 2: Create `campaign.ts`**

```ts
// src/stores/campaign.ts
import { writable, derived } from 'svelte/store';
import type { Puzzle, LevelResult } from '$engine/types';
import { load, save } from '$persistence/storage';

export interface Campaign {
  version: number;
  puzzles: Puzzle[];
}

export const puzzles = writable<Puzzle[]>([]);
export const completed = writable<Record<string, LevelResult>>(load().completed);

export async function loadCampaign(): Promise<void> {
  const res = await fetch(`${import.meta.env.BASE_URL}puzzles/campaign.json`);
  if (!res.ok) throw new Error(`Failed to load campaign: ${res.status}`);
  const data: Campaign = await res.json();
  puzzles.set(data.puzzles);
}

export const unlockedIds = derived([puzzles, completed], ([$p, $c]) => {
  const unlocked = new Set<string>();
  if ($p.length === 0) return unlocked;
  unlocked.add($p[0].id);
  for (let i = 1; i < $p.length; i++) {
    if ($c[$p[i - 1].id]) unlocked.add($p[i].id);
  }
  return unlocked;
});

export function recordResult(puzzleId: string, result: LevelResult): void {
  completed.update((map) => {
    const updated = { ...map, [puzzleId]: result };
    const all = load();
    save({ ...all, completed: updated });
    return updated;
  });
}
```

- [ ] **Step 3: Create `game.ts`**

```ts
// src/stores/game.ts
import { writable, get } from 'svelte/store';
import type { GameState, Puzzle, Move } from '$engine/types';
import { createInitialState, applyMove, undo as undoFn, redo as redoFn } from '$engine/board';
import { errorsOn, isSolved } from '$engine/rules';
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
    // implemented in a later task once we can compute the next deducible cell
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
```

- [ ] **Step 4: Typecheck**

```bash
bun run typecheck
```

Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add src/stores/
git commit -m "feat(stores): settings, campaign, and game stores"
```

---

## Task 15: Cell component

**Files:**
- Create: `src/ui/Cell.svelte`

- [ ] **Step 1: Implement `Cell.svelte`**

```svelte
<script lang="ts">
  interface Props {
    value: number | null;
    pencilMarks: number[];
    isGiven: boolean;
    isSelected: boolean;
    isError: boolean;
    maxCageSize: number;
    onTap: () => void;
  }

  let {
    value,
    pencilMarks,
    isGiven,
    isSelected,
    isError,
    maxCageSize,
    onTap,
  }: Props = $props();

  const rows = Math.ceil(Math.sqrt(maxCageSize));
</script>

<button
  type="button"
  class="cell"
  class:selected={isSelected}
  class:given={isGiven}
  class:error={isError}
  onclick={onTap}
  aria-label={value !== null ? `cell ${value}` : 'empty cell'}
>
  {#if value !== null}
    <span class="value">{value}</span>
  {:else if pencilMarks.length > 0}
    <div class="marks" style:grid-template-columns={`repeat(${rows}, 1fr)`}>
      {#each Array(maxCageSize) as _, i (i)}
        <span class="mark" class:hidden={!pencilMarks.includes(i + 1)}>{i + 1}</span>
      {/each}
    </div>
  {/if}
</button>

<style>
  .cell {
    position: relative;
    aspect-ratio: 1 / 1;
    background: var(--paper);
    border: 0;
    padding: 0;
    cursor: pointer;
    color: var(--ink);
    font-family: var(--font-body);
    display: grid;
    place-items: center;
    transition: background var(--dur-fast) var(--ease);
  }
  .cell.selected {
    background: var(--accent-wash);
    outline: 1px solid var(--accent);
    outline-offset: -1px;
  }
  .cell.error .value {
    color: var(--error);
  }
  .cell.given .value {
    font-weight: 600;
  }
  .value {
    font-size: clamp(1.2rem, 5vw, 2rem);
    line-height: 1;
  }
  .marks {
    display: grid;
    gap: 1px;
    width: 80%;
    height: 80%;
    color: var(--ink-faint);
    font-size: 0.55em;
    line-height: 1;
  }
  .mark {
    display: grid;
    place-items: center;
  }
  .mark.hidden {
    visibility: hidden;
  }
</style>
```

- [ ] **Step 2: Commit**

```bash
git add src/ui/Cell.svelte
git commit -m "feat(ui): cell component with pencil marks and state styling"
```

---

## Task 16: Board component

**Files:**
- Create: `src/ui/Board.svelte`
- Create: `src/ui/NumberPad.svelte`

- [ ] **Step 1: Create `NumberPad.svelte`**

```svelte
<script lang="ts">
  interface Props {
    maxValue: number;
    pencilMode: boolean;
    onNumber: (n: number) => void;
    onClear: () => void;
    onTogglePencil: () => void;
  }

  let { maxValue, pencilMode, onNumber, onClear, onTogglePencil }: Props = $props();
</script>

<div class="pad">
  <button class="mode" class:active={pencilMode} onclick={onTogglePencil}>
    pencil
  </button>
  {#each Array(maxValue) as _, i (i)}
    <button onclick={() => onNumber(i + 1)}>{i + 1}</button>
  {/each}
  <button class="clear" onclick={onClear}>×</button>
</div>

<style>
  .pad {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(44px, 1fr));
    gap: 6px;
    padding: 10px;
  }
  button {
    min-height: 44px;
    font-family: var(--font-body);
    font-size: 1.2rem;
    background: var(--paper);
    border: 1px solid var(--ink-faint);
    border-radius: var(--radius);
    color: var(--ink);
    cursor: pointer;
    transition: background var(--dur-fast) var(--ease), color var(--dur-fast) var(--ease);
  }
  button:active {
    background: var(--accent-wash);
  }
  button.mode.active {
    background: var(--accent);
    color: var(--paper);
    border-color: var(--accent);
  }
  button.clear {
    color: var(--ink-soft);
  }
</style>
```

- [ ] **Step 2: Create `Board.svelte`**

```svelte
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { game } from '$stores/game';
  import { settings } from '$stores/settings';
  import Cell from './Cell.svelte';
  import NumberPad from './NumberPad.svelte';
  import type { CellIndex, Move, Puzzle, GameState } from '$engine/types';
  import { MAX_CAGE_SIZE } from '$engine/types';

  interface Props {
    onExit: () => void;
  }
  let { onExit }: Props = $props();

  let selected = $state<CellIndex | null>(null);
  let pencilMode = $state(false);
  let puzzle = $state<Puzzle | null>(null);
  let state = $state<GameState | null>(null);
  let errors = $state<Set<CellIndex>>(new Set());

  const unsub = game.subscribe((c) => {
    puzzle = c.puzzle;
    state = c.state;
    errors = $settings.errorHighlight ? game.errors() : new Set();
  });

  let timer: ReturnType<typeof setInterval> | null = null;
  onMount(() => {
    timer = setInterval(() => game.tick(), 1000);
  });
  onDestroy(() => {
    if (timer) clearInterval(timer);
    unsub();
  });

  const maxCageSize = $derived(
    puzzle ? Math.max(...puzzle.cages.map((c) => c.length)) : MAX_CAGE_SIZE,
  );

  function tap(cell: CellIndex) {
    if (!puzzle) return;
    if (puzzle.givens[cell] !== undefined) {
      selected = cell; // still selectable for highlight, but no edits
      return;
    }
    selected = selected === cell ? null : cell;
  }

  function enterNumber(n: number) {
    if (!puzzle || !state || selected === null) return;
    if (puzzle.givens[selected] !== undefined) return;

    if (pencilMode && state.values[selected] === undefined) {
      const prev = state.pencilMarks[selected] ?? [];
      const next = prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n].sort();
      const move: Move = { kind: 'mark', cell: selected, prev, next };
      game.dispatch(move);
    } else {
      const prev = state.values[selected] ?? null;
      const move: Move = { kind: 'set', cell: selected, prev, next: n };
      game.dispatch(move);
    }
  }

  function clearCell() {
    if (!puzzle || !state || selected === null) return;
    if (puzzle.givens[selected] !== undefined) return;
    const prev = state.values[selected] ?? null;
    if (prev !== null) {
      const move: Move = { kind: 'set', cell: selected, prev, next: null };
      game.dispatch(move);
    } else if ((state.pencilMarks[selected] ?? []).length > 0) {
      const move: Move = {
        kind: 'mark',
        cell: selected,
        prev: state.pencilMarks[selected],
        next: [],
      };
      game.dispatch(move);
    }
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!puzzle) return;
    const key = e.key;
    if (/^[1-9]$/.test(key)) {
      const n = Number(key);
      if (n >= 1 && n <= maxCageSize) enterNumber(n);
    } else if (key === '0' || key === 'Backspace' || key === 'Delete') {
      clearCell();
    } else if (key === 'z' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      if (e.shiftKey) game.redo();
      else game.undo();
    } else if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight') {
      if (selected === null) { selected = 0; return; }
      const r = Math.floor(selected / puzzle.cols);
      const c = selected % puzzle.cols;
      let nr = r, nc = c;
      if (key === 'ArrowUp') nr = Math.max(0, r - 1);
      if (key === 'ArrowDown') nr = Math.min(puzzle.rows - 1, r + 1);
      if (key === 'ArrowLeft') nc = Math.max(0, c - 1);
      if (key === 'ArrowRight') nc = Math.min(puzzle.cols - 1, c + 1);
      selected = nr * puzzle.cols + nc;
    } else if (key === 'n' || key === 'N') {
      pencilMode = !pencilMode;
    }
  }

  function formatTime(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
</script>

<svelte:window onkeydown={onKeyDown} />

{#if puzzle && state}
  <div class="board-view">
    <header>
      <button class="back" onclick={onExit}>←</button>
      <span class="id">{puzzle.id}</span>
      <span class="timer">{formatTime(state.elapsedSec)}</span>
      <button onclick={() => game.undo()} disabled={state.historyIndex === 0}>↶</button>
      <button onclick={() => game.redo()} disabled={state.historyIndex >= state.history.length}>↷</button>
    </header>

    <div class="grid-wrap">
      <div
        class="grid"
        style:grid-template-columns={`repeat(${puzzle.cols}, 1fr)`}
        style:grid-template-rows={`repeat(${puzzle.rows}, 1fr)`}
      >
        {#each Array(puzzle.rows * puzzle.cols) as _, cell (cell)}
          <Cell
            value={state.values[cell] ?? null}
            pencilMarks={state.pencilMarks[cell] ?? []}
            isGiven={puzzle.givens[cell] !== undefined}
            isSelected={selected === cell}
            isError={errors.has(cell)}
            maxCageSize={maxCageSize}
            onTap={() => tap(cell)}
          />
        {/each}
      </div>
      <!-- cage borders drawn via an SVG overlay computed in Task 17 -->
    </div>

    <NumberPad
      maxValue={maxCageSize}
      pencilMode={pencilMode}
      onNumber={enterNumber}
      onClear={clearCell}
      onTogglePencil={() => (pencilMode = !pencilMode)}
    />
  </div>
{/if}

<style>
  .board-view {
    display: flex;
    flex-direction: column;
    height: 100vh;
    max-height: 100dvh;
    padding: max(env(safe-area-inset-top), 12px) 12px 12px;
    gap: 12px;
  }
  header {
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: var(--font-ui);
  }
  header .back { font-size: 1.3rem; background: none; border: 0; cursor: pointer; color: var(--ink); }
  header .id { font-weight: 600; letter-spacing: 0.02em; }
  header .timer { margin-left: auto; font-variant-numeric: tabular-nums; color: var(--ink-soft); }
  header button { min-width: 36px; min-height: 36px; background: none; border: 1px solid var(--ink-faint); border-radius: 8px; cursor: pointer; color: var(--ink); }
  header button:disabled { opacity: 0.3; cursor: default; }
  .grid-wrap {
    flex: 1;
    display: grid;
    place-items: center;
    min-height: 0;
  }
  .grid {
    display: grid;
    gap: var(--grid-gap);
    background: var(--ink-faint);
    width: min(100%, calc(100vh - 220px));
    aspect-ratio: 1 / 1;
    padding: var(--grid-gap);
    border: 1px solid var(--ink-faint);
  }
</style>
```

- [ ] **Step 3: Typecheck**

```bash
bun run typecheck
```

Expected: no errors. (If Svelte 5 warnings appear about `$props`, ignore — runes are valid.)

- [ ] **Step 4: Commit**

```bash
git add src/ui/Board.svelte src/ui/NumberPad.svelte
git commit -m "feat(ui): board view with number pad and keyboard input"
```

---

## Task 17: Cage border SVG overlay

**Files:**
- Create: `src/ui/CageOverlay.svelte`
- Modify: `src/ui/Board.svelte`

- [ ] **Step 1: Create `CageOverlay.svelte`**

```svelte
<script lang="ts">
  import type { Puzzle, CellIndex } from '$engine/types';

  interface Props {
    puzzle: Puzzle;
  }
  let { puzzle }: Props = $props();

  // Generate SVG path that outlines every cage. Per cage, we visit each cell
  // and for each of its four sides, draw a line if the neighbor (orthogonal)
  // is outside the cage or off-grid.
  const path = $derived(buildPath(puzzle));

  function cellOfCage(puzzle: Puzzle, cell: CellIndex): number {
    for (let i = 0; i < puzzle.cages.length; i++) {
      if (puzzle.cages[i].includes(cell)) return i;
    }
    return -1;
  }

  function buildPath(p: Puzzle): string {
    const segments: string[] = [];
    const { rows, cols } = p;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = r * cols + c;
        const ci = cellOfCage(p, cell);
        const top = r === 0 || cellOfCage(p, (r - 1) * cols + c) !== ci;
        const left = c === 0 || cellOfCage(p, r * cols + (c - 1)) !== ci;
        const bottom = r === rows - 1 || cellOfCage(p, (r + 1) * cols + c) !== ci;
        const right = c === cols - 1 || cellOfCage(p, r * cols + (c + 1)) !== ci;
        if (top) segments.push(`M${c} ${r} L${c + 1} ${r}`);
        if (left) segments.push(`M${c} ${r} L${c} ${r + 1}`);
        if (bottom) segments.push(`M${c} ${r + 1} L${c + 1} ${r + 1}`);
        if (right) segments.push(`M${c + 1} ${r} L${c + 1} ${r + 1}`);
      }
    }
    return segments.join(' ');
  }
</script>

<svg
  class="cage-overlay"
  viewBox={`0 0 ${puzzle.cols} ${puzzle.rows}`}
  preserveAspectRatio="none"
  aria-hidden="true"
>
  <path d={path} />
</svg>

<style>
  .cage-overlay {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .cage-overlay path {
    fill: none;
    stroke: var(--ink);
    stroke-width: 0.05;
    stroke-linejoin: miter;
    stroke-linecap: square;
    vector-effect: non-scaling-stroke;
  }
</style>
```

- [ ] **Step 2: Wire it into Board.svelte**

In `src/ui/Board.svelte`, modify the `.grid-wrap` block:

Find:

```html
    <div class="grid-wrap">
      <div
        class="grid"
```

Replace with:

```html
    <div class="grid-wrap">
      <div class="grid-inner">
      <div
        class="grid"
```

Find the `<!-- cage borders drawn via an SVG overlay computed in Task 17 -->` comment and replace with:

```html
        <CageOverlay {puzzle} />
      </div>
```

At the top of the `<script>` in `Board.svelte`, add import:

```ts
  import CageOverlay from './CageOverlay.svelte';
```

And add this CSS to `Board.svelte`:

```css
  .grid-inner {
    position: relative;
    width: min(100%, calc(100vh - 220px));
    aspect-ratio: 1 / 1;
  }
  .grid-inner .grid {
    width: 100%;
    height: 100%;
  }
```

And remove the duplicate `width` / `aspect-ratio` from the existing `.grid` rule.

- [ ] **Step 3: Run dev and check visually**

```bash
bun run dev
```

You can't interact yet — Board isn't mounted. We verify borders in Task 19.

Ctrl+C to stop.

- [ ] **Step 4: Commit**

```bash
git add src/ui/CageOverlay.svelte src/ui/Board.svelte
git commit -m "feat(ui): SVG cage border overlay"
```

---

## Task 18: ChapterMap, Settings, StarRow, CompletionOverlay, chime

**Files:**
- Create: `src/ui/StarRow.svelte`
- Create: `src/ui/ChapterMap.svelte`
- Create: `src/ui/Settings.svelte`
- Create: `src/ui/CompletionOverlay.svelte`
- Create: `src/audio/chime.ts`

- [ ] **Step 1: Create `StarRow.svelte`**

```svelte
<script lang="ts">
  interface Props {
    stars: 0 | 1 | 2 | 3;
    size?: number;
  }
  let { stars, size = 14 }: Props = $props();
</script>

<div class="row" style:--sz={`${size}px`}>
  {#each [0, 1, 2] as i}
    <svg viewBox="0 0 24 24" class:filled={i < stars}>
      <path d="M12 2 L14.8 8.6 L22 9.2 L16.6 13.7 L18.2 20.6 L12 17.2 L5.8 20.6 L7.4 13.7 L2 9.2 L9.2 8.6 Z" />
    </svg>
  {/each}
</div>

<style>
  .row { display: inline-flex; gap: 3px; }
  svg {
    width: var(--sz);
    height: var(--sz);
    fill: none;
    stroke: var(--ink-faint);
    stroke-width: 1.5;
  }
  svg.filled {
    fill: var(--accent);
    stroke: var(--accent);
  }
</style>
```

- [ ] **Step 2: Create `ChapterMap.svelte`**

```svelte
<script lang="ts">
  import { puzzles, completed, unlockedIds } from '$stores/campaign';
  import StarRow from './StarRow.svelte';
  import type { Puzzle } from '$engine/types';

  interface Props {
    onOpenLevel: (p: Puzzle) => void;
    onOpenSettings: () => void;
  }
  let { onOpenLevel, onOpenSettings }: Props = $props();

  const chapters = $derived(groupByChapter($puzzles));

  function groupByChapter(ps: Puzzle[]): Record<number, Puzzle[]> {
    const out: Record<number, Puzzle[]> = {};
    for (const p of ps) {
      (out[p.chapter] ??= []).push(p);
    }
    return out;
  }
</script>

<div class="map">
  <header>
    <h1>Almas</h1>
    <button class="gear" onclick={onOpenSettings} aria-label="settings">⚙</button>
  </header>
  <div class="strip">
    {#each Object.entries(chapters) as [chStr, list]}
      {@const ch = Number(chStr)}
      <section class="chapter">
        <h2>Chapter {ch}</h2>
        <ol>
          {#each list as p (p.id)}
            {@const locked = !$unlockedIds.has(p.id)}
            {@const res = $completed[p.id]}
            <li>
              <button
                disabled={locked}
                class:locked
                onclick={() => !locked && onOpenLevel(p)}
              >
                <span class="num">{p.id.slice(-2)}</span>
                <StarRow stars={res?.stars ?? 0} />
              </button>
            </li>
          {/each}
        </ol>
      </section>
    {/each}
  </div>
</div>

<style>
  .map {
    padding: max(env(safe-area-inset-top), 20px) 20px 20px;
    min-height: 100vh;
  }
  header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 24px;
  }
  h1 {
    font-family: var(--font-body);
    font-weight: 400;
    letter-spacing: 0.03em;
    font-size: 2rem;
    margin: 0;
  }
  .gear {
    background: none;
    border: 0;
    font-size: 1.4rem;
    cursor: pointer;
    color: var(--ink-soft);
  }
  .strip {
    display: flex;
    gap: 28px;
    overflow-x: auto;
    padding-bottom: 20px;
  }
  .chapter {
    flex: 0 0 auto;
    min-width: 140px;
  }
  .chapter h2 {
    font-family: var(--font-ui);
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--ink-soft);
    margin: 0 0 12px;
  }
  ol {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 8px;
  }
  button {
    width: 100%;
    padding: 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: var(--paper-soft);
    border: 1px solid var(--ink-faint);
    border-radius: var(--radius);
    cursor: pointer;
    color: var(--ink);
    font-family: var(--font-ui);
  }
  button.locked {
    opacity: 0.4;
    cursor: default;
  }
  .num { font-variant-numeric: tabular-nums; }
</style>
```

- [ ] **Step 3: Create `Settings.svelte`**

```svelte
<script lang="ts">
  import { settings } from '$stores/settings';

  interface Props {
    onClose: () => void;
  }
  let { onClose }: Props = $props();
</script>

<div class="overlay" role="dialog" aria-modal="true">
  <div class="sheet">
    <header>
      <h2>Settings</h2>
      <button onclick={onClose} aria-label="close">×</button>
    </header>

    <label>
      <span>Highlight errors</span>
      <input type="checkbox" bind:checked={$settings.errorHighlight} />
    </label>
    <label>
      <span>Enable hints (3 per level)</span>
      <input type="checkbox" bind:checked={$settings.hintsEnabled} />
    </label>
    <label>
      <span>Sound</span>
      <input type="checkbox" bind:checked={$settings.sound} />
    </label>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.25);
    display: grid;
    place-items: center;
    padding: 20px;
    z-index: 10;
  }
  .sheet {
    background: var(--paper);
    border-radius: var(--radius);
    padding: 20px;
    width: min(100%, 360px);
    display: grid;
    gap: 14px;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  h2 { margin: 0; font-family: var(--font-body); font-weight: 400; }
  header button {
    background: none;
    border: 0;
    font-size: 1.4rem;
    cursor: pointer;
    color: var(--ink-soft);
  }
  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-family: var(--font-ui);
  }
</style>
```

- [ ] **Step 4: Create `src/audio/chime.ts`**

```ts
let ctx: AudioContext | null = null;

export function playChime(enabled: boolean): void {
  if (!enabled) return;
  if (!ctx) {
    ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(660, now);
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.2, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 1.3);
}
```

- [ ] **Step 5: Create `CompletionOverlay.svelte`**

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import StarRow from './StarRow.svelte';
  import { playChime } from '$audio/chime';
  import { settings } from '$stores/settings';

  interface Props {
    stars: 1 | 2 | 3;
    elapsedSec: number;
    onNext: () => void;
  }
  let { stars, elapsedSec, onNext }: Props = $props();

  onMount(() => {
    playChime($settings.sound);
  });

  function fmt(s: number): string {
    const m = Math.floor(s / 60);
    return `${m}:${(s % 60).toString().padStart(2, '0')}`;
  }
</script>

<div class="overlay">
  <svg class="bloom" viewBox="0 0 200 200" aria-hidden="true">
    <defs>
      <radialGradient id="bloom-g">
        <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.3" />
        <stop offset="70%" stop-color="var(--accent)" stop-opacity="0.0" />
      </radialGradient>
    </defs>
    <circle cx="100" cy="100" r="100" fill="url(#bloom-g)">
      <animate attributeName="r" from="10" to="140" dur="1.4s" fill="freeze" />
    </circle>
  </svg>
  <div class="card">
    <h2>Solved</h2>
    <StarRow stars={stars} size={28} />
    <p class="time">{fmt(elapsedSec)}</p>
    <button onclick={onNext}>Next level →</button>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    background: rgba(250, 247, 242, 0.9);
    backdrop-filter: blur(4px);
    z-index: 20;
    animation: fade var(--dur-med) var(--ease) both;
  }
  .bloom {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .card {
    position: relative;
    text-align: center;
    display: grid;
    gap: 14px;
    padding: 32px;
  }
  h2 { font-family: var(--font-body); font-weight: 400; font-size: 2rem; margin: 0; }
  .time { font-variant-numeric: tabular-nums; color: var(--ink-soft); margin: 0; }
  button {
    padding: 10px 20px;
    border-radius: var(--radius);
    border: 1px solid var(--accent);
    background: var(--accent);
    color: var(--paper);
    font-family: var(--font-ui);
    cursor: pointer;
  }
  @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
</style>
```

- [ ] **Step 6: Typecheck**

```bash
bun run typecheck
```

- [ ] **Step 7: Commit**

```bash
git add src/ui/StarRow.svelte src/ui/ChapterMap.svelte src/ui/Settings.svelte src/ui/CompletionOverlay.svelte src/audio/chime.ts
git commit -m "feat(ui): chapter map, settings, completion overlay, chime"
```

---

## Task 19: App shell — wire it all together

**Files:**
- Create: `src/ui/App.svelte`
- Modify: `src/main.ts`

- [ ] **Step 1: Create `App.svelte`**

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import ChapterMap from './ChapterMap.svelte';
  import Board from './Board.svelte';
  import Settings from './Settings.svelte';
  import CompletionOverlay from './CompletionOverlay.svelte';
  import { loadCampaign, puzzles, completed } from '$stores/campaign';
  import { game } from '$stores/game';
  import type { Puzzle, GameState } from '$engine/types';

  type Mode = 'map' | 'board';
  let mode = $state<Mode>('map');
  let settingsOpen = $state(false);
  let completionStars = $state<1 | 2 | 3 | null>(null);
  let completionTime = $state(0);
  let currentPuzzle = $state<Puzzle | null>(null);
  let state = $state<GameState | null>(null);

  onMount(async () => {
    await loadCampaign();
  });

  game.subscribe((c) => {
    currentPuzzle = c.puzzle;
    state = c.state;
    if (c.puzzle && c.state?.completedAt && completionStars === null) {
      const res = $completed[c.puzzle.id];
      if (res) {
        completionStars = res.stars;
        completionTime = c.state.elapsedSec;
      }
    }
  });

  function openLevel(p: Puzzle) {
    completionStars = null;
    game.start(p);
    mode = 'board';
  }

  function nextLevel() {
    completionStars = null;
    const idx = $puzzles.findIndex((p) => p.id === currentPuzzle?.id);
    const next = $puzzles[idx + 1];
    if (next) openLevel(next);
    else mode = 'map';
  }

  function exitBoard() {
    completionStars = null;
    mode = 'map';
  }
</script>

{#if mode === 'map'}
  <ChapterMap
    onOpenLevel={openLevel}
    onOpenSettings={() => (settingsOpen = true)}
  />
{:else if mode === 'board'}
  <Board onExit={exitBoard} />
{/if}

{#if settingsOpen}
  <Settings onClose={() => (settingsOpen = false)} />
{/if}

{#if completionStars !== null}
  <CompletionOverlay
    stars={completionStars}
    elapsedSec={completionTime}
    onNext={nextLevel}
  />
{/if}
```

- [ ] **Step 2: Replace `src/main.ts`**

```ts
import './styles/global.css';
import './styles/paper.css';
import { mount } from 'svelte';
import App from './ui/App.svelte';
import { registerSW } from 'virtual:pwa-register';

const el = document.getElementById('app')!;
const app = mount(App, { target: el });

registerSW({ immediate: true });

export default app;
```

- [ ] **Step 3: Dev test**

```bash
bun run dev
```

Open the printed URL. Verify:

- ChapterMap appears with "Almas" title, 6 chapter columns, 20 tiles each.
- Chapter 1 first tile unlocked, others locked.
- Click ch1-01: board appears with visible cage borders.
- Click a non-given empty cell: it highlights indigo.
- Type a number key: the number appears.
- Toggle pencil mode (N key or pad button); type: pencil marks appear.
- Press Ctrl+Z: undo works.
- Fill the puzzle correctly: completion overlay shows with stars and chime plays (allow your browser to autoplay audio, or click once before finishing).
- Click "Next level": goes to ch1-02.
- Click gear icon on map: settings opens. Toggle "Highlight errors" off; return to a board; errors no longer highlight.
- Refresh: progress persists.

Stop with Ctrl+C.

- [ ] **Step 4: Commit**

```bash
git add src/ui/App.svelte src/main.ts
git commit -m "feat(ui): app shell wiring map, board, settings, completion"
```

---

## Task 20: Hint button and hint logic

**Files:**
- Modify: `src/stores/game.ts`
- Modify: `src/ui/Board.svelte`

- [ ] **Step 1: Implement `useHint` in `src/stores/game.ts`**

Find the placeholder `useHint(): void { ... }` block and replace with:

```ts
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
```

And add to the top imports:

```ts
import { solve } from '$engine/solver';
```

- [ ] **Step 2: Add hint button to Board.svelte**

In `src/ui/Board.svelte`, find the `<header>` block. After the `↷` redo button, add:

```html
      {#if $settings.hintsEnabled}
        <button
          class="hint"
          onclick={() => game.useHint()}
          disabled={state.hintsUsed >= 3}
        >
          ?<span class="remaining">{3 - state.hintsUsed}</span>
        </button>
      {/if}
```

And add to the `<style>`:

```css
  header .hint {
    position: relative;
    padding-right: 14px;
  }
  header .hint .remaining {
    font-size: 0.65rem;
    position: absolute;
    top: -4px;
    right: -2px;
    background: var(--accent);
    color: var(--paper);
    border-radius: 8px;
    padding: 0 4px;
  }
```

- [ ] **Step 3: Dev test**

```bash
bun run dev
```

Start a puzzle, press the hint button three times. Third press disables the button. Refresh — `hintsUsed` persists. Stop.

- [ ] **Step 4: Commit**

```bash
git add src/stores/game.ts src/ui/Board.svelte
git commit -m "feat(game): hint reveals a correct cell, max 3 per level"
```

---

## Task 21: App icons

**Files:**
- Create: `public/icons/icon-192.png`
- Create: `public/icons/icon-512.png`
- Create: `public/icons/maskable-512.png`

- [ ] **Step 1: Produce a paper-style diamond icon**

Use any tool (Figma, Affinity, or a quick SVG converted to PNG). Minimum acceptable: a 512×512 PNG with:

- Background: off-white `#faf7f2`
- A stylized diamond/rhombus shape stroked in indigo `#3f3cbb`, roughly centered, leaving ~15% margin.
- Export at 192 and 512.
- For `maskable-512.png`, extend the background to the full canvas (no margin) so safe-area cropping works.

Save the three files at the paths listed above.

- [ ] **Step 2: Verify they resolve from dev server**

```bash
bun run dev
```

Open the printed URL + `/icons/icon-192.png` in the browser. Should render. Stop.

- [ ] **Step 3: Commit**

```bash
git add public/icons/
git commit -m "feat(pwa): app icons (192, 512, maskable)"
```

---

## Task 22: Build sanity check

**Files:**
- None (verification only)

- [ ] **Step 1: Build**

```bash
bun run build
```

Expected: dist/ is written. No errors. Service worker generated.

- [ ] **Step 2: Preview**

```bash
bun run preview
```

Open the printed URL (with the `/almas-game/` base path). Verify the full flow (load, play, settings, refresh, offline via devtools: toggle "Offline" and reload — app must still load and work).

Stop with Ctrl+C.

- [ ] **Step 3: Run all tests**

```bash
bun run test
bun run typecheck
```

Both must be clean.

- [ ] **Step 4: Commit (empty commit to mark green state)**

```bash
git commit --allow-empty -m "chore: green on test, typecheck, build, and preview"
```

---

## Task 23: GitHub Actions deploy workflow

**Files:**
- Create: `.github/workflows/deploy.yml`

- [ ] **Step 1: Write workflow**

```yaml
name: Deploy

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
        with:
          bun-version: latest
      - run: bun install --frozen-lockfile
      - run: bun run test
      - run: bun run typecheck
      - run: bun run build
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 2: Commit**

```bash
git add .github/workflows/deploy.yml
git commit -m "ci: deploy to GitHub Pages on main"
```

- [ ] **Step 3: Manual follow-up (user action)**

User must:

1. Create the GitHub repo named `almas-game` under their account.
2. `git remote add origin git@github.com:<user>/almas-game.git && git push -u origin main`.
3. In repo Settings → Pages → Source = "GitHub Actions".
4. Wait for the first deploy to finish.
5. Visit `https://<user>.github.io/almas-game/`.

This step is not part of the automated plan — it's a one-time setup.

---

## Task 24: Lighthouse audit and final polish

**Files:**
- May modify various files based on findings.

- [ ] **Step 1: Run a production preview**

```bash
bun run build && bun run preview
```

- [ ] **Step 2: Open Chrome devtools → Lighthouse → "Progressive Web App" + "Performance" (Mobile)**

Generate report.

- [ ] **Step 3: Address any failing audits**

Expected score: ≥90 PWA, ≥90 Performance. If failures:

- Missing `apple-touch-icon`: add `<link rel="apple-touch-icon" href="/almas-game/icons/icon-192.png" />` to `index.html`.
- Theme color mismatch: confirm `<meta name="theme-color">` matches `manifest.webmanifest`.
- "Does not respond with a 200 when offline": re-check `vite-plugin-pwa` config precaches `campaign.json`.

Fix inline. Rerun until green.

- [ ] **Step 4: Test on real device**

Open the preview URL on a phone (same network: `bun run preview -- --host`, accept the LAN warning). Add to home screen. Verify:

- Launches standalone (no browser chrome).
- Offline after first load.
- Touch targets comfortable (≥44px).
- No layout jank at 320px width.

- [ ] **Step 5: Final commit if any changes**

```bash
git add -A
git commit -m "chore: lighthouse polish"
```

---

## Self-Review

**Spec coverage check:**

| Spec section | Covered by |
| ------------ | ---------- |
| 2. Product decisions | Task 1 (deps), Task 3 (tokens), 13 (content), 18+ (gamification) |
| 3.1 File layout | Task 1-3 (bootstrap), 4-12 (engine/persistence), 15-19 (UI), 23 (CI) |
| 3.2 Module boundaries | Engine tasks (4-11) import no Svelte; verified in Task 22 typecheck |
| 4. Data model | Task 4 (types), Task 7 (board), Task 12 (save schema) |
| 4.1 Rule engine | Tasks 5, 6 |
| 4.2 Star computation | Task 11 |
| 5. Components & data flow | Tasks 14 (stores), 15-19 (UI), 20 (hint) |
| 5.2 Input | Task 16 (pad + keyboard) |
| 5.3 Data flow | Task 14 (store dispatch) |
| 5.4 Grid rendering | Task 17 (SVG overlay) |
| 5.5 Completion flow | Task 18 (chime + overlay), Task 19 (wiring) |
| 6. Puzzle generation | Tasks 9, 10, 13 |
| 7. Persistence | Task 12 |
| 8. PWA | Task 2 (plugin config), Task 21 (icons), Task 22 (preview), Task 24 (audit) |
| 9. Error handling | Task 12 (corrupt save) |
| 10. Testing | Tasks 5, 6, 7, 8, 10, 11, 12 |
| 11. CI / Deploy | Task 23 |
| 13. Success criteria | Task 24 |

All spec sections traced to a task. No gaps.

**Placeholder scan:** No `TBD`, `TODO`, or "implement later" markers. Each code block is complete.

**Type consistency check:**

- `Move`: defined Task 4, used in Tasks 7, 14, 16, 20. All consistent.
- `GameState`: defined Task 4, consumed unchanged throughout.
- `LevelResult`: defined Task 4, produced in Task 11, stored in Task 12, displayed in Task 18.
- `Puzzle`: stable across all tasks.
- `applyMove(state, puzzle, move)`: 3-arg everywhere.
- `createInitialState(puzzle, now)`: 2-arg in board.ts and stores/game.ts consistent.
- `solve(puzzle): Record<CellIndex, number> | null`: used in Task 20 hint (checks for null first — good).

No inconsistencies found.

---

**Plan complete and saved to `docs/superpowers/plans/2026-04-18-almas-tectonic.md`. Two execution options:**

**1. Subagent-Driven (recommended)** — I dispatch a fresh subagent per task, review between tasks, fast iteration.

**2. Inline Execution** — Execute tasks in this session using executing-plans, batch execution with checkpoints.

**Which approach?**
