import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { GameOutcome } from '../engine/types'
import { startStair, stepStair, type Stair } from '../engine/staircase'
import { timeScale } from '../engine/util'

export interface GameProps {
  startLevel: number
  /** Number of rounds (blocks for N-Back). Games have their own defaults. */
  rounds?: number
  onDone: (o: GameOutcome) => void
}

/** Timeouts that are all cleared on unmount, so a game never fires after it closes. */
export function useTimers() {
  const ids = useRef(new Set<number>())
  useEffect(() => {
    const set = ids.current
    return () => { set.forEach((id) => clearTimeout(id)); set.clear() }
  }, [])
  const after = useCallback((ms: number, fn: () => void) => {
    const id = window.setTimeout(() => { ids.current.delete(id); fn() }, ms * timeScale())
    ids.current.add(id)
    return id
  }, [])
  const clearAll = useCallback(() => { ids.current.forEach((id) => clearTimeout(id)); ids.current.clear() }, [])
  return { after, clearAll }
}

/**
 * Staircase across the rounds of one play. record() returns the next stair,
 * and finish() is called once all rounds are done.
 */
export function useRounds(startLevel: number, maxLevel: number, total: number, onDone: GameProps['onDone']) {
  const [stair, setStair] = useState<Stair>(() => startStair(startLevel, maxLevel))
  const [round, setRound] = useState(1)
  const cleanCount = useRef(0)
  const doneRef = useRef(false)
  const accSum = useRef(0)

  /** Record a finished round. accuracy defaults to 1 for clean, 0 for miss. */
  const record = useCallback((clean: boolean, accuracy?: number) => {
    if (doneRef.current) return null
    const next = stepStair(stair, clean, maxLevel)
    if (clean) cleanCount.current += 1
    // Accuracy is a share, so keep it in 0..1 whatever a game passes in.
    accSum.current += Math.min(1, Math.max(0, accuracy ?? (clean ? 1 : 0)))
    setStair(next)
    return next
  }, [stair, maxLevel])

  /** Move to the next round, or finish. Returns true if the play ended. */
  const advance = useCallback((last: Stair) => {
    if (doneRef.current) return true
    if (round >= total) {
      doneRef.current = true
      onDone({ finalLevel: last.level, peakLevel: last.peak, accuracy: accSum.current / total, rounds: total })
      return true
    }
    setRound((r) => r + 1)
    return false
  }, [round, total, onDone])

  return { stair, round, total, record, advance }
}

export function GameHeader({ round, total, level, label = 'Round' }: { round: number; total: number; level: number; label?: string }) {
  return (
    <div className="flex items-center justify-between text-sm text-dim font-bold mb-4" data-testid="game-header">
      <span>{label} {round} of {total}</span>
      <span data-testid="game-level">Level {level}</span>
    </div>
  )
}

/** True while the runner's Quit sheet is open; timed games restart the current round. */
export const PausedContext = createContext(false)
export const usePaused = () => useContext(PausedContext)

/**
 * Say something to screen readers through the runner's persistent live region.
 * Clearing first makes repeated identical messages ("Correct") announce again.
 */
export function announce(msg: string) {
  const el = document.getElementById('game-announcer')
  if (!el) return
  el.textContent = ''
  window.setTimeout(() => { el.textContent = msg }, 30)
}

/** Game key handlers ignore keys meant for a focused control or an open dialog. */
export function keyIsForControl(e: KeyboardEvent): boolean {
  if (document.querySelector('[role="dialog"]')) return true
  const t = e.target as HTMLElement | null
  if (!t) return false
  const tag = t.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  return (tag === 'BUTTON' || t.getAttribute('role') === 'button') && (e.key === 'Enter' || e.key === ' ' || e.code === 'Space')
}

export function Feedback({ ok, children, say, okText = 'Correct', badText = 'Not quite' }: { ok: boolean; children?: ReactNode; say?: string; okText?: string; badText?: string }) {
  useEffect(() => { announce(`${ok ? okText : badText}${say ? '. ' + say : ''}`) }, [ok, say, okText, badText])
  return (
    <div
      className={`text-center font-display text-xl font-semibold ${ok ? 'text-good' : 'text-bad'}`}>
      {ok ? okText : badText}
      {children && <div className="text-sm font-sans font-bold text-dim mt-1">{children}</div>}
    </div>
  )
}
