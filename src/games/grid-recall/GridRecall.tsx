import { useCallback, useEffect, useState } from 'react'
import { Feedback, GameHeader, useRounds, useTimers, type GameProps } from '../common'
import { MAX_LEVEL, gridConfig, judge, makeTargets } from './logic'

type Phase = 'ready' | 'show' | 'input' | 'feedback'

export function GridRecall({ startLevel, rounds = 5, onDone }: GameProps) {
  const { stair, round, total, record, advance } = useRounds(startLevel, MAX_LEVEL, rounds, onDone)
  const { after } = useTimers()
  const [phase, setPhase] = useState<Phase>('ready')
  const [cfg, setCfg] = useState(() => gridConfig(stair.level))
  const [targets, setTargets] = useState<number[]>([])
  const [tapped, setTapped] = useState<number[]>([])
  const [ok, setOk] = useState(false)

  const begin = useCallback(() => {
    const c = gridConfig(stair.level)
    setCfg(c)
    setTargets(makeTargets(c.size, c.count))
    setTapped([])
    setPhase('show')
    after(c.showMs, () => setPhase('input'))
  }, [stair.level, after])

  useEffect(() => { if (phase === 'ready') { const id = after(500, begin); return () => clearTimeout(id) } }, [phase, begin, after])

  const finishRound = useCallback((taps: number[]) => {
    const j = judge(targets, taps)
    setOk(j.clean)
    setPhase('feedback')
    const next = record(j.clean, j.hits / targets.length - j.wrong / targets.length)
    after(1300, () => { if (next && !advance(next)) setPhase('ready') })
  }, [targets, record, advance, after])

  const tap = (i: number) => {
    if (phase !== 'input' || tapped.includes(i)) return
    const taps = [...tapped, i]
    setTapped(taps)
    const wrong = !targets.includes(i)
    // A wrong tap ends the round straight away; otherwise end when all targets are found.
    if (wrong || taps.filter((c) => targets.includes(c)).length === targets.length) finishRound(taps)
  }

  const cells = Array.from({ length: cfg.size * cfg.size }, (_, i) => i)
  return (
    <div data-testid="game-grid-recall">
      <GameHeader round={round} total={total} level={stair.level} />
      <p className="text-center text-dim font-bold mb-3" aria-live="polite">
        {phase === 'show' ? `Remember ${cfg.count} tiles` : phase === 'input' ? `Tap the ${cfg.count} tiles` : ' '}
      </p>
      <div className="grid gap-2 mx-auto w-full max-w-[340px] aspect-square" style={{ gridTemplateColumns: `repeat(${cfg.size}, 1fr)` }}>
        {cells.map((i) => {
          const isT = targets.includes(i)
          const isTap = tapped.includes(i)
          let bg = 'var(--color-raised)'
          if (phase === 'show' && isT) bg = 'var(--color-spatial)'
          if ((phase === 'input' || phase === 'feedback') && isTap) bg = isT ? 'var(--color-spatial)' : 'var(--color-bad)'
          if (phase === 'feedback' && isT && !isTap) bg = 'color-mix(in srgb, var(--color-spatial) 35%, transparent)'
          return (
            <button key={i} className="press rounded-xl min-h-11 transition-colors duration-150"
              style={{ background: bg }} aria-label={`Tile ${i + 1}`} disabled={phase !== 'input'}
              onClick={() => tap(i)} data-testid={`cell-${i}`} data-target={phase === 'show' && isT ? '1' : undefined} />
          )
        })}
      </div>
      <div className="h-16 mt-4 grid place-items-center">{phase === 'feedback' && <Feedback ok={ok} />}</div>
    </div>
  )
}
