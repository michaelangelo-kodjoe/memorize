import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { useStore } from '../store/store'
import { AREAS, AREA_INFO, type Area, type GameId } from '../engine/types'
import { Button, Card } from '../ui/ui'
import { IconBrain, IconCheck } from '../ui/icons'
import { Field } from './screens/Decks'

const GOAL_TEXT: Record<Area, string> = {
  wm: 'Hold numbers, directions and plans in your head',
  spatial: 'Remember where things are and what you saw',
  faces: 'Remember names after meeting people',
  facts: 'Learn facts, words and numbers that matter to you',
}

const BASELINE: GameId[] = ['number-span', 'grid-recall', 'name-tag']

export function Onboarding({ onBaseline }: { onBaseline: (plan: GameId[]) => void }) {
  const { setProfile } = useStore.getState()
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [goals, setGoals] = useState<Area[]>([...AREAS])

  useEffect(() => {
    if (step > 0) document.querySelector<HTMLElement>('[data-testid="onboarding"] h1')?.focus({ preventScroll: true })
  }, [step])

  const toggle = (a: Area) => setGoals((g) => (g.includes(a) ? g.filter((x) => x !== a) : [...g, a]))
  const skip = () => setProfile({ name: name.trim(), goals, onboarded: true })

  return (
    <div className="max-w-md mx-auto px-5 safe-top safe-bottom min-h-dvh flex flex-col" data-testid="onboarding">
      <div className="flex justify-between items-center min-h-11 mt-2">
        <div className="flex gap-1.5" role="img" aria-label={`Step ${step + 1} of 3`}>
          {[0, 1, 2].map((i) => <span key={i} className={`h-1.5 w-6 rounded-full ${i <= step ? 'bg-accent' : 'bg-raised'}`} />)}
        </div>
        <Button variant="ghost" onClick={skip} data-testid="onb-skip">Skip</Button>
      </div>

      <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} className="flex-1 flex flex-col"
>
        {step === 0 && (
          <>
            <div className="mt-10 mb-6 w-20 h-20 rounded-3xl bg-accent/15 text-accent grid place-items-center"><IconBrain size={44} /></div>
            <h1 tabIndex={-1} className="outline-none font-display text-3xl font-bold">Welcome to Memorize</h1>
            <p className="text-dim font-semibold mt-2 leading-relaxed">A ten-minute daily workout for your memory: quick games, plus flashcards for the things you actually want to remember.</p>
            <div className="mt-8"><Field label="What should we call you?" value={name} onChange={setName} placeholder="Your first name" testId="onb-name" /></div>
            <div className="mt-auto pt-6"><Button className="w-full h-14 text-lg" onClick={() => setStep(1)} data-testid="onb-next">Continue</Button></div>
          </>
        )}
        {step === 1 && (
          <>
            <h1 tabIndex={-1} className="outline-none font-display text-3xl font-bold mt-8">What do you want to improve?</h1>
            <p className="text-dim font-semibold mt-2">Pick any. Your daily workout mixes all areas either way.</p>
            <div className="space-y-2 mt-6">
              {AREAS.map((a) => {
                const on = goals.includes(a)
                return (
                  <button key={a} role="checkbox" aria-checked={on} onClick={() => toggle(a)} data-testid={`goal-${a}`}
                    className={`press w-full clay-raised text-left p-4 min-h-11 flex items-center gap-3 ${on ? 'ring-2' : ''}`}
                    style={on ? { ['--tw-ring-color' as string]: AREA_INFO[a].color } : undefined}>
                    <span className="w-7 h-7 rounded-lg grid place-items-center shrink-0" style={{ background: on ? AREA_INFO[a].color : 'var(--color-line)', color: 'var(--color-on-accent)' }}>
                      {on && <IconCheck size={18} />}
                    </span>
                    <span>
                      <span className="block font-extrabold">{AREA_INFO[a].name}</span>
                      <span className="block text-sm text-dim font-semibold">{GOAL_TEXT[a]}</span>
                    </span>
                  </button>
                )
              })}
            </div>
            <div className="mt-auto pt-6"><Button className="w-full h-14 text-lg" onClick={() => setStep(2)} data-testid="onb-next">Continue</Button></div>
          </>
        )}
        {step === 2 && (
          <>
            <h1 tabIndex={-1} className="outline-none font-display text-3xl font-bold mt-8">Find your starting level</h1>
            <p className="text-dim font-semibold mt-2 leading-relaxed">Three short games, about two minutes. They set where each game starts so it is not too easy or too hard.</p>
            <Card className="mt-6 space-y-2 font-bold">
              <div>1. Number Span</div><div>2. Grid Recall</div><div>3. Name Tag</div>
            </Card>
            <div className="mt-auto pt-6 space-y-2">
              <Button className="w-full h-14 text-lg" data-testid="onb-baseline"
                onClick={() => { setProfile({ name: name.trim(), goals }); onBaseline(BASELINE) }}>
                Start Baseline
              </Button>
              <Button variant="ghost" className="w-full" onClick={skip} data-testid="onb-skip-baseline">Skip, start at level 1</Button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  )
}
