import { useCallback, useEffect, useState } from 'react'
import { Feedback, GameHeader, useRounds, useTimers, type GameProps } from '../common'
import { MAX_LEVEL, isClean, makeDeck, pairAccuracy, pairConfig } from './logic'
import { Symbol } from './symbols'

export function PairFlip({ startLevel, rounds = 2, onDone }: GameProps) {
  const { stair, round, total, record, advance } = useRounds(startLevel, MAX_LEVEL, rounds, onDone)
  const { after } = useTimers()
  const [cfg, setCfg] = useState(() => pairConfig(stair.level))
  const [deck, setDeck] = useState<number[]>([])
  const [open, setOpen] = useState<number[]>([])
  const [found, setFound] = useState<Set<number>>(new Set())
  const [misses, setMisses] = useState(0)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<boolean | null>(null)

  const deal = useCallback(() => {
    const c = pairConfig(stair.level)
    setCfg(c)
    setDeck(makeDeck(c.pairs))
    setOpen([])
    setFound(new Set())
    setMisses(0)
    setDone(null)
  }, [stair.level])

  useEffect(() => { if (deck.length === 0) deal() }, [deck.length, deal])

  const flip = (i: number) => {
    if (busy || done !== null || open.includes(i) || found.has(i)) return
    const o = [...open, i]
    setOpen(o)
    if (o.length < 2) return
    const [a, b] = o
    if (deck[a] === deck[b]) {
      const f = new Set(found).add(a).add(b)
      setFound(f)
      setOpen([])
      if (f.size === deck.length) {
        const clean = isClean(misses, cfg.pairs)
        setDone(clean)
        const next = record(clean, pairAccuracy(misses, cfg.pairs))
        after(1400, () => { if (next && !advance(next)) setDeck([]) })
      }
    } else {
      setMisses((m) => m + 1)
      setBusy(true)
      after(750, () => { setOpen([]); setBusy(false) })
    }
  }

  return (
    <div data-testid="game-pair-flip">
      <GameHeader round={round} total={total} level={stair.level} />
      <p className="text-center text-dim font-bold mb-3" aria-live="polite">
        {cfg.pairs} pairs · {misses} {misses === 1 ? 'miss' : 'misses'} (keep it to {cfg.allowedMisses} or fewer)
      </p>
      <div className="grid gap-2 mx-auto w-full max-w-[360px]" style={{ gridTemplateColumns: `repeat(${cfg.cols}, 1fr)` }}>
        {deck.map((sym, i) => {
          const up = open.includes(i) || found.has(i)
          return (
            <button key={`${round}-${i}`} onClick={() => flip(i)} data-testid={`pf-card-${i}`} data-sym={sym}
              aria-label={up ? `Card ${i + 1}, shape ${sym + 1}` : `Card ${i + 1}, face down`}
              className={`press aspect-square min-h-11 rounded-2xl grid place-items-center transition-all duration-200 ${found.has(i) ? 'opacity-50' : ''}`}
              style={{ background: up ? 'var(--color-panel)' : 'var(--color-raised)', boxShadow: up ? 'inset 0 0 0 2px var(--color-line)' : undefined }}>
              {up ? <Symbol id={sym} /> : <span className="w-3 h-3 rounded-full bg-line" />}
            </button>
          )
        })}
      </div>
      <div className="h-16 mt-4 grid place-items-center">
        {done !== null && <Feedback ok={done}>{done ? null : `${misses} misses`}</Feedback>}
      </div>
    </div>
  )
}
