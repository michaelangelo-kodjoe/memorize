import { describe, expect, it } from 'vitest'
import * as span from './number-span/logic'
import * as grid from './grid-recall/logic'
import * as nb from './nback/logic'
import * as pf from './pair-flip/logic'
import * as nt from './name-tag/logic'
import { CHOICES, NEW_BATCH, checkTyped, choicesFor, isTypeable, planSteps } from './decks/logic'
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
  it('prefers wrong answers of the same kind (numbers with numbers)', () => {
    const mixed = [
      ...['165°F', '145°F', '160°F', '40°F or below.'].map((b, i) => newCard(`t${i}`, 'k', `T${i}`, b, '2026-01-01')),
      ...['It can spark and start a fire.', 'Use a lid.', 'Wash your hands.', 'Clean, separate, cook, chill.'].map((b, i) => newCard(`w${i}`, 'k', `W${i}`, b, '2026-01-01')),
    ]
    for (let s = 0; s < 20; s++) expect(choicesFor(mixed[0], mixed, rngSeed(s))!.every((c) => /\d/.test(c))).toBe(true)
  })
  it('returns null when the deck has fewer than 3 other distinct answers', () => {
    const small = deck(3)
    expect(choicesFor(small[0], small)).toBeNull()
    const dupes = [...deck(2), { ...newCard('x', 'd', 'Qx', 'answer 1 ', '2026-01-01') }, { ...newCard('y', 'd', 'Qy', 'Answer 0', '2026-01-01') }]
    expect(choicesFor(dupes[0], dupes)).toBeNull()
  })
})

describe('R33 typed answers', () => {
  it('types short answers and uses choices for long ones', () => {
    for (const t of ['Paris', 'Au', '206.', 'Kuala Lumpur', '1-800-222-1222', 'Mount Everest', 'Hola']) expect(isTypeable(t), t).toBe(true)
    for (const t of ['Amigo (male) / Amiga (female)', 'Check the scene is safe, check whether they respond, and call 911.', 'About 62 mph.', '1215, in England.', '1914 to 1918', 'Help blood clot.', 'Washington, D.C.']) expect(isTypeable(t), t).toBe(false)
  })
  it('ignores case, accents, punctuation and a leading "the"', () => {
    expect(checkTyped('buenos dias', 'Buenos días')).toBe('exact')
    expect(checkTyped('washington dc', 'Washington, D.C.')).toBe('exact')
    expect(checkTyped('pacific', 'The Pacific.')).toBe('exact')
    expect(checkTyped(' 206 ', '206.')).toBe('exact')
  })
  it('forgives small typos but not wrong numbers or empty input', () => {
    expect(checkTyped('Sacramnto', 'Sacramento')).toBe('close')
    expect(checkTyped('Ottowa', 'Ottawa')).toBe('close')
    expect(checkTyped('Au', 'Ag')).toBe('wrong')
    expect(checkTyped('205', '206.')).toBe('wrong')
    expect(checkTyped('', 'Paris')).toBe('wrong')
    expect(checkTyped('London', 'Paris')).toBe('wrong')
  })
  it('accepts the distinctive part of a name', () => {
    expect(checkTyped('Mississippi', 'The Mississippi River.')).toBe('close')
    expect(checkTyped('Lincoln', 'Abraham Lincoln.')).toBe('close')
    expect(checkTyped('Superior', 'Lake Superior.')).toBe('close')
    expect(checkTyped('Abraham', 'Abraham Lincoln.')).toBe('wrong')
    expect(checkTyped('City', 'Salt Lake City')).toBe('wrong')
  })
})
