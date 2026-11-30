# Transfer Compare

Personal mobile site: pick the CTA bus or train you're on plus two transfer options, and see live, side by side, which stop to get off at for each option (shortest wait that still leaves a buffer).

## Setup

```bash
nvm use            # Node 26 (see .nvmrc)
npm install
cp .env.example .env.local   # fill in values
npm run dev
```

Env vars: `CTA_BUS_KEY` ([Bus Tracker](https://www.ctabustracker.com/home) developer key), `CTA_TRAIN_KEY` ([Train Tracker](https://www.transitchicago.com/developers/traintrackerapply/)), `APP_PASSCODE`, `SESSION_SECRET` (32+ chars).

## Scripts

|                                      |                                                                      |
| ------------------------------------ | -------------------------------------------------------------------- |
| `npm run dev`                        | Dev server                                                           |
| `npm test`                           | Unit tests (Vitest), transfer algorithm and time parsing             |
| `npm run e2e`                        | Playwright mobile smoke test (mocks `/api/plan`, no CTA keys needed) |
| `npm run lint` / `npm run typecheck` | Biome / tsc                                                          |
| `node scripts/build-l-stations.mjs`  | Refresh `data/l-stations.json` from the Chicago data portal          |

## How it works

- `proxy.ts` gates everything behind a signed session cookie (set by the passcode form in `app/login`).
- `lib/cta/*` holds typed, Zod-validated clients for Bus Tracker v3 and Train Tracker. Static lookups (routes, stops, patterns) use `"use cache"`. Real-time calls are never cached.
- `lib/plan.ts` finds your vehicle's upcoming stops, pairs each with the nearest stop on each transfer route within walking distance, and fetches arrivals there.
- `lib/transfer/compute.ts` is pure: ready time = your ETA + walk, then the first transfer vehicle arriving at least _buffer_ minutes after that. Rank by wait, and flag a connection as tight when the slack is under 60 s.
- Saved trips and settings live in `localStorage` (per device, no database).

## Deploy (Vercel)

Import the GitHub repo in Vercel, set the four env vars, and deploy. Then check that `/api/plan` returns 401 when signed out.
