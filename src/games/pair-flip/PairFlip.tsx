import { useCallback, useEffect, useRef, useState } from 'react'
import { Feedback, GameHeader, announce, useRounds, useTimers, type GameProps } from '../common'
import { IconCheck } from '../../ui/icons'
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
  const busyTimer = useRef<number | null>(null)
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
    if (done !== null || found.has(i)) return
    let cur = open
    if (busy) {
      // A tap during the miss pause turns the missed pair back now instead of being ignored.
      if (busyTimer.current) clearTimeout(busyTimer.current)
      setBusy(false)
      cur = []
    }
    if (cur.includes(i)) return
    const o = [...cur, i]
    setOpen(o)
    if (o.length < 2) return
    const [a, b] = o
    if (deck[a] === deck[b]) {
      announce(`Match, shape ${deck[a] + 1}`)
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
      announce(`No match: shape ${deck[a] + 1} and shape ${deck[b] + 1}`)
      setBusy(true)
      busyTimer.current = after(750, () => { setOpen([]); setBusy(false) })
    }
  }

  return (
    <div data-testid="game-pair-flip">
      <GameHeader round={round} total={total} level={stair.level} />
      <p className="text-center text-dim font-bold mb-3">
        {cfg.pairs} pairs · {misses} {misses === 1 ? 'miss' : 'misses'} (keep it to {cfg.allowedMisses} or fewer)
      </p>
      <div className="grid gap-2 mx-auto w-full max-w-[360px]" style={{ gridTemplateColumns: `repeat(${cfg.cols}, 1fr)` }}>
        {deck.map((sym, i) => {
          const up = open.includes(i) || found.has(i)
          return (
            <button key={`${round}-${i}`} onClick={() => flip(i)} data-testid={`pf-card-${i}`} data-sym={sym}
              aria-label={found.has(i) ? `Card ${i + 1}, shape ${sym + 1}, matched` : up ? `Card ${i + 1}, shape ${sym + 1}` : `Card ${i + 1}, face down`}
              className={`press relative aspect-square min-h-11 rounded-2xl grid place-items-center transition-all duration-200 ${found.has(i) ? 'opacity-60' : ''}`}
              style={{ background: up ? 'var(--color-panel)' : 'var(--color-raised)', boxShadow: up ? 'inset 0 0 0 2px var(--color-line)' : undefined }}>
              {up ? <Symbol id={sym} /> : <span className="w-3 h-3 rounded-full bg-line" />}
              {found.has(i) && <IconCheck size={16} className="absolute top-1.5 right-1.5 text-good" />}
            </button>
          )
        })}
      </div>
      <div className="h-16 mt-4 grid place-items-center">
        {done !== null && <Feedback ok={done} okText="Round Passed" badText="Too Many Misses" say={`${misses} misses, limit ${cfg.allowedMisses}`}>{misses} {misses === 1 ? 'miss' : 'misses'} (limit {cfg.allowedMisses})</Feedback>}
      </div>
    </div>
  )
}
