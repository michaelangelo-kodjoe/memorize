import { rng } from '../../engine/util'

export const MAX_LEVEL = 20

/** Levels 1-10: forward, 3..12 digits. Levels 11-20: backward, 3..12 digits. */
export function spanConfig(level: number) {
  const backward = level > 10
  const length = 3 + ((level - 1) % 10)
  return { length, backward, showMs: Math.max(550, 900 - length * 20), gapMs: 250 }
}

export function makeDigits(length: number, seed = Math.random() * 1e9): number[] {
  const r = rng(seed)
  const out: number[] = []
  while (out.length < length) {
    const d = Math.floor(r() * 10)
    // Avoid the same digit twice in a row; it is hard to see on screen.
    if (out[out.length - 1] !== d) out.push(d)
  }
  return out
}

export function expectedAnswer(digits: number[], backward: boolean): string {
  return (backward ? [...digits].reverse() : digits).join('')
}

export function isCorrect(digits: number[], backward: boolean, answer: string): boolean {
  return answer.replace(/\D/g, '') === expectedAnswer(digits, backward)
}
