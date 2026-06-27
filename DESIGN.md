# Salarum — Design Document

A small PWA for quick salary reference when job listings ask for expected
salary. You type your monthly DKK anchor; the app shows equivalently-valued
€ / $ / £ amounts across monthly / yearly / hourly periods, so you can
quote back in the currency the listing uses.

- **Target**: personal tool, primarily used on phone (Android) as an
  installable PWA.
- **v1 scope**: ruthlessly single-purpose. Anything not listed here is out.

---

## 1. Functional specification

### 1.1 Core flow

1. User types a **monthly gross DKK** number into a hero input.
2. App renders a **4 × 3 grid** of values:
   - rows: `DKK` (anchor echo) | `EUR` | `USD` | `GBP`
   - columns: `monthly` | `yearly` | `hourly`
3. All cells use Danish locale formatting, whole units only.
4. Empty / non-numeric input → all cells show `–`.

### 1.2 In scope (v1)

- Reverse conversion only: monthly DKK anchor → foreign-currency quotes.
- Gross salary. Tax / net computation is explicitly out.
- Three currencies: `EUR`, `USD`, `GBP` (plus `DKK` as anchor row).
- Three periods displayed side-by-side: `monthly`, `yearly`, `hourly`.
- Indicative static FX rates, editable only in source.

### 1.3 Out of scope (deferred or never)

| Item | Status |
|------|--------|
| Forward conversion ("Reading" a foreign listing → DKK) | v2 if missed |
| Saved / persisted anchors | v2 if retyping daily becomes painful |
| Live FX rates (ECB / exchangerate.host) | v2; would justify SSR routes + Wrangler dev + a secrets slot |
| Tax / net computation | Never unless explicitly requested |
| Additional currencies (NOK, SEK, CHF, …) | Editable list in a later pass; not configurable UI in v1 |
| Weekly period | Not in v1 |
| Two-decimal display | Not in v1; whole units only |
| Tests | No automated tests in v1 — manual verification |

---

## 2. Data model & constants

### 2.1 FX rates

Hardcoded in `src/lib/rates.ts`:

```ts
export const RATES = {
  EUR: 7.45,
  USD: 6.85,
  GBP: 8.62,
} as const;

export const RATES_AS_OF = "27-06-2026"; // DD-MM-YYYY, edited by hand
```

- Direction: **DKK per foreign unit**. `RATES.EUR = 7.45` means `1€ = 7.45kr`.
- To convert monthly DKK → monthly EUR: `dkkMonthly / RATES.EUR`.
- Edit ritual: change a number + the date, commit, redeploy.

### 2.2 Hours-per-year constant

```ts
export const HOURS_PER_YEAR = 1950; // DK full-time: 37h/wk × 52 wks − 5 wks vacation
```

Used only for the `hourly` column bridge:
- `hourly = monthly × 12 / HOURS_PER_YEAR`
- Labeled in UI subtitle: *"Full-time DK (37h×52 − 5w vacation)"*.

### 2.3 Period bridges

From `dkkMonthly` (the input):

| cell | formula |
|------|---------|
| `dkk.monthly`   | `dkkMonthly` |
| `dkk.yearly`    | `dkkMonthly × 12` |
| `dkk.hourly`    | `dkkMonthly × 12 / 1950` |
| `ccy.monthly`   | `dkkMonthly / RATES[ccy]` |
| `ccy.yearly`    | `(dkkMonthly / RATES[ccy]) × 12` |
| `ccy.hourly`    | `(dkkMonthly / RATES[ccy]) × 12 / 1950` |

### 2.4 Locale

- Number formatting: Danish — thousand separator `.`, decimal separator `,`.
- Date format: `DD-MM-YYYY`.
- Currency glyphs: `Kr` / `€` / `£` / `$`.
- Parsing user input: accept both `,` and `.` as decimal for defensiveness;
  display DK locale.

---

## 3. UI specification

See `docs/adr/0001-spectrum-grid-navigation.md` for the full rationale.
The scalar hero input + 4×3 grid described in earlier drafts is superseded
by a **scrollable spectrum grid**.

```
┌─ sticky top ────────────────────┐
│  DKK        €        $       £   │  ← <thead> sticky
├──────────────────────────────────┤
│  20.000    2.685   2.920   2.320 │
│  21.000    2.819   3.066   2.436 │
│  ...                             │  ← <tbody> scrollable, 81 rows
│  60.000    8.054   8.759   6.961 │  ← Dane-red stripe on jump
│  ...                             │
│ 100.000   13.423  14.599  11.60  │
├─ sticky bottom ──────────────────┤
│  [__jump to…__]   Kr / mo        │  ← input (Enter/blur → scroll+highlight)
│  ( monthly )(yearly)(hourly)     │  ← period radio group, binds whole grid
│  Indicative rates as of 27-06-26 │  ← subtitle
└──────────────────────────────────┘
```

### 3.1 Layout

- **Sticky top**: column headers (`DKK / € / $ / £`).
- **Scrollable middle**: 81 ladder rows, 4 cells each (`DKK` anchor row
  header + € / $ / £ for the active period). One period visible at a time.
- **Sticky bottom**: input + period radio group + "rates as of" subtitle,
  on a Danish-red (`#C8102E`) background.

### 3.2 Ladder

- 81 rows: `20.000 → 100.000 DKK/mo` in `1.000` steps.
- Initial scroll position: middle of ladder (~60.000 DKK).

### 3.3 Input behavior

- Input lives in the sticky bottom bar.
- Type a value, press Enter (or blur): grid scrolls to the nearest ladder
  row and that row gets a Dane-red (translucent) highlight stripe.
- Highlight is cleared when input is cleared.
- Input does **not** mutate the ladder — it is a navigation affordance only.
- Row selection survives period radio changes.

### 3.4 Period radio

- `monthly | yearly | hourly` radio group in sticky bottom bar.
- Default: `monthly`. Toggling rebinds every grid cell.
- Highlight + scroll position persist across toggle.

### 3.5 Accessibility

- Period radio is a real `<fieldset>` with `<legend class="sr-only">`.
- Column headers: `<th scope="col">`.
- Anchor cells: `<th scope="row">`.
- Highlighted row: `aria-current="true"`.
- Input: visually-hidden `<label>` via `aria-label`.

### 3.6 Empty / invalid input

- Empty / non-numeric / negative input → no highlight, no scroll.
- No toast, no banner — silent no-op.

---

## 4. Tech stack

| Concern | Choice |
|---------|--------|
| Framework | SvelteKit 2 (Svelte 5, runes mode) |
| Adapter | `adapter-cloudflare` (Pages Functions runtime) |
| Bundler | Vite (via SvelteKit) |
| Styling | Tailwind v4 (Vite plugin) |
| Package manager | `bun` |
| PWA | `@vite-pwa/sveltekit` (Workbox precache) |
| IaC | `wrangler` (native Cloudflare) — no SST |
| Render mode | Hybrid: index prerendered; room left for SSR routes in v2 |
| Testing | None (manual) |

### 4.1 Why not SST

SST Ion abstracts Cloudflare + AWS in one config. For a Cloudflare-only
project, native Wrangler is more idiomatic, has zero additional abstraction
layer, and is the documentation/community-truth path. We revisit SST only
if cross-cloud becomes a real goal.

### 4.2 Why hybrid render

Index page prerendered (zero runtime cost). When v2 adds live FX, an `/api/fx`
or `/fx` route can run SSR-on-Workers without changing the adapter. Cheapest
"learn non-static" investment now.

---

## 5. Project structure

Standard SvelteKit two-folder shape:

```
salarum/
├── src/
│   ├── lib/
│   │   ├── rates.ts         # RATES const, RATES_AS_OF
│   │   ├── constants.ts     # HOURS_PER_YEAR, grid shape
│   │   ├── convert.ts       # pure conversion functions
│   │   └── format.ts        # da-DK number formatting
│   ├── routes/
│   │   ├── +layout.ts       # prerender = true
│   │   └── +page.svelte     # the single screen
│   ├── app.html
│   ├── app.css              # Tailwind entry
│   └── app.d.ts
├── static/
│   ├── manifest.webmanifest
│   └── (icons deferred — v1.1)
├── wrangler.toml            # Pages config, no secrets
├── tailwind.config.ts
├── vite.config.ts           # SvelteKit + Tailwind v4 plugin
├── svelte.config.js         # adapter-cloudflare
├── package.json
├── LICENSE                  # MIT
└── README.md
```

### 5.1 Function signatures (pure logic)

```ts
// src/lib/convert.ts
export type Currency = "EUR" | "USD" | "GBP";
export type Period   = "monthly" | "yearly" | "hourly";

export function dkkMonthlyTo(dkkMonthly: number, ccy: Currency, period: Period): number;

export function parseInput(raw: string): number | null; // null = invalid/empty
```

```ts
// src/lib/format.ts
export function formatDk(value: number | null): string; // "45.000" or "–"
```

### 5.2 Component shape

`+page.svelte` (Svelte 5 runes):

```svelte
<script lang="ts">
  let inputRaw = $state("");
  const dkkMonthly = $derived(parseInput(inputRaw));
  // ... grid cells derived ...
</script>
```

---

## 6. PWA specifics

- `manifest.webmanifest` includes:
  - `name`, `short_name`: "Salarum"
  - `theme_color`: `#C8102E`
  - `background_color`: `#C8102E`
  - `display`: `standalone`
  - **No icons in v1** (deferred to v1.1).
- Service worker via `@vite-pwa/sveltekit`: precaches built assets.
- Note: without 192/512/maskable icons, Chrome's "richer" install prompt
  may be suppressed. Generic "Add to Home Screen" menu entry still works.

---

## 7. Deployment

- **Target**: Cloudflare Pages, single project for dev + prod.
- **Workflow**:
  - `bun run build` produces SvelteKit output to `.svelte-kit/cloudflare/`.
  - `wrangler pages deploy .svelte-kit/cloudflare` (or git-integrated CF
    Pages build).
- **Domain**: custom subdomain on a domain you own (precondition — see
  below).
- **Secrets**: none in v1. All values baked at build time.
- **Local dev**: `bun run dev` runs Vite with HMR. `wrangler dev` only
  needed once SSR routes appear in v2.

### 7.1 Pre-deploy preconditions (to surface later)

1. Confirm domain name + subdomain (`salarum.<yourdomain>.com`).
2. Create GitHub repo `salarum` (public, MIT).

---

## 8. Decision log

Captures the resolved branches of the design tree.

| # | Topic | Decision |
|---|-------|----------|
| Q1 | Conversion direction | Reverse-only: monthly DKK → €/$/£ quotes |
| Q2 | Gross vs net | Gross only, labeled |
| Q3 | Currency set | Hardcoded EUR/USD/GBP (+DKK anchor) |
| Q4 | FX source | Static rates, labeled "indicative" |
| Q5 | Forward-conversion scope | Out for v1 (mental math for reading listings) |
| Q6 | Periods supported | yearly, monthly, hourly (no weekly) |
| Q7 | Hours/year constant | 1950 (DK full-time), labeled in subtitle |
| Q8 | Number locale | Danish (`.` thousands, `,` decimal) |
| Q9 | Output shape | Full 4×3 grid (3×3 plus DKK echo row) |
| Q10 | Anchor echo | DKK shown as first grid row |
| Q11 | Anchor count | One anchor, one shot (no persistence) |
| — | Framework | SvelteKit 2 / Svelte 5 runes |
| — | Adapter | `adapter-cloudflare` |
| — | IaC | Wrangler native (SST dropped) |
| — | Render mode | Hybrid: prerender index, leave room for v2 SSR |
| — | PWA scope | Installable + offline-shell via @vite-pwa/sveltekit |
| Q16 | Rate storage | TS `as const` module |
| Q17 | Rate direction | DKK-per-foreign-unit (`RATES.EUR = 7.45`) |
| Q18 | Rounding | Whole units everywhere |
| Q19 | DKK row in grid | Yes, DKK is a real grid row |
| Q20 | Empty input behavior | Collapse to `–` placeholders |
| Q21 | Input presentation | Hero card, Danish red theme, large input |
| Q22 | Default value | Empty on first load |
| Q23 | Accessibility | Basic: label association + table semantics |
| Q24 | Footer | None (indicative label rides in hero subtitle) |
| Q25 | Deploy env | Cloudflare Pages, single project |
| Q26 | Domain | Custom subdomain on owned domain |
| Q27 | Secrets | None in v1 |
| Q28 | Local dev | Vite dev only |
| Q29 | Manifest icons | Bare-minimum manifest, no icons in v1 |
| Q30 | SW strategy | @vite-pwa/sveltekit Workbox precache |
| Q31 | Theme | Solid `#C8102E` Danish red |
| Q32 | Repo host | GitHub public, MIT |
| Q33 | Runes mode | Yes |
| Q34 | Input element | `type="text"` + `inputmode="decimal"`, parse manually |
| Q35 | Date format | DD-MM-YYYY |
