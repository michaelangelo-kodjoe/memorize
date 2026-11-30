import { emptyData, type Data } from '../store/store'

export interface BackupFile {
  app: 'memorize'
  version: 1
  exportedAt: string
  data: Data
}

export function makeBackup(data: Data): BackupFile {
  return { app: 'memorize', version: 1, exportedAt: new Date().toISOString(), data }
}

/** Parse and validate a backup. Throws an Error with a user-readable message. */
export function parseBackup(text: string): Data {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('This file is not valid JSON.')
  }
  const b = raw as Partial<BackupFile>
  if (!b || b.app !== 'memorize' || typeof b.data !== 'object' || b.data === null) {
    throw new Error('This is not a Memorize backup file.')
  }
  const d = b.data as Partial<Data>
  const arrays: (keyof Data)[] = ['sessions', 'decks', 'cards']
  for (const k of arrays) {
    if (!Array.isArray(d[k])) throw new Error(`Backup is missing "${k}".`)
  }
  if (typeof d.profile !== 'object' || typeof d.settings !== 'object' || !d.profile || !d.settings) {
    throw new Error('Backup is missing profile or settings.')
  }
  const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null
  const str = (x: unknown) => typeof x === 'string'
  const num = (x: unknown) => typeof x === 'number' && Number.isFinite(x)
  if (!d.sessions!.every((x) => isObj(x) && str(x.day) && Array.isArray(x.results))) throw new Error('Backup has a damaged session.')
  if (!d.decks!.every((x) => isObj(x) && str(x.id) && str(x.name))) throw new Error('Backup has a damaged deck.')
  if (!d.cards!.every((x) => isObj(x) && str(x.id) && str(x.deckId) && str(x.front) && str(x.back) && str(x.due) && num(x.ease) && num(x.interval))) {
    throw new Error('Backup has a damaged card.')
  }
  const base = emptyData()
  return {
    ...base,
    ...d,
    version: 1,
    profile: { ...base.profile, ...d.profile },
    settings: { ...base.settings, ...d.settings },
    streak: { ...base.streak, ...d.streak },
    games: d.games ?? {},
    areas: d.areas ?? {},
  } as Data
}

export function downloadBackup(data: Data) {
  const blob = new Blob([JSON.stringify(makeBackup(data), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `memorize-backup-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
