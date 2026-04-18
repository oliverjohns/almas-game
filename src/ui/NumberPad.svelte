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
