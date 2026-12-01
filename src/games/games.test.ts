import { describe, expect, it } from 'vitest'
import * as span from './number-span/logic'
import * as grid from './grid-recall/logic'
import * as nb from './nback/logic'
import * as pf from './pair-flip/logic'
import * as nt from './name-tag/logic'
import { CHOICES, NEW_BATCH, choicesFor, planSteps } from './decks/logic'
import { rng as rngSeed } from '../engine/util'
import { newCard, type Card } from '../engine/srs'

describe('R7 number span', () => {
  it('length grows with level, backward after 10', () => {
    expect(span.spanConfig(1)).toMatchObject({ length: 3, backward: false })
    expect(span.spanConfig(10)).toMatchObject({ length: 12, backward: false })
    expect(span.spanConfig(11)).toMatchObject({ length: 5, backward: true })
    expect(span.spanConfig(span.MAX_LEVEL)).toMatchObject({ length: 12, backward: true })
  })
  it('checks answers', () => {
    const d = span.makeDigits(5, 42)
    expect(d).toHaveLength(5)
    expect(span.isCorrect(d, false, d.join(''))).toBe(true)
    expect(span.isCorrect(d, true, [...d].reverse().join(''))).toBe(true)
    expect(span.isCorrect(d, false, '')).toBe(false)
  })
})

describe('R8 grid recall', () => {
  it('grows grid and count', () => {
    const a = grid.gridConfig(1), b = grid.gridConfig(grid.MAX_LEVEL)
    expect(a.size).toBe(3)
    expect(b.count).toBeGreaterThan(a.count)
    expect(b.count).toBeLessThan(b.size * b.size)
    for (let l = 2; l <= grid.MAX_LEVEL; l++) expect(grid.gridConfig(l).count).toBeGreaterThan(grid.gridConfig(l - 1).count)
  })
  it('judges taps', () => {
    const t = grid.makeTargets(4, 5, 7)
    expect(new Set(t).size).toBe(5)
    expect(grid.judge(t, t).clean).toBe(true)
    expect(grid.judge(t, t.slice(1)).clean).toBe(false)
    const wrong = [...Array(16).keys()].find((c) => !t.includes(c))!
    expect(grid.judge(t, [...t, wrong]).clean).toBe(false)
  })
})

describe('R9 n-back', () => {
  it('n and speed grow', () => {
    expect(nb.nbackConfig(1).n).toBe(1)
    expect(nb.nbackConfig(4).n).toBe(2)
    expect(nb.nbackConfig(2).intervalMs).toBeLessThan(nb.nbackConfig(1).intervalMs)
  })
  it('scores hits and false alarms', () => {
    const seq = nb.makeSequence(2, 30, 3)
    const matches = new Set(seq.map((_, i) => i).filter((i) => nb.isMatch(seq, i, 2)))
    expect(matches.size).toBeGreaterThan(0)
    expect(nb.scoreBlock(seq, 2, matches).accuracy).toBe(1)
    const all = new Set(seq.map((_, i) => i))
    const s = nb.scoreBlock(seq, 2, all)
    expect(s.falseAlarms).toBeGreaterThan(0)
    expect(s.clean).toBe(false)
    // Never pressing is not a clean block (beta C2).
    const none = nb.scoreBlock(seq, 2, new Set())
    expect(none.clean).toBe(false)
    expect(none.accuracy).toBe(0.5)
  })
})

describe('R10 pair flip', () => {
  it('deck has each symbol twice', () => {
    const d = pf.makeDeck(5, 1)
    expect(d).toHaveLength(10)
    for (const s of new Set(d)) expect(d.filter((x) => x === s)).toHaveLength(2)
  })
  it('fewer misses is better', () => {
    expect(pf.pairAccuracy(0, 5)).toBe(1)
    expect(pf.pairAccuracy(2, 5)).toBeGreaterThan(pf.pairAccuracy(6, 5))
  })
})

describe('R11 name tag', () => {
  it('people count grows and names are unique', () => {
    const p = nt.makePeople(nt.nameConfig(nt.MAX_LEVEL).people, true, 9)
    expect(p).toHaveLength(8)
    expect(new Set(p.map((x) => x.name)).size).toBe(8)
    expect(p[0].detail).toBeTruthy()
  })
  it('options include the right name', () => {
    const p = nt.makePeople(5, false, 2)
    const o = nt.nameOptions(p, 3)
    expect(o).toContain(p[3].name)
    expect(new Set(o).size).toBe(o.length)
  })
})

describe('R31 deck review plan', () => {
  const mk = (id: string, studied?: boolean, reps = 0): Card => ({ ...newCard(id, 'd', id, id, '2026-01-01'), studied, reps, interval: reps ? 3 : 0 })
  it('quizzes learned and user-written cards directly', () => {
    expect(planSteps([mk('a'), mk('b', true), mk('c', false, 2)])).toEqual([
      { id: 'a', mode: 'quiz' }, { id: 'b', mode: 'quiz' }, { id: 'c', mode: 'quiz' },
    ])
  })
  it('studies new ready-made cards in batches of 5, then quizzes each batch', () => {
    const fresh = Array.from({ length: 7 }, (_, i) => mk(`n${i}`, false))
    const steps = planSteps(fresh)
    expect(steps.map((x) => `${x.mode[0]}${x.id}`)).toEqual([
      'sn0', 'sn1', 'sn2', 'sn3', 'sn4', 'qn0', 'qn1', 'qn2', 'qn3', 'qn4', 'sn5', 'sn6', 'qn5', 'qn6',
    ])
    expect(NEW_BATCH).toBe(5)
  })
})

describe('R32 answer choices', () => {
  const deck = (n: number, deckId = 'd') => Array.from({ length: n }, (_, i) => ({ ...newCard(`${deckId}${i}`, deckId, `Q${i}`, `Answer ${i}`, '2026-01-01') }))
  it('gives the right answer plus 3 different wrong ones from the same deck', () => {
    const pool = [...deck(10), ...deck(10, 'other')]
    for (let s = 0; s < 20; s++) {
      const c = choicesFor(pool[3], pool, rngSeed(s))!
      expect(c).toHaveLength(CHOICES)
      expect(c).toContain('Answer 3')
      expect(new Set(c).size).toBe(4)
      for (const x of c) expect(pool.filter((p) => p.deckId === 'd').map((p) => p.back)).toContain(x)
    }
  })
  it('returns null when the deck has fewer than 3 other distinct answers', () => {
    const small = deck(3)
    expect(choicesFor(small[0], small)).toBeNull()
    const dupes = [...deck(2), { ...newCard('x', 'd', 'Qx', 'answer 1 ', '2026-01-01') }, { ...newCard('y', 'd', 'Qy', 'Answer 0', '2026-01-01') }]
    expect(choicesFor(dupes[0], dupes)).toBeNull()
  })
})
