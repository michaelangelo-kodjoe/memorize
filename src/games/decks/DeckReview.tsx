import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../ui/ui'
import { IconCheck, IconClose } from '../../ui/icons'
import { dueCards, useStore } from '../../store/store'
import { isLearning, type Rating } from '../../engine/srs'
import { NEW_BATCH, checkTyped, choicesFor, isTypeable, planSteps, type Step } from './logic'
import { announce } from '../common'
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
export function DeckReview(props: GameProps & { deckId?: string }) {
  const hasDecks = useStore((s) => s.decks.length > 0)
  // A user with no deck picks a starter deck first; that first review then covers one batch of new cards.
  const [picked, setPicked] = useState(false)
  if (!hasDecks && !picked && !props.deckId) {
    return <PickStarterDeck onPicked={() => setPicked(true)} onSkip={() => props.onDone({ finalLevel: 1, peakLevel: 1, accuracy: 0, rounds: 0, meta: { reviewed: 0 } })} />
  }
  return <Review {...props} limit={picked ? NEW_BATCH : MAX_PER_SESSION} />
}

/** One-tap choice of a starter deck, shown in the workout to a user who has no flashcards yet. */
function PickStarterDeck({ onPicked, onSkip }: { onPicked: () => void; onSkip: () => void }) {
  const addStarterDeck = useStore((s) => s.addStarterDeck)
  const [content, setContent] = useState<typeof import('./starter') | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    import('./starter').then((m) => { if (live) setContent(m) }).catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [])
  return (
    <div data-testid="game-decks" data-step="pick-deck">
      <h2 className="font-display text-2xl font-bold">Pick a Flashcard Deck</h2>
      <p className="text-dim font-bold mt-1 mb-4">
        Flashcards are part of your daily workout. Choose a topic to start with; you will learn {NEW_BATCH} cards today. You can add more decks any time in the Decks tab.
      </p>
      {failed && <p className="font-bold text-bad mb-4">Could not load the decks. Check your connection and try again.</p>}
      {!content && !failed && <p className="text-dim font-bold" role="status">Loading…</p>}
      {content && content.TOPICS.map((t) => (
        <section key={t.id} className="mb-4">
          <h3 className="text-xs font-extrabold tracking-[0.12em] uppercase text-dim mb-2">{t.name}</h3>
          <div className="grid gap-2">
            {content.STARTER_DECKS.filter((d) => d.topic === t.id).map((d) => (
              <Button key={d.id} variant="secondary" className="w-full min-h-14 h-auto py-3 px-4 text-left justify-start whitespace-normal flex items-center gap-2"
                onClick={() => { addStarterDeck(d); onPicked() }} data-testid="pick-deck">
                <span className="flex-1 font-extrabold">{d.name}</span>
                <span className="text-sm text-dim font-bold shrink-0">{d.cards.length} cards</span>
              </Button>
            ))}
          </div>
        </section>
      ))}
      <Button variant="secondary" className="w-full h-14 mt-2" onClick={onSkip} data-testid="pick-deck-skip">Not Today</Button>
    </div>
  )
}

function Review({ onDone, deckId, limit }: GameProps & { deckId?: string; limit: number }) {
  const cards = useStore((s) => s.cards)
  const decks = useStore((s) => s.decks)
  const rateCard = useStore((s) => s.rateCard)
  const markStudied = useStore((s) => s.markStudied)
  const initial = useMemo(
    () => planSteps(dueCards(cards).filter((c) => !deckId || c.deckId === deckId).slice(0, limit)),
    // Plan is fixed when the review starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const [queue, setQueue] = useState<Step[]>(initial)
  const cardCount = useMemo(() => new Set(initial.map((x) => x.id)).size, [initial])
  // Reviews are capped at 20 cards per session; tell the user how many wait for the next one.
  const [capped] = useState(() => Math.max(0, dueCards(cards).filter((c) => !deckId || c.deckId === deckId).length - cardCount))
  const [showBack, setShowBack] = useState(false)
  // Multiple choice: the answer the user tapped on this step, and a counter so choices reshuffle each step.
  const [picked, setPicked] = useState<string | null>(null)
  // Think first: choices stay hidden until the user says they have an answer in mind.
  const [thought, setThought] = useState(false)
  // Typed recall: what the user typed and how it was judged (null until checked).
  const [typed, setTyped] = useState('')
  const [typedResult, setTypedResult] = useState<'exact' | 'close' | 'wrong' | null>(null)
  const [turn, setTurn] = useState(0)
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
  const choices = useMemo(
    () => (card && step.mode === 'quiz' && !isTypeable(card.back) ? choicesFor(card, cards) : null),
    // New choices for each step only, not when a rating updates the store.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [turn, card?.id, step?.mode],
  )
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
    setPicked(null)
    setThought(false)
    setTyped('')
    setTypedResult(null)
    setTurn((t) => t + 1)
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

  const pick = (choice: string) => {
    if (picked !== null) return
    setPicked(choice)
    announce(choice === card.back ? 'Correct. Did you know it, or guess?' : `Not quite. The answer is ${card.back}`)
  }
  // Right and sure = Good. Wrong, or right but guessed, = a miss: the card comes back later and lowers accuracy.
  const confidence = (sure: boolean) => rate(sure ? 'good' : 'again')

  const check = (giveUp = false) => {
    if (typedResult !== null) return
    const r = giveUp ? 'wrong' : checkTyped(typed, card.back)
    setTypedResult(r)
    announce(r === 'wrong' ? `Not quite. The answer is ${card.back}` : 'Correct.')
  }

  const deckName = decks.find((d) => d.id === card.deckId)?.name
  const remaining = new Set(queue.map((x) => x.id)).size
  const study = step.mode === 'study'
  const kind: 'typed' | 'choice' | 'self' = study ? 'self' : isTypeable(card.back) ? 'typed' : choices ? 'choice' : 'self'
  const revealBack = study || showBack || (kind === 'typed' && typedResult !== null)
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
      <div className={`clay ${kind === 'choice' && thought ? 'min-h-36' : 'min-h-56'} p-5 flex flex-col items-center justify-center text-center mb-4`}>
        <div className="font-display text-xl font-semibold break-words max-w-full" data-testid="card-front">{card.front}</div>
        {revealBack && (
          <>
            <div className="w-16 h-px bg-line my-4" />
            <div className="text-lg font-bold text-facts break-words max-w-full whitespace-pre-wrap" data-testid="card-back">{card.back}</div>
          </>
        )}
      </div>
      {study ? (
        <Button className="w-full h-14" onClick={gotIt} data-testid="got-it">Got It</Button>
      ) : kind === 'typed' ? (
        <form onSubmit={(e) => { e.preventDefault(); check() }} data-testid="typed-form" data-answer={card.back}>
          <label htmlFor="typed-answer" className="block text-sm font-extrabold text-dim mb-1">Type the answer from memory</label>
          <input id="typed-answer" value={typed} onChange={(e) => setTyped(e.target.value)} readOnly={typedResult !== null}
            autoFocus autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="done"
            className={`w-full min-h-14 rounded-2xl bg-black/30 border-2 px-4 text-lg font-bold outline-none ${
              typedResult === null ? 'border-line focus:border-accent' : typedResult === 'wrong' ? 'border-bad' : 'border-good'}`}
            data-testid="answer-input" />
          {typedResult === null ? (
            <div className="grid grid-cols-2 gap-2 mt-3">
              <Button type="button" variant="secondary" className="h-14" onClick={() => check(true)} data-testid="answer-unknown">I Don't Know</Button>
              <Button type="submit" className="h-14" disabled={!typed.trim()} data-testid="answer-check">Check</Button>
            </div>
          ) : (
            <>
              <p className={`mt-3 font-extrabold ${typedResult === 'wrong' ? 'text-bad' : 'text-good'}`} data-testid="quiz-feedback">
                {typedResult === 'exact' ? 'Correct!' : typedResult === 'close' ? 'Correct! Check the spelling above.' : 'Not quite. The answer is shown above. This card will come back later.'}
              </p>
              <Button type="button" className="w-full h-14 mt-3" onClick={() => rate(typedResult === 'wrong' ? 'again' : 'good')} data-testid="quiz-next">Next</Button>
            </>
          )}
        </form>
      ) : kind === 'choice' && choices ? (
        !thought ? (
          <div>
            <p className="text-sm font-bold text-dim mb-3" data-testid="think-hint">Think of the answer first. Then pick it from the choices.</p>
            <Button className="w-full h-14" onClick={() => setThought(true)} data-testid="think-first">I Have an Answer in Mind</Button>
          </div>
        ) : (
          <div>
            <div className="grid gap-2" role="group" aria-label="Choose the answer">
              {choices.map((ch) => {
                const right = ch === card.back
                const state = picked === null ? '' : right ? '!bg-good text-on-accent' : ch === picked ? '!bg-bad text-on-accent' : 'opacity-60'
                return (
                  <Button key={ch} variant="secondary" className={`w-full min-h-14 h-auto py-3 px-4 text-left justify-start whitespace-normal break-words flex items-center gap-2 ${state}`}
                    onClick={() => pick(ch)} aria-disabled={picked !== null} data-testid="choice" data-correct={right}>
                    <span className="flex-1">{ch}</span>
                    {picked !== null && right && <IconCheck size={20} aria-label="Correct answer" />}
                    {picked !== null && !right && ch === picked && <IconClose size={20} aria-label="Your answer" />}
                  </Button>
                )
              })}
            </div>
            {picked !== null && (picked === card.back ? (
              <>
                <p className="mt-3 font-extrabold text-good" data-testid="quiz-feedback">Correct! Did you know it, or guess?</p>
                <p className="text-sm text-dim font-semibold">Be honest: a guess brings the card back sooner so you really learn it.</p>
                <div className="grid grid-cols-2 gap-2 mt-3">
                  <Button variant="secondary" className="h-14" onClick={() => confidence(false)} data-testid="confidence-guess">I Guessed</Button>
                  <Button className="h-14" onClick={() => confidence(true)} data-testid="confidence-sure">I Knew It</Button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-3 font-extrabold text-bad" data-testid="quiz-feedback">Not quite. This card will come back later.</p>
                <Button className="w-full h-14 mt-3" onClick={() => rate('again')} data-testid="quiz-next">Next</Button>
              </>
            ))}
          </div>
        )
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
