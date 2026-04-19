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
  <div class="row nums" style:grid-template-columns={`repeat(${maxValue}, 1fr)`}>
    {#each Array(maxValue) as _, i (i)}
      <button onclick={() => onNumber(i + 1)}>{i + 1}</button>
    {/each}
  </div>
  <div class="row tools">
    <button
      class="mode"
      class:active={pencilMode}
      onclick={onTogglePencil}
      aria-label="pencil mode"
      aria-pressed={pencilMode}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
        <path d="m15 5 4 4" />
      </svg>
    </button>
    <button class="clear" onclick={onClear} aria-label="clear cell">×</button>
  </div>
</div>

<style>
  .pad {
    display: grid;
    gap: 10px;
    padding: 10px;
  }
  .row {
    display: grid;
    gap: 8px;
  }
  .tools {
    grid-template-columns: 1fr 1fr;
  }
  button {
    min-height: 60px;
    font-family: var(--font-body);
    font-size: 1.6rem;
    background: var(--paper);
    border: 1.5px solid var(--ink-soft);
    border-radius: var(--radius);
    color: var(--ink);
    cursor: pointer;
    transition: background var(--dur-fast) var(--ease), color var(--dur-fast) var(--ease), transform var(--dur-fast) var(--ease);
  }
  button:active {
    background: var(--accent-wash);
    transform: translateY(1px);
  }
  button.mode {
    display: grid;
    place-items: center;
  }
  button.mode.active {
    background: var(--accent);
    color: var(--paper);
    border-color: var(--accent);
  }
  button.clear {
    color: var(--ink-soft);
    font-size: 2rem;
  }
</style>
