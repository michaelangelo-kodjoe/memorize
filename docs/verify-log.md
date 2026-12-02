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

## Iteration 6: 2026-11-30 (score help, starter decks, decks guide; owner request)
- R27: "/ 1000" + info sheet on Today and summary; same text in About. Improvement #6 marked built.
- R28: 9 starter decks, 265 cards, 4 topics. Lazy chunk. Add = copy once, "Added" after. 10 new/day shared across all starter decks (first try was per deck: all 9 = 90 due day 1; fixed).
- R29: empty Decks shows 5-step guide + Browse Starter Decks; How Decks Work link once decks exist.
- Fail 1: R20 info button 39 px wide at 320 (flex shrink). Fix: shrink-0.
- typecheck, unit 34/34, build, e2e 21/21: pass.
- Manual (375 px): score sheet, guide, library, examples, review card with long answer all render.
- Size: starter chunk 22.5 KB raw / 9.8 KB gzip. Main bundle +2 KB gzip. Stored: ~240 B per added card (all 9 decks = 63 KB of ~5 MB localStorage).
- R1–R29: all pass.

## Iteration 7: 2026-11-30 (offline audit, US fact-check; owner request)
- Offline audit: precache already had starter chunk + Progress chunk. Gaps: fonts from Google CDN (runtime cache only, unseen weights fall back offline; third-party request), no persistent-storage request (Safari may evict localStorage after 7 days unused unless on Home Screen).
- Fix: bundle Nunito + Fredoka via @fontsource (Latin subset, 7 woff2, precached); Google Fonts links + runtimeCaching removed; `navigator.storage.persist()` on start. Precache 23 entries, 1.04 MB.
- R21 extended + new e2e: offline, never-opened starter library loads 9 decks, add works, Progress renders, both fonts loaded, 0 external requests.
- Manual: BASE=/Memorize/ build served at sub-path, offline: onboarding, games, starter decks (9), Progress, icons, manifest all OK, 0 external requests.
- Fact-check (research agent, US sources: AHA 2025, Red Cross, CDC, NFPA, NWS, Ready.gov, CFPB, FTC, FDIC, myFICO): 35 card fixes applied (infant CPR + infant choking now thumbs/heel of hand per AHA 2025; heat stroke 103°F; burns 10–20 min; flood 12 in; kit 1 gal/day; 15-15 rule; 911 / Poison Control throughout). +7 cards: 911/text, Poison Control, BE FAST, tourniquet, naloxone, 988, FDIC. Caveat: AHA pages blocked fetch; agent used AHA newsroom + 2025 update PDF; some items from standard guidance not re-fetched.
- US wording all decks: spelling, imperial-first units, °F first, US Dietary Guidelines/MyPlate replace WHO figures, US date format. 272 cards.
- typecheck, unit 34/34, build, e2e 22/22: pass. R1–R29: all pass.

## Iteration 8: 2026-11-30 (streak details; owner request)
- R30: streak badge now button. Sheet: current, best, status line, 4-week Sun–Sat calendar (trained = accent + check, today ringed, future faded), how streaks work.
- `streakCalendar()` pure, unit +2. R18 e2e extended (sheet after 2 days; after gap current 0, best 2).
- typecheck, unit 36/36, build, e2e 22/22: pass. Manual 375 px: sheet renders, calendar correct for seeded days.
- R1–R30: all pass.

## Iteration 9: 2026-11-30 (≈1,000 cards, 8 topics, study-before-quiz; owner request)
- Examples in library: questions only (no answers). R28 updated.
- Content: 33 decks, 997 cards, 8 topics (new: Life Admin & Rights, Digital Safety & Tech, Home Car & Kitchen, US Civics & Government). Files in `src/games/decks/starter-decks/`. US-first wording. Not yet fact-checked by agent (first aid + money were, iteration 7).
- Research agent (testing effect, pretesting, feedback, successive relearning, Anki/SuperMemo/Memrise/Quizlet/RemNote): study-then-test supported for unseen pre-made facts. Design adopted: study step (front+back, Got It) for unseen starter cards; batches of 5; quiz after batch; learning miss requeued 3 later, no lapse/ease penalty; criterion 1 correct then SM-2; user-written cards skip study. Skipped: optional "guess first" toggle and setting (not needed now).
- Data: optional `Card.studied` (false only for new starter cards; missing = studied). Additive. Unstudied answers hidden in deck card list.
- R31 + unit (planSteps) + e2e. Fail 1: R21 offline test still expected 9 decks; updated to 33.
- Size: starter chunk 97.6 KB raw / 38.4 KB gzip (was 22.5 / 9.8). Precache 1.12 MB total. Still loaded only when library opens; precached for offline.
- typecheck, unit 38/38, build, e2e 23/23: pass. Manual 375 px: study screen, then front-only quiz. R1–R31: all pass.

## Iteration 10: 2026-11-30 (multiple-choice quiz; owner request)
- R32: quiz cards show 4 choices (own answer + 3 from same deck, length-matched, shuffled). Pick: green ✓ right, red ✗ wrong pick, text + screen-reader announce, Next. Right = Good. Wrong = Again: learning card back 3 later (no lapse), learned card lapse + back at end. First pick sets accuracy → Memory Score. Decks with <4 distinct answers keep Show Answer.
- `choicesFor()` in decks/logic.ts, unit +2. e2e R31 extended (wrong pick feedback, returns, accuracy between 0 and 1). Helper playDecks handles choices.
- Fail 1: test read session before runner summary saved it; fixed by finishing via playCurrentGame + playRunner.
- typecheck, unit 40/40, build, e2e 23/23: pass. Manual 375 px: long first-aid choices wrap, feedback visible; card shorter with choices so Next fits.
- R1–R32: all pass.

## Iteration 11: 2026-11-30 (recall hybrid; owner request after challenge)
- Owner Q: stop guessing / fake "I know". Challenged own prior all-MC build (25% guess rate, recognition ≠ recall). Owner picked hybrid; long-answer learned cards = think-first + choices + Sure/Guess (not self-rating, which relies on honesty).
- R33: typed recall for one-spelling answers (pure number, single word, ≤3-word Title Case name): 243/997 starter cards. Matching ignores case/accents/punctuation/"the", forgives 1–2 letter typos (not numbers), accepts distinctive name part ("Lincoln", "Mississippi"). "I Don't Know" = miss.
- Long answers: "I Have an Answer in Mind" gate, then 4 choices; right pick asks "I Knew It" / "I Guessed"; guess = miss (returns, accuracy 0 for first try).
- Choices now match answer shape (digits, unit) so wrong options are not giveaways (found in manual check: "It can spark…" offered for a °F question).
- First rule draft typed "About 62 mph." etc. (323 cards, unfair exact match) → tightened to 243.
- Fail: R31 loop hit next batch study step; test now handles Got It.
- typecheck, unit 45/45, build, e2e 24/24: pass. Manual 375 px: typed (typo accepted), think gate, Sure/Guess. R1–R33: all pass.

## Iteration 12: 2026-11-30 (fact-check of all unchecked decks; owner request)
- 4 research agents in parallel: life+digital, home+civics, more.ts, original world/science decks. 46 card fixes applied (life 12, digital 2, home 6, civics 7, more 12, starter.ts 7).
- Notable: 2025–2030 Dietary Guidelines (Jan 2026) → added sugar "none recommended", fruit/veg servings; USPSTF BP every 3–5 yrs (18–39); lung screening 20 pack-yr; HSA now also bronze/catastrophic (2026); Cooling-Off $25/$130 + workplace/dorm; COBRA 20+ employees, 102%; No Surprises scope; Electoral College DC 3; impeachment majority / 2/3 present; Missouri ~200 mi longer; at-will all states but Montana; texting ban 49 + DC; Model T 1908 vs assembly line 1913; DNA/Franklin + Darwin/Wallace credit; capitals notes (Netherlands, Malaysia, Tanzania, Sri Lanka).
- Caveat: many gov sites blocked fetch (403: nhtsa, fsis, fbi, AHA earlier). Agents marked most OK cards [unverified] = checked from knowledge, not fetched.
- typecheck, unit 45/45, build, e2e 24/24: pass. R1–R33: all pass.

## Iteration 13: 2026-11-30 (sourcing pass; owner: remove unsourced)
- Challenged first: "unverified" = not fetched, not doubted; removing all would cut ~800 correct cards. Owner chose sourcing pass.
- 7 agents, 997 cards. Source = page opened or search snippet from it; no memory. 978 sourced, 19 null → removed (list + reasons in `docs/removed-cards.md`). Several nulls due to 403/404 and shared 200-search cap, not doubt.
- 28 wording fixes to match sources (Mount McKinley 2025 rename, fever "above" 100.4°F, blood 1.3 gal, sleep 7+, caffeine 4–6 h, high beams 300 ft, WHO "characterized", NZ "self-governing", Tesla, egg dish vs casserole, mold <60%, ABS brakes, etc.).
- `docs/card-sources.json`: per-card URL + note where partial. R34 + unit test: every starter card must have a source.
- Caveat: many sources are Wikipedia (cited claims) or search snippets where gov sites 403'd; partial notes kept in file.
- typecheck, unit 46/46, build, e2e 24/24: pass. R1–R34: all pass.

## Iteration 14: 2026-11-30 (bug 32: sticky back, deck name overlap)
- Back scrolled away on Starter Decks / deck detail. New sticky `BackBar`. Add button overlapped long deck names at 320 px + 130% text; row now wraps.
- R35 + e2e + `overlaps()` helper. typecheck, unit 46/46, build, e2e 25/25: pass. Manual 375 + 320 px at 130%: back pinned, no overlap.
- R1–R35: all pass.

## Iteration 15: 2026-11-30 (flashcards in daily workout; owner request after challenge)
- Challenged: no early reviews when nothing due. Owner chose: pick-a-deck step for users with no deck; flashcards on top of games.
- R36: scheduler count = games only; 'decks' appended last when due > 0 or no deck. No deck: workout step lists 33 starter decks (one tap), learns 1 batch (5); "Not Today" = rounds 0, not counted. Decks + nothing due: skipped.
- Today label "N games + flashcards · about M min" (+3 min); moved to own line (it squeezed "/ 1000"). Settings note added.
- R1, R17 updated (4 results, 6/3 chips). Unit +1, e2e R36 (+ overflow/targets at 320 on pick screen).
- typecheck, unit 47/47, build, e2e 26/26: pass. R1–R36: all pass.

## Iteration 16: iOS Home Screen bottom gap (R37)
- Owner screenshot: Home Screen app, tab bar ~62pt above screen bottom (= status bar height). Layout viewport shorter than screen; fixed bottom:0 floats.
- Sim taps dead, could not add to Home Screen in sim. Fix from screenshot evidence.
- Fix: `src/lib/viewport.ts` measures screen minus layout height (iOS standalone only, capped 120px) into `--vp-gap`; nav + sheet overlay use `.bottom-vp`.
- verify: typecheck ok, Vitest 52/52, build ok, Playwright 28/28 (new R37 x2: faked standalone 812 vs 874, normal tab).
- Open: manual check on real iPhone Home Screen after deploy.

## Iteration 17: gap over-corrected (R37)
- Owner screenshot after iter 16: tab bar cut off at bottom. documentElement.clientHeight ≠ where fixed bottom:0 lands on iOS (gap read ~117 vs real ~62).
- Fix: measure with hidden fixed bottom:0 probe; re-measure at 300ms, 1s, pageshow, visibilitychange.
- verify: typecheck ok, Vitest 52/52, build ok, Playwright 28/28.
- Open: real-iPhone check. Lift Log uses plain bottom:0 with same meta tags; cause of the difference unknown.

## Iteration 18: Lift Log viewport approach (R37)
- Probe fix failed on real iPhone (same problem). Dropped JS gap hack (viewport.ts removed).
- Copied Lift Log: body min-height calc(100lvh + 1px) so every screen scrolls (short page = iOS resizes viewport); nav plain bottom:0; --edge 20px top clearance in standalone (+ ios-standalone class); BackBar uses --edge.
- verify: typecheck ok, Vitest 47/47, build ok, Playwright 27/27 (R37 rewritten: scrollHeight > inner on 3 tabs, nav bottom = 812).
- Open: real-iPhone check.

## Iteration 19: status bar cover (R37)
- Owner: bottom fixed; top content shows cut off + blurred behind status bar when scrolled.
- Fix: fixed solid strip (height env(safe-area-inset-top), bg-bg, z-40) like Lift Log's sticky bg header. Sheets (z-50) stay above.
- verify: typecheck ok, Vitest 47/47, build ok, Playwright 27/27.
- Open: real-iPhone check of top edge.

## Iteration 20: version label (R38)
- Owner: same problem after iter 19; can't tell which build the phone runs.
- Vite define __BUILD__ = commit count (no date; CI fetch-depth 0); shown at bottom of Settings (testid build-label).
- verify: typecheck ok, Vitest 47/47, build ok, Playwright 28/28 (R38 new).

## Iteration 21: sticky title bars (R39)
- Owner: top still cuts over; wants headings as a bar at top like Lift Log, content scrolls between bar and tab bar.
- Found: main had `pt-4 safe-top`; utility pt-4 beat safe-top, so content began 16px from top, under the status bar.
- Fix: ScreenHeader (sticky, solid bg, border, padding = safe area + edge) on Today/Games/Decks/Progress/Settings; BackBar same clearance, no negative margin; main has no top padding.
- verify: typecheck ok, Vitest 47/47, build ok, Playwright 29/29 (R39 new). Browser pane 390x700: Settings scrolled, bar stays, content under it.
- Open: real-iPhone check.

## Iteration 22: greeting closer to Today title
- Owner: greeting closer to "Today". Greeting line-height none, -2px margin. Cosmetic, no R change.
- verify: typecheck ok, Vitest 47/47, build ok, Playwright 29/29. Browser pane 390px: checked.
