import { needsStudy, type Card } from '../../engine/srs'
import { shuffle } from '../../engine/util'

/** New ready-made cards are learned in small batches: study all of them, then quiz all of them. */
export const NEW_BATCH = 5
export interface Step { id: string; mode: 'study' | 'quiz' }

/**
 * Builds the review plan. Cards that are already learned (or written by the user) are quizzed as usual.
 * Ready-made cards never seen before go in batches of NEW_BATCH: each card is first shown with its answer,
 * then, after the rest of the batch, quizzed from the front only (study, then retrieve; the other cards are the gap).
 */
export function planSteps(cards: Card[]): Step[] {
  const fresh = cards.filter(needsStudy)
  const steps: Step[] = cards.filter((c) => !needsStudy(c)).map((c) => ({ id: c.id, mode: 'quiz' }))
  for (let i = 0; i < fresh.length; i += NEW_BATCH) {
    const batch = fresh.slice(i, i + NEW_BATCH)
    steps.push(...batch.map((c) => ({ id: c.id, mode: 'study' as const })), ...batch.map((c) => ({ id: c.id, mode: 'quiz' as const })))
  }
  return steps
}

/** Number of answer choices on a quiz card. */
export const CHOICES = 4

/**
 * Answer choices for a card: its own answer plus CHOICES - 1 wrong answers from other cards in the same deck.
 * Wrong answers close in length to the right one are preferred, so the right answer does not stand out by size.
 * Returns null when the deck has too few distinct answers; the card then uses Show Answer instead.
 */
export function choicesFor(card: Card, pool: Card[], rand: () => number = Math.random): string[] | null {
  const norm = (t: string) => t.trim().toLowerCase()
  const seen = new Set([norm(card.back)])
  const others: string[] = []
  for (const c of pool) {
    if (c.deckId !== card.deckId || c.id === card.id || seen.has(norm(c.back))) continue
    seen.add(norm(c.back))
    others.push(c.back)
  }
  if (others.length < CHOICES - 1) return null
  // Wrong answers should look like the right one: same kind (with or without numbers, same unit) and similar length,
  // so the right answer cannot be found by elimination alone.
  const hasDigit = (t: string) => /\d/.test(t)
  const unit = (t: string) => (t.match(/°F|%|\$|mph|miles|feet|inches|years?|grams?|cups?|days?|hours?/i)?.[0] ?? '').toLowerCase()
  const shape = (t: string) => (hasDigit(t) !== hasDigit(card.back) ? 60 : 0) + (unit(t) !== unit(card.back) ? 20 : 0)
  const near = others
    .map((t) => ({ t, d: shape(t) + Math.abs(t.length - card.back.length) + rand() * 8 }))
    .sort((a, b) => a.d - b.d)
  // Pick at random among the closest matches only: the best few plus any almost as close (up to 8).
  const cutoff = near[CHOICES - 2].d + 12
  const closest = near.filter((x, i) => i < CHOICES - 1 || (i < 8 && x.d <= cutoff))
  const wrong = shuffle(closest.map((x) => x.t), rand).slice(0, CHOICES - 1)
  return shuffle([card.back, ...wrong], rand)
}

/** Lowercase, strip accents and punctuation, collapse spaces, drop a leading "the". */
export function normalizeAnswer(t: string): string {
  return t
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^the /, '')
}

/**
 * Short answers are typed from memory instead of picked from choices: real recall that cannot be guessed.
 * Only answers with one clear spelling qualify: a plain number ("206", "1-800-222-1222"), a single word ("Paris"),
 * or a short name in Title Case ("Kuala Lumpur"). Phrases, ranges and approximate amounts ("About 62 mph") use choices,
 * because there are too many fair ways to type them.
 */
export function isTypeable(back: string): boolean {
  const t = back.trim().replace(/\.$/, '')
  if (t.length === 0 || t.length > 24 || /[,()/?¿!;:]/.test(t)) return false
  if (/^\d[\d\s.-]*$/.test(t)) return true
  if (/\d/.test(t)) return false
  const words = t.split(/\s+/)
  if (words.length === 1) return true
  return words.length <= 3 && words.every((w) => /^\p{Lu}/u.test(w))
}

function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
  }
  return d[a.length][b.length]
}

/**
 * Checks a typed answer. Accents, case and punctuation never matter. Small typos are forgiven
 * (1 letter for answers of 5+ letters, 2 for 10+), but numbers must match exactly.
 */
export function checkTyped(input: string, back: string): 'exact' | 'close' | 'wrong' {
  const a = normalizeAnswer(input)
  const b = normalizeAnswer(back)
  if (!a) return 'wrong'
  if (a === b || a.replace(/ /g, '') === b.replace(/ /g, '')) return 'exact'
  if (/\d/.test(b)) return 'wrong'
  const near = (x: string, y: string) => {
    const allowed = y.length >= 10 ? 2 : y.length >= 5 ? 1 : 0
    return x === y || (allowed > 0 && editDistance(x, y) <= allowed)
  }
  if (near(a, b)) return 'close'
  // Also accept the distinctive part of a name: "Mississippi" for "The Mississippi River", "Lincoln" for "Abraham Lincoln".
  const words = b.split(' ')
  const core = words.filter((w) => !GENERIC_WORDS.has(w)).join(' ')
  const last = words.filter((w) => !GENERIC_WORDS.has(w)).at(-1) ?? ''
  if (core && core !== b && near(a, core)) return 'close'
  if (words.length >= 2 && last.length >= 4 && near(a, last)) return 'close'
  return 'wrong'
}

/** Words that do not identify an answer on their own. */
const GENERIC_WORDS = new Set(['river', 'lake', 'lakes', 'mountains', 'mount', 'city', 'canyon', 'ocean', 'sea', 'island', 'islands'])
