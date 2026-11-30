import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '../../ui/ui'
import { Feedback, GameHeader, announce, keyIsForControl, usePaused, useRounds, useTimers, type GameProps } from '../common'
import { MAX_LEVEL, isMatch, makeSequence, nbackConfig, scoreBlock } from './logic'

type Phase = 'intro' | 'run' | 'feedback'
const POS_NAMES = ['Top left', 'Top middle', 'Top right', 'Middle left', 'Center', 'Middle right', 'Bottom left', 'Bottom middle', 'Bottom right']

export function NBack({ startLevel, rounds = 3, onDone }: GameProps) {
  const { stair, round, total, record, advance } = useRounds(startLevel, MAX_LEVEL, rounds, onDone)
  const { after, clearAll } = useTimers()
  const paused = usePaused()
  const cfg = nbackConfig(stair.level)
  const [phase, setPhase] = useState<Phase>('intro')
  const [lit, setLit] = useState<number | null>(null)
  const [trial, setTrial] = useState(-1)
  const [flash, setFlash] = useState<'hit' | 'miss' | null>(null)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)
  // Timing state lives in refs so re-renders never shift the stimulus schedule.
  const seqRef = useRef<number[]>([])
  const pressed = useRef(new Set<number>())
  const trialRef = useRef(-1)

  const endBlock = useCallback(() => {
    const s = scoreBlock(seqRef.current, cfg.n, pressed.current)
    setResult({ ok: s.clean, text: `${s.hits} matches caught, ${s.misses} missed, ${s.falseAlarms} false taps` })
    setPhase('feedback')
    const next = record(s.clean, s.accuracy)
    after(2200, () => { if (next && !advance(next)) setPhase('intro') })
  }, [cfg.n, record, advance, after])

  const start = useCallback(() => {
    clearAll()
    const seq = makeSequence(cfg.n, cfg.trials)
    seqRef.current = seq
    pressed.current = new Set()
    trialRef.current = -1
    setPhase('run')
    seq.forEach((pos, i) => {
      after(600 + i * cfg.intervalMs, () => {
        trialRef.current = i
        setTrial(i)
        setLit(pos)
        setFlash(null)
        announce(POS_NAMES[pos])
      })
      after(600 + i * cfg.intervalMs + cfg.flashMs, () => setLit(null))
    })
    after(600 + seq.length * cfg.intervalMs, endBlock)
  }, [cfg.n, cfg.trials, cfg.intervalMs, cfg.flashMs, after, clearAll, endBlock])

  const press = useCallback(() => {
    const i = trialRef.current
    if (phase !== 'run' || i < 0 || pressed.current.has(i)) return
    pressed.current.add(i)
    const hit = isMatch(seqRef.current, i, cfg.n)
    setFlash(hit ? 'hit' : 'miss')
    announce(hit ? 'Match, correct' : 'Not a match')
  }, [phase, cfg.n])

  // Opening the Quit sheet stops the block; it restarts from the block intro.
  useEffect(() => {
    if (paused && phase === 'run') { clearAll(); setLit(null); setPhase('intro') }
  }, [paused, phase, clearAll])

  useEffect(() => { if (phase === 'run') document.querySelector<HTMLElement>('[data-testid="nback-match"]')?.focus({ preventScroll: true }) }, [phase])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (keyIsForControl(e)) return
      if (e.code === 'Space' || e.key === 'm' || e.key === 'M') { e.preventDefault(); press() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press])

  return (
    <div data-testid="game-nback">
      <GameHeader round={round} total={total} level={stair.level} label="Block" />
      {phase === 'intro' && (
        <div className="text-center">
          <p className="font-display text-xl font-semibold mb-1">{cfg.n}-Back</p>
          <p className="text-dim font-bold mb-5">
            Tap Match when the tile is in the same spot as {cfg.n === 1 ? 'the one just before' : `${cfg.n} tiles ago`}.
          </p>
          <Button onClick={start} data-testid="nback-start">Start Block</Button>
        </div>
      )}
      {phase !== 'intro' && (
        <>
          <p className="text-center text-dim font-bold mb-3">
            {phase === 'run' ? `${cfg.n}-Back · ${Math.max(0, trial + 1)} / ${cfg.trials}` : ' '}
          </p>
          <div className="grid grid-cols-3 gap-2 mx-auto w-full max-w-[300px] aspect-square">
            {Array.from({ length: 9 }, (_, i) => (
              <div key={i} className="rounded-xl transition-colors duration-100 border border-[#4a4390]" aria-hidden="true"
                data-testid={`nb-cell-${i}`} data-lit={lit === i ? '1' : undefined}
                style={{ background: lit === i ? 'var(--color-wm)' : 'var(--color-raised)' }} />
            ))}
          </div>
          <div className="mt-5 h-24 grid place-items-center">
            {phase === 'run' && (
              <Button className={`w-full h-16 text-lg ${flash === 'hit' ? '!bg-good' : flash === 'miss' ? '!bg-bad' : ''}`}
                onClick={press} data-testid="nback-match">
                {flash === 'hit' ? 'Match ✓' : flash === 'miss' ? 'Match ✗' : 'Match'}
              </Button>
            )}
            {phase === 'feedback' && result && <Feedback ok={result.ok} okText="Block Passed" badText="Block Missed" say={result.text}>{result.text}</Feedback>}
          </div>
        </>
      )}
    </div>
  )
}
