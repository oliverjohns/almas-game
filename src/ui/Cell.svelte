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

  const rows = $derived(Math.ceil(Math.sqrt(maxCageSize)));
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
