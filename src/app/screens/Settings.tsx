import type React from 'react'
import { useRef, useState } from 'react'
import { pickData, TEXT_SIZES, textSizeIndex, useStore, type Data, type Settings as SettingsT } from '../../store/store'
import { downloadBackup, parseBackup } from '../../lib/backup'
import { Button, Card, ScreenHeader, SectionLabel, Sheet } from '../../ui/ui'
import { Field } from './Decks'

export function Settings({ onAbout }: { onAbout: () => void }) {
  const settings = useStore((s) => s.settings)
  const profile = useStore((s) => s.profile)
  const { setSettings, setProfile, replaceAll, resetAll } = useStore.getState()
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [pending, setPending] = useState<Data | null>(null)

  const onFile = async (f: File | undefined) => {
    if (!f) return
    try {
      setPending(parseBackup(await f.text()))
      setMsg(null)
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message + ' Nothing was changed.' })
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div data-testid="screen-settings">
      <ScreenHeader><h1 className="font-display text-3xl font-bold">Settings</h1></ScreenHeader>

      <SectionLabel>Profile</SectionLabel>
      <Card>
        <Field label="Your name" value={profile.name} onChange={(v) => setProfile({ name: v })} testId="settings-name" />
      </Card>

      <SectionLabel>Workout</SectionLabel>
      <Card>
        <div className="font-extrabold mb-2" id="len-label">Games per workout</div>
        <Segmented<SettingsT['sessionLength']>
          labelledBy="len-label" testId="session-length"
          options={[[2, '2 · 5 min'], [3, '3 · 10 min'], [5, '5 · 15 min']]}
          value={settings.sessionLength} onChange={(v) => setSettings({ sessionLength: v })} />
        <p className="text-sm text-dim font-semibold mt-2">Flashcards are added on top of the games on days you have cards to learn or review.</p>
      </Card>

      <SectionLabel>Display</SectionLabel>
      <Card className="mb-3">
        <TextSizeSlider value={textSizeIndex(settings.textSize)} onChange={(i) => setSettings({ textSize: TEXT_SIZES[i].id })} />
      </Card>
      <Card>
        <div className="font-extrabold mb-2" id="motion-label">Reduce motion</div>
        <Segmented<SettingsT['reducedMotion']>
          labelledBy="motion-label" testId="reduced-motion"
          options={[['system', 'System'], ['on', 'On'], ['off', 'Off']]}
          value={settings.reducedMotion} onChange={(v) => setSettings({ reducedMotion: v })} />
      </Card>

      <SectionLabel>Your Data</SectionLabel>
      <Card>
        <p className="text-sm text-dim font-semibold mb-3">Everything is stored only on this device. Export a backup to keep it safe or move it to another device.</p>
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => downloadBackup(pickData(useStore.getState()))} data-testid="export">Export</Button>
          <Button variant="secondary" className="flex-1" onClick={() => fileRef.current?.click()} data-testid="import">Import</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onFile(e.target.files?.[0])} data-testid="import-file" />
        </div>
        {msg && <p role="status" className={`mt-3 text-sm font-bold ${msg.ok ? 'text-good' : 'text-bad'}`} data-testid="import-msg">{msg.text}</p>}
      </Card>

      <SectionLabel>About</SectionLabel>
      <Card className="!p-0">
        <button className="press w-full text-left p-4 min-h-11 font-extrabold" onClick={onAbout} data-testid="open-about">How Memorize Works</button>
      </Card>

      <Button variant="danger" className="w-full mt-6" onClick={() => setResetOpen(true)} data-testid="reset">Reset All Data</Button>
      <p className="mt-6 text-center text-xs text-dim font-semibold" data-testid="build-label">Version {typeof __BUILD__ === 'string' ? __BUILD__ : 'dev'}</p>

      <Sheet open={pending !== null} title="Replace Your Data?" onClose={() => setPending(null)}>
        <p className="text-dim font-semibold mb-5">
          The backup has {pending?.sessions.length} sessions and {pending?.cards.length} cards. Importing replaces everything on this device
          (now {useStore.getState().sessions.length} sessions and {useStore.getState().cards.length} cards). This cannot be undone.
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => setPending(null)}>Cancel</Button>
          <Button className="flex-1" data-testid="import-confirm" onClick={() => {
            if (!pending) return
            replaceAll(pending)
            setMsg({ ok: true, text: `Restored ${pending.sessions.length} sessions and ${pending.cards.length} cards.` })
            setPending(null)
          }}>Replace</Button>
        </div>
      </Sheet>

      <Sheet open={resetOpen} title="Reset All Data?" onClose={() => setResetOpen(false)}>
        <p className="text-dim font-semibold mb-5">This deletes your scores, history, decks and cards from this device. It cannot be undone. Export a backup first if you might want it back.</p>
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => setResetOpen(false)}>Cancel</Button>
          <Button className="flex-1 !bg-bad" onClick={() => { resetAll(); setResetOpen(false) }} data-testid="reset-confirm">Delete Everything</Button>
        </div>
      </Sheet>
    </div>
  )
}

/** Native range input so it gets arrow keys, touch dragging and screen-reader support for free. */
function TextSizeSlider({ value, onChange }: { value: number; onChange: (i: number) => void }) {
  const last = TEXT_SIZES.length - 1
  return (
    <div data-testid="text-size">
      <div className="flex items-baseline justify-between mb-2">
        <label htmlFor="text-size-input" className="font-extrabold">Text Size</label>
        <span className="text-sm font-extrabold text-accent" data-testid="text-size-value">{TEXT_SIZES[value].label}</span>
      </div>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="text-xs font-extrabold text-dim">A</span>
        {/* Track, fill and stop lines are drawn behind a transparent range input, so only its thumb shows.
            Positions use the same thumb inset as .size-slider so each line sits under the thumb's centre at that stop. */}
        <div className="size-slider relative flex-1" style={{ '--stop': value / last } as React.CSSProperties}>
          <div aria-hidden="true" className="size-slider-track" />
          {TEXT_SIZES.map((t, i) => (
            <div key={t.id} aria-hidden="true" data-testid="text-size-stop"
              className={`size-slider-stop ${i <= value ? 'is-on' : ''}`} style={{ '--at': i / last } as React.CSSProperties} />
          ))}
          <input id="text-size-input" type="range" min={0} max={last} step={1} value={value}
            aria-valuetext={TEXT_SIZES[value].label}
            onChange={(e) => onChange(Number(e.target.value))}
            className="relative w-full min-h-11 cursor-pointer" />
        </div>
        <span aria-hidden="true" className="text-xl font-extrabold text-dim">A</span>
      </div>
    </div>
  )
}

function Segmented<T extends string | number>({ options, value, onChange, labelledBy, testId }: {
  options: [T, string][]; value: T; onChange: (v: T) => void; labelledBy: string; testId?: string
}) {
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="grid gap-1 p-1 rounded-2xl bg-black/30" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }} data-testid={testId}>
      {options.map(([v, label], i) => (
        <button key={String(v)} role="radio" aria-checked={v === value} onClick={() => onChange(v)}
          tabIndex={v === value ? 0 : -1}
          onKeyDown={(e) => {
            const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
            if (!d) return
            e.preventDefault()
            const n = (i + d + options.length) % options.length
            onChange(options[n][0])
            ;(e.currentTarget.parentElement?.children[n] as HTMLElement | undefined)?.focus()
          }}
          className={`press min-h-11 rounded-xl text-sm font-extrabold ${v === value ? 'bg-accent text-on-accent' : 'text-dim'}`}>
          {label}
        </button>
      ))}
    </div>
  )
}
