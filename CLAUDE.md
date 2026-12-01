# Memorize: notes for every session

A mobile-first memory-training PWA (React + Vite + TypeScript). `README.md` covers the product; this file covers how to work on it. The owner also builds Lift Log (`~/Documents/Workout App`); many conventions carry over from there.

## Rules

- **Challenge before building.** Do not simply agree with the owner. If a request has a weakness (it works against the app's goal of real memory improvement, conflicts with research or an earlier decision, adds risk, or has a better alternative), say so plainly with the reasoning and a recommendation **before** changing anything, then let the owner decide. Agree only when you actually agree, and say why.
- **Ask first** when a request is ambiguous. The owner prefers clarifying questions to a wrong build.
- **Verify loop:** every change goes through `npm run verify` (typecheck, Vitest, build, Playwright) plus manual checks in the browser pane, recorded in `docs/verify-log.md`. A change is done only when every requirement in `docs/requirements.md` passes. If the same requirement fails 5 rounds in a row, stop and report to the owner.
- **New behaviour gets a requirement and a test.** A fixed bug gets a test (or a new R-item) so it cannot come back.
- **Beta findings:** bugs are fixed through the verify loop. Improvements are written to `beta/improvements.md` and are **not built** until the owner approves each one.
- **Branch per task, one commit per fix.** Commit messages end with the `Co-Authored-By` line from the session's attribution reminder. Never push, create a GitHub repo, or deploy without the owner's explicit approval (a push to the Pages branch is a release).
- **Data changes stay additive** for one version: no key renames or retyping in the persisted store; new code reads the old shape. The store has a `version` field for migrations.

## Token budget (owner-requested)

- Compressed ("caveman") style for: chat status updates and reports to the owner, subagent prompts and reports, `docs/verify-log.md`, `beta/bugs.md` repro steps, commit message bodies.
- Plain prose for: `docs/requirements.md`, `beta/improvements.md`, questions to the owner, warnings and irreversible actions, README, this file, in-app text, and code comments.
- Read files by range and grep; keep Playwright output to failures (`--reporter=dot` or `line`).

## Code layout

- `src/engine/`: pure logic, no React. `staircase.ts` (levels), `scheduler.ts` (daily plan), `scoring.ts` (0–1000 scores), `srs.ts` (SM-2), `streak.ts`, `dates.ts` (local `YYYY-MM-DD` days), `util.ts` (seeded RNG, `timeScale()`).
- `src/games/<game>/`: `logic.ts` (pure, unit-tested) plus the React component. `registry.tsx` lists every game (area, max level, intro, tip). `common.tsx` has `useRounds` (staircase across rounds) and `useTimers` (timeouts cleared on unmount).
- Game contract: a component gets `startLevel` and optional `rounds` and calls `onDone({ finalLevel, peakLevel, accuracy, rounds })` exactly once.
- `src/app/Runner.tsx` runs a list of games and saves **exactly one** session at the end. Quitting early saves finished games as `free` play.
- `src/store/store.ts`: one Zustand store persisted to `localStorage['memorize:data']`. Avoid selectors that build new arrays or objects (Zustand v5 re-renders forever); select the stable value and derive outside.
- `src/lib/backup.ts`: export/import with validation.

## UI conventions

- Dark only. Theme tokens are in `src/styles.css` (`@theme`); use them (`bg-panel`, `text-dim`, `text-accent`, area colours `wm`, `spatial`, `faces`, `facts`) instead of raw hex.
- Base CSS lives in `@layer base` and `.clay` classes in `@layer components`, so Tailwind utilities can override them. Unlayered CSS beats every utility.
- Touch targets at least 44 × 44 px. Type scale 12 / 13 / 15 / 17 / 22 / 32 px. Title Case labels. No emoji as icons (SVGs in `src/ui/icons.tsx`).
- Respect reduced motion (`html.reduce-motion`, `html.allow-motion`, Motion's `MotionConfig`).

## Testing

- `window.__memorizeTimeScale` (0–1) speeds up game timers; only tests set it. `e2e/helpers.ts` has players for every game, a fake-date helper (`setDayOffset`), and overflow / touch-target checks.
- Games expose `data-testid` and helper attributes (`span-digit`, `data-target`, `data-lit`, `data-sym`, `data-correct`) for tests. Keep them when changing a game.
- Dev server: `.claude/launch.json` → `memorize-dev` (5174) or `memorize-preview` (4174, production build with service worker).
