<script lang="ts">
  interface Props {
    value: number | null;
    pencilMarks: number[];
    isGiven: boolean;
    isSelected: boolean;
    isError: boolean;
    maxCageSize: number;
    cageColor: number;
    onTap: () => void;
  }

  let {
    value,
    pencilMarks,
    isGiven,
    isSelected,
    isError,
    maxCageSize,
    cageColor,
    onTap,
  }: Props = $props();

  const rows = $derived(Math.ceil(Math.sqrt(maxCageSize)));
</script>

<button
  type="button"
  class="cell cage-{cageColor}"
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
    transition: background var(--dur-fast) var(--ease), filter var(--dur-fast) var(--ease);
  }
  .cell.cage-0 { background: var(--cage-0); }
  .cell.cage-1 { background: var(--cage-1); }
  .cell.cage-2 { background: var(--cage-2); }
  .cell.cage-3 { background: var(--cage-3); }
  .cell.cage-4 { background: var(--cage-4); }
  .cell.cage-5 { background: var(--cage-5); }
  .cell.selected {
    filter: brightness(0.94);
    outline: 1.5px solid var(--accent);
    outline-offset: -2px;
  }
  .cell.error .value {
    color: var(--error);
  }
  /* givens: printed, heavier, in ink — cannot be changed */
  .cell.given .value {
    font-weight: 700;
    color: var(--ink);
  }
  /* player-entered values: lighter weight, indigo, like pencil filled-in */
  .value {
    font-size: clamp(1.2rem, 5vw, 2rem);
    line-height: 1;
    font-weight: 400;
    color: var(--accent);
    font-style: italic;
  }
  .cell.given .value {
    font-style: normal;
  }
  .marks {
    display: grid;
    gap: 2px;
    width: 88%;
    height: 88%;
    color: var(--ink-soft);
    font-size: clamp(0.7rem, 2.2vw, 1rem);
    font-weight: 500;
    line-height: 1;
    font-family: var(--font-ui);
  }
  .mark {
    display: grid;
    place-items: center;
  }
  .mark.hidden {
    visibility: hidden;
  }
</style>
