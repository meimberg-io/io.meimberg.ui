// @vitest-environment node
import {describe, expect, it} from 'vitest'
import {DATE_RANGE_PRESET_IDS, dateRangePresetRanges, resolveDateRangePreset} from './date-presets'

// Wednesday.
const today = new Date(2026, 4, 20)

describe('date presets', () => {
  it('lists the presets in the order of their ids', () => {
    expect(dateRangePresetRanges().map(preset => preset.id)).toEqual([...DATE_RANGE_PRESET_IDS])
  })

  it('resolves a preset relative to today', () => {
    expect(resolveDateRangePreset('today', today)).toEqual({from: '2026-05-20', to: '2026-05-20'})
    expect(resolveDateRangePreset('lastMonth', today)).toEqual({from: '2026-04-01', to: '2026-04-30'})
    expect(resolveDateRangePreset('last30Days', today)).toEqual({from: '2026-04-21', to: '2026-05-20'})
  })

  it('starts the week on Monday unless told otherwise', () => {
    expect(resolveDateRangePreset('thisWeek', today)).toEqual({from: '2026-05-18', to: '2026-05-24'})
    expect(resolveDateRangePreset('thisWeek', today, 0)).toEqual({from: '2026-05-17', to: '2026-05-23'})
  })

  it('returns null for an unknown id', () => {
    expect(resolveDateRangePreset('nextDecade', today)).toBeNull()
  })
})
