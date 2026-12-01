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
  const near = others
    .map((t) => ({ t, d: Math.abs(t.length - card.back.length) + rand() * 8 }))
    .sort((a, b) => a.d - b.d)
    .slice(0, Math.max(CHOICES - 1, 8))
  const wrong = shuffle(near.map((x) => x.t), rand).slice(0, CHOICES - 1)
  return shuffle([card.back, ...wrong], rand)
}
