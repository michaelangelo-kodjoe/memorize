import { addDays } from './dates'

export type Rating = 'again' | 'hard' | 'good' | 'easy'

export interface Card {
  id: string
  deckId: string
  front: string
  back: string
  /** SM-2 ease factor, min 1.3. */
  ease: number
  /** Current interval in days. */
  interval: number
  /** Successful reviews in a row. */
  reps: number
  lapses: number
  /** Day the card is next due, YYYY-MM-DD. */
  due: string
  created: number
  /**
   * Added after v1. false = a ready-made card the user has not seen yet: it is shown with its answer
   * (study step) before it is ever quizzed. Missing (older data, cards the user wrote) counts as studied,
   * because writing a card is already the study step.
   */
  studied?: boolean
}

/** A card still in its first learning pass: never recalled correctly and never forgotten. */
export function isLearning(card: Card): boolean {
  return card.reps === 0 && card.lapses === 0 && card.interval === 0
}

/** A ready-made card that must be studied (shown with its answer) before it is quizzed. */
export function needsStudy(card: Card): boolean {
  return card.studied === false && isLearning(card)
}

export function newCard(id: string, deckId: string, front: string, back: string, day: string): Card {
  return { id, deckId, front, back, ease: 2.5, interval: 0, reps: 0, lapses: 0, due: day, created: Date.now() }
}

/** SM-2 style scheduling. "day" is the review day. */
export function review(card: Card, rating: Rating, day: string): Card {
  let { ease, interval, reps, lapses } = card
  switch (rating) {
    case 'again':
      reps = 0
      lapses += 1
      interval = 0
      ease = Math.max(1.3, ease - 0.2)
      break
    case 'hard':
      interval = Math.max(1, Math.round(interval * 1.2))
      ease = Math.max(1.3, ease - 0.15)
      reps += 1
      break
    case 'good':
      interval = reps === 0 ? 1 : reps === 1 ? 3 : Math.max(interval + 1, Math.round(interval * ease))
      reps += 1
      break
    case 'easy':
      interval = reps === 0 ? 4 : Math.max(interval + 1, Math.round(interval * ease * 1.3))
      ease = ease + 0.15
      reps += 1
      break
  }
  return { ...card, ease: Math.round(ease * 100) / 100, interval, reps, lapses, due: addDays(day, interval) }
}

export function isDue(card: Card, day: string): boolean {
  return card.due <= day
}
