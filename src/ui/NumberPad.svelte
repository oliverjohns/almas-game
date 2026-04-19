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
  <button
    class="mode"
    class:active={pencilMode}
    onclick={onTogglePencil}
    aria-label="pencil mode"
    aria-pressed={pencilMode}
  >
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="22"
      height="22"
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
  }
</style>
