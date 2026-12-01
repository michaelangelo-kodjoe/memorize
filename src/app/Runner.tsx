import { ScoreOutOf } from './ScoreHelp'
import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { GAMES } from '../games/registry'
import { useStore } from '../store/store'
import type { GameId, GameOutcome, GameResultRecord, Session } from '../engine/types'
import { AREA_INFO } from '../engine/types'
import { perfFromPlay, perfFromReview } from '../engine/scoring'
import { currentStreak } from '../engine/streak'
import { today } from '../engine/dates'
import { timeScale } from '../engine/util'
import { Button, Card, ProgressBar, Sheet } from '../ui/ui'
import { PausedContext } from '../games/common'
import { IconBulb, IconClose, IconFlame } from '../ui/icons'

type Stage = 'intro' | 'play' | 'result' | 'breather' | 'summary'

const BREATHER_S = 10

/**
 * Runs a list of games one after another: intro, play, result, short breather.
 * Saves exactly one session at the end. Quitting early saves finished games as free play.
 */
export function Runner({ plan, kind, rounds, onExit }: {
  plan: GameId[]
  kind: Session['kind']
  rounds?: number
  onExit: (s: Session | null) => void
}) {
  const games = useStore((s) => s.games)
  const recordSession = useStore((s) => s.recordSession)
  const streak = useStore((s) => s.streak)
  const [idx, setIdx] = useState(0)
  const [stage, setStage] = useState<Stage>('intro')
  const [results, setResults] = useState<GameResultRecord[]>([])
  const [quitOpen, setQuitOpen] = useState(false)
  const [session, setSession] = useState<Session | null>(null)
  const saved = useRef(false)
  // Levels are read once at the start of each game so mid-workout saves cannot change them.
  const [startLevel, setStartLevel] = useState(() => games[plan[0]]?.level ?? 1)

  const def = GAMES[plan[idx]]
  // Move focus to the new stage's heading (or the game) so keyboard and screen reader users are not left on <body>.
  const stageRef = useRef<HTMLDivElement>(null)
  // Main buttons sit in the same spot on every stage, so the second click of a double tap
  // (event.detail 2+) would hit the next screen's button. Those clicks are ignored.
  const single = (e: React.MouseEvent) => e.detail < 2
  useEffect(() => {
    const el = stageRef.current?.querySelector<HTMLElement>('h1, [data-focus-start]') ?? stageRef.current
    el?.focus({ preventScroll: true })
  }, [stage, idx])
  const last = results[results.length - 1]

  const save = useCallback((k: Session['kind'], rs: GameResultRecord[]) => {
    if (saved.current || rs.length === 0) return null
    saved.current = true
    const s = recordSession(k, rs)
    setSession(s)
    return s
  }, [recordSession])

  const onDone = useCallback((o: GameOutcome) => {
    const perf = def.id === 'decks'
      ? perfFromReview(o.accuracy, o.meta?.reviewed ?? 0)
      : perfFromPlay(o.finalLevel, def.maxLevel, o.accuracy)
    // An empty deck review is not a played game.
    const counts = !(def.id === 'decks' && o.rounds === 0)
    if (counts) setResults((r) => [...r, { ...o, gameId: def.id, area: def.area, startLevel, perf }])
    setStage(counts ? 'result' : idx + 1 < plan.length ? 'breather' : 'summary')
  }, [def, startLevel, idx, plan.length])

  const next = () => {
    if (idx + 1 < plan.length) {
      setStage('breather')
    } else {
      setStage('summary')
    }
  }

  const startNext = useCallback(() => {
    const n = idx + 1
    setIdx(n)
    setStartLevel(useStore.getState().games[plan[n]]?.level ?? 1)
    setStage('intro')
  }, [idx, plan])

  useEffect(() => {
    if (stage === 'summary') save(kind, results)
  }, [stage, kind, results, save])

  const quit = () => {
    if (stage === 'summary') return onExit(session)
    setQuitOpen(true)
  }

  return (
    <div className="fixed inset-0 z-40 bg-bg overflow-y-auto" data-testid="runner">
      <div className="max-w-md mx-auto px-4 safe-top safe-bottom min-h-full flex flex-col">
        <div className="flex items-center gap-3 mb-4">
          <button className="press min-h-11 min-w-11 grid place-items-center text-dim" onClick={quit} aria-label="Quit" data-testid="runner-quit">
            <IconClose />
          </button>
          <div className="flex-1">
            <ProgressBar value={(idx + (stage === 'result' || stage === 'breather' || stage === 'summary' ? 1 : 0)) / plan.length} label="Workout progress" />
          </div>
          {plan.length > 1 && <span className="text-sm font-bold text-dim w-12 text-right">{Math.min(idx + 1, plan.length)}/{plan.length}</span>}
        </div>

        <div ref={stageRef} tabIndex={-1} className="flex-1 flex flex-col outline-none">
        {stage === 'intro' && (
          <motion.div key={`intro-${idx}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex-1 flex flex-col" data-testid="game-intro">
            <span className="text-xs font-extrabold tracking-[0.12em] uppercase" style={{ color: AREA_INFO[def.area].color }}>
              {AREA_INFO[def.area].name}
            </span>
            <h1 tabIndex={-1} className="font-display text-3xl font-bold mt-1 outline-none">{def.title}</h1>
            {def.id !== 'decks' && <p className="text-dim font-bold mt-1">Level {startLevel} · {def.describe(startLevel)}</p>}
            <Card className="mt-5">
              <ol className="list-decimal pl-5 space-y-1.5 font-semibold">
                {def.howTo.map((h) => <li key={h}>{h}</li>)}
              </ol>
            </Card>
            <Card className="mt-3 flex gap-3">
              <IconBulb className="text-accent shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold">Tip: {def.tip.title}</div>
                <p className="text-dim font-semibold text-sm leading-relaxed mt-0.5">{def.tip.text}</p>
              </div>
            </Card>
            <div className="mt-auto pt-6">
              <Button className="w-full h-14 text-lg" onClick={(e) => { if (single(e)) setStage('play') }} data-testid="game-start">Start</Button>
            </div>
          </motion.div>
        )}

        {stage === 'play' && (
          <div className="flex-1" key={`play-${idx}`}>
            <PausedContext.Provider value={quitOpen}>
              <def.Component startLevel={startLevel} rounds={rounds} onDone={onDone} />
            </PausedContext.Provider>
          </div>
        )}

        {stage === 'result' && last && (
          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="flex-1 flex flex-col" data-testid="game-result">
            <h1 tabIndex={-1} className="font-display text-3xl font-bold text-center mt-6 outline-none">{def.title}</h1>
            <Card className="mt-6 grid grid-cols-2 gap-4 text-center">
              <Stat label="Accuracy" value={`${Math.round(last.accuracy * 100)}%`} />
              {def.id === 'decks'
                ? <Stat label="Cards" value={String(last.meta?.reviewed ?? 0)} />
                : <Stat label="Level" value={levelChange(last.startLevel, last.finalLevel)} testId="result-level" />}
            </Card>
            <div className="mt-auto pt-6">
              <Button className="w-full h-14 text-lg" onClick={(e) => { if (single(e)) next() }} data-testid="result-next">
                {idx + 1 < plan.length ? 'Next Game' : 'Finish'}
              </Button>
            </div>
          </motion.div>
        )}

        {stage === 'breather' && <Breather nextTitle={GAMES[plan[idx + 1]].title} onGo={startNext} />}

        {stage === 'summary' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex-1 flex flex-col" data-testid="summary">
            <h1 tabIndex={-1} className="font-display text-3xl font-bold text-center mt-6 outline-none">
              {results.length ? (kind === 'baseline' ? 'Baseline Set' : kind === 'workout' ? 'Workout Complete' : 'Nice Work') : 'Nothing Played'}
            </h1>
            {session && (
              <>
                <div className="flex justify-center gap-3 mt-4">
                  <span className="clay-raised px-4 py-2 font-extrabold flex items-center gap-2">
                    <IconFlame className="text-accent" size={20} /> {currentStreak(streak, today())} day streak
                  </span>
                </div>
                <Card className="mt-5 text-center">
                  <div className="text-xs font-extrabold tracking-[0.12em] uppercase text-dim">Memory Score</div>
                  <div className="flex items-baseline justify-center gap-1.5">
                    <div className="font-display text-[3rem] leading-tight font-bold text-accent" data-testid="summary-score">{session.overall}</div>
                    <ScoreOutOf />
                  </div>
                </Card>
              </>
            )}
            <div className="mt-3 space-y-2">
              {results.map((r, i) => (
                <Card key={i} className="flex items-center justify-between !py-3">
                  <div>
                    <div className="font-extrabold">{GAMES[r.gameId].title}</div>
                    <div className="text-sm text-dim font-bold">{Math.round(r.accuracy * 100)}% accuracy</div>
                  </div>
                  {r.gameId !== 'decks' && <span className="font-extrabold">{levelChange(r.startLevel, r.finalLevel)}</span>}
                </Card>
              ))}
            </div>
            <div className="mt-auto pt-6">
              <Button className="w-full h-14 text-lg" onClick={(e) => { if (single(e)) onExit(session) }} data-testid="summary-done">Done</Button>
            </div>
          </motion.div>
        )}
        </div>
      </div>
      <div id="game-announcer" aria-live="polite" aria-atomic="true" className="sr-only" />

      <Sheet open={quitOpen} title="Quit Workout?" onClose={() => setQuitOpen(false)}>
        <p className="text-dim font-semibold mb-5">
          {results.length > 0
            ? `The ${results.length} finished ${results.length === 1 ? 'game is' : 'games are'} saved as free play. The game in progress is not saved.`
            : 'No finished games to save.'}
          {plan.includes('decks') && ' Flashcard ratings you already gave are kept.'}
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => setQuitOpen(false)}>Keep Going</Button>
          <Button className="flex-1" data-testid="quit-confirm"
            onClick={() => { const s = save(kind === 'workout' ? 'free' : kind, results); onExit(s) }}>
            Quit
          </Button>
        </div>
      </Sheet>
    </div>
  )
}

function levelChange(a: number, b: number) {
  return b === a ? `Level ${b}` : `Level ${a} → ${b}`
}

function Stat({ label, value, testId }: { label: string; value: string; testId?: string }) {
  return (
    <div>
      <div className="text-xs font-extrabold tracking-[0.12em] uppercase text-dim">{label}</div>
      <div className="font-display text-xl font-semibold mt-1" data-testid={testId}>{value}</div>
    </div>
  )
}

function Breather({ nextTitle, onGo }: { nextTitle: string; onGo: () => void }) {
  const [left, setLeft] = useState(BREATHER_S)
  // Guard so the countdown and the Skip button can never both advance.
  const fired = useRef(false)
  const go = useCallback(() => { if (!fired.current) { fired.current = true; onGo() } }, [onGo])
  useEffect(() => {
    if (left <= 0) { go(); return }
    const id = window.setTimeout(() => setLeft((l) => l - 1), 1000 * timeScale())
    return () => clearTimeout(id)
  }, [left, go])
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center" data-testid="breather">
      <p className="text-dim font-bold">Breathe. Next up: {nextTitle}</p>
      <div className="font-display text-[4rem] font-bold text-accent my-4" aria-hidden="true">{left}</div>
      <h1 tabIndex={-1} className="sr-only">Break before {nextTitle}</h1>
      <Button variant="secondary" onClick={go} data-testid="breather-skip">Skip</Button>
    </div>
  )
}
