// @vitest-environment node
import {describe, expect, it} from 'vitest'
import {de, enUS} from 'date-fns/locale'
import {DATE_RANGE_PRESET_IDS, dateRangePresetRanges, isoDay, resolveDateRangePreset, startOfIsoDay, weekStartOf} from './date-presets'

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

  it('resolves next week as the week after the one today lies in', () => {
    expect(resolveDateRangePreset('nextWeek', today)).toEqual({from: '2026-05-25', to: '2026-05-31'})
    expect(resolveDateRangePreset('nextWeek', today, 0)).toEqual({from: '2026-05-24', to: '2026-05-30'})
    // Across the turn of the year.
    expect(resolveDateRangePreset('nextWeek', new Date(2026, 11, 30))).toEqual({from: '2027-01-04', to: '2027-01-10'})
  })

  it('returns null for an unknown id', () => {
    expect(resolveDateRangePreset('nextDecade', today)).toBeNull()
  })

  it('reads the first day of the week from a date locale, Sunday where it names none', () => {
    expect(weekStartOf(de)).toBe(1)
    expect(weekStartOf(enUS)).toBe(0)
    expect(weekStartOf({})).toBe(0)
    expect(weekStartOf(undefined)).toBe(0)
    // What a server passes on so that it filters the week the client shows.
    expect(resolveDateRangePreset('thisWeek', today, weekStartOf(de))).toEqual({from: '2026-05-18', to: '2026-05-24'})
    expect(resolveDateRangePreset('thisWeek', today, weekStartOf(enUS))).toEqual({from: '2026-05-17', to: '2026-05-23'})
  })

  it('reads the calendar day of a moment and back', () => {
    expect(isoDay(new Date(2026, 4, 20, 23, 59))).toBe('2026-05-20')
    expect(startOfIsoDay('2026-05-20')).toEqual(new Date(2026, 4, 20))
  })
})
