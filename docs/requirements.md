# Memorize v1 — Requirements Checklist

Each requirement has a pass condition and a check method. The verify loop (see `docs/verify-log.md`) runs until every item passes. Check methods: **unit** (Vitest, `src/**/*.test.ts`), **e2e** (Playwright, `e2e/*.spec.ts`), **manual** (driven in the browser pane and recorded in the verify log).

## Core loop

| ID | Requirement | Pass condition | Check |
|---|---|---|---|
| R1 | Daily workout | Starting a workout from Today runs exactly the configured number of games (default 3), plus flashcards on top as R36 describes, each from a different skill area when possible, and finishing saves exactly one session record with one result per game. | unit (scheduler) + e2e |
| R2 | Adaptive difficulty | A game's level goes up by 1 after 2 consecutive clean rounds and down by 1 after a missed round. Level never drops below 1 or rises above the game's maximum. The next play of that game starts at the saved level. | unit |
| R3 | Spaced repetition | Rating a card Again makes it due again the same day; Good on a new card makes it due in 1 day, then 3+ days, growing by the ease factor. Due cards appear in the Decks review and in the workout on the day they are due (tested with a faked date), and not before. | unit + e2e |
| R4 | Brain Map | Today shows all 4 skill areas (Working Memory, Spatial, Names & Faces, Real-Life Facts), each with a level and days since last trained. After a workout, the trained areas show "Today". | e2e |
| R5 | Scheduler favours stale areas | Given one area untrained for 7 days and others trained today, that area is in the next workout. | unit |
| R6 | Memory Score | Each finished game updates that area's score, and the overall score is the average across areas. Scores are always finite numbers from 0 to 1000 (never NaN, negative or above 1000). | unit |

## Games

| ID | Requirement | Pass condition | Check |
|---|---|---|---|
| R7 | Number Span | Digits are shown one at a time. The player types them back (forward, and backward at higher levels). A correct answer is a clean round. The sequence length grows with level. | unit (logic) + e2e |
| R8 | Grid Recall | Cells light up together and then hide. The player taps cells. Tapping all target cells with no wrong taps is a clean round. The grid size and cell count grow with level. | unit + e2e |
| R9 | N-Back Tiles | A tile lights up on a 3×3 grid at a steady pace. Pressing Match is correct when the position equals the one N steps back. Accuracy counts both hits and false alarms. N and speed grow with level. | unit |
| R10 | Pair Flip | The player flips two cards at a time; a pair stays face up. The round ends when all pairs are found. Fewer misses gives a higher score. The pair count grows with level. | unit + e2e |
| R11 | Name Tag | The player studies face–name–detail pairs and is then quizzed (choose the name for a face). Faces are generated SVG avatars that are stable per person. The number of people grows with level. | unit + e2e |
| R12 | My Decks | The user can create a deck, add, edit and delete cards, and review due cards with Again / Hard / Good / Easy. | e2e |

## App

| ID | Requirement | Pass condition | Check |
|---|---|---|---|
| R13 | Onboarding | A first-time user sees onboarding (name, goals, short baseline). After finishing or skipping it they land on Today, and onboarding does not show again. | e2e |
| R14 | Persistence | All data (profile, settings, levels, sessions, decks, cards) survives a page reload. | e2e |
| R15 | Backup and restore | Export produces a JSON file. Clearing all data and importing that file restores identical data. An invalid file shows an error and changes nothing. | unit + e2e |
| R16 | Progress | Progress shows the overall score trend, a per-area breakdown and personal bests. With no sessions it shows an empty state, not an error. | e2e |
| R17 | Settings | The session length (2 / 3 / 5 games) changes the number of games in the next workout. The reset option asks for confirmation before it deletes data. | e2e |
| R18 | Streak | Training on consecutive days increases the streak. Missing a full day resets it to 0 on the next visit. | unit |

## Quality

| ID | Requirement | Pass condition | Check |
|---|---|---|---|
| R19 | Small screens | No horizontal overflow on any screen at 320 px and 375 px wide. | e2e |
| R20 | Touch targets | Every button and tappable control is at least 44 × 44 px. | e2e |
| R21 | Offline / PWA | The production build has a web manifest and a service worker that precaches every file the app needs, including the starter deck content, the Progress charts and the fonts (bundled with the app, not loaded from a font service). After the first load the whole app works offline, including screens never opened online, and it makes no network requests outside its own site. The same holds when the app is served from a GitHub Pages sub-path such as /Memorize/. The app asks the browser to keep its storage persistent. | e2e (preview build) |
| R22 | No errors | No console errors or uncaught exceptions during a full workout, a deck review, or a visit to every tab. | e2e |
| R23 | Reduced motion | With `prefers-reduced-motion: reduce`, decorative animations are off. Game timing still works. | manual |
| R24 | Build health | `npm run typecheck`, `npm test` and `npm run build` all pass with no errors. | script |
| R25 | Honest framing | An About section explains in plain words that games mainly train the games, and that spaced repetition and techniques help real-life memory. | manual |
| R26 | Text size | Settings has a Text Size slider with four stops, smallest first: Small (90%), Default (100%), Large (115%), Largest (130%). A short line marks each size on the track, centred under the thumb at that stop. Moving it scales all app text at once, the choice survives a reload, saved data without the setting reads as Default, and no screen overflows horizontally at 320 px on Largest. | unit + e2e |
| R27 | Memory Score explained | Wherever the Memory Score is shown large (Today and the workout summary) it reads "/ 1000" and has an info button. The button opens a sheet that explains what the score averages, how a play earns points (level and accuracy), why it moves slowly, and a rough guide to values. About shows the same explanation. | e2e |
| R28 | Starter decks | Decks offers a Starter Decks library with ready-made decks (33 decks, 978 cards) in eight topics: First Aid & Safety, Money Basics, Life Admin & Rights, Digital Safety & Tech, Home, Car & Kitchen, US Civics & Government, World Knowledge, Everyday Science & Health. Content is written for US users. Each deck shows its card count, a short description and three example questions (questions only, never the answers). Adding one copies it into the user's decks once (the button then reads Added), and its cards become due 10 per day starting today. The 10-a-day limit is shared by all starter decks, so adding several decks still gives at most 10 new starter cards on any day. The library content loads only when the library is opened. Health and money content carries a note that it is general information, not professional advice. | unit + e2e |
| R29 | Decks guide | A first-time user on an empty Decks screen sees a step-by-step explanation of how flashcards and spaced repetition work and a button to browse starter decks. Once decks exist, the same guide opens from a How Decks Work link. | e2e |
| R30 | Streak details | The streak badge on Today is a button. It opens a sheet with the current streak, the best streak, a one-line status (trained today, train today to keep it, or train today to start a new one), a calendar of the last 4 weeks (Sunday to Saturday, US) with trained days marked by color and a check, and a short explanation of how streaks work. | unit + e2e |
| R31 | Study before quiz | A ready-made card the user has never seen is first shown with its answer and a Got It button (study step), and its answer stays hidden in the deck's card list until then. New cards are learned in batches of 5: all 5 are studied, then all 5 are quizzed front-only. A learning card the user misses comes back about 3 cards later in the same review, without a lapse or ease penalty, until it is recalled once; then it follows the normal spaced schedule. Cards the user wrote, and cards already learned, are quizzed directly. | unit + e2e |
| R32 | Answer choices | A quiz card shows 4 answer choices: its own answer and 3 different wrong answers from other cards in the same deck, in random order. Tapping one shows right or wrong (by color, an icon and text, and announced to screen readers), always reveals the right answer, and a Next button moves on. A right pick counts as Good. A wrong pick counts as a miss: the card comes back later in the same review and the miss lowers that review's accuracy, which feeds the Memory Score. Decks with fewer than 4 distinct answers use Show Answer and self-rating instead. | unit + e2e |
| R33 | Recall, not guessing | Quiz cards push real recall. Short answers with one clear spelling (a plain number, a single word, or a short Title Case name) are typed from memory: case, accents and punctuation do not matter, small typos are forgiven (not in numbers), and the distinctive part of a name is accepted ("Lincoln" for "Abraham Lincoln"); "I Don't Know" counts as a miss. Other cards show the question alone with "I Have an Answer in Mind" before the 4 choices appear. A right pick then asks "I Knew It" or "I Guessed"; a guess counts as a miss (the card returns and accuracy drops). Every miss reveals the right answer. | unit + e2e |
| R34 | Every card has a source | Every starter card has a reputable source recorded in `docs/card-sources.json` (deck, question, source URL, and a note where the source supports only part of the answer). A unit test fails if any starter card has no recorded source. Cards for which no source could be found are removed and listed in `docs/removed-cards.md`. | unit |
| R35 | Back always reachable | On screens with a back button that can scroll (Starter Decks, a deck's card list), the back button stays fixed at the top while the page scrolls, stays tappable, and the page has no horizontal overflow at 320 px. On Starter Decks, deck names never run under the Add button, even at the largest text size. | e2e |
| R36 | Flashcards in the daily workout | The workout runs the configured number of games (2, 3 or 5) and then flashcards on top, last, on days with cards to learn or review. A user with no deck still gets the flashcard step: it asks them to pick a starter deck with one tap, then teaches one batch of 5 new cards; "Not Today" ends the step without counting it. With decks but nothing due, the step is left out (no early reviews). Today shows "N games + flashcards" with the time. | unit + e2e |
| R37 | Fits the screen as a Home Screen app | Every screen is at least as tall as the large viewport plus 1 px, so even a short screen can scroll and iOS never resizes the page under the tab bar. The tab bar is pinned with plain `bottom: 0`. Opened from the Home Screen, top content clears the blurred strip under the status bar by 20 px. A solid strip the height of the status bar covers the top edge, so scrolled content never shows cut off behind the clock. Same approach as Lift Log. | e2e + manual on a real iPhone |
| R38 | Version label | The bottom of Settings shows "Version" and a number (the commit count, higher with every change), so a screenshot shows which build a phone is running. No date. | e2e |
| R39 | Title bar stays on top | Today, Games, Decks, Progress and Settings each have a title bar at the top of the screen that stays there while the content scrolls underneath, as in Lift Log. The bar has a solid background and clears the status bar, so scrolled content never shows behind the clock. The back bar on deck screens does the same. | e2e |
