import { useState } from 'react'
import { Sheet } from '../ui/ui'
import { IconInfo } from '../ui/icons'

/** Explains what the Memory Score is. Kept in one place so Today, the summary and About say the same thing. */
export function ScoreExplainer() {
  return (
    <div className="space-y-3 font-semibold text-dim leading-relaxed" data-testid="score-help">
      <p><span className="text-ink font-extrabold">Out of 1000.</span> Your Memory Score is the average of your area scores: Working Memory, Spatial, Names &amp; Faces and Real-Life Facts. Only areas you have trained count.</p>
      <p><span className="text-ink font-extrabold">How a game scores.</span> Each play earns up to 1000 points. Three quarters comes from the level you reach and one quarter from how many answers you got right. A flashcard review scores mostly on how many cards you remembered, plus a little for how many you reviewed.</p>
      <p><span className="text-ink font-extrabold">Why it moves slowly.</span> Each new result moves the area score part of the way toward it, so one bad day does not erase your progress, and steady practice pushes it up.</p>
      <p><span className="text-ink font-extrabold">Rough guide.</span> New players usually start around 200 to 350. Above 800 means you are near the top levels of the games.</p>
      <p>The score shows how well you play these games. It is not a measure of intelligence.</p>
    </div>
  )
}

/** "/ 1000" plus an info button that opens the explanation. */
export function ScoreOutOf() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <span className="text-base font-extrabold text-dim whitespace-nowrap">/ 1000</span>
      <button type="button" className="press w-11 h-11 shrink-0 -my-2 grid place-items-center rounded-full text-dim"
        aria-label="What is the Memory Score?" onClick={() => setOpen(true)} data-testid="score-info">
        <IconInfo size={20} />
      </button>
      <Sheet open={open} title="Memory Score" onClose={() => setOpen(false)}>
        <ScoreExplainer />
      </Sheet>
    </>
  )
}
