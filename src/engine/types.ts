export type Area = 'wm' | 'spatial' | 'faces' | 'facts'
export type GameId = 'number-span' | 'nback' | 'grid-recall' | 'pair-flip' | 'name-tag' | 'decks'

export const AREAS: Area[] = ['wm', 'spatial', 'faces', 'facts']

export const AREA_INFO: Record<Area, { name: string; short: string; color: string }> = {
  wm: { name: 'Working Memory', short: 'Working', color: 'var(--color-wm)' },
  spatial: { name: 'Spatial', short: 'Spatial', color: 'var(--color-spatial)' },
  faces: { name: 'Names & Faces', short: 'Faces', color: 'var(--color-faces)' },
  facts: { name: 'Real-Life Facts', short: 'Facts', color: 'var(--color-facts)' },
}

/** What a game reports when it finishes. */
export interface GameOutcome {
  /** Level the player ended on (the next play starts here). */
  finalLevel: number
  /** Highest level reached during this play. */
  peakLevel: number
  /** 0..1 share of rounds (or answers) that were correct. */
  accuracy: number
  rounds: number
  /** Extra numbers a game wants to keep, e.g. cards reviewed. */
  meta?: Record<string, number>
}

export interface GameResultRecord extends GameOutcome {
  gameId: GameId
  area: Area
  startLevel: number
  /** Area performance points for this play, 0..1000. */
  perf: number
}

export interface Session {
  id: string
  /** Local calendar day, YYYY-MM-DD. */
  day: string
  ts: number
  kind: 'workout' | 'free' | 'baseline'
  results: GameResultRecord[]
  /** Area scores and overall score right after this session. */
  areaScores: Partial<Record<Area, number>>
  overall: number
}
