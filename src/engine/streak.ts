import { daysBetween } from './dates'

export interface Streak {
  count: number
  /** Last day trained, YYYY-MM-DD, or null. */
  last: string | null
  best: number
}

/** Streak after training on "day". */
export function trainStreak(s: Streak, day: string): Streak {
  if (s.last === day) return s
  const gap = s.last ? daysBetween(s.last, day) : Infinity
  const count = gap === 1 ? s.count + 1 : 1
  return { count, last: day, best: Math.max(s.best, count) }
}

/** Streak shown on "day": 0 once a full day was missed. */
export function currentStreak(s: Streak, day: string): number {
  if (!s.last) return 0
  const gap = daysBetween(s.last, day)
  return gap <= 1 ? s.count : 0
}
