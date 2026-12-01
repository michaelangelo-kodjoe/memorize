import { describe, expect, it } from 'vitest'
import { startStair, stepStair } from './staircase'
import { newCard, review, isDue } from './srs'
import { pickWorkout } from './scheduler'
import { nextAreaScore, overallScore, perfFromPlay, perfFromReview } from './scoring'
import { currentStreak, streakCalendar, trainStreak } from './streak'
import { addDays, daysBetween } from './dates'
import type { Area, GameId } from './types'

describe('R2 staircase', () => {
  it('goes up after 2 clean rounds', () => {
    let s = startStair(3, 10)
    s = stepStair(s, true, 10)
    expect(s.level).toBe(3)
    s = stepStair(s, true, 10)
    expect(s.level).toBe(4)
    expect(s.peak).toBe(4)
  })
  it('goes down after a miss and resets the streak', () => {
    let s = startStair(3, 10)
    s = stepStair(s, true, 10)
    s = stepStair(s, false, 10)
    expect(s.level).toBe(2)
    s = stepStair(s, true, 10)
    expect(s.level).toBe(2)
  })
  it('stays within 1..max', () => {
    let s = startStair(1, 3)
    s = stepStair(s, false, 3)
    expect(s.level).toBe(1)
    s = startStair(3, 3)
    s = stepStair(stepStair(s, true, 3), true, 3)
    expect(s.level).toBe(3)
    expect(startStair(99, 5).level).toBe(5)
    expect(startStair(NaN, 5).level).toBe(1)
  })
})

describe('R3 spaced repetition', () => {
  const d0 = '2026-01-10'
  it('Again is due the same day', () => {
    const c = review(newCard('a', 'd', 'f', 'b', d0), 'again', d0)
    expect(c.due).toBe(d0)
    expect(c.ease).toBe(2.3)
  })
  it('Good: 1 day, then 3, then grows by ease', () => {
    let c = review(newCard('a', 'd', 'f', 'b', d0), 'good', d0)
    expect(c.due).toBe('2026-01-11')
    c = review(c, 'good', c.due)
    expect(c.interval).toBe(3)
    const prev = c.interval
    c = review(c, 'good', c.due)
    expect(c.interval).toBe(Math.round(prev * 2.5))
  })
  it('is not due before its day', () => {
    const c = review(newCard('a', 'd', 'f', 'b', d0), 'good', d0)
    expect(isDue(c, d0)).toBe(false)
    expect(isDue(c, addDays(d0, 1))).toBe(true)
  })
  it('ease never below 1.3', () => {
    let c = newCard('a', 'd', 'f', 'b', d0)
    for (let i = 0; i < 20; i++) c = review(c, 'again', d0)
    expect(c.ease).toBe(1.3)
  })
})

const games: Partial<Record<Area, GameId[]>> = {
  wm: ['number-span', 'nback'],
  spatial: ['grid-recall', 'pair-flip'],
  faces: ['name-tag'],
  facts: ['decks'],
}
const AREA_OF: Record<GameId, Area> = {
  'number-span': 'wm', nback: 'wm', 'grid-recall': 'spatial', 'pair-flip': 'spatial', 'name-tag': 'faces', decks: 'facts',
}

describe('R1/R5 scheduler', () => {
  const day = '2026-03-10'
  it('picks 3 games from different areas', () => {
    const p = pickWorkout({ day, count: 3, gamesByArea: games, lastTrained: {}, areaScores: {}, lastPlayed: {}, dueCards: 0 })
    expect(p).toHaveLength(3)
    expect(new Set(p.map((g) => AREA_OF[g])).size).toBe(3)
    expect(p).not.toContain('decks')
  })
  it('includes due cards, last', () => {
    const p = pickWorkout({ day, count: 3, gamesByArea: games, lastTrained: {}, areaScores: {}, lastPlayed: {}, dueCards: 4 })
    // R36: flashcards come on top of the 3 games, last.
    expect(p).toHaveLength(4)
    expect(p[3]).toBe('decks')
    expect(new Set(p.slice(0, 3).map((g) => AREA_OF[g])).size).toBe(3)
  })
  it('favours the stale area', () => {
    const p = pickWorkout({
      day, count: 2, gamesByArea: games, dueCards: 0, areaScores: {}, lastPlayed: {},
      lastTrained: { wm: day, spatial: day, faces: addDays(day, -7) },
    })
    expect(p.map((g) => AREA_OF[g])).toContain('faces')
  })
  it('rotates games inside an area', () => {
    const p = pickWorkout({
      day, count: 3, gamesByArea: games, dueCards: 0, areaScores: {}, lastTrained: {},
      lastPlayed: { 'number-span': 100, nback: 5 },
    })
    expect(p).toContain('nback')
  })
  it('fills 5 slots without duplicates', () => {
    const p = pickWorkout({ day, count: 5, gamesByArea: games, lastTrained: {}, areaScores: {}, lastPlayed: {}, dueCards: 0 })
    expect(p).toHaveLength(5)
    expect(new Set(p).size).toBe(5)
  })
  it('2-game session with due cards still gets decks', () => {
    const p = pickWorkout({ day, count: 2, gamesByArea: games, lastTrained: {}, areaScores: {}, lastPlayed: {}, dueCards: 1 })
    expect(p).toHaveLength(3)
    expect(p.at(-1)).toBe('decks')
  })
  it('R36 adds flashcards for a user with no decks, and skips them when decks exist but nothing is due', () => {
    const none = pickWorkout({ day, count: 3, gamesByArea: games, lastTrained: {}, areaScores: {}, lastPlayed: {}, dueCards: 0, hasDecks: false })
    expect(none).toHaveLength(4)
    expect(none.at(-1)).toBe('decks')
    const caughtUp = pickWorkout({ day, count: 3, gamesByArea: games, lastTrained: {}, areaScores: {}, lastPlayed: {}, dueCards: 0, hasDecks: true })
    expect(caughtUp).toHaveLength(3)
    expect(caughtUp).not.toContain('decks')
  })
})

describe('R6 scoring', () => {
  it('stays finite in 0..1000', () => {
    for (const v of [perfFromPlay(1, 10, 0), perfFromPlay(10, 10, 1), perfFromPlay(NaN, 10, NaN), perfFromReview(2, 999)]) {
      expect(Number.isFinite(v)).toBe(true)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThanOrEqual(1000)
    }
    expect(perfFromPlay(10, 10, 1)).toBe(1000)
  })
  it('area score moves toward latest play', () => {
    expect(nextAreaScore(undefined, 500)).toBe(500)
    expect(nextAreaScore(500, 1000)).toBe(700)
    expect(nextAreaScore(NaN, 300)).toBe(300)
  })
  it('overall averages trained areas', () => {
    expect(overallScore({})).toBe(0)
    expect(overallScore({ wm: 400, spatial: 600 })).toBe(500)
  })
})

describe('R18 streak', () => {
  it('counts consecutive days and resets after a gap', () => {
    let s = { count: 0, last: null as string | null, best: 0 }
    s = trainStreak(s, '2026-01-01')
    s = trainStreak(s, '2026-01-02')
    s = trainStreak(s, '2026-01-02')
    expect(s.count).toBe(2)
    expect(currentStreak(s, '2026-01-03')).toBe(2)
    expect(currentStreak(s, '2026-01-04')).toBe(0)
    s = trainStreak(s, '2026-01-05')
    expect(s.count).toBe(1)
    expect(s.best).toBe(2)
  })
  it('daysBetween across months', () => {
    expect(daysBetween('2026-01-31', '2026-02-01')).toBe(1)
  })
})

describe('R30 streak calendar', () => {
  it('shows 4 Sunday-to-Saturday weeks ending with this week', () => {
    // 2026-11-30 is a Monday.
    const cells = streakCalendar(new Set(['2026-11-29', '2026-11-30', '2026-11-01']), '2026-11-30')
    expect(cells).toHaveLength(28)
    expect(cells[0].day).toBe('2026-11-08')
    expect(new Date(2026, 10, 8).getDay()).toBe(0)
    expect(cells[27].day).toBe('2026-12-05')
    expect(cells.filter((c) => c.trained).map((c) => c.day)).toEqual(['2026-11-29', '2026-11-30'])
    expect(cells.find((c) => c.isToday)?.day).toBe('2026-11-30')
    expect(cells.filter((c) => c.future)).toHaveLength(5)
  })
  it('starts on today when today is Sunday', () => {
    const cells = streakCalendar(new Set(), '2026-11-29')
    expect(cells[21].day).toBe('2026-11-29')
    expect(cells.filter((c) => c.future)).toHaveLength(6)
  })
})
