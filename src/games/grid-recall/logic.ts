import { rng, sample } from '../../engine/util'

export const MAX_LEVEL = 11

export function gridConfig(level: number) {
  // Every level adds one tile, so each level up is really harder.
  const count = 2 + level
  const size = count <= 4 ? 3 : count <= 7 ? 4 : count <= 10 ? 5 : 6
  return { count, size, showMs: 900 + count * 180 }
}

export function makeTargets(size: number, count: number, seed = Math.random() * 1e9): number[] {
  const cells = Array.from({ length: size * size }, (_, i) => i)
  return sample(cells, count, rng(seed)).sort((a, b) => a - b)
}

/** Clean round: every target tapped and no wrong taps. */
export function judge(targets: number[], tapped: number[]): { clean: boolean; hits: number; wrong: number } {
  const t = new Set(targets)
  const hits = tapped.filter((c) => t.has(c)).length
  const wrong = tapped.filter((c) => !t.has(c)).length
  return { clean: wrong === 0 && hits === targets.length, hits, wrong }
}
