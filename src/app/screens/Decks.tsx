import { useEffect, useRef, useState } from 'react'
import { useStore, dueCards } from '../../store/store'
import { today } from '../../engine/dates'
import { needsStudy, type Card as CardT } from '../../engine/srs'
import { Button, Card, SectionLabel, Sheet } from '../../ui/ui'
import { IconBack, IconCards, IconEdit, IconInfo, IconPlus, IconTrash } from '../../ui/icons'
import { StarterDecks } from './StarterDecks'

function plural(n: number, one: string, many = one + 's') { return `${n} ${n === 1 ? one : many}` }

export function Decks({ onReview, resetKey }: { onReview: () => void; resetKey?: number }) {
  const decks = useStore((s) => s.decks)
  const cards = useStore((s) => s.cards)
  const addDeck = useStore((s) => s.addDeck)
  const [openDeck, setOpenDeck] = useState<string | null>(null)
  // Tapping the Decks tab again returns to the deck list.
  const [library, setLibrary] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  useEffect(() => { setOpenDeck(null); setLibrary(false) }, [resetKey])
  const [newOpen, setNewOpen] = useState(false)
  const [name, setName] = useState('')
  const day = today()
  const due = dueCards(cards, day).length

  if (openDeck && decks.some((d) => d.id === openDeck)) {
    return <DeckDetail id={openDeck} onBack={() => setOpenDeck(null)} />
  }
  if (library) {
    return <StarterDecks onBack={() => setLibrary(false)} onOpenDeck={(id) => { setLibrary(false); setOpenDeck(id) }} />
  }

  return (
    <div data-testid="screen-decks">
      <h1 className="font-display text-3xl font-bold">Decks</h1>
      <p className="text-dim font-bold mt-1">Flashcards for real-life facts, spaced out so you review just before you forget.</p>
      {decks.length > 0 && (
        <button className="press min-h-11 -mb-2 flex items-center gap-1.5 text-sm font-extrabold text-facts" onClick={() => setHelpOpen(true)} data-testid="decks-help">
          <IconInfo size={18} /> How Decks Work
        </button>
      )}

      <Card className="mt-5 flex items-center justify-between gap-3">
        <div>
          <div className="font-display text-xl font-semibold" data-testid="decks-due">{due} due</div>
          <div className="text-sm text-dim font-bold">{plural(cards.length, 'card')} in {decks.length} {decks.length === 1 ? 'deck' : 'decks'}</div>
        </div>
        <Button disabled={due === 0} onClick={onReview} data-testid="review-due">Review</Button>
      </Card>

      <SectionLabel>Your Decks</SectionLabel>
      {decks.length === 0 && (
        <Card data-testid="decks-empty">
          <p className="font-display text-lg font-semibold mb-2">How Decks Work</p>
          <HowDecksWork />
          <Button className="w-full mt-4 flex items-center justify-center gap-2" onClick={() => setLibrary(true)} data-testid="browse-starter">
            <IconCards size={20} /> Browse Starter Decks
          </Button>
        </Card>
      )}
      <div className="space-y-3">
        {decks.map((d) => {
          const dc = cards.filter((c) => c.deckId === d.id)
          const dd = dueCards(dc, day).length
          return (
            <Card key={d.id} className="!p-0">
              <button className="press w-full text-left p-4 min-h-11 flex justify-between items-center gap-3"
                onClick={() => setOpenDeck(d.id)} data-testid="deck-row">
                <span className="min-w-0">
                  <span className="block font-display text-lg font-semibold truncate">{d.name}</span>
                  <span className="block text-sm text-dim font-bold">{plural(dc.length, 'card')}</span>
                </span>
                {dd > 0 && <span className="text-sm font-extrabold text-facts shrink-0">{dd} due</span>}
              </button>
            </Card>
          )
        })}
      </div>
      <Button variant="secondary" className="w-full mt-3 flex items-center justify-center gap-2" onClick={() => { setName(''); setNewOpen(true) }} data-testid="new-deck">
        <IconPlus size={20} /> New Deck
      </Button>
      {decks.length > 0 && (
        <Button variant="secondary" className="w-full mt-3 flex items-center justify-center gap-2" onClick={() => setLibrary(true)} data-testid="browse-starter">
          <IconCards size={20} /> Starter Decks
        </Button>
      )}

      <Sheet open={helpOpen} title="How Decks Work" onClose={() => setHelpOpen(false)}>
        <HowDecksWork />
      </Sheet>

      <Sheet open={newOpen} title="New Deck" onClose={() => setNewOpen(false)}>
        <form onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          const id = addDeck(name)
          setNewOpen(false)
          setOpenDeck(id)
        }}>
          <Field label="Deck name" value={name} onChange={setName} placeholder="e.g. People at work" testId="deck-name" />
          <Button type="submit" className="w-full mt-4" disabled={!name.trim()} data-testid="deck-create">Create Deck</Button>
        </form>
      </Sheet>
    </div>
  )
}

/** First-time guide to flashcards and spaced repetition. */
function HowDecksWork() {
  return (
    <ol className="list-decimal pl-5 space-y-2 text-sm text-dim font-semibold leading-relaxed" data-testid="decks-guide">
      <li><span className="text-ink font-extrabold">Pick a deck.</span> Add a ready-made starter deck (first aid, money, civics, tech safety, home and car, world facts, health and more), or make your own for anything you want to remember: names, a language, a speech.</li>
      <li><span className="text-ink font-extrabold">Learn new cards first.</span> A new card from a starter deck is shown with its answer. Read it, tap Got It, and a few cards later you are asked to recall it.</li>
      <li><span className="text-ink font-extrabold">Answer from memory.</span> Short answers, like a capital or a number, you type. For longer answers, think of the answer first, tap I Have an Answer in Mind, then pick it from 4 choices.</li>
      <li><span className="text-ink font-extrabold">Be honest about guesses.</span> After a right pick, say whether you knew it or guessed. A guess, a wrong answer or I Don't Know brings the card back sooner and counts as a miss in your score.</li>
      <li><span className="text-ink font-extrabold">The app plans your reviews.</span> Cards you know come back after longer and longer gaps. Cards you forget come back soon. This is spaced repetition, one of the best-studied ways to remember for the long term.</li>
      <li><span className="text-ink font-extrabold">A few minutes a day.</span> Cards that are due join your daily workout automatically, so you never need to plan what to study.</li>
    </ol>
  )
}

function DeckDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const deck = useStore((s) => s.decks.find((d) => d.id === id))
  // Select the stable array, then filter; a filtering selector would return a new array every render.
  const allCards = useStore((s) => s.cards)
  const cards = allCards.filter((c) => c.deckId === id)
  const { addCard, editCard, deleteCard, renameDeck, deleteDeck } = useStore.getState()
  const [editing, setEditing] = useState<CardT | 'new' | null>(null)
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')
  const [renameOpen, setRenameOpen] = useState(false)
  const [deckName, setDeckName] = useState(deck?.name ?? '')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmCard, setConfirmCard] = useState<CardT | null>(null)
  const day = today()
  // Focus the deck title once when the deck opens, so keyboard users land here.
  const h1Ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => { h1Ref.current?.focus({ preventScroll: true }) }, [])
  if (!deck) return null

  const openEditor = (c: CardT | 'new') => {
    setEditing(c)
    setFront(c === 'new' ? '' : c.front)
    setBack(c === 'new' ? '' : c.back)
  }
  const save = (another: boolean) => {
    if (!front.trim() || !back.trim()) return
    if (editing === 'new') addCard(id, front, back)
    else if (editing) editCard(editing.id, front, back)
    if (another && editing === 'new') { setFront(''); setBack('') } else setEditing(null)
  }

  return (
    <div data-testid="deck-detail">
      <button className="press min-h-11 -ml-2 pr-3 flex items-center gap-1 text-dim font-bold" onClick={onBack}>
        <IconBack /> Decks
      </button>
      <div className="flex items-center justify-between gap-2">
        <h1 tabIndex={-1} ref={h1Ref} className="font-display text-3xl font-bold truncate outline-none">{deck.name}</h1>
        <button className="press min-h-11 min-w-11 grid place-items-center text-dim" aria-label="Rename deck" onClick={() => { setDeckName(deck.name); setRenameOpen(true) }}>
          <IconEdit />
        </button>
      </div>
      <p className="text-dim font-bold">{plural(cards.length, 'card')} · {dueCards(cards, day).length} due</p>

      <Button className="w-full mt-4 flex items-center justify-center gap-2" onClick={() => openEditor('new')} data-testid="add-card">
        <IconPlus size={20} /> Add Card
      </Button>

      <SectionLabel>Cards</SectionLabel>
      {cards.length === 0 && <p className="text-dim font-semibold">No cards yet. Put a question or cue on the front and the answer on the back.</p>}
      <div className="space-y-2">
        {cards.map((c) => (
          <Card key={c.id} className="!p-0 flex items-stretch" data-testid="card-row">
            <button className="press flex-1 min-w-0 text-left p-3 min-h-11" onClick={() => openEditor(c)}>
              <span className="block font-extrabold truncate">{c.front}</span>
              {/* Ready-made cards keep their answer hidden until the user studies them in a review. */}
              {needsStudy(c)
                ? <span className="block text-sm text-dim font-semibold italic" data-testid="card-back-hidden">Answer shown when you study it</span>
                : <span className="block text-sm text-dim font-semibold truncate">{c.back}</span>}
              <span className="block text-xs text-dim font-bold mt-0.5">{c.due <= day ? 'Due now' : `Next ${c.due}`}</span>
            </button>
            <button className="press min-w-11 px-3 grid place-items-center text-bad" aria-label={`Delete card ${c.front}`} onClick={() => setConfirmCard(c)} data-testid="card-delete">
              <IconTrash size={20} />
            </button>
          </Card>
        ))}
      </div>

      <Button variant="danger" className="w-full mt-6" onClick={() => setConfirmDelete(true)}>Delete Deck</Button>

      <Sheet open={editing !== null} title={editing === 'new' ? 'Add Card' : 'Edit Card'} onClose={() => setEditing(null)}>
        <form onSubmit={(e) => { e.preventDefault(); save(false) }}>
          <Field label="Front (cue)" value={front} onChange={setFront} placeholder="Question, word or cue" testId="card-front-input" multiline />
          <div className="h-3" />
          <Field label="Back (answer)" value={back} onChange={setBack} placeholder="Answer" testId="card-back-input" multiline />
          <div className="flex gap-2 mt-4">
            {editing === 'new' && (
              <Button type="button" variant="secondary" className="flex-1" disabled={!front.trim() || !back.trim()} onClick={() => save(true)} data-testid="card-save-another">
                Save + Next
              </Button>
            )}
            <Button type="submit" className="flex-1" disabled={!front.trim() || !back.trim()} data-testid="card-save">Save</Button>
          </div>
        </form>
      </Sheet>

      <Sheet open={confirmCard !== null} title="Delete Card?" onClose={() => setConfirmCard(null)}>
        <p className="text-dim font-semibold mb-5 break-words">“{confirmCard?.front}” will be deleted. This cannot be undone.</p>
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => setConfirmCard(null)}>Cancel</Button>
          <Button className="flex-1 !bg-bad" onClick={() => { if (confirmCard) deleteCard(confirmCard.id); setConfirmCard(null) }} data-testid="card-delete-confirm">Delete</Button>
        </div>
      </Sheet>

      <Sheet open={renameOpen} title="Rename Deck" onClose={() => setRenameOpen(false)}>
        <form onSubmit={(e) => { e.preventDefault(); renameDeck(id, deckName); setRenameOpen(false) }}>
          <Field label="Deck name" value={deckName} onChange={setDeckName} />
          <Button type="submit" className="w-full mt-4" disabled={!deckName.trim()}>Save</Button>
        </form>
      </Sheet>

      <Sheet open={confirmDelete} title="Delete Deck?" onClose={() => setConfirmDelete(false)}>
        <p className="text-dim font-semibold mb-5">This deletes “{deck.name}” and its {cards.length} cards. This cannot be undone.</p>
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => setConfirmDelete(false)}>Cancel</Button>
          <Button className="flex-1 !bg-bad" onClick={() => { onBack(); deleteDeck(id) }} data-testid="deck-delete-confirm">Delete</Button>
        </div>
      </Sheet>
    </div>
  )
}

export function Field({ label, value, onChange, placeholder, testId, multiline }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; testId?: string; multiline?: boolean
}) {
  const cls = 'w-full mt-1 rounded-xl bg-black/30 border border-edge px-3 py-2.5 text-base font-semibold min-h-11 placeholder:text-dim/85'
  return (
    <label className="block">
      <span className="text-sm font-extrabold text-dim">{label}</span>
      {multiline
        ? <textarea className={`${cls} resize-none`} rows={2} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} data-testid={testId} maxLength={300} />
        : <input className={cls} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} data-testid={testId} maxLength={60} />}
    </label>
  )
}
