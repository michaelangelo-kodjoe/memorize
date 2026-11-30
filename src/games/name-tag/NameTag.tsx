import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, ProgressBar } from '../../ui/ui'
import { shuffle, sample, timeScale } from '../../engine/util'
import { Feedback, GameHeader, announce, useRounds, useTimers, type GameProps } from '../common'
import { IconCheck, IconClose } from '../../ui/icons'
import { DETAILS, MAX_LEVEL, makePeople, nameConfig, nameOptions, type Person } from './logic'
import { Avatar } from './Avatar'

type Phase = 'study' | 'distract' | 'quiz' | 'feedback'
interface Q { person: number; kind: 'name' | 'detail'; options: string[]; answer: string }

/** Short arithmetic task between study and quiz so recall is not straight from the screen. */
function makeDistractor() {
  return distractorFrom(40 + Math.floor(Math.random() * 50))
}

function distractorFrom(start: number) {
  const answer = start - 3
  return { start, answer, options: shuffle([answer, answer + 1, answer - 2]) }
}

export function NameTag({ startLevel, rounds = 2, onDone }: GameProps) {
  const { stair, round, total, record, advance } = useRounds(startLevel, MAX_LEVEL, rounds, onDone)
  const { after } = useTimers()
  const [phase, setPhase] = useState<Phase>('study')
  const [people, setPeople] = useState<Person[]>([])
  const [qs, setQs] = useState<Q[]>([])
  const [qi, setQi] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [dist, setDist] = useState(makeDistractor)
  const [distLeft, setDistLeft] = useState(2)
  const [elapsed, setElapsed] = useState(0)
  const cfg = useMemo(() => nameConfig(stair.level), [stair.level])
  const studyMs = cfg.people * cfg.studyMsPerPerson * timeScale()

  const deal = useCallback(() => {
    const c = nameConfig(stair.level)
    setPeople(makePeople(c.people, c.withDetail))
    setPhase('study')
    setElapsed(0)
  }, [stair.level])

  useEffect(() => { if (people.length === 0) deal() }, [people.length, deal])

  // Study countdown: moves on by itself when time is up.
  useEffect(() => {
    if (phase !== 'study' || people.length === 0) return
    const t0 = Date.now()
    const id = window.setInterval(() => {
      const e = Date.now() - t0
      setElapsed(e)
      if (e >= studyMs) { clearInterval(id); toDistract() }
    }, 200)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, people])

  useEffect(() => {
    const sel = phase === 'distract' ? '[data-testid="nt-distract"] button' : phase === 'quiz' ? '[data-testid="nt-option"]' : null
    if (sel) document.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true })
  }, [phase, qi])

  function toDistract() {
    setDist(makeDistractor())
    setDistLeft(2)
    setPhase('distract')
  }

  function buildQuiz() {
    const order = shuffle(people.map((_, i) => i))
    const nameQs: Q[] = order.map((i) => ({ person: i, kind: 'name', options: nameOptions(people, i), answer: people[i].name }))
    const detailQs: Q[] = cfg.withDetail
      ? sample(order, 3).map((i) => {
          const d = people[i].detail!
          const others = sample(DETAILS.filter((x) => x !== d), 3)
          return { person: i, kind: 'detail' as const, options: shuffle([d, ...others]), answer: d }
        })
      : []
    setQs([...nameQs, ...detailQs])
    setQi(0)
    setCorrect(0)
    setPicked(null)
    setPhase('quiz')
  }

  const [distNote, setDistNote] = useState('')
  const answerDistract = (v: number) => {
    const note = v === dist.answer ? 'Right.' : `It was ${dist.answer}.`
    setDistNote(note)
    announce(note)
    // Count on from the right answer, whatever was picked.
    if (distLeft <= 1) buildQuiz()
    else { setDist(distractorFrom(dist.answer)); setDistLeft((n) => n - 1) }
  }

  const choose = (opt: string) => {
    if (picked) return
    setPicked(opt)
    const good = opt === qs[qi].answer
    announce(good ? 'Correct' : `Not quite, it was ${qs[qi].answer}`)
    const c = correct + (good ? 1 : 0)
    setCorrect(c)
    after(800, () => {
      if (qi + 1 < qs.length) { setQi(qi + 1); setPicked(null); return }
      const clean = c === qs.length
      setPhase('feedback')
      const next = record(clean, c / qs.length)
      after(1500, () => { if (next && !advance(next)) setPeople([]) })
    })
  }

  return (
    <div data-testid="game-name-tag">
      <GameHeader round={round} total={total} level={stair.level} />
      {phase === 'study' && (
        <>
          <p className="text-center text-dim font-bold mb-2">Meet {people.length} people. Remember their names{cfg.withDetail ? ' and jobs' : ''}.</p>
          <ProgressBar value={1 - elapsed / studyMs} color="var(--color-faces)" label="Study time left" />
          <div className="grid grid-cols-2 gap-3 my-4">
            {people.map((p, i) => (
              <div key={i} className="clay-raised p-3 flex flex-col items-center text-center" data-testid="nt-person">
                <Avatar seed={p.seed} size={84} label={`Face of ${p.name}`} />
                <div className="font-display text-lg font-semibold mt-1" data-testid="nt-name">{p.name}</div>
                {p.detail && <div className="text-sm text-dim font-bold">{p.detail}</div>}
              </div>
            ))}
          </div>
          <Button className="w-full" onClick={toDistract} data-testid="nt-ready">I'm Ready</Button>
        </>
      )}
      {phase === 'distract' && (
        <div className="text-center" data-testid="nt-distract">
          <p className="text-sm text-dim font-bold mb-1">Quick break to clear your head</p>
          <p className="font-display text-xl font-semibold mb-1">What is {dist.start} − 3?</p>
          <p className="text-sm font-bold text-dim h-5" aria-hidden="true">{distNote}</p>
          <div className="grid grid-cols-3 gap-2 mt-4">
            {dist.options.map((v) => (
              <Button key={v} variant="secondary" className="h-14 text-xl" onClick={() => answerDistract(v)}>{v}</Button>
            ))}
          </div>
        </div>
      )}
      {phase === 'quiz' && qs[qi] && (
        <div className="text-center">
          <p className="text-dim font-bold mb-2">{qi + 1} / {qs.length} · {qs[qi].kind === 'name' ? 'Who is this?' : `What does ${people[qs[qi].person].name} do?`}</p>
          <div className="flex justify-center my-3"><Avatar seed={people[qs[qi].person].seed} size={140} label={`Face ${qi + 1}`} /></div>
          <div className="grid grid-cols-2 gap-2">
            {qs[qi].options.map((o) => {
              const state = picked ? (o === qs[qi].answer ? 'good' : o === picked ? 'bad' : '') : ''
              return (
                <button key={o} onClick={() => choose(o)} data-testid="nt-option" data-correct={o === qs[qi].answer ? '1' : undefined}
                  className={`press clay-raised min-h-14 font-bold text-lg ${state === 'good' ? '!bg-good text-on-accent' : state === 'bad' ? '!bg-bad text-on-accent' : ''}`}>
                  <span className="inline-flex items-center gap-1.5">
                    {state === 'good' && <IconCheck size={18} />}{state === 'bad' && <IconClose size={18} />}{o}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}
      {phase === 'feedback' && (
        <div className="h-40 grid place-items-center"><Feedback ok={correct === qs.length} say={`${correct} of ${qs.length} right`}>{correct} of {qs.length} right</Feedback></div>
      )}
    </div>
  )
}
