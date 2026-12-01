# Beta Bugs

Source: 4 AI testers (A Pat, first-timer; B Jordan, flashcards; C Sam, gamer; D Riley, a11y) + 20 scripted personas (`beta/personas.json`, run 1 on build 2529fbc). All fixed in d20a873 unless marked open. Regression tests in `e2e/app.spec.ts` / unit tests where noted.

## High
| # | Bug | Found | Fix | Test |
|---|---|---|---|---|
| 1 | Sheet inputs lose focus after 1 char (Add Card, New Deck, Rename); Enter then closes sheet, edit lost | B, D | `Sheet` open effect depended on inline `onClose`; now ref | e2e "typing key by key" |
| 2 | Number Span: Enter on focused key submits (empty answer → wrong) | D | key handlers skip focused buttons / open dialog | e2e "Enter on a focused number key" |
| 3 | N-Back block "clean" with zero taps (correct rejections ≥80%) | C, A | balanced accuracy; clean = ≥60% hits, ≤2 false taps | unit |
| 4 | Pair Flip crescent symbol blank (zero-area path) | A, C | two circles | manual |
| 5 | Feedback never announced to screen readers; N-Back unplayable without sight | D | persistent live region, per-tile announcements | manual |
| 6 | Malformed backup (null session) accepted → app crash on Progress, blank page | sim p06 | validate every entry; error boundary with Save Backup / Reload | unit |

## Medium
| # | Bug | Found | Fix |
|---|---|---|---|
| 7 | Focus drops to body on every stage change | D | focus h1/first control per stage |
| 8 | Grid/Name Tag/Pair state shown by colour only | D, A | ✓/✗ icons, dashed missed tiles, state in labels |
| 9 | N-Back Space blocked on dialog buttons; game kept running behind Quit sheet | D | key guard; Quit sheet pauses (timed rounds restart) |
| 10 | px font sizes ignore browser text size | D | rem scale |
| 11 | Quit review says "nothing saved" but ratings kept | B | message fixed |
| 12 | Import replaces all data with no confirm | B | confirm sheet with counts |
| 13 | Card delete instant, no confirm | B | confirm sheet |
| 14 | Number Span 12 fwd (L10) → 3 bwd (L11): harder level easier game | C | backward 5..12, max 18 |
| 15 | Name Tag L6-8 identical | C | max 6 |
| 16 | Grid Recall duplicate levels (1=2, 4=5, …) | C | +1 tile per level, max 11 |
| 17 | Decks tab inside a deck does not return to list | B, sim p05 | tab tap resets |

## Low
| # | Bug | Found | Fix |
|---|---|---|---|
| 18 | Negative round accuracy ("-20%") | B, C | clamp 0..1 |
| 19 | Pair Flip ignores taps 750 ms after miss | C | tap flips pair back, continues |
| 20 | Name Tag sum: no feedback, next sum from wrong answer | C, A | feedback, count from right answer |
| 21 | Single free play titled "Workout Complete" | C | "Nice Work" |
| 22 | Plurals ("1 cards", "1 plays", "1 days") | A, B | fixed |
| 23 | Review header "1/1"; 20-card cap unexplained | B | counter hidden for 1 game; "N more due later" |
| 24 | Progress bar empty during game 1 | A | counts finished game |
| 25 | Time stated 3 ways (9 / 10 min) | A | 5 / 10 / 15 everywhere |
| 26 | aria-label on plain divs dropped | D | role img/group |
| 27 | Placeholder 3.6:1, input border 1.4:1 | D | brighter |
| 28 | Radio groups no arrow keys | D | roving tabindex | 
| 29 | "0 learned" tile overflow at 320 + zoom | D | min-w-0, break-words |
| 30 | Placeholder "Tall guy from accounting" in every deck | B | generic |

| 31 | Double tap: 2nd tap hits next screen's button in same spot (skips summary; Done then starts a game or switches tab) | sim p08 | runner buttons, game list, Start Workout, tabs ignore click detail ≥ 2 | e2e "double tap on Finish" |

## Not app bugs (harness)
- p15 5-game workout: test loop cap 12 too low → 30.
- p08 hang = app bug 31 plus a wait with no timeout in the harness; both fixed.

## Beta rerun (fixed build)
- 19/20 personas: 0 issues (34 min, 6 workers). p08 failed on bug 31 → fixed → p08 rerun: 0 issues.

## Open
- Progress "peak" vs current level confusion (A): wording changed to "Now Lv X · peak Lv Y"; deeper fix in improvements.

## Bug 32 (owner, live site): Starter Decks back unreachable; long names under Add
- Repro: Decks > Browse Starter Decks > scroll down. Back scrolled off top (1,484 px up). Deck detail same. At 320 px + Largest text, "Emergency Preparedness" ran under Add.
- Fix: sticky `BackBar` (ui.tsx) on Starter Decks + deck detail; header row wraps so Add drops below long names.
- Guard: R35 e2e (scroll to bottom, back top < 60 px and clickable; no overflow; name/Add no overlap at 130%).
