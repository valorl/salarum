<script lang="ts">
  import { RATES, RATES_AS_OF, type Currency } from '$lib/rates';
  import { HOURS_PER_YEAR, LADDER_MAX, LADDER_MIN, PERIODS, type Period } from '$lib/constants';
  import { LADDER } from '$lib/ladder';
  import { parseInput, dkkMonthlyTo } from '$lib/convert';
  import { formatDk } from '$lib/format';

  const currencies = Object.keys(RATES) as Currency[];

  let period = $state<Period>('monthly');
  let inputRaw = $state('');
  let highlightedAnchor = $state<number | null>(null);

  const COLD = '239, 68, 68';   // red-500
  const WARM = '245, 158, 11';  // amber-500
  const GOOD = '34, 197, 94';  // green-600

  function rowGradient(anchor: number): string {
    const t = (anchor - LADDER_MIN) / (LADDER_MAX - LADDER_MIN);
    let lo: [string, number], hi: [string, number];
    if (t <= 0.5) {
      lo = [COLD, 0];
      hi = [WARM, 0.5];
    } else {
      lo = [WARM, 0.5];
      hi = [GOOD, 1];
    }
    const localT = hi[1] === lo[1] ? 0 : (t - lo[1]) / (hi[1] - lo[1]);
    const [lr, lg, lb] = lo[0].split(', ').map(Number);
    const [hr, hg, hb] = hi[0].split(', ').map(Number);
    const r = Math.round(lr + (hr - lr) * localT);
    const g = Math.round(lg + (hg - lg) * localT);
    const b = Math.round(lb + (hb - lb) * localT);
    const alpha = 0.18 + t * 0.25;
    return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
  }

  const rowRefs: Record<number, HTMLTableRowElement> = {};

  function cellFor(anchor: number, ccy: Currency | null): string {
    return formatDk(dkkMonthlyTo(anchor, ccy, period));
  }

  function jump(): void {
    const value = parseInput(inputRaw);
    if (value === null) {
      highlightedAnchor = null;
      return;
    }
    const target = closestAnchor(value);
    highlightedAnchor = target;
    const row = rowRefs[target];
    if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function closestAnchor(value: number): number {
    const idx = Math.round((value - LADDER[0]) / 1000);
    return LADDER[Math.max(0, Math.min(LADDER.length - 1, idx))];
  }

  function onInputKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      jump();
    }
  }

  function onInputBlur(): void {
    if (inputRaw.trim()) jump();
  }
</script>

<svelte:head>
  <title>Salaree</title>
</svelte:head>

<div class="flex h-[100dvh] flex-col">
  <div class="flex-1 overflow-y-auto">
    <table class="w-full text-right">
      <thead class="sticky-thead">
        <tr class="text-base">
          <th scope="col" class="px-2 py-3 text-left font-semibold uppercase tracking-wide">DKK</th>
          {#each currencies as ccy}
            <th scope="col" class="px-2 py-3 font-semibold uppercase tracking-wide">{ccy}</th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each LADDER as anchor (anchor)}
          <tr
            bind:this={rowRefs[anchor]}
            class="border-t border-white/5 {highlightedAnchor === anchor ? 'highlight-row' : ''}"
            aria-current={highlightedAnchor === anchor ? 'true' : undefined}
            style="background-color: {rowGradient(anchor)}"
          >
            <th
              scope="row"
              class="px-2 py-1.5 text-left text-sm font-bold text-white tabular-nums"
            >
              {formatDk(anchor)}
            </th>
            {#each currencies as ccy}
              <td class="px-2 py-1.5 text-sm text-white tabular-nums">{cellFor(anchor, ccy)}</td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <div class="sticky-bottom text-slate-200">
    <div class="mx-auto max-w-md px-4 py-3 space-y-2">
      <div class="flex items-baseline gap-2">
        <input
          type="text"
          inputmode="decimal"
          bind:value={inputRaw}
          onkeydown={onInputKeydown}
          onblur={onInputBlur}
          placeholder="Jump to…"
          autocomplete="off"
          spellcheck="false"
          aria-label="Jump to closest monthly DKK"
          class="w-full bg-white/10 text-2xl font-semibold tabular-nums placeholder-slate-500 rounded px-2 py-1 focus:outline-none focus:bg-white/20 text-white"
        />
        <span class="text-sm font-medium text-slate-400 whitespace-nowrap">Kr / mo</span>
      </div>

      <fieldset class="flex gap-1 text-sm">
        <legend class="sr-only">Period</legend>
        {#each PERIODS as p}
          <label
            class="flex-1 cursor-pointer rounded px-2 py-1 text-center transition-colors {period === p ? 'bg-white text-slate-900 font-semibold' : 'bg-white/10 text-slate-300'}"
          >
            <input type="radio" bind:group={period} value={p} class="sr-only" />
            {p}
          </label>
        {/each}
      </fieldset>

      <p class="text-xs text-slate-500">
        Indicative rates as of {RATES_AS_OF} · Full-time DK (37h × 52 − 5w vacation): {HOURS_PER_YEAR}h/yr
      </p>
    </div>
  </div>
</div>