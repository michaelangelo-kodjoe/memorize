import { describe, expect, it } from 'vitest'
import { STARTER_DECKS, TOPICS } from './starter'

describe('starter decks', () => {
  it('have unique ids and cover every topic', () => {
    const ids = STARTER_DECKS.map((d) => d.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const t of TOPICS) expect(STARTER_DECKS.some((d) => d.topic === t.id)).toBe(true)
  })
  it('have non-empty, non-duplicate cards', () => {
    for (const d of STARTER_DECKS) {
      expect(d.cards.length).toBeGreaterThanOrEqual(15)
      const fronts = d.cards.map(([f]) => f)
      expect(new Set(fronts).size, d.id).toBe(fronts.length)
      for (const [f, b] of d.cards) {
        expect(f.trim().length, d.id).toBeGreaterThan(2)
        expect(b.trim().length, `${d.id}: ${f}`).toBeGreaterThan(0)
      }
    }
  })
})

describe('card sources', () => {
  it('every starter card has a recorded source (docs/card-sources.json)', async () => {
    const { readFileSync } = await import('node:fs')
    const sources = JSON.parse(readFileSync('docs/card-sources.json', 'utf8')) as Record<string, { front: string; source: string }[]>
    const missing: string[] = []
    for (const d of STARTER_DECKS) {
      const fronts = new Set((sources[d.id] ?? []).filter((s) => s.source).map((s) => s.front))
      for (const [f] of d.cards) if (!fronts.has(f)) missing.push(`${d.id}: ${f}`)
    }
    expect(missing).toEqual([])
  })
})
