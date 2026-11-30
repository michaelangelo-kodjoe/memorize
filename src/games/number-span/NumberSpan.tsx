import { useCallback, useEffect, useState } from 'react'
import { Button } from '../../ui/ui'
import { IconBackspace } from '../../ui/icons'
import { Feedback, GameHeader, announce, keyIsForControl, usePaused, useRounds, useTimers, type GameProps } from '../common'
import { MAX_LEVEL, expectedAnswer, isCorrect, makeDigits, spanConfig } from './logic'

type Phase = 'ready' | 'show' | 'input' | 'feedback'

export function NumberSpan({ startLevel, rounds = 5, onDone }: GameProps) {
  const { stair, round, total, record, advance } = useRounds(startLevel, MAX_LEVEL, rounds, onDone)
  const { after, clearAll } = useTimers()
  const paused = usePaused()
  const cfg = spanConfig(stair.level)
  const [phase, setPhase] = useState<Phase>('ready')
  const [digits, setDigits] = useState<number[]>([])
  const [shown, setShown] = useState<number | null>(null)
  const [answer, setAnswer] = useState('')
  const [ok, setOk] = useState(false)

  const begin = useCallback(() => {
    const d = makeDigits(cfg.length)
    setDigits(d)
    setAnswer('')
    setPhase('show')
    d.forEach((digit, i) => {
      const t = 500 + i * (cfg.showMs + cfg.gapMs)
      after(t, () => { setShown(digit); announce(String(digit)) })
      after(t + cfg.showMs, () => setShown(null))
    })
    after(500 + d.length * (cfg.showMs + cfg.gapMs), () => setPhase('input'))
  }, [cfg.length, cfg.showMs, cfg.gapMs, after])

  useEffect(() => { if (phase === 'ready' && !paused) { const id = after(400, begin); return () => clearTimeout(id) } }, [phase, begin, after, paused])

  const submit = useCallback(() => {
    if (phase !== 'input') return
    const good = isCorrect(digits, cfg.backward, answer)
    setOk(good)
    setPhase('feedback')
    const next = record(good)
    after(1300, () => {
      if (next && !advance(next)) setPhase('ready')
    })
  }, [phase, digits, cfg.backward, answer, record, advance, after])

  const press = useCallback((k: string) => {
    if (phase !== 'input') return
    if (k === 'back') setAnswer((a) => a.slice(0, -1))
    else setAnswer((a) => (a.length < digits.length ? a + k : a))
  }, [phase, digits.length])

  // Pausing (Quit sheet) during the display restarts the round, since digits were missed.
  useEffect(() => { if (paused && phase === 'show') { clearAll(); setShown(null); setPhase('ready') } }, [paused, phase, clearAll])

  useEffect(() => { if (phase === 'input') announce(`Enter the ${digits.length} digits${cfg.backward ? ' backward' : ''}`) }, [phase, digits.length, cfg.backward])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (keyIsForControl(e)) return
      if (/^\d$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') press('back')
      else if (e.key === 'Enter') submit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press, submit])

  return (
    <div data-testid="game-number-span">
      <GameHeader round={round} total={total} level={stair.level} />
      <p className="text-center text-dim font-bold mb-2">
        {cfg.length} digits · {cfg.backward ? 'type them backward' : 'type them in order'}
      </p>
      <div className="clay h-40 grid place-items-center mb-4">
        {phase === 'show' && (
          <span className="font-display text-[4rem] leading-none font-bold text-wm" data-testid="span-digit">
            {shown ?? ''}
          </span>
        )}
        {phase === 'input' && (
          <span className="font-display text-3xl font-semibold tracking-[0.2em] break-all px-3 text-center" data-testid="span-answer">
            {answer || <span className="text-dim text-base tracking-normal">Enter the digits</span>}
          </span>
        )}
        {phase === 'feedback' && (
          <Feedback ok={ok} say={ok ? undefined : `Answer ${expectedAnswer(digits, cfg.backward).split('').join(' ')}`}>{ok ? null : `Answer: ${expectedAnswer(digits, cfg.backward)}`}</Feedback>
        )}
        {phase === 'ready' && <span className="text-dim font-bold">Get ready…</span>}
      </div>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Number pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => (
          <button key={k} className="press clay-raised h-14 font-display text-xl font-semibold disabled:opacity-40"
            disabled={phase !== 'input'} onClick={() => press(k)} data-testid={`key-${k}`}>{k}</button>
        ))}
        <button className="press clay-raised h-14 grid place-items-center disabled:opacity-40" disabled={phase !== 'input'}
          onClick={() => press('back')} aria-label="Delete"><IconBackspace /></button>
        <button className="press clay-raised h-14 font-display text-xl font-semibold disabled:opacity-40"
          disabled={phase !== 'input'} onClick={() => press('0')} data-testid="key-0">0</button>
        <Button className="h-14" disabled={phase !== 'input' || answer.length === 0} onClick={submit} data-testid="span-submit">
          Done
        </Button>
      </div>
    </div>
  )
}
