import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { AREAS, type Area, type GameId, type GameResultRecord, type Session } from '../engine/types'
import type { Card, Rating } from '../engine/srs'
import { newCard, review } from '../engine/srs'
import { today } from '../engine/dates'
import { nextAreaScore, overallScore } from '../engine/scoring'
import { trainStreak, type Streak } from '../engine/streak'
import { uid } from '../engine/util'

export interface Deck {
  id: string
  name: string
  created: number
}

export interface GameStat {
  level: number
  peak: number
  lastPlayed: number
  plays: number
  bestPerf: number
}

export interface Profile {
  name: string
  goals: Area[]
  onboarded: boolean
}

export interface Settings {
  sessionLength: 2 | 3 | 5
  /** "system" follows the OS setting. */
  reducedMotion: 'system' | 'on' | 'off'
}

export interface AreaStat {
  score?: number
  lastTrained?: string
}

export interface Data {
  version: 1
  profile: Profile
  settings: Settings
  games: Partial<Record<GameId, GameStat>>
  areas: Partial<Record<Area, AreaStat>>
  sessions: Session[]
  decks: Deck[]
  cards: Card[]
  streak: Streak
}

export function emptyData(): Data {
  return {
    version: 1,
    profile: { name: '', goals: [], onboarded: false },
    settings: { sessionLength: 3, reducedMotion: 'system' },
    games: {},
    areas: {},
    sessions: [],
    decks: [],
    cards: [],
    streak: { count: 0, last: null, best: 0 },
  }
}

interface Actions {
  setProfile: (p: Partial<Profile>) => void
  setSettings: (s: Partial<Settings>) => void
  /** Save one finished session (workout, free play or baseline). */
  recordSession: (kind: Session['kind'], results: GameResultRecord[]) => Session
  addDeck: (name: string) => string
  renameDeck: (id: string, name: string) => void
  deleteDeck: (id: string) => void
  addCard: (deckId: string, front: string, back: string) => void
  editCard: (id: string, front: string, back: string) => void
  deleteCard: (id: string) => void
  rateCard: (id: string, rating: Rating) => void
  replaceAll: (d: Data) => void
  resetAll: () => void
}

export type Store = Data & Actions

export const STORAGE_KEY = 'memorize:data'

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...emptyData(),
      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
      recordSession: (kind, results) => {
        const day = today()
        const s = get()
        const games = { ...s.games }
        const areas = { ...s.areas }
        for (const r of results) {
          const prev = games[r.gameId]
          games[r.gameId] = {
            level: r.finalLevel,
            peak: Math.max(prev?.peak ?? 1, r.peakLevel),
            lastPlayed: Date.now(),
            plays: (prev?.plays ?? 0) + 1,
            bestPerf: Math.max(prev?.bestPerf ?? 0, r.perf),
          }
          const a = areas[r.area] ?? {}
          areas[r.area] = { score: nextAreaScore(a.score, r.perf), lastTrained: day }
        }
        const areaScores: Partial<Record<Area, number>> = {}
        for (const a of AREAS) if (areas[a]?.score !== undefined) areaScores[a] = areas[a]!.score
        const session: Session = {
          id: uid(), day, ts: Date.now(), kind, results, areaScores, overall: overallScore(areaScores),
        }
        set({
          games,
          areas,
          sessions: [...s.sessions, session],
          streak: results.length > 0 ? trainStreak(s.streak, day) : s.streak,
        })
        return session
      },
      addDeck: (name) => {
        const id = uid()
        set((s) => ({ decks: [...s.decks, { id, name: name.trim() || 'Untitled Deck', created: Date.now() }] }))
        return id
      },
      renameDeck: (id, name) =>
        set((s) => ({ decks: s.decks.map((d) => (d.id === id ? { ...d, name: name.trim() || d.name } : d)) })),
      deleteDeck: (id) =>
        set((s) => ({ decks: s.decks.filter((d) => d.id !== id), cards: s.cards.filter((c) => c.deckId !== id) })),
      addCard: (deckId, front, back) =>
        set((s) => ({ cards: [...s.cards, newCard(uid(), deckId, front.trim(), back.trim(), today())] })),
      editCard: (id, front, back) =>
        set((s) => ({ cards: s.cards.map((c) => (c.id === id ? { ...c, front: front.trim(), back: back.trim() } : c)) })),
      deleteCard: (id) => set((s) => ({ cards: s.cards.filter((c) => c.id !== id) })),
      rateCard: (id, rating) =>
        set((s) => ({ cards: s.cards.map((c) => (c.id === id ? review(c, rating, today()) : c)) })),
      replaceAll: (d) => set({ ...emptyData(), ...d }),
      resetAll: () => set(emptyData()),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => pickData(s),
    },
  ),
)

/** Strip actions; keep only the persisted data. */
export function pickData(s: Data): Data {
  return {
    version: 1,
    profile: s.profile,
    settings: s.settings,
    games: s.games,
    areas: s.areas,
    sessions: s.sessions,
    decks: s.decks,
    cards: s.cards,
    streak: s.streak,
  }
}

export function dueCards(cards: Card[], day = today()): Card[] {
  return cards.filter((c) => c.due <= day)
}
