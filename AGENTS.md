# Agent notes

Manabase is a SvelteKit static app (life counter, Swiss pairings, draft seating)
served at https://manabase.3box.win. Use pnpm.

```sh
pnpm install
pnpm dev      # prints a LAN QR code for phones
pnpm test
pnpm check
pnpm build    # writes build/ and the offline service worker
```

Deploy with the `cf` CLI (never Wrangler): `pnpm build && pnpm exec cf deploy ./build`
publishes the assets-only Worker `manabase` at manabase.3box.win (`cloudflare.config.ts`).

## Design

Screens outside the game board follow GridZero's style
(`threeboxlabs/gridzero`): matte table background, paper controls with a 3px
bottom edge, 6px radii, 56px primary controls, heavy wordmark, system font.
Tokens live in `src/app.css`; components use `--bg*`, `--fg*`, `--line` so paper
surfaces flip back to ink-on-paper. The in-game board stays black with seat colours.

Settings offers GridZero's Ink / Moss / Clay themes and System / Light / Dark /
Scheduled appearance; Clay is the default (`src/lib/settings.svelte.ts`). The
inline script in `src/app.html` applies the saved theme before first paint.

## Seats

Rotating seats moves every player one position clockwise around the table
(`rotateClockwise` in `src/lib/life/layouts.ts`). Panels always keep the
layout's orientation; never rotate a panel independently of its position.

Ask the owner before adding visible text or making new design decisions.
