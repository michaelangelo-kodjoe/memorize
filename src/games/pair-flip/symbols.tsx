/** 12 simple shapes with distinct colours, used as card faces. */
const COLORS = ['#2dd4bf', '#a78bfa', '#fb923c', '#38bdf8', '#fbbf24', '#f472b6', '#4ade80', '#f87171', '#c084fc', '#facc15', '#60a5fa', '#34d399']

export function Symbol({ id, size = 40 }: { id: number; size?: number }) {
  const c = COLORS[id % COLORS.length]
  const shapes = [
    <circle cx="20" cy="20" r="14" fill={c} />,
    <rect x="7" y="7" width="26" height="26" rx="4" fill={c} />,
    <polygon points="20,5 35,33 5,33" fill={c} />,
    <polygon points="20,4 36,20 20,36 4,20" fill={c} />,
    <polygon points="20,4 24.7,14.5 36,15.6 27.5,23.2 30,34.4 20,28.5 10,34.4 12.5,23.2 4,15.6 15.3,14.5" fill={c} />,
    <path d="M20 34s-14-8-14-18a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 10-14 18-14 18z" fill={c} />,
    <polygon points="12,5 28,5 36,20 28,35 12,35 4,20" fill={c} />,
    <path d="M16 5h8v11h11v8H24v11h-8V24H5v-8h11z" fill={c} />,
    <g><circle cx="20" cy="20" r="15" fill={c} /><circle cx="27" cy="14" r="11" fill="var(--color-panel)" /></g>,
    <g fill="none" stroke={c} strokeWidth="5"><circle cx="20" cy="20" r="12" /></g>,
    <path d="M4 30L20 8l16 22z M12 30l8-11 8 11z" fill={c} fillRule="evenodd" />,
    <g fill={c}><circle cx="12" cy="12" r="6" /><circle cx="28" cy="12" r="6" /><circle cx="12" cy="28" r="6" /><circle cx="28" cy="28" r="6" /></g>,
  ]
  return <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">{shapes[id % shapes.length]}</svg>
}
