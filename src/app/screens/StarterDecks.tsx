import { useEffect, useRef, useState } from 'react'
import { STARTER_NEW_PER_DAY, useStore } from '../../store/store'
import type { StarterDeck, Topic } from '../../games/decks/starter'
import { BackBar, Button, Card, SectionLabel } from '../../ui/ui'
import { IconCheck, IconPlus } from '../../ui/icons'

type Content = { STARTER_DECKS: StarterDeck[]; TOPICS: { id: Topic; name: string }[] }

/** Library of ready-made decks. The card content is a separate chunk, fetched only when this screen opens. */
export function StarterDecks({ onBack, onOpenDeck }: { onBack: () => void; onOpenDeck: (id: string) => void }) {
  const [content, setContent] = useState<Content | null>(null)
  const [failed, setFailed] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const decks = useStore((s) => s.decks)
  const addStarterDeck = useStore((s) => s.addStarterDeck)
  const h1Ref = useRef<HTMLHeadingElement>(null)

  useEffect(() => { h1Ref.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => {
    let live = true
    import('../../games/decks/starter').then((m) => { if (live) setContent(m) }).catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [])

  return (
    <div data-testid="screen-starter">
      <BackBar label="Decks" onBack={onBack} testId="starter-back" />
      <h1 ref={h1Ref} tabIndex={-1} className="font-display text-3xl font-bold outline-none">Starter Decks</h1>
      <p className="text-dim font-bold mt-1">
        Ready-made cards on things worth knowing. Add a deck and its cards join your reviews, {STARTER_NEW_PER_DAY} new cards a day.
        You can edit or delete any card afterwards.
      </p>

      {failed && <Card className="mt-5"><p className="font-bold text-bad">Could not load the starter decks. Check your connection and try again.</p></Card>}
      {!content && !failed && <p className="mt-5 text-dim font-bold" role="status">Loading…</p>}

      {content && content.TOPICS.map((t) => (
        <section key={t.id}>
          <SectionLabel>{t.name}</SectionLabel>
          <div className="space-y-3">
            {content.STARTER_DECKS.filter((d) => d.topic === t.id).map((d) => {
              const added = decks.find((x) => x.starter === d.id)
              const open = preview === d.id
              return (
                <Card key={d.id} data-testid="starter-deck">
                  {/* Wraps: with long names or large text, the Add button drops below the name instead of covering it. */}
                  <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                    <div className="min-w-[9rem] flex-1 break-words">
                      <div className="font-display text-lg font-semibold" data-testid="starter-name">{d.name}</div>
                      <div className="text-sm text-dim font-bold">{d.cards.length} cards</div>
                    </div>
                    {added ? (
                      <Button variant="secondary" className="shrink-0 flex items-center gap-1.5" onClick={() => onOpenDeck(added.id)} data-testid="starter-open">
                        <IconCheck size={18} /> Added
                      </Button>
                    ) : (
                      <Button className="shrink-0 flex items-center gap-1.5" onClick={() => addStarterDeck(d)} data-testid="starter-add" aria-label={`Add ${d.name}`}>
                        <IconPlus size={18} /> Add
                      </Button>
                    )}
                  </div>
                  <p className="text-sm text-dim font-semibold mt-2">{d.blurb}</p>
                  <button className="press min-h-11 mt-1 text-sm font-extrabold text-facts" aria-expanded={open}
                    onClick={() => setPreview(open ? null : d.id)} data-testid="starter-preview">
                    {open ? 'Hide Example Questions' : 'See Example Questions'}
                  </button>
                  {open && (
                    <ul className="space-y-2">
                      {/* Questions only: showing answers here would spoil the cards before the user studies them. */}
                      {d.cards.slice(0, 3).map(([f], i) => (
                        <li key={i} className="rounded-xl bg-black/25 p-3 font-extrabold" data-testid="starter-example">{f}</li>
                      ))}
                    </ul>
                  )}
                </Card>
              )
            })}
          </div>
        </section>
      ))}

      {content && (
        <p className="text-sm text-dim font-semibold mt-6">
          These cards are general information for learning. They are not medical, financial or professional advice, and they do not replace a first-aid course.
        </p>
      )}
    </div>
  )
}
