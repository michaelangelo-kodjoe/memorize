import { StreakSheet } from '../StreakSheet'
import { ScoreOutOf } from '../ScoreHelp'
import { useMemo, useState } from 'react'
import { useStore, dueCards, type GameStat } from '../../store/store'
import { AREAS, AREA_INFO, type Area, type GameId } from '../../engine/types'
import { pickWorkout } from '../../engine/scheduler'
import { daysBetween, today } from '../../engine/dates'
import { currentStreak } from '../../engine/streak'
import { overallScore } from '../../engine/scoring'
import { GAMES, GAMES_BY_AREA } from '../../games/registry'
import { Button, Card, ProgressBar, ScreenHeader, SectionLabel } from '../../ui/ui'
import { IconFlame, IconPlay } from '../../ui/icons'

export function useWorkoutPlan(): GameId[] {
  const settings = useStore((s) => s.settings)
  const areas = useStore((s) => s.areas)
  const games = useStore((s) => s.games)
  const cards = useStore((s) => s.cards)
  const hasDecks = useStore((s) => s.decks.length > 0)
  const day = today()
  const due = dueCards(cards, day).length
  return useMemo(() => pickWorkout({
    day,
    count: settings.sessionLength,
    gamesByArea: GAMES_BY_AREA,
    lastTrained: Object.fromEntries(AREAS.map((a) => [a, areas[a]?.lastTrained])),
    areaScores: Object.fromEntries(AREAS.map((a) => [a, areas[a]?.score])),
    lastPlayed: Object.fromEntries(Object.entries(games).map(([k, v]) => [k, v?.lastPlayed])),
    dueCards: due,
    hasDecks,
  }), [day, settings.sessionLength, areas, games, due, hasDecks])
}

export function sinceLabel(last: string | undefined, day: string): string {
  if (!last) return 'Not yet'
  const d = daysBetween(last, day)
  if (d <= 0) return 'Today'
  if (d === 1) return 'Yesterday'
  return `${d} days ago`
}

/** Area level = highest current level among the area's games. */
export function areaLevel(area: Area, games: Partial<Record<GameId, GameStat>>): number {
  const lv = GAMES_BY_AREA[area].filter((g) => g !== 'decks').map((g) => games[g]?.level ?? 1)
  return lv.length ? Math.max(...lv) : 1
}

const MINUTES: Record<number, number> = { 2: 5, 3: 10, 5: 15 }
/** Flashcards come on top of the games and add a few minutes. */
const FLASHCARD_MINUTES = 3

function workoutLabel(plan: GameId[]): string {
  const games = plan.filter((g) => g !== 'decks').length
  const cards = plan.includes('decks')
  const min = (MINUTES[games] ?? games * 3) + (cards ? FLASHCARD_MINUTES : 0)
  return `${games} games${cards ? ' + flashcards' : ''} · about ${min} min`
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export function Today({ onStart, onDecks }: { onStart: (plan: GameId[]) => void; onDecks: () => void }) {
  const profile = useStore((s) => s.profile)
  const areas = useStore((s) => s.areas)
  const games = useStore((s) => s.games)
  const cards = useStore((s) => s.cards)
  const sessions = useStore((s) => s.sessions)
  const streakData = useStore((s) => s.streak)
  const [streakOpen, setStreakOpen] = useState(false)
  const day = today()
  const plan = useWorkoutPlan()
  const due = dueCards(cards, day).length
  const streak = currentStreak(streakData, day)
  const overall = overallScore(Object.fromEntries(AREAS.map((a) => [a, areas[a]?.score])))
  const trainedToday = sessions.some((x) => x.day === day && x.kind === 'workout')
  const learned = cards.filter((c) => c.reps >= 2).length

  return (
    <div data-testid="screen-today">
      <ScreenHeader className="flex items-start justify-between gap-3">
        <div>
          <p className="text-dim font-bold leading-none -mb-0.5">{greeting()}{profile.name ? `, ${profile.name}` : ''}</p>
          <h1 className="font-display text-3xl font-bold">Today</h1>
        </div>
        <button type="button" className="press clay-raised px-3 min-h-11 min-w-11 flex items-center gap-1.5 font-extrabold" data-testid="streak"
          aria-label={`${streak} day streak. Show details`} onClick={() => setStreakOpen(true)}>
          <IconFlame size={20} className={streak > 0 ? 'text-accent' : 'text-dim'} /> {streak}
        </button>
        <StreakSheet open={streakOpen} onClose={() => setStreakOpen(false)} />
      </ScreenHeader>

      <Card className="mt-5">
        <div className="text-xs font-extrabold tracking-[0.12em] uppercase text-dim">Memory Score</div>
        <div className="flex items-baseline gap-1.5">
          <div className="font-display text-[3rem] leading-tight font-bold text-accent" data-testid="overall-score">{overall}</div>
          <ScoreOutOf />
        </div>
        {/* Own line, so a longer label ("3 games + flashcards") never squeezes the score. */}
        <p className="text-sm text-dim font-bold mt-1" data-testid="workout-label">
          {trainedToday ? 'Workout done today' : workoutLabel(plan)}
        </p>
        <div className="flex flex-wrap gap-1.5 mt-3 mb-4" data-testid="plan-chips">
          {plan.map((g) => (
            <span key={g} className="text-sm font-bold px-2.5 py-1 rounded-full bg-black/25" style={{ color: AREA_INFO[GAMES[g].area].color }}>
              {GAMES[g].title}
            </span>
          ))}
        </div>
        <Button className="w-full h-14 text-lg flex items-center justify-center gap-2" onClick={(e) => { if (e.detail < 2) onStart(plan) }} data-testid="start-workout">
          <IconPlay size={18} /> {trainedToday ? 'Train Again' : 'Start Workout'}
        </Button>
      </Card>

      <SectionLabel>Brain Map</SectionLabel>
      <div className="grid grid-cols-2 gap-3" data-testid="brain-map">
        {AREAS.map((a) => {
          const st = areas[a]
          const since = sinceLabel(st?.lastTrained, day)
          return (
            <Card key={a} className="!p-3.5 min-w-0" data-testid={`area-${a}`}>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: AREA_INFO[a].color }} />
                <span className="font-extrabold text-sm leading-tight">{AREA_INFO[a].name}</span>
              </div>
              <div className="font-display text-xl font-semibold break-words" data-testid={`area-level-${a}`}>
                {a === 'facts' ? `${learned} learned` : `Level ${areaLevel(a, games)}`}
              </div>
              <div className="my-2"><ProgressBar value={(st?.score ?? 0) / 1000} color={AREA_INFO[a].color} label={`${AREA_INFO[a].name} score`} /></div>
              <div className={`text-sm font-bold ${since === 'Today' ? 'text-good' : 'text-dim'}`} data-testid={`area-since-${a}`}>{since}</div>
            </Card>
          )
        })}
      </div>

      <Card className="mt-3 flex items-center justify-between gap-3">
        <div>
          <div className="font-extrabold">Flashcards</div>
          <div className="text-sm text-dim font-bold" data-testid="due-count">{due} due today</div>
        </div>
        <Button variant="secondary" onClick={onDecks}>Open Decks</Button>
      </Card>
    </div>
  )
}
