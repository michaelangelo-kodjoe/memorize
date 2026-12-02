import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'
import { useStore } from '../../store/store'
import { AREAS, AREA_INFO } from '../../engine/types'
import { addDays, today } from '../../engine/dates'
import { GAME_LIST } from '../../games/registry'
import { Card, ProgressBar, ScreenHeader, SectionLabel } from '../../ui/ui'

const WEEKS = 12

export function Progress() {
  const sessions = useStore((s) => s.sessions)
  const areas = useStore((s) => s.areas)
  const games = useStore((s) => s.games)
  const streak = useStore((s) => s.streak)

  if (sessions.length === 0) {
    return (
      <div data-testid="screen-progress">
        <ScreenHeader><h1 className="font-display text-3xl font-bold">Progress</h1></ScreenHeader>
        <Card className="mt-5 text-center !py-10" data-testid="progress-empty">
          <p className="font-extrabold mb-1">No training yet</p>
          <p className="text-sm text-dim font-semibold">Finish your first workout and your scores and trends show up here.</p>
        </Card>
      </div>
    )
  }

  // One point per day: the last overall score of that day.
  const byDay = new Map<string, number>()
  for (const s of sessions) byDay.set(s.day, s.overall)
  const data = [...byDay.entries()].slice(-30).map(([day, overall]) => ({ day: day.slice(5), overall }))
  const trainedDays = new Set(sessions.map((s) => s.day))
  const day = today()

  return (
    <div data-testid="screen-progress">
      <ScreenHeader><h1 className="font-display text-3xl font-bold">Progress</h1></ScreenHeader>

      <SectionLabel>Memory Score</SectionLabel>
      <Card className="!pl-1" data-testid="trend-chart">
        <div className="h-44" role="img" aria-label={`Memory score trend, latest ${data[data.length - 1].overall}`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="var(--color-line)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: 'var(--color-dim)', fontSize: 12 }} tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis domain={[0, 1000]} width={36} tick={{ fill: 'var(--color-dim)', fontSize: 12 }} tickLine={false} axisLine={false} ticks={[0, 500, 1000]} />
              <Tooltip contentStyle={{ background: 'var(--color-raised)', border: 'none', borderRadius: 12, color: 'var(--color-ink)' }}
                labelStyle={{ color: 'var(--color-dim)' }} formatter={(v) => [String(v), 'Score']} />
              <Line type="monotone" dataKey="overall" stroke="var(--color-accent)" strokeWidth={3} dot={{ r: 3, fill: 'var(--color-accent)' }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <SectionLabel>By Area</SectionLabel>
      <Card className="space-y-3" data-testid="area-breakdown">
        {AREAS.map((a) => (
          <div key={a}>
            <div className="flex justify-between text-sm font-extrabold mb-1">
              <span>{AREA_INFO[a].name}</span>
              <span style={{ color: AREA_INFO[a].color }}>{areas[a]?.score ?? '–'}</span>
            </div>
            <ProgressBar value={(areas[a]?.score ?? 0) / 1000} color={AREA_INFO[a].color} label={AREA_INFO[a].name} />
          </div>
        ))}
      </Card>

      <SectionLabel>Personal Bests</SectionLabel>
      <Card className="divide-y divide-line !py-1" data-testid="bests">
        {GAME_LIST.filter((g) => g.id !== 'decks').map((g) => {
          const st = games[g.id]
          return (
            <div key={g.id} className="flex justify-between py-2.5">
              <span className="font-bold">{g.title}</span>
              <span className="font-extrabold text-dim">
                {st ? <>Now Lv {st.level} · peak <span className="text-ink">Lv {st.peak}</span> · {st.plays} {st.plays === 1 ? 'play' : 'plays'}</> : 'Not played'}
              </span>
            </div>
          )
        })}
        <div className="flex justify-between py-2.5">
          <span className="font-bold">Longest streak</span>
          <span className="font-extrabold">{streak.best} {streak.best === 1 ? 'day' : 'days'}</span>
        </div>
      </Card>

      <SectionLabel>Last {WEEKS} Weeks</SectionLabel>
      <Card data-testid="heatmap">
        <div className="grid grid-flow-col grid-rows-7 gap-1 justify-start" role="img" aria-label={`Trained on ${trainedDays.size} days in the last ${WEEKS} weeks`}>
          {Array.from({ length: WEEKS * 7 }, (_, i) => {
            const d = addDays(day, i - (WEEKS * 7 - 1))
            const on = trainedDays.has(d)
            return <span key={d} title={d} className="w-4.5 h-4.5 rounded-[5px]" style={{ background: on ? 'var(--color-accent)' : 'var(--color-raised)' }} />
          })}
        </div>
      </Card>
    </div>
  )
}
