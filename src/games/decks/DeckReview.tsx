import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../ui/ui'
import { dueCards, useStore } from '../../store/store'
import { isLearning, type Rating } from '../../engine/srs'
import { planSteps, type Step } from './logic'
import type { GameProps } from '../common'

const MAX_PER_SESSION = 20
/** A learning card the user missed comes back after this many other steps, not straight away. */
const RELEARN_GAP = 3
const RATINGS: { r: Rating; label: string; cls: string }[] = [
  { r: 'again', label: 'Again', cls: '!bg-bad text-on-accent' },
  { r: 'hard', label: 'Hard', cls: '' },
  { r: 'good', label: 'Good', cls: '!bg-good text-on-accent' },
  { r: 'easy', label: 'Easy', cls: '!bg-facts text-on-accent' },
]
const CREDIT: Record<Rating, number> = { again: 0, hard: 0.5, good: 1, easy: 1 }

/**
 * Review due flashcards. Missed cards come back later in this review.
 * onDone gets accuracy (share remembered on the first quiz of each card) and meta.reviewed.
 */
export function DeckReview({ onDone, deckId }: GameProps & { deckId?: string }) {
  const cards = useStore((s) => s.cards)
  const decks = useStore((s) => s.decks)
  const rateCard = useStore((s) => s.rateCard)
  const markStudied = useStore((s) => s.markStudied)
  const initial = useMemo(
    () => planSteps(dueCards(cards).filter((c) => !deckId || c.deckId === deckId).slice(0, MAX_PER_SESSION)),
    // Plan is fixed when the review starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const [queue, setQueue] = useState<Step[]>(initial)
  const cardCount = useMemo(() => new Set(initial.map((x) => x.id)).size, [initial])
  // Reviews are capped at 20 cards per session; tell the user how many wait for the next one.
  const [capped] = useState(() => Math.max(0, dueCards(cards).filter((c) => !deckId || c.deckId === deckId).length - cardCount))
  const [showBack, setShowBack] = useState(false)
  const firstLook = useRef(new Map<string, number>())
  const done = useRef(false)

  const finish = () => {
    if (done.current) return
    done.current = true
    const scores = [...firstLook.current.values()]
    const accuracy = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0
    onDone({ finalLevel: 1, peakLevel: 1, accuracy, rounds: scores.length, meta: { reviewed: scores.length } })
  }

  const step = queue[0]
  const card = step && cards.find((c) => c.id === step.id)
  // A card deleted mid-review (or an empty queue) ends the review.
  useEffect(() => { if (initial.length > 0 && !card) finish() })
  if (initial.length === 0) {
    return (
      <div className="text-center py-8" data-testid="game-decks">
        <p className="font-display text-xl font-semibold mb-2">No cards due</p>
        <p className="text-dim font-bold mb-5">Add cards in the Decks tab. Due cards show up here.</p>
        <Button onClick={finish}>Continue</Button>
      </div>
    )
  }
  if (!card) return null

  const advance = (nextQ: Step[]) => {
    setShowBack(false)
    if (nextQ.length === 0) { setQueue([]); finish() } else setQueue(nextQ)
  }

  const gotIt = () => {
    markStudied(card.id)
    advance(queue.slice(1))
  }

  const rate = (r: Rating) => {
    if (!firstLook.current.has(card.id)) firstLook.current.set(card.id, CREDIT[r])
    const rest = queue.slice(1)
    if (r === 'again' && isLearning(card)) {
      // Not learned yet: no penalty to its schedule, just try again a few cards later until recalled once.
      const at = Math.min(RELEARN_GAP, rest.length)
      advance([...rest.slice(0, at), { id: card.id, mode: 'quiz' }, ...rest.slice(at)])
      return
    }
    rateCard(card.id, r)
    advance(r === 'again' ? [...rest, { id: card.id, mode: 'quiz' }] : rest)
  }

  const deckName = decks.find((d) => d.id === card.deckId)?.name
  const remaining = new Set(queue.map((x) => x.id)).size
  const study = step.mode === 'study'
  return (
    <div data-testid="game-decks">
      <div className="flex justify-between text-sm text-dim font-bold mb-4">
        <span>{remaining} left{capped > 0 ? ` · ${capped} more due later` : ''}</span>
        <span>{deckName}</span>
      </div>
      {study && (
        <p className="text-sm font-extrabold text-facts mb-2" data-testid="study-label">
          New card: read it and remember the answer. You will be asked in a moment.
        </p>
      )}
      <div className="clay min-h-56 p-5 flex flex-col items-center justify-center text-center mb-4">
        <div className="font-display text-xl font-semibold break-words max-w-full" data-testid="card-front">{card.front}</div>
        {(showBack || study) && (
          <>
            <div className="w-16 h-px bg-line my-4" />
            <div className="text-lg font-bold text-facts break-words max-w-full whitespace-pre-wrap" data-testid="card-back">{card.back}</div>
          </>
        )}
      </div>
      {study ? (
        <Button className="w-full h-14" onClick={gotIt} data-testid="got-it">Got It</Button>
      ) : !showBack ? (
        <Button className="w-full h-14" onClick={() => setShowBack(true)} data-testid="show-answer">Show Answer</Button>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {RATINGS.map(({ r, label, cls }) => (
            <Button key={r} variant="secondary" className={`px-1 h-14 ${cls}`} onClick={() => rate(r)} data-testid={`rate-${r}`}>{label}</Button>
          ))}
        </div>
      )}
    </div>
  )
}
