# ADR-0002: Centered column on wide viewports

**Status**: accepted
**Date**: 2026-06-27
**Supersedes**: none (refines ADR-0001)

---

## Context

ADR-0001 ships a layout that takes the full viewport width (`w-full` on the
table, sticky bars also full-width). That is optimal on a phone — the spectrum
grid fills the screen edge-to-edge and needs every pixel — but on a desktop
monitor (>~700 px) the grid stretches out to fill the whole width: 81 rows of
huge horizontal whitespace, column cells pushed far apart, header/footers
bleeding into an unreadable wide band. The information density collapses.

Mobile is the primary use case (DESIGN.md §1: "primarily used on phone"), so
mobile must not be regressed. But the app is also viewed on laptops when
shared/linked, and the desktop experience today reads as broken.

---

## Decision

Constrain the entire screen to a **centered column** at a mobile-likewidth on every viewport, with a subtle card-style container on wide
viewports:

1. The whole UI is wrapped in a centered column of `max-w-md`
   (~28rem / 448px) — mirrored to the existing bottom-bar width.
2. On large viewports (`lg` breakpoint and up, ≥1024px), the column is
   shown as a **card**:
   - offset from the top of the viewport,
   - rounded corners,
   - a 1px border + drop shadow,
   - the page background visible around it.
3. On viewports below `lg`, the layout is **unchanged** from ADR-0001:
   full-bleed, sticky thead/tfoot, no card. Mobile users see no
   regression.
4. The sticky top header and sticky bottom control bar are sticky
   **within** the column (the column itself is the scroll container).
5. The outer page background is the existing `#0b0f14`. On desktop the
   card sits on top of it with a slightly raised surface tone.

### What does *not* change

- Sticky thead / sticky bottom: still sticky, just pin to the column
  (which is `position: relative`), not the viewport.
- 81-row ladder, jump-to-closest behavior, period radio, highlight
  stripe, rates subtitle: untouched.
- 4-cell row layout, DK locale, PWA scope: untouched.
- Dark theme, Dane-red accent: untouched.

---

## Consequences

### Positive

- **Desktop readability**: cells stay at human-width spacing; the
  spectrum grid regains its comparison value.
- **Card chrome signals "this is an app, not a webpage"**: reinforces
  the PWA-feel even before install.
- **No mobile regression**: below `lg` the new wrapper collapses to
  full-width; the truth is exactly ADR-0001's layout.
- **Future-proof column**: if v2 adds a settings route or a
  forward-conversion panel, the same centering rule reuses cleanly.

### Negative

- **Slightly more Tailwind JSX**: a wrapper `<div class="lg:...">` around
  the existing `flex h-[100dvh] flex-col` masthead. ~3 classes added.
- **Sticky scope change**: thead/tfoot now sticky to the column, not the
  viewport. Equivalent in practice since the column itself is 100dvh
  tall on mobile and full-height-with-top-margin on desktop.

### Risks

- **Sticky-pin regression on iOS Safari**: moving sticky scope off the
  viewport root has historically had quirks. Mitigation: column is the
  scroll container (`overflow-y-auto` moves from inner div to the
  column wrapper), so sticky is sticky-to-scroll-container, which
  Safari handles well.
- **`100dvh` vs `lg:h-auto` transition**: if a desktop user resizes
  across the `lg` breakpoint, heights swap. Cosmetic only.

---

## Implementation

### File changes

| File | Change |
|------|--------|
| `src/routes/+page.svelte` | Wrap inside centered `max-w-md lg:`-card column; move `overflow-y-auto` to the column; thead/tfoot become sticky-to-column |
| `src/app.css` | Add `.lg-card`-equivalent utilities (or keep as inline Tailwind) |

### Layout sketch

```
Mobile (<lg):            Desktop (≥lg):
┌──────────────┐         ┌──────────────────────────┐
│ sticky thead │         │   (page bg, #0b0f14)     │
├──────────────┤         │   ┌──────────────────┐   │
│              │         │   │ sticky thead     │   │
│ scrollable   │         │   ├──────────────────┤   │
│ ladder rows  │         │   │                  │   │
│              │         │   │ scrollable       │   │
│              │         │   │ ladder rows      │   │
├──────────────┤         │   │                  │   │
│ sticky foot  │         │   ├──────────────────┤   │
└──────────────┘         │   │ sticky foot      │   │
                         │   └──────────────────┘   │
                         └──────────────────────────┘
```

### Key Tailwindclasses

- Outer page wrapper: `min-h-[100dvh] lg:h-[100dvh] bg-[#0b0f14] flex
  justify-center items-stretch lg:items-center lg:py-6`
- Column: `w-full max-w-md flex flex-col h-[100dvh] lg:h-[calc(100dvh-3rem)]
  lg:rounded-xl lg:border lg:border-white/10 lg:shadow-2xl lg:overflow-hidden`
- Inner scroll area: `flex-1 overflow-y-auto` (same as before)
- Thead/tfoot: `sticky top-0` / `sticky bottom-0` within the column's
  scroll hierarchy — unchanged from ADR-0001 once the column owns the
  scroll.

### Decisions deferred

1. Exact `max-w-*` token (`md` vs a custom `32rem`). `md` (28rem)
   chosen to mirror the existing bottom-bar token (ADR-0001 already
   uses `max-w-md`).
2. Card rounding amount. `rounded-xl` (0.75rem) picked as
   "noticeable but not aggressive".
3. Desktop vertical margin. `py-6` (1.5rem top+bottom) picked to
   leave breathing room without making the card feel small.

None of these change the ADR; they are styling values.