/**
 * Workaround for iOS Home Screen web apps (status bar "black-translucent", viewport-fit=cover).
 * On recent iOS versions the layout viewport there can be shorter than the screen by the status bar
 * height, so anything fixed to `bottom: 0` (tab bar, sheets) floats above the real bottom edge with
 * an empty band under it. We measure that gap and expose it as `--vp-gap`; bottom-anchored layers
 * use `bottom: calc(-1 * var(--vp-gap))` to sit on the real edge. Where there is no bug the gap is 0.
 */

/** Largest gap we trust. Anything bigger means a measurement we do not understand, so we leave layout alone. */
export const MAX_GAP = 120

/**
 * Pure: the gap in CSS px between the full screen height and where `bottom: 0` really lands.
 * `vpH` must be the bottom edge of a fixed probe, not documentElement.clientHeight: on iOS the two differ.
 */
export function viewportGap(o: { standalone: boolean; screenW: number; screenH: number; vpW: number; vpH: number }): number {
  if (!o.standalone) return 0
  // iOS reports screen size in portrait regardless of rotation, so pick the side that matches the viewport.
  const landscape = o.vpW > o.vpH
  const full = landscape ? Math.min(o.screenW, o.screenH) : Math.max(o.screenW, o.screenH)
  const gap = Math.round(full - o.vpH)
  return gap > 0 && gap <= MAX_GAP ? gap : 0
}

/** Where a `position: fixed; bottom: 0` element actually ends, measured with a hidden zero-height probe. */
function fixedBottomEdge(): number {
  const probe = document.createElement('div')
  probe.setAttribute('aria-hidden', 'true')
  probe.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:0;visibility:hidden;pointer-events:none'
  document.body.appendChild(probe)
  const edge = probe.getBoundingClientRect().bottom
  probe.remove()
  return edge
}

/** Only iOS has `navigator.standalone`; Android standalone apps exclude system bars on purpose, so they are left alone. */
export function watchViewportGap(): void {
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
  if (!standalone) return
  const root = document.documentElement
  const update = () => {
    const gap = viewportGap({ standalone, screenW: screen.width, screenH: screen.height, vpW: root.clientWidth, vpH: fixedBottomEdge() })
    root.style.setProperty('--vp-gap', `${gap}px`)
  }
  update()
  // iOS can settle the viewport a moment after launch or resume, so measure again.
  for (const ms of [300, 1000]) setTimeout(update, ms)
  addEventListener('resize', update)
  addEventListener('orientationchange', update)
  addEventListener('pageshow', update)
  document.addEventListener('visibilitychange', update)
}
