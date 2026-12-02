import { useStore } from '../../store/store'
import { AREAS, AREA_INFO, type GameId } from '../../engine/types'
import { GAMES, GAMES_BY_AREA } from '../../games/registry'
import { Card, ScreenHeader, SectionLabel } from '../../ui/ui'
import { IconPlay } from '../../ui/icons'

export function Games({ onPlay, onDecks }: { onPlay: (id: GameId) => void; onDecks: () => void }) {
  const games = useStore((s) => s.games)
  return (
    <div data-testid="screen-games">
      <ScreenHeader><h1 className="font-display text-3xl font-bold">Games</h1></ScreenHeader>
      <p className="text-dim font-bold mt-3">Free play. Results count toward your scores.</p>
      {AREAS.map((a) => (
        <section key={a}>
          <SectionLabel>{AREA_INFO[a].name}</SectionLabel>
          <div className="space-y-3">
            {GAMES_BY_AREA[a].map((id) => {
              const g = GAMES[id]
              const st = games[id]
              const level = st?.level ?? 1
              return (
                <Card key={id} className="!p-0">
                  <button className="press w-full text-left p-4 flex items-center gap-3 min-h-11"
                    onClick={(e) => { if (e.detail >= 2) return; if (id === 'decks') onDecks(); else onPlay(id) }} data-testid={`play-${id}`}>
                    <span className="w-11 h-11 rounded-2xl grid place-items-center shrink-0"
                      style={{ background: `color-mix(in srgb, ${AREA_INFO[a].color} 22%, transparent)`, color: AREA_INFO[a].color }}>
                      <IconPlay size={18} />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-display text-lg font-semibold">{g.title}</span>
                      <span className="block text-sm text-dim font-bold">{g.blurb}</span>
                      {id !== 'decks' && (
                        <span className="block text-sm font-bold mt-0.5" style={{ color: AREA_INFO[a].color }}>
                          Level {level} · {g.describe(level)}{st ? ` · best ${st.peak}` : ''}
                        </span>
                      )}
                    </span>
                  </button>
                </Card>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
