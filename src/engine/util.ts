export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

/** Small seeded PRNG (mulberry32) so games can be reproducible in tests. */
export function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function sample<T>(arr: T[], n: number, rand: () => number = Math.random): T[] {
  return shuffle(arr, rand).slice(0, n)
}

/**
 * Multiplier for game timers. Always 1 for real users; automated tests set
 * window.__memorizeTimeScale (e.g. 0.1) before the app loads to run faster.
 */
export function timeScale(): number {
  const v = (globalThis as { __memorizeTimeScale?: number }).__memorizeTimeScale
  return typeof v === 'number' && v > 0 && v <= 1 ? v : 1
}
