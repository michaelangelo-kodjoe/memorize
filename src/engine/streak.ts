import { addDays, daysBetween } from './dates'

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

export interface CalendarDay {
  day: string
  trained: boolean
  future: boolean
  isToday: boolean
}

/**
 * The last `weeks` calendar weeks, Sunday to Saturday (US), ending with the week that contains `today`.
 * Days after today are marked future.
 */
export function streakCalendar(trainedDays: ReadonlySet<string>, today: string, weeks = 4): CalendarDay[] {
  const [y, m, d] = today.split('-').map(Number)
  const weekday = new Date(y, m - 1, d).getDay() // 0 = Sunday
  const start = addDays(today, -weekday - 7 * (weeks - 1))
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const day = addDays(start, i)
    return { day, trained: trainedDays.has(day), future: day > today, isToday: day === today }
  })
}
