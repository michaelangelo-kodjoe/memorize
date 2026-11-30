import { rng, shuffle } from '../../engine/util'

export const MAX_LEVEL = 9

export function pairConfig(level: number) {
  const pairs = 2 + level
  const cols = pairs <= 4 ? 3 : 4
  return { pairs, cols, allowedMisses: pairs }
}

/** Card faces are symbol indexes; each appears twice. */
export function makeDeck(pairs: number, seed = Math.random() * 1e9): number[] {
  const r = rng(seed)
  const symbols = shuffle(Array.from({ length: 12 }, (_, i) => i), r).slice(0, pairs)
  return shuffle([...symbols, ...symbols], r)
}

export function isClean(misses: number, pairs: number): boolean {
  return misses <= pairs
}

/** Accuracy: perfect play is 1; each miss beyond zero lowers it. */
export function pairAccuracy(misses: number, pairs: number): number {
  return pairs / (pairs + misses)
}
