# Memorize

A mobile-first memory-training web app. Each day it builds a short workout (about 10 minutes, 3 games) across four skill areas, adapts each game's difficulty to you, and keeps your own flashcards on a spaced-repetition schedule. It installs to your home screen and works offline. There is no account and no backend: all data stays on the device.

## What it does

- **Today**: greeting, streak, Memory Score, the day's planned games, a **Brain Map** of the four areas (level, score, days since trained), and how many flashcards are due.
- **Daily workout**: picks one game from each of the stalest areas (then the weakest), rotates games inside an area, and always includes due flashcards. Each game has an intro with a memory-technique tip, then a result screen and a 10-second breather.
- **Games** (free play of any game):
  - Working memory: **Number Span** (digits forward, then backward from level 11) and **N-Back Tiles** (1- to 4-back on a 3×3 grid).
  - Spatial: **Grid Recall** (remember lit tiles) and **Pair Flip** (card matching with a miss limit).
  - Names & faces: **Name Tag** (generated SVG faces with names, later jobs; quiz after a short distractor).
  - Real-life facts: **My Decks** (your own flashcards).
- **Decks**: create decks and cards, review due cards with Again / Hard / Good / Easy (SM-2 scheduling).
- **Progress**: Memory Score trend, per-area scores, personal bests, a 12-week training calendar.
- **Settings**: name, games per workout (2 / 3 / 5), reduce motion (System / On / Off), backup export/import, reset, and an About page that explains honestly what brain games can and cannot do.

Difficulty uses a staircase: two clean rounds in a row move a game up one level, a missed round moves it down one. Memory Score (0–1000) is the average of the area scores; each area score moves 40% of the way toward the latest play.

## Tech

React 19 + TypeScript + Vite, Tailwind CSS v4, Motion, Recharts (lazy-loaded on Progress), Zustand with `persist` (localStorage key `memorize:data`), `vite-plugin-pwa` (manifest, service worker, silent background updates). Tests: Vitest (logic) and Playwright (end-to-end, beta simulations).

## Running

```bash
npm install
npm run dev        # http://localhost:5174
npm run build && npm run preview   # production build with service worker, http://localhost:4174
```

## Checks

```bash
npm run verify     # typecheck + unit tests + build + end-to-end tests
```

Requirements and how each one is checked: `docs/requirements.md`. Results of each verify round: `docs/verify-log.md`.

Beta simulation (20 scripted personas over simulated days; results in `beta/out/`, summaries in `beta/bugs.md` and `beta/improvements.md`):

```bash
npx playwright test -c beta/playwright.config.ts
```

## Deployment

Not deployed yet. The plan is GitHub Pages through a GitHub Actions workflow that runs `npm run build` with `BASE=/<repo-name>/`. Nothing is pushed or published without the owner's approval.
