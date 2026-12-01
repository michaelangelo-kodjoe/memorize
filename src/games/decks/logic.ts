import { needsStudy, type Card } from '../../engine/srs'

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
