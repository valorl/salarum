# salarum

A small PWA for quick salary reference. Type a monthly gross DKK anchor;
see € / $ / £ equivalents across monthly / yearly / hourly.

See [DESIGN.md](./DESIGN.md) for the full design document.

## Develop

```sh
bun install
bun run dev
```

## Build

```sh
bun run build
```

Output is in `.svelte-kit/cloudflare/`.

## Deploy

```sh
bun run deploy
```

Requires `wrangler` and Cloudflare account auth (`wrangler login`).

## Notes

- FX rates are indicative and hardcoded in `src/lib/rates.ts`.
- Heading uses DK full-time (1950 h/yr, 37h × 52 − 5w vacation).
- "Indicative rates as of" date is updated by hand alongside rate edits.