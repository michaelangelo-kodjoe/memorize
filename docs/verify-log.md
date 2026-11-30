# Verify Log

Loop: `npm run verify` (typecheck + Vitest + build + Playwright) plus manual browser-pane checks. Exit when every R passes. Cap: same R failing 5 rounds → stop, report.

## Iteration 1 — 2026-11-29
- typecheck: pass. unit: 30/30. build: pass. e2e: 14/14 (1.1 min).
- R1–R22, R24, R25: pass (automated).
- R23 reduced motion: pass (manual). Setting On → `html.reduce-motion`, `.press` transition 0.001s.
- Manual visual 375 px: Today, onboarding, Name Tag study OK.
- Fix in same round: Name Tag avatar beard covered half the face → lowered.
- Result: all R pass. Loop exits. Next: beta.
