import { describe, expect, it } from 'vitest'
import { MAX_GAP, viewportGap } from './viewport'

const base = { standalone: true, screenW: 402, screenH: 874, vpW: 402 }

describe('viewportGap (R37)', () => {
  it('measures the short-viewport gap in iOS Home Screen mode', () => {
    expect(viewportGap({ ...base, vpH: 812 })).toBe(62)
  })
  it('is 0 when the viewport fills the screen', () => {
    expect(viewportGap({ ...base, vpH: 874 })).toBe(0)
  })
  it('is 0 in a browser tab', () => {
    expect(viewportGap({ ...base, standalone: false, vpH: 700 })).toBe(0)
  })
  it('uses the short screen side in landscape', () => {
    expect(viewportGap({ ...base, vpW: 874, vpH: 402 })).toBe(0)
    expect(viewportGap({ ...base, vpW: 874, vpH: 380 })).toBe(22)
  })
  it('ignores gaps too large to be this bug', () => {
    expect(viewportGap({ ...base, vpH: 874 - MAX_GAP - 1 })).toBe(0)
  })
})
