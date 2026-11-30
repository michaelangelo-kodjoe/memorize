# Verify Log

Loop: `npm run verify` (typecheck + Vitest + build + Playwright) plus manual browser-pane checks. Exit when every R passes. Cap: same R failing 5 rounds → stop, report.

## Iteration 1 — 2026-11-29
- typecheck: pass. unit: 30/30. build: pass. e2e: 14/14 (1.1 min).
- R1–R22, R24, R25: pass (automated).
- R23 reduced motion: pass (manual). Setting On → `html.reduce-motion`, `.press` transition 0.001s.
- Manual visual 375 px: Today, onboarding, Name Tag study OK.
- Fix in same round: Name Tag avatar beard covered half the face → lowered.
- Result: all R pass. Loop exits. Next: beta.

## Iteration 2: 2026-11-29 (after beta bug fixes, d20a873)
- Fixed 30 beta bugs (see `beta/bugs.md`).
- typecheck: pass. Unit tests: pass (added cases for N-Back zero taps, Span backward range, Grid strictly harder, damaged backups). Build: pass. E2E: 17/17 (3 new regressions: sheet typing, Enter on a focused key, radio arrow keys).
- Manual: Pair Flip crescent renders, matched ✓ shows (level 9, 11 pairs).
- R1–R25: all pass.
- Beta rerun on the fixed build: running.

## Iteration 3: 2026-11-30
- Beta rerun: 19/20 clean. p08 found ghost double tap (bug 31) plus a harness wait with no timeout.
- First fix (350 ms time guard) broke 3 e2e tests (players tap faster) → replaced with an `event.detail ≥ 2` guard.
- Second finding: the ghost tap hit the tab bar under Done → tabs guarded too.
- typecheck, unit tests, build: pass. E2E: 18/18. p08 rerun: 0 issues.
- R1–R25: all pass. Beta: 20/20 personas clean. The loop exits.

## Iteration 4: 2026-11-30 (Text Size setting, owner request)
- New R26: Text Size slider, 4 stops smallest first (90/100/115/130%). Sets root font size; rem UI scales. `textSize` optional in store, missing → Default (additive, no migration).
- Unit: +2 (`store.test.ts`). E2E: 19/19 (new R26: keyboard to Largest, persists on reload, no overflow on 5 tabs at 320 px, fill to Small).
- Manual (browser pane, 375 + 320 px, Largest): slider works by click; 5 tabs + 5 games no overflow. Tick labels under slider dropped: cramped at Largest, misaligned with stops. Value label shows current size.
- Known: tab labels "Progress"/"Settings" touch at 320 px Largest. Already improvement #19, not built.
- R1–R26: all pass.

## Iteration 5: 2026-11-30 (Text Size stop lines, owner request)
- Slider restyled: custom track + fill, 1 line per size (4), thumb 1.5rem. Lines dark on fill, dim on empty track.
- R26 extended: lines centred under thumb at each stop. E2E checks 4 lines + positions.
- typecheck, unit 32/32, build, e2e 19/19: pass.
- Manual (375 px): thumb sits on line at Default, Large, Largest. Lines visible both sides.
- R1–R26: all pass.
