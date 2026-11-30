import { describe, expect, it } from 'vitest'
import { TEXT_SIZES, textSizeIndex } from './store'

describe('text size', () => {
  it('lists sizes smallest first with Default at 100%', () => {
    const pcts = TEXT_SIZES.map((t) => t.percent)
    expect(pcts).toEqual([...pcts].sort((a, b) => a - b))
    expect(TEXT_SIZES[textSizeIndex('default')].percent).toBe(100)
  })
  it('falls back to Default for missing or unknown values (older saved data)', () => {
    expect(textSizeIndex(undefined)).toBe(1)
    expect(textSizeIndex('huge')).toBe(1)
    expect(textSizeIndex('largest')).toBe(3)
  })
})
