import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { IconBack, IconClose } from './icons'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

export function Button({
  variant = 'primary', className = '', children, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const v = {
    primary: 'bg-accent text-on-accent font-extrabold',
    secondary: 'clay-raised text-ink font-bold',
    ghost: 'text-dim font-bold',
    danger: 'text-bad font-bold',
  }[variant]
  return (
    <button
      className={`press min-h-11 min-w-11 px-5 rounded-2xl text-base disabled:opacity-40 ${v} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Card({ className = '', children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`clay p-4 ${className}`} {...rest}>{children}</div>
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="text-xs font-extrabold tracking-[0.12em] uppercase text-dim mb-2 mt-6">{children}</h2>
}

/** Modal sheet with focus trap, Escape to close, and focus restore. */
export function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  // Keep the latest onClose in a ref so parent re-renders (e.g. typing in a field)
  // never re-run the open effect, which would steal focus from the field.
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const el = ref.current
    const focusables = () =>
      Array.from(el?.querySelectorAll<HTMLElement>('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])') ?? [])
        .filter((n) => !n.hasAttribute('disabled'))
    focusables()[0]?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); closeRef.current() }
      if (e.key === 'Tab') {
        const f = focusables()
        if (f.length === 0) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.() }
  }, [open])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60" onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="clay w-full max-w-md max-h-[90dvh] overflow-y-auto p-5 safe-bottom rounded-b-none sm:rounded-b-[20px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl font-semibold">{title}</h2>
          <button className="press min-h-11 min-w-11 grid place-items-center text-dim" onClick={onClose} aria-label="Close">
            <IconClose />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function ProgressBar({ value, color = 'var(--color-accent)', label }: { value: number; color?: string; label?: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <div className="h-2 rounded-full bg-black/30 overflow-hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: color }} />
    </div>
  )
}

/** Space the top bars reserve above their content: the status bar (or 12px), plus the blurred strip iOS draws under it in Home Screen mode. */
const BAR_TOP = 'calc(max(12px, env(safe-area-inset-top)) + var(--edge))'

/**
 * Screen title bar, as in Lift Log: it stays at the top while the content scrolls underneath, and its own
 * solid background covers the status bar area so nothing shows cut off behind the clock.
 */
export function ScreenHeader({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <header className={`sticky top-0 z-30 -mx-4 px-4 pb-3 bg-bg border-b border-line/60 ${className}`}
      style={{ paddingTop: BAR_TOP }} data-testid="screen-header">
      {children}
    </header>
  )
}

/** Back button bar. Stays at the top while a long page scrolls, with the same status bar clearance as ScreenHeader. */
export function BackBar({ label, onBack, testId }: { label: string; onBack: () => void; testId?: string }) {
  return (
    <div className="sticky top-0 z-30 -mx-4 px-4 pb-1 bg-bg border-b border-line/60" style={{ paddingTop: BAR_TOP }} data-testid="back-bar">
      <button className="press min-h-11 -ml-2 pr-3 flex items-center gap-1 text-dim font-extrabold" onClick={onBack} data-testid={testId}>
        <IconBack size={20} /> {label}
      </button>
    </div>
  )
}
