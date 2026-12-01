# Beta Improvements: Waiting for Owner Approval

These suggestions came from the beta test (4 AI tester personas plus 20 scripted personas). **None of them is built.** Each one is a yes/no for the owner. Bugs from the same beta are not listed here: they are recorded and fixed in `beta/bugs.md`.

Testers:
- **A:** Pat, 58, a first-time user who is not technical.
- **B:** Jordan, a student who uses flashcards heavily.
- **C:** Sam, a competitive gamer.
- **D:** Riley, who has low vision and uses the keyboard and a screen reader.

## Difficulty and scoring

1. **Faster climbing at low levels.** Today a perfect play moves a game up at most 1–2 levels, so reaching the top of Number Span takes about 10 perfect plays and N-Back about 11 (around 30 minutes). Proposal: below level 5, move up after 1 clean round instead of 2. *(C)*
2. **Pair Flip: tighten the miss limit.** A player with perfect memory averages 0.57 misses per pair, and in 20,000 simulated rounds never failed the current limit of 1 miss per pair. Proposal: lower the limit to 0.75 misses per pair, and add more card symbols (there are only 12). *(C)*
3. **Name Tag: allow 1 mistake per clean round, and shorten study time at higher levels.** Today a clean round needs every answer right (up to 11 of 11). Study time is 3.5 s per person, which is 28 s with 8 people. *(C)*
4. **Name Tag: more distinct faces.** Add more hair styles, face shapes and features. Tester C saw two people with similar light skin and no hair that looked almost the same, and two people who both had white beards. *(C, A)*
5. **Memory Score weighting.** Level makes up 75% of the score, so accuracy barely shows: one perfect level-1 play scored 344. The overall score also averages only the areas you have trained, so a single strong area makes it look high. Proposal: change the weighting to 60% level and 40% accuracy, and count areas you have never trained as 0 after the first week. *(C)*
6. **[Built 2026-11-30, owner request]** **Explain Memory Score.** Show "out of 1000" with a one-line explanation on Today and on the workout summary. *(A)*
7. **N-Back pacing.** Level 1 (2.5 s per tile) is slow, and 3 blocks take about 2.5 minutes, the longest game by far. Proposal: start at 2.1 s per tile, use 2 blocks for beginners, and go straight into the block with one Start button. *(A, C)*
8. **Number Span intro.** Show the "type them backward" step only once you are near level 11; at level 1 it is irrelevant and worrying. *(A)*
9. **Name Tag variety.** Name Tag showed up in three workouts in a row, because it is the only game in its area. Proposal: add a second Names & Faces game, or let workouts skip an area every other day. *(A)*

## Flashcards

10. **Show the next interval on the rating buttons** (for example "Good · 1 day", "Easy · 4 days"). Today you cannot tell how Hard, Good and Easy differ. *(B)*
11. **Friendly due dates** in the card list: "tomorrow" or "in 3 days" instead of "Next 2026-11-30". *(B)*
12. **Faster card entry.** After Save + Next, put focus back on the Front field and show a short "Added" message. Add a bulk paste option, with one "front – back" pair per line. *(B)*
13. **Deck review ending.** When a review is started from Decks, end on a simple "Review done" screen, not the workout summary with Memory Score. Explain what "Accuracy" means there. *(B)*
14. **Undo the last rating** during a review. *(B)*

## Clarity and accessibility

15. **More readable tip text.** Use larger, higher-contrast text for the tips and small labels. *(A)*
16. **Label the Brain Map and streak.** Brain Map footers should say "Last trained: Today" instead of just "Today", and the streak badge should read "1-day streak". Tester A also expected Brain Map tiles to be tappable; proposal: open that area's games when tapped. *(A)*
17. **Result screen.** Add a line on what the level means and a short note of encouragement; there is a lot of empty space today. *(A)*
18. **"More time" or untimed mode** for timed games (number display, grid display, Name Tag study), as a setting. This matters for low-vision users. *(D)*
19. **Shorter tab label at small widths**, for example "Stats" instead of "Progress", so labels do not touch at 320 px with large text. *(D)*
