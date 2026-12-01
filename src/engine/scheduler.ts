import { daysBetween } from './dates'
import type { Area, GameId } from './types'

export interface ScheduleInput {
  day: string
  count: number
  /** Games available per area (decks only listed when cards are due). */
  gamesByArea: Partial<Record<Area, GameId[]>>
  lastTrained: Partial<Record<Area, string>>
  areaScores: Partial<Record<Area, number>>
  lastPlayed: Partial<Record<GameId, number>>
  dueCards: number
  /**
   * Whether the user has any flashcard deck. With none, flashcards still join the workout,
   * where the user picks a starter deck. Missing counts as true (older callers).
   */
  hasDecks?: boolean
}

/**
 * Pick games for today's workout:
 * - one game per area first, stalest areas (then weakest) first;
 * - the configured count is games only; flashcards come on top, last, when cards are due
 *   or when the user has no deck yet (the review then asks them to pick a starter deck).
 *   With decks but nothing due, flashcards are skipped: reviewing early wastes time.
 * - inside an area, the game played least recently (rotation);
 * - if more slots than areas, fill with other games from the stalest areas.
 */
export function pickWorkout(inp: ScheduleInput): GameId[] {
  const count = Math.max(1, inp.count)
  const playable = (Object.keys(inp.gamesByArea) as Area[]).filter((a) => {
    const g = inp.gamesByArea[a]
    if (!g || g.length === 0) return false
    if (a === 'facts') return inp.dueCards > 0 || inp.hasDecks === false
    return true
  })
  const stale = (a: Area) => {
    const last = inp.lastTrained[a]
    return last ? daysBetween(last, inp.day) : 999
  }
  const order = [...playable].sort(
    (a, b) => stale(b) - stale(a) || (inp.areaScores[a] ?? 0) - (inp.areaScores[b] ?? 0) || a.localeCompare(b),
  )
  const byRecency = (ids: GameId[]) =>
    [...ids].sort((x, y) => (inp.lastPlayed[x] ?? 0) - (inp.lastPlayed[y] ?? 0) || x.localeCompare(y))

  const picks: GameId[] = []
  const hasFacts = order.includes('facts')
  const nonFacts = order.filter((a) => a !== 'facts')
  const slotsForGames = count

  for (const a of nonFacts) {
    if (picks.length >= slotsForGames) break
    picks.push(byRecency(inp.gamesByArea[a]!)[0])
  }
  // Fill leftover slots with second games, stalest areas first.
  let round = 1
  while (picks.length < slotsForGames) {
    let added = false
    for (const a of nonFacts) {
      if (picks.length >= slotsForGames) break
      const g = byRecency(inp.gamesByArea[a]!)[round]
      if (g && !picks.includes(g)) {
        picks.push(g)
        added = true
      }
    }
    if (!added) break
    round += 1
  }
  const games = picks.slice(0, count)
  return hasFacts ? [...games, 'decks'] : games
}
