import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react'
import { MotionConfig } from 'motion/react'
import { TEXT_SIZES, textSizeIndex, useStore } from '../store/store'
import type { GameId, Session } from '../engine/types'
import { Runner } from './Runner'
import { Today } from './screens/Today'
import { Games } from './screens/Games'
import { Decks } from './screens/Decks'
import { Settings } from './screens/Settings'
import { Onboarding } from './Onboarding'
import { About } from './About'
import { IconCards, IconChart, IconGear, IconGrid, IconHome } from '../ui/icons'

// Charts library is large; load it only when Progress opens.
const Progress = lazy(() => import('./screens/Progress').then((m) => ({ default: m.Progress })))

type Tab = 'today' | 'games' | 'decks' | 'progress' | 'settings'
interface Run { plan: GameId[]; kind: Session['kind']; rounds?: number; then?: () => void }

const TABS: { id: Tab; label: string; Icon: ComponentType<{ size?: number }> }[] = [
  { id: 'today', label: 'Today', Icon: IconHome },
  { id: 'games', label: 'Games', Icon: IconGrid },
  { id: 'decks', label: 'Decks', Icon: IconCards },
  { id: 'progress', label: 'Progress', Icon: IconChart },
  { id: 'settings', label: 'Settings', Icon: IconGear },
]

export function App() {
  const onboarded = useStore((s) => s.profile.onboarded)
  const motionPref = useStore((s) => s.settings.reducedMotion)
  const textSize = useStore((s) => s.settings.textSize)
  const [tab, setTab] = useState<Tab>('today')
  const [run, setRun] = useState<Run | null>(null)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [decksReset, setDecksReset] = useState(0)

  // Reduced motion: "on" forces it, "off" allows motion even if the OS asks to reduce, "system" follows the OS.
  useEffect(() => {
    const c = document.documentElement.classList
    c.toggle('reduce-motion', motionPref === 'on')
    c.toggle('allow-motion', motionPref === 'off')
  }, [motionPref])

  // Text size scales the root font size; Default leaves the browser's own size alone.
  useEffect(() => {
    const pct = TEXT_SIZES[textSizeIndex(textSize)].percent
    document.documentElement.style.fontSize = pct === 100 ? '' : `${pct}%`
  }, [textSize])

  useEffect(() => { window.scrollTo(0, 0) }, [tab])

  const endRun = () => {
    const then = run?.then
    setRun(null)
    then?.()
  }

  let body
  if (run) {
    body = <Runner plan={run.plan} kind={run.kind} rounds={run.rounds} onExit={endRun} />
  } else if (!onboarded) {
    body = <Onboarding onBaseline={(plan) => setRun({ plan, kind: 'baseline', rounds: 2, then: () => useStore.getState().setProfile({ onboarded: true }) })} />
  } else {
    body = (
      <>
        <main className="max-w-md mx-auto px-4 pt-4 safe-top pb-28">
          {tab === 'today' && <Today onStart={(plan) => setRun({ plan, kind: 'workout' })} onDecks={() => setTab('decks')} />}
          {tab === 'games' && <Games onPlay={(id) => setRun({ plan: [id], kind: 'free' })} onDecks={() => setTab('decks')} />}
          {tab === 'decks' && <Decks resetKey={decksReset} onReview={() => setRun({ plan: ['decks'], kind: 'free' })} />}
          {tab === 'progress' && <Suspense fallback={<p className="text-dim font-bold">Loading…</p>}><Progress /></Suspense>}
          {tab === 'settings' && <Settings onAbout={() => setAboutOpen(true)} />}
        </main>
        <nav className="fixed bottom-0 inset-x-0 z-30 bg-panel/95 backdrop-blur border-t border-line safe-bottom" aria-label="Main">
          <div className="max-w-md mx-auto grid grid-cols-5">
            {TABS.map(({ id, label, Icon }) => (
              <button key={id} onClick={(e) => {
                // Ignore the ghost second tap of a double tap on a button that sat above the tab bar.
                if (e.detail >= 2) return
                if (id === 'decks') setDecksReset((n) => n + 1)
                setTab(id)
              }} aria-current={tab === id ? 'page' : undefined} data-testid={`tab-${id}`}
                className={`press min-h-14 pt-2 px-0.5 flex flex-col items-center gap-0.5 text-xs leading-tight font-extrabold tracking-tight ${tab === id ? 'text-accent' : 'text-dim'}`}>
                <Icon size={22} />
                {label}
              </button>
            ))}
          </div>
        </nav>
        <About open={aboutOpen} onClose={() => setAboutOpen(false)} />
      </>
    )
  }

  return <MotionConfig reducedMotion={motionPref === 'on' ? 'always' : motionPref === 'off' ? 'never' : 'user'}>
    {/* Solid strip behind the status bar: scrolled content stops under it instead of showing, cut off and blurred, behind the clock. */}
    <div aria-hidden="true" data-testid="status-cover" className="fixed top-0 inset-x-0 z-40 bg-bg pointer-events-none" style={{ height: 'env(safe-area-inset-top)' }} />
    {body}
  </MotionConfig>
}
