import { AREAS, type Area } from './types'

/** Performance points for one play, 0..1000. Mostly level, partly accuracy. */
export function perfFromPlay(finalLevel: number, maxLevel: number, accuracy: number): number {
  const lf = maxLevel <= 1 ? 1 : (finalLevel - 1) / (maxLevel - 1)
  return clampScore(1000 * (0.75 * clamp01(lf) + 0.25 * clamp01(accuracy)))
}

/** Deck review points: accuracy plus a little credit for volume. */
export function perfFromReview(accuracy: number, reviewed: number): number {
  return clampScore(800 * clamp01(accuracy) + 200 * clamp01(reviewed / 20))
}

/** Area score moves 40% of the way toward the latest play. First play sets it. */
export function nextAreaScore(prev: number | undefined, perf: number): number {
  if (prev === undefined || !Number.isFinite(prev)) return clampScore(perf)
  return clampScore(0.6 * prev + 0.4 * perf)
}

/** Overall = average of areas trained at least once; 0 when none. */
export function overallScore(scores: Partial<Record<Area, number>>): number {
  const vals = AREAS.map((a) => scores[a]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
  if (vals.length === 0) return 0
  return clampScore(vals.reduce((s, v) => s + v, 0) / vals.length)
}

export function clampScore(v: number): number {
  if (!Number.isFinite(v)) return 0
  return Math.round(Math.min(1000, Math.max(0, v)))
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0
  return Math.min(1, Math.max(0, v))
}
