# ADR-0001: Spectrum grid navigation

**Status**: accepted
**Date**: 2026-06-27
**Supersedes**: parts of `DESIGN.md` §3 (UI specification)

---

## Context

The original UI (DESIGN.md §3) is a single scalar input at the top driving a
4 × 3 grid of derived values. That works for "I know my anchor; quote it back",
but salary conversations happen across a band — exploring €50k vs €55k vs
€60k forces re-typing each candidate. The scalar model underuses the
comparison value that salary math actually provides.

This ADR replaces the scalar hero with a **scrollable spectrum grid** where
rows are a pre-populated ladder of monthly-DKK anchors. The input is
demoted from the source of truth to a **navigation affordance**: typing a
value + pressing Enter scrolls the grid to the nearest row and highlights
it. The grid itself is always present and always browseable.

The decision deliberately avoids crossing into "saved anchors" / user
persistence territory (deferred in v1, Q11). The ladder is a fixed,
hardcoded data structure, not user state.

---

## Decision

Replace the hero input + derived grid with:

1. A **pre-populated fixed ladder** of monthly-DKK anchors spanning
   `20.000 → 100.000` in `1.000 DKK` steps → **81 rows**.
2. A **period radio group** (`monthly | yearly | hourly`) that rebinds the
   entire grid. Each row shows the anchor plus the three foreign
   currencies at the selected period — i.e. **4 cells per row**:
   `DKK | € | $ | £`.
3. A **sticky bottom control bar** containing:
   - the input field ("jump to closest");
   - the period radio group;
   - the "Indicative rates as of `DD-MM-YYYY`" subtitle.
4. A **sticky top column-header row** (`DKK / € / $ / £`) so labels stay
   visible during scroll.
5. The input is a **jump affordance only** — typing does not mutate the
   grid. On Enter (or blur-after-change), the grid scrolls to the row whose
   monthly-DKK anchor is closest to the parsed typed value, and that row
   gets a Dane-red (`#C8102E`) background stripe.

### Initial scroll position

On load, the grid is scrolled to **`60.000 DKK/mo`** (mid-ladder, ~row 41 of
81). Input is empty; no row is highlighted.

### Highlight behavior

- Highlight is a solid background color stripe on a single row.
- Highlight is cleared when input is cleared.
- Re-jumping replaces the previous highlight with the new target row.
- Highlight survives period radio changes (the row stays selected; only
   the cell values re-render).

### What does *not* change

- Reverse-only scope (monthly DKK → €/$/£): unchanged.
- 4 currencies (DKK + €/$/£, hardcoded): unchanged.
- 3 periods displayed (monthly/yearly/hourly): one visible at a time now,
  toggled by a radio group; previously all three were cells.
- Conversion math (`dkkMonthlyTo`), DK locale, whole units, "–" collapse on
  invalid input: unchanged in concept, but applied per-cell rather than
  per-grid.
- 1950 h/yr DK full-time assumption for hourly: unchanged. Stated in the
  current sticky top row's footnote-equivalent location is no longer used;
  the часа-note moves to live as small subtitle text below the period radio
  group inside the bottom control bar, see §5.
- PWA installability, Wrangler deploy, hybrid render: unchanged.

---

## Consequences

### Positive

- **Browse without retyping**: scrolling reveals comparison values for
  anchors near the one you were considering.
- **Single input retains its role**: typing still produces a precise
  number-derived view via highlight + scroll. No "saved anchors" surface
  needed.
- **Period radio decouples period from anchor**: toggle the whole grid
  between monthly / yearly / hourly without losing your current scroll
  position or highlight.

### Negative

- **Lose the "all 3 periods at once" overview**: previously you saw
  monthly+yearly+hourly for one anchor in one glance. Now you see one
  period × 4 currencies × 81 rows. To compare across periods you toggle
  the radio group.
- **Lose the "all 4 currencies × 3 periods" 12-cell dashboard**: the
  original Q9 design. This trade was implicit in adopting the spectrum
  model — re-evaluate if you actually miss it.
- **More rendering work**: 81 rows × 4 cells = 324 cells, vs 12 previously.
  Trivial for static prerendered HTML; worth keeping an eye on during
  scroll-jump transitions.

### Risks

- **Ladder bounds feel arbitrary**: `20.000–100.000` covers full-time DK
  salaries. Below 20k (part-time, student jobs) and above 100k (director
  / contract) is excluded by design. If you find yourself wanting rows
  outside the band, either widen the ladder in a follow-up ADR or stop
  using the spectrum model.
- **Step size is opinionated**: `1.000 DKK` steps mean "jump to closest"
  lands within `500 DKK`. If you find that too coarse for your salary
  conversation, halve the step in `constants.ts` (costs ~2× rows; still
  performant).
- **Highlight + scroll could feel jumpy on mobile**: scrollTo with
  `behavior: 'smooth'` is necessary. Confirm by手感-testing on a phone.

---

## Implementation plan

### Data

`src/lib/constants.ts` gains:

```ts
export const LADDER_MIN = 20000;
export const LADDER_MAX = 100000;
export const LADDER_STEP = 1000;
```

A derived array `ladder.ts` builds the 81 anchors:

```ts
export const LADDER: number[] = Array.from(
  { length: (LADDER_MAX - LADDER_MIN) / LADDER_STEP + 1 },
  (_, i) => LADDER_MIN + i * LADDER_STEP
);
```

### UI

`+page.svelte` (Svelte 5 runes):

```
┌─ sticky top ─────────────────────┐
│  DKK        €         $      £   │  ← <thead> sticky
├──────────────────────────────────┤
│  20.000     2.685    2.920  2.320 │
│  21.000     2.819    3.066  2.436 │
│  ...                             │  ← <tbody> scrollable, 81 rows
│  60.000     8.054    8.759  6.961 │  ← highlighted on jump (Dane-red bg)
│  ...                             │
│ 100.000    13.423   14.599 11.601 │
├─ sticky bottom ──────────────────┤
│  [______________]   Kr / mo       │  ← input, sticky bottom
│  ( monthly )(yearly)(hourly)      │  ← period radio group
│  Indicative rates as of 27-06-26  │  ← subtitle
└──────────────────────────────────┘
```

- Period selection: `$state<Period>('monthly')`.
- Input value: `$state<string>('')`.
- Derived `targetAnchor`: parses input, finds closest ladder row.
- On Enter / blur: `e.preventDefault()` then `rowRefs[target].scrollIntoView({ behavior: 'smooth', block: 'center' })` and set `highlightedAnchor = target`.
- Row template uses `Intl.NumberFormat('da-DK')` via `format.ts`.
- Highlight CSS: `bg-dane-red/10` (or similar translucent Dane-red) —
  chosen so the stripe is unambiguous without clashing with the bottom
  control bar's solid Dane-red.

### Accessibility

- Period radio is a real `<fieldset>` with `<legend class="sr-only">`.
- Column headers remain `<th scope="col">`.
- Anchor cells use `<th scope="row">`.
- Highlighted row adds `aria-current="true"`.
- Input preserves the existing visually-hidden `<label>`.

### Accessibility note on sticky-bottom input

The control bar is `position: sticky; bottom: 0`, so it does not consume
scroll-content space. iOS Safari historically has issues with sticky
bottom + imperceptible keyboard; mitigated by `100dvh` viewport and
`interactive-widget=resizes-content` meta. Flagged as a手感-test item.

### File changes

| File | Change |
|------|--------|
| `DESIGN.md` | Replace §3 with new UI spec referencing this ADR |
| `src/lib/constants.ts` | Add `LADDER_MIN/MAX/STEP` |
| `src/lib/ladder.ts` | New — `LADDER` array |
| `src/routes/+page.svelte` | Rewrite: sticky thead, scrollable tbody, sticky bottom control bar |
| `src/app.css` | Add sticky positioning + highlight background class |
| `src/lib/convert.ts`, `rates.ts`, `format.ts` | Unchanged |

### Decisions deferred to手感-testing

1. Smooth-scroll block position: `center` vs `start`.
2. Highlight transparency level (10% vs 15% Dane-red).
3. Whether the period radio group adopts a pill/segmented style or
   classic radios.

None of these change the ADR; they are styling values.

---

## Open questions answered by this ADR

| Q | Answer |
|---|--------|
| Spectrum model | Pre-populated fixed ladder; not user-driven |
| Step | `1.000 DKK` (81 rows over `20.000–100.000`) |
| Range bounds | `20.000 – 100.000 DKK/mo` |
| Input role | Jump-to-closest, on Enter/blur; does not mutate list |
| Layout | Sticky top headers, scrollable middle rows, sticky bottom control bar (input + radio + subtitle) |
| Highlight | Dane-red background stripe on the jumped row |
| Initial scroll | Middle (~60.000 DKK) |
| Period control | Radio group: `monthly` default, rebinds whole grid |
| Currency columns per row | 4 (`DKK | € | $ | £`) for active period |
| "Rates as of" subtitle | Sticky bottom, under the radio group |