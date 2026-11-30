import { describe, expect, it } from 'vitest'
import { makeBackup, parseBackup } from './backup'
import { emptyData } from '../store/store'

describe('R15 backup', () => {
  it('round-trips identical data', () => {
    const d = emptyData()
    d.profile.name = 'Sam'
    d.decks.push({ id: 'x', name: 'Spanish', created: 1 })
    d.cards.push({ id: 'c', deckId: 'x', front: 'hola', back: 'hello', ease: 2.5, interval: 0, reps: 0, lapses: 0, due: '2026-01-01', created: 1 })
    const back = parseBackup(JSON.stringify(makeBackup(d)))
    expect(back).toEqual(d)
  })
  it('rejects invalid files', () => {
    expect(() => parseBackup('nope')).toThrow(/JSON/)
    expect(() => parseBackup('{"app":"other"}')).toThrow(/not a Memorize/)
    expect(() => parseBackup('{"app":"memorize","data":{"sessions":[]}}')).toThrow(/missing/)
    const base = '"profile":{},"settings":{},"decks":[]'
    expect(() => parseBackup(`{"app":"memorize","data":{${base},"sessions":[null],"cards":[]}}`)).toThrow(/damaged session/)
    expect(() => parseBackup(`{"app":"memorize","data":{${base},"sessions":[],"cards":[{"id":1}]}}`)).toThrow(/damaged card/)
  })
})
