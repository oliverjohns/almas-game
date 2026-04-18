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
