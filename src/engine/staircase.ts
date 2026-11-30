/**
 * Adaptive difficulty: 2 clean rounds in a row move up one level,
 * any missed round moves down one level. Level stays within 1..max.
 */
export interface Stair {
  level: number
  streak: number
  peak: number
}

export function startStair(level: number, max: number): Stair {
  const l = clampLevel(level, max)
  return { level: l, streak: 0, peak: l }
}

export function stepStair(s: Stair, clean: boolean, max: number): Stair {
  if (!clean) {
    return { level: clampLevel(s.level - 1, max), streak: 0, peak: s.peak }
  }
  const streak = s.streak + 1
  if (streak >= 2) {
    const level = clampLevel(s.level + 1, max)
    return { level, streak: 0, peak: Math.max(s.peak, level) }
  }
  return { ...s, streak }
}

export function clampLevel(level: number, max: number): number {
  if (!Number.isFinite(level)) return 1
  return Math.min(max, Math.max(1, Math.round(level)))
}
