import { rng } from '../../engine/util'

export const MAX_LEVEL = 12
const SPEEDS = [2500, 2100, 1700]

export function nbackConfig(level: number) {
  const n = 1 + Math.floor((level - 1) / 3)
  const intervalMs = SPEEDS[(level - 1) % 3]
  return { n, intervalMs, trials: 18 + n, flashMs: 600 }
}

/** Positions 0..8 on a 3x3 grid, with ~30% of eligible trials being matches. */
export function makeSequence(n: number, trials: number, seed = Math.random() * 1e9): number[] {
  const r = rng(seed)
  const seq: number[] = []
  for (let i = 0; i < trials; i++) {
    if (i >= n && r() < 0.3) {
      seq.push(seq[i - n])
    } else {
      let p = Math.floor(r() * 9)
      // Avoid accidental matches so the match rate stays near the target.
      if (i >= n && p === seq[i - n]) p = (p + 1 + Math.floor(r() * 8)) % 9
      seq.push(p)
    }
  }
  return seq
}

export function isMatch(seq: number[], i: number, n: number): boolean {
  return i >= n && seq[i] === seq[i - n]
}

/**
 * Score one block. "pressed" holds the trial indexes where Match was pressed.
 * Accuracy = correct decisions / eligible trials (hits + correct rejections).
 */
export function scoreBlock(seq: number[], n: number, pressed: Set<number>) {
  let hits = 0, misses = 0, falseAlarms = 0, correctRejections = 0
  for (let i = n; i < seq.length; i++) {
    const m = isMatch(seq, i, n)
    const p = pressed.has(i)
    if (m && p) hits++
    else if (m && !p) misses++
    else if (!m && p) falseAlarms++
    else correctRejections++
  }
  // Balanced accuracy: hit rate and correct-rejection rate count equally, so never pressing scores 50%.
  const matches = hits + misses
  const nonMatches = falseAlarms + correctRejections
  const hitRate = matches > 0 ? hits / matches : 1
  const crRate = nonMatches > 0 ? correctRejections / nonMatches : 1
  const accuracy = (hitRate + crRate) / 2
  // Clean: catch at least 60% of matches with at most 2 false taps.
  const clean = hitRate >= 0.6 && falseAlarms <= 2
  return { hits, misses, falseAlarms, correctRejections, accuracy, clean }
}
