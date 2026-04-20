<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { game } from '$stores/game';
  import { settings } from '$stores/settings';
  import Cell from './Cell.svelte';
  import CageOverlay from './CageOverlay.svelte';
  import NumberPad from './NumberPad.svelte';
  import type { CellIndex, Move, Puzzle, GameState } from '$engine/types';
  import { MAX_CAGE_SIZE } from '$engine/types';
  import { colorForCell } from '$engine/coloring';

  interface Props {
    onExit: () => void;
  }
  let { onExit }: Props = $props();

  let selected = $state<CellIndex | null>(null);
  let pencilMode = $state(false);
  let puzzle = $state<Puzzle | null>(null);
  let gs = $state<GameState | null>(null);
  let errors = $state<Set<CellIndex>>(new Set());

  const unsub = game.subscribe((c) => {
    puzzle = c.puzzle;
    gs = c.state;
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
  const cellColors = $derived(puzzle ? colorForCell(puzzle) : []);

  function tap(cell: CellIndex) {
    if (!puzzle) return;
    if (puzzle.givens[cell] !== undefined) {
      selected = cell; // still selectable for highlight, but no edits
      return;
    }
    selected = selected === cell ? null : cell;
  }

  function enterNumber(n: number) {
    if (!puzzle || !gs || selected === null) return;
    if (puzzle.givens[selected] !== undefined) return;

    if (pencilMode && gs.values[selected] === undefined) {
      const prev = gs.pencilMarks[selected] ?? [];
      const next = prev.includes(n) ? prev.filter((x) => x !== n) : [...prev, n].sort();
      const move: Move = { kind: 'mark', cell: selected, prev, next };
      game.dispatch(move);
    } else {
      const prev = gs.values[selected] ?? null;
      const move: Move = { kind: 'set', cell: selected, prev, next: n };
      game.dispatch(move);
    }
  }

  function clearCell() {
    if (!puzzle || !gs || selected === null) return;
    if (puzzle.givens[selected] !== undefined) return;
    const prev = gs.values[selected] ?? null;
    if (prev !== null) {
      const move: Move = { kind: 'set', cell: selected, prev, next: null };
      game.dispatch(move);
    } else if ((gs.pencilMarks[selected] ?? []).length > 0) {
      const move: Move = {
        kind: 'mark',
        cell: selected,
        prev: gs.pencilMarks[selected],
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

{#if puzzle && gs}
  <div class="board-view">
    <header>
      <button class="back" onclick={onExit}>←</button>
      <span class="id">{puzzle.id}</span>
      <span class="timer">{formatTime(gs.elapsedSec)}</span>
      <button onclick={() => game.undo()} disabled={gs.historyIndex === 0}>↶</button>
      <button onclick={() => game.redo()} disabled={gs.historyIndex >= gs.history.length}>↷</button>
      {#if $settings.hintsEnabled}
        <button
          class="hint"
          onclick={() => game.useHint()}
          disabled={gs.hintsUsed >= 3 && !import.meta.env.DEV}
        >
          ?<span class="remaining">{import.meta.env.DEV ? '∞' : 3 - gs.hintsUsed}</span>
        </button>
      {/if}
    </header>

    <div class="grid-wrap">
      <div
        class="grid-inner"
        style:aspect-ratio={`${puzzle.cols} / ${puzzle.rows}`}
        style:width={`min(100%, calc((100dvh - 220px) * ${puzzle.cols} / ${puzzle.rows}))`}
      >
      <div
        class="grid"
        style:grid-template-columns={`repeat(${puzzle.cols}, 1fr)`}
        style:grid-template-rows={`repeat(${puzzle.rows}, 1fr)`}
      >
        {#each Array(puzzle.rows * puzzle.cols) as _, cell (cell)}
          <Cell
            value={gs.values[cell] ?? null}
            pencilMarks={gs.pencilMarks[cell] ?? []}
            isGiven={puzzle.givens[cell] !== undefined}
            isSelected={selected === cell}
            isError={errors.has(cell)}
            maxCageSize={maxCageSize}
            cageColor={cellColors[cell] ?? 0}
            onTap={() => tap(cell)}
          />
        {/each}
      </div>
        <CageOverlay {puzzle} />
      </div>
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
  .grid-wrap {
    flex: 1;
    display: grid;
    place-items: center;
    min-height: 0;
  }
  .grid-inner {
    position: relative;
  }
  .grid-inner .grid {
    width: 100%;
    height: 100%;
  }
  .grid {
    display: grid;
    gap: 0;
    background: var(--ink-faint);
    padding: 0;
    border: 1px solid var(--ink-soft);
    border-radius: 4px;
    overflow: hidden;
  }
  /* thin internal dividers between cells within the same cage —
     rendered by letting the gridline show through a 1px gap */
  .grid :global(.cell) {
    box-shadow: inset 0 0 0 0.5px rgba(36, 33, 29, 0.15);
  }
</style>
