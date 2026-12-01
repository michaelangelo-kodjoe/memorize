import { useStore } from '../store/store'
import { addDays, today } from '../engine/dates'
import { currentStreak, streakCalendar } from '../engine/streak'
import { Sheet } from '../ui/ui'
import { IconCheck, IconFlame } from '../ui/icons'

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function longDate(day: string): string {
  const [y, m, d] = day.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return `${WEEKDAY_NAMES[dt.getDay()]}, ${dt.toLocaleString('en-US', { month: 'long' })} ${d}`
}

/** Current and best streak, the last 4 weeks of training, and how streaks work. */
export function StreakSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const streak = useStore((s) => s.streak)
  const sessions = useStore((s) => s.sessions)
  const day = today()
  const current = currentStreak(streak, day)
  const trained = new Set(sessions.filter((x) => x.results.length > 0).map((x) => x.day))
  const cells = streakCalendar(trained, day)
  const trainedInView = cells.filter((c) => c.trained).length

  const status = streak.last === day
    ? 'You trained today. Come back tomorrow to keep it going.'
    : streak.last === addDays(day, -1)
      ? 'Train today to keep your streak going.'
      : 'Train today to start a new streak.'

  return (
    <Sheet open={open} title="Your Streak" onClose={onClose}>
      <div data-testid="streak-sheet">
        <div className="grid grid-cols-2 gap-3">
          <div className="clay-raised p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 font-display text-3xl font-bold" data-testid="streak-current">
              <IconFlame size={24} className={current > 0 ? 'text-accent' : 'text-dim'} /> {current}
            </div>
            <div className="text-sm text-dim font-bold">Current Streak</div>
          </div>
          <div className="clay-raised p-3 text-center">
            <div className="font-display text-3xl font-bold" data-testid="streak-best">{streak.best}</div>
            <div className="text-sm text-dim font-bold">Best Streak</div>
          </div>
        </div>
        <p className="font-bold mt-4" data-testid="streak-status">{status}</p>

        <h3 className="text-xs font-extrabold tracking-[0.12em] uppercase text-dim mt-5 mb-2">Last 4 Weeks</h3>
        <div className="grid grid-cols-7 gap-1.5 text-center" role="list" aria-label={`Trained ${trainedInView} of the days shown`}>
          {WEEKDAYS.map((w, i) => <div key={i} aria-hidden="true" className="text-xs font-extrabold text-dim">{w}</div>)}
          {cells.map((c) => (
            <div key={c.day} role="listitem" data-testid="streak-day" data-trained={c.trained}
              aria-label={`${longDate(c.day)}${c.isToday ? ' (today)' : ''}: ${c.future ? 'not yet' : c.trained ? 'trained' : 'not trained'}`}
              className={`aspect-square rounded-lg grid place-items-center text-sm font-extrabold
                ${c.trained ? 'bg-accent text-on-accent' : c.future ? 'bg-black/10 text-dim/40' : 'bg-black/30 text-dim'}
                ${c.isToday ? 'ring-2 ring-ink' : ''}`}>
              {c.trained ? <IconCheck size={16} /> : Number(c.day.slice(8))}
            </div>
          ))}
        </div>

        <h3 className="text-xs font-extrabold tracking-[0.12em] uppercase text-dim mt-5 mb-2">How Streaks Work</h3>
        <p className="text-sm text-dim font-semibold leading-relaxed">
          Any workout, free-play game or flashcard review counts for the day. Train on back-to-back days to grow your streak.
          If a whole day passes without training, the streak starts again from zero. Your best streak is kept.
        </p>
      </div>
    </Sheet>
  )
}
