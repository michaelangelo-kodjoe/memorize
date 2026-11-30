import { rng } from '../../engine/util'

const SKIN = ['#f5d0b5', '#e8b48f', '#d19a6f', '#a96e47', '#7c4a2d', '#5a3420']
const HAIR = ['#1f1a17', '#4a2e1f', '#8b5a2b', '#d4a24c', '#b03a2e', '#9ca3af', '#e5e7eb']
const BG = ['#2dd4bf', '#a78bfa', '#fb923c', '#38bdf8', '#f472b6', '#4ade80', '#facc15']
const SHIRT = ['#1e40af', '#be123c', '#047857', '#7c3aed', '#b45309', '#0f766e', '#334155']

/** Deterministic cartoon face from a seed; no photos, so no licensing issues. */
export function Avatar({ seed, size = 96, label = 'Face' }: { seed: number; size?: number; label?: string }) {
  const r = rng(seed)
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  const skin = pick(SKIN), hair = pick(HAIR), bg = pick(BG), shirt = pick(SHIRT)
  const hairStyle = Math.floor(r() * 5)
  const glasses = r() < 0.3
  const beard = r() < 0.25
  const earrings = r() < 0.25
  const brows = r() < 0.5
  const smile = Math.floor(r() * 3)
  const faceW = 30 + Math.floor(r() * 6)

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={label}>
      <rect width="100" height="100" rx="22" fill={bg} opacity="0.35" />
      <path d={`M18 100 Q18 76 50 74 Q82 76 82 100 Z`} fill={shirt} />
      <rect x="44" y="62" width="12" height="14" fill={skin} />
      {hairStyle === 3 && <path d="M22 50 Q20 92 32 96 L68 96 Q80 92 78 50 Z" fill={hair} />}
      <ellipse cx="50" cy="48" rx={faceW} ry="27" fill={skin} />
      {earrings && <><circle cx={50 - faceW + 1} cy="58" r="3" fill="#facc15" /><circle cx={50 + faceW - 1} cy="58" r="3" fill="#facc15" /></>}
      {hairStyle === 0 && <path d={`M${50 - faceW} 44 Q50 6 ${50 + faceW} 44 Q50 28 ${50 - faceW} 44 Z`} fill={hair} />}
      {hairStyle === 1 && <path d={`M${50 - faceW - 2} 52 Q44 8 ${50 + faceW + 2} 52 L${50 + faceW - 4} 38 Q50 30 ${50 - faceW + 4} 38 Z`} fill={hair} />}
      {hairStyle === 2 && <g fill={hair}>{[...Array(7)].map((_, i) => <circle key={i} cx={24 + i * 8.6} cy={26 + Math.abs(3 - i) * 2.4} r="9" />)}</g>}
      {hairStyle === 3 && <path d={`M${50 - faceW} 46 Q50 10 ${50 + faceW} 46 Q50 26 ${50 - faceW} 46 Z`} fill={hair} />}
      {/* style 4: bald / shaved */}
      {hairStyle === 4 && <path d={`M${50 - faceW + 3} 36 Q50 20 ${50 + faceW - 3} 36`} stroke={hair} strokeWidth="3" fill="none" opacity="0.5" />}
      {brows && <g stroke={hair} strokeWidth="3" strokeLinecap="round"><path d="M34 40 L44 39" /><path d="M56 39 L66 40" /></g>}
      <circle cx="40" cy="48" r="3.5" fill="#1f1a17" />
      <circle cx="60" cy="48" r="3.5" fill="#1f1a17" />
      {glasses && <g fill="none" stroke="#111827" strokeWidth="2.5"><circle cx="40" cy="48" r="8" /><circle cx="60" cy="48" r="8" /><path d="M48 48h4" /></g>}
      {beard && <path d={`M${50 - faceW + 5} 60 Q50 90 ${50 + faceW - 5} 60 Q50 74 ${50 - faceW + 5} 60 Z`} fill={hair} />}
      {smile === 0 && <path d="M42 62 Q50 68 58 62" stroke="#7f1d1d" strokeWidth="3" fill="none" strokeLinecap="round" />}
      {smile === 1 && <path d="M43 62 L57 62" stroke="#7f1d1d" strokeWidth="3" strokeLinecap="round" />}
      {smile === 2 && <path d="M41 60 Q50 72 59 60 Z" fill="#7f1d1d" />}
    </svg>
  )
}
