import {describe, expect, it, vi} from 'vitest'
import {screen, within} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {de as deLocale, enUS} from 'date-fns/locale'
import {dateRangePicker as dateRangePickerDe} from '../i18n/de/dateRangePicker'
import type {FieldDateRange} from '../lib/fields'
import {DateRangePicker, defaultDateRangePresets, type DateRangePickerLabels} from './DateRangePicker'

const EMPTY: FieldDateRange = {from: null, to: null}
// Wednesday.
const reference = new Date(2026, 4, 20)
const german = {locale: 'de-DE', dateLocale: deLocale, messages: {dateRangePicker: dateRangePickerDe}}

const presetLabels: Pick<DateRangePickerLabels, 'today' | 'thisWeek' | 'nextWeek' | 'lastWeek' | 'thisMonth' | 'lastMonth' | 'thisQuarter' | 'thisYear' | 'last30Days'> = {
  today: 'Today',
  thisWeek: 'This week',
  nextWeek: 'Next week',
  lastWeek: 'Last week',
  thisMonth: 'This month',
  lastMonth: 'Last month',
  thisQuarter: 'This quarter',
  thisYear: 'This year',
  last30Days: 'Last 30 days',
}

function rangesOf(today: Date, weekStartsOn?: 0 | 1 | 6): Record<string, FieldDateRange> {
  return Object.fromEntries(defaultDateRangePresets(presetLabels, weekStartsOn).map(p => [p.id, p.range(today)]))
}

function trigger(): HTMLElement {
  return document.querySelector('button[aria-haspopup="dialog"]') as HTMLElement
}

function day(name: RegExp): HTMLElement {
  return screen.getAllByRole('button', {name}).filter(el => el.closest('td'))[0]
}

/** The day numbers of the highlighted cells of the open calendar. */
function highlighted(): string[] {
  return Array.from(document.querySelectorAll('td[aria-selected="true"]')).map(cell => cell.textContent ?? '')
}

describe('defaultDateRangePresets', () => {
  it('lists the nine presets with their labels', () => {
    expect(defaultDateRangePresets(presetLabels).map(p => [p.id, p.label])).toEqual([
      ['today', 'Today'],
      ['thisWeek', 'This week'],
      ['nextWeek', 'Next week'],
      ['lastWeek', 'Last week'],
      ['thisMonth', 'This month'],
      ['lastMonth', 'Last month'],
      ['thisQuarter', 'This quarter'],
      ['thisYear', 'This year'],
      ['last30Days', 'Last 30 days'],
    ])
  })

  it('computes the ranges in the middle of a month, weeks starting on Monday', () => {
    expect(rangesOf(reference)).toEqual({
      today: {from: '2026-05-20', to: '2026-05-20'},
      thisWeek: {from: '2026-05-18', to: '2026-05-24'},
      nextWeek: {from: '2026-05-25', to: '2026-05-31'},
      lastWeek: {from: '2026-05-11', to: '2026-05-17'},
      thisMonth: {from: '2026-05-01', to: '2026-05-31'},
      lastMonth: {from: '2026-04-01', to: '2026-04-30'},
      thisQuarter: {from: '2026-04-01', to: '2026-06-30'},
      thisYear: {from: '2026-01-01', to: '2026-12-31'},
      last30Days: {from: '2026-04-21', to: '2026-05-20'},
    })
  })

  it('starts weeks on Sunday when asked to', () => {
    const ranges = rangesOf(reference, 0)
    expect(ranges.thisWeek).toEqual({from: '2026-05-17', to: '2026-05-23'})
    expect(ranges.lastWeek).toEqual({from: '2026-05-10', to: '2026-05-16'})
  })

  it('crosses the year boundary on the first day of the year', () => {
    expect(rangesOf(new Date(2026, 0, 1))).toEqual({
      today: {from: '2026-01-01', to: '2026-01-01'},
      thisWeek: {from: '2025-12-29', to: '2026-01-04'},
      nextWeek: {from: '2026-01-05', to: '2026-01-11'},
      lastWeek: {from: '2025-12-22', to: '2025-12-28'},
      thisMonth: {from: '2026-01-01', to: '2026-01-31'},
      lastMonth: {from: '2025-12-01', to: '2025-12-31'},
      thisQuarter: {from: '2026-01-01', to: '2026-03-31'},
      thisYear: {from: '2026-01-01', to: '2026-12-31'},
      last30Days: {from: '2025-12-03', to: '2026-01-01'},
    })
  })

  it('ends the quarter and the year on the last day of the year', () => {
    const ranges = rangesOf(new Date(2026, 11, 31))
    expect(ranges.thisQuarter).toEqual({from: '2026-10-01', to: '2026-12-31'})
    expect(ranges.lastMonth).toEqual({from: '2026-11-01', to: '2026-11-30'})
    expect(ranges.thisWeek).toEqual({from: '2026-12-28', to: '2027-01-03'})
  })

  it('handles the leap day and the second quarter boundary', () => {
    const leap = rangesOf(new Date(2028, 2, 1))
    expect(leap.lastMonth).toEqual({from: '2028-02-01', to: '2028-02-29'})
    expect(leap.last30Days).toEqual({from: '2028-02-01', to: '2028-03-01'})
    expect(rangesOf(new Date(2026, 6, 1)).thisQuarter).toEqual({from: '2026-07-01', to: '2026-09-30'})
  })
})

describe('DateRangePicker', () => {
  it('shows the placeholder for an empty range', () => {
    renderWithUi(<DateRangePicker value={EMPTY} onChange={() => {}} />)
    expect(trigger()).toHaveTextContent('Pick a date range…')
  })

  it('names the trigger by its aria-label and then the range it shows', () => {
    renderWithUi(<DateRangePicker value={{from: '2026-05-19', to: '2026-06-02'}} onChange={() => {}} referenceDate={reference} aria-label="Span" />)
    expect(screen.getByRole('button', {name: 'Span May 19, 2026 – June 2, 2026'})).toBeInTheDocument()
  })

  it('shows from – to for a manual range', () => {
    renderWithUi(<DateRangePicker value={{from: '2026-05-19', to: '2026-06-02'}} onChange={() => {}} referenceDate={reference} />)
    expect(trigger()).toHaveTextContent('May 19, 2026 – June 2, 2026')
  })

  it('shows an open end while only from is set', () => {
    renderWithUi(<DateRangePicker value={{from: '2026-05-19', to: null}} onChange={() => {}} referenceDate={reference} />)
    expect(trigger()).toHaveTextContent('May 19, 2026 – …')
  })

  it('shows the preset label when the range equals a preset', () => {
    renderWithUi(<DateRangePicker value={{from: '2026-05-01', to: '2026-05-31'}} onChange={() => {}} referenceDate={reference} />)
    expect(trigger()).toHaveTextContent('This month')
  })

  it('applies a preset, reports both dates and closes', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<DateRangePicker value={EMPTY} onChange={onChange} referenceDate={reference} />)
    await user.click(trigger())
    const group = screen.getByRole('group', {name: 'Quick ranges'})
    expect(within(group).getAllByRole('button')).toHaveLength(9)
    await user.click(within(group).getByRole('button', {name: 'Last month'}))
    expect(onChange).toHaveBeenCalledWith({from: '2026-04-01', to: '2026-04-30'})
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
  })

  // The reference date is Wednesday, 20 May 2026.
  it('computes every default preset', () => {
    const sunday = Object.fromEntries(defaultDateRangePresets(presetLabels, 0).map(preset => [preset.id, preset.range(reference)]))
    expect(sunday).toEqual({
      today: {from: '2026-05-20', to: '2026-05-20'},
      thisWeek: {from: '2026-05-17', to: '2026-05-23'},
      nextWeek: {from: '2026-05-24', to: '2026-05-30'},
      lastWeek: {from: '2026-05-10', to: '2026-05-16'},
      thisMonth: {from: '2026-05-01', to: '2026-05-31'},
      lastMonth: {from: '2026-04-01', to: '2026-04-30'},
      thisQuarter: {from: '2026-04-01', to: '2026-06-30'},
      thisYear: {from: '2026-01-01', to: '2026-12-31'},
      last30Days: {from: '2026-04-21', to: '2026-05-20'},
    })
    const monday = Object.fromEntries(defaultDateRangePresets(presetLabels, 1).map(preset => [preset.id, preset.range(reference)]))
    expect(monday.thisWeek).toEqual({from: '2026-05-18', to: '2026-05-24'})
    expect(monday.lastWeek).toEqual({from: '2026-05-11', to: '2026-05-17'})
  })

  it('applies a preset from the list with the week start of the date locale (Sunday for en-US)', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<DateRangePicker value={EMPTY} onChange={onChange} referenceDate={reference} />, {dateLocale: enUS})
    await user.click(trigger())
    await user.click(screen.getByRole('button', {name: presetLabels.thisWeek}))
    expect(onChange).toHaveBeenCalledWith({from: '2026-05-17', to: '2026-05-23'})
  })

  it('starts weeks on Monday with the German date locale and labels', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<DateRangePicker value={EMPTY} onChange={onChange} referenceDate={reference} />, {providers: german})
    expect(trigger()).toHaveTextContent('Zeitraum wählen…')
    await user.click(trigger())
    await user.click(screen.getByRole('button', {name: 'Diese Woche'}))
    expect(onChange).toHaveBeenCalledWith({from: '2026-05-18', to: '2026-05-24'})
  })

  it('marks the matching preset as pressed', async () => {
    const {user} = renderWithUi(
      <DateRangePicker value={{from: '2026-05-20', to: '2026-05-20'}} onChange={() => {}} referenceDate={reference} />,
    )
    await user.click(trigger())
    expect(screen.getByRole('button', {name: 'Today', pressed: true})).toBeInTheDocument()
  })

  it('picks a manual range: from first, then to, which closes the popover', async () => {
    const onChange = vi.fn()
    const {user, rerender} = renderWithUi(<DateRangePicker value={EMPTY} onChange={onChange} referenceDate={reference} />)
    await user.click(trigger())
    expect(screen.getAllByRole('grid')).toHaveLength(2)
    await user.click(day(/12 May 2026/))
    expect(onChange).toHaveBeenLastCalledWith({from: '2026-05-12', to: null})
    expect(screen.getAllByRole('grid')).toHaveLength(2)

    rerender(<DateRangePicker value={{from: '2026-05-12', to: null}} onChange={onChange} referenceDate={reference} />)
    await user.click(day(/3 June 2026/))
    expect(onChange).toHaveBeenLastCalledWith({from: '2026-05-12', to: '2026-06-03'})
    expect(screen.queryByRole('grid')).not.toBeInTheDocument()
  })

  it('highlights the value, not the clicks, when the parent keeps the value', async () => {
    const {user} = renderWithUi(
      <DateRangePicker value={{from: '2026-05-12', to: '2026-05-14'}} onChange={() => {}} referenceDate={reference} />,
    )
    await user.click(trigger())
    expect(highlighted()).toEqual(['12', '13', '14'])
    await user.click(day(/20 May 2026/))
    expect(highlighted()).toEqual(['12', '13', '14'])
  })

  it('highlights only the start while the range is open, whatever is clicked before it', async () => {
    const {user} = renderWithUi(
      <DateRangePicker value={{from: '2026-05-12', to: null}} onChange={() => {}} referenceDate={reference} />,
    )
    await user.click(trigger())
    expect(highlighted()).toEqual(['12'])
    await user.click(day(/5 May 2026/))
    expect(highlighted()).toEqual(['12'])
  })

  it('moves the highlight when the value changes', async () => {
    const {user, rerender} = renderWithUi(
      <DateRangePicker value={{from: '2026-05-12', to: null}} onChange={() => {}} referenceDate={reference} />,
    )
    await user.click(trigger())
    rerender(<DateRangePicker value={{from: '2026-05-20', to: '2026-05-22'}} onChange={() => {}} referenceDate={reference} />)
    expect(highlighted()).toEqual(['20', '21', '22'])
  })

  it('names the today and selected day buttons with the label texts', async () => {
    const {user} = renderWithUi(
      <DateRangePicker value={{from: '2026-05-20', to: '2026-05-21'}} onChange={() => {}} referenceDate={reference} />,
      {providers: german},
    )
    await user.click(trigger())
    expect(screen.getByRole('button', {name: /^Heute, .*20 Mai 2026, ausgewählt$/})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: /21 Mai 2026, ausgewählt$/})).toBeInTheDocument()
    expect(screen.queryByRole('button', {name: /Today|, selected/})).not.toBeInTheDocument()
  })

  it('restarts the range when the second click is before from', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(
      <DateRangePicker value={{from: '2026-05-12', to: null}} onChange={onChange} referenceDate={reference} />,
    )
    await user.click(trigger())
    await user.click(day(/5 May 2026/))
    expect(onChange).toHaveBeenLastCalledWith({from: '2026-05-05', to: null})
    expect(screen.getAllByRole('grid')).toHaveLength(2)
  })

  it('starts a new range when a complete range is open', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(
      <DateRangePicker value={{from: '2026-05-12', to: '2026-05-14'}} onChange={onChange} referenceDate={reference} />,
    )
    await user.click(trigger())
    await user.click(day(/20 May 2026/))
    expect(onChange).toHaveBeenLastCalledWith({from: '2026-05-20', to: null})
  })

  it('clears with the X button without opening the popover', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<DateRangePicker value={{from: '2026-05-12', to: '2026-05-14'}} onChange={onChange} />)
    await user.click(screen.getByRole('button', {name: 'Clear range'}))
    expect(onChange).toHaveBeenCalledWith({from: null, to: null})
    expect(screen.queryByRole('grid')).not.toBeInTheDocument()
  })

  it('names the popover', async () => {
    const {user} = renderWithUi(<DateRangePicker value={EMPTY} onChange={() => {}} referenceDate={reference} />)
    await user.click(trigger())
    expect(screen.getByRole('dialog', {name: 'Date range'})).toBeInTheDocument()
  })

  it('names the popover with the German labels', async () => {
    const {user} = renderWithUi(<DateRangePicker value={EMPTY} onChange={() => {}} referenceDate={reference} />, {providers: german})
    await user.click(trigger())
    expect(screen.getByRole('dialog', {name: 'Zeitraum'})).toBeInTheDocument()
  })

  it('keeps the clear button outside the trigger button', () => {
    renderWithUi(<DateRangePicker value={{from: '2026-05-12', to: '2026-05-14'}} onChange={() => {}} />)
    const clear = screen.getByRole('button', {name: 'Clear range'})
    expect(trigger()).not.toContainElement(clear)
    expect(clear.closest('button[aria-haspopup="dialog"]')).toBeNull()
  })

  it('puts the visible day number into the name of each day button', async () => {
    const {user} = renderWithUi(<DateRangePicker value={EMPTY} onChange={() => {}} referenceDate={reference} />)
    await user.click(trigger())
    const days = screen.getAllByRole('button').filter(el => el.closest('td'))
    expect(days.length).toBeGreaterThan(50)
    for (const button of days) {
      expect(button.getAttribute('aria-label')!.split(/[ ,]+/)).toContain(button.textContent)
    }
  })

  it('offers no clear button when clearable is false or the range is empty', () => {
    const {rerender} = renderWithUi(<DateRangePicker value={{from: '2026-05-12', to: '2026-05-14'}} onChange={() => {}} clearable={false} />)
    expect(screen.queryByRole('button', {name: 'Clear range'})).not.toBeInTheDocument()
    rerender(<DateRangePicker value={EMPTY} onChange={() => {}} />)
    expect(screen.queryByRole('button', {name: 'Clear range'})).not.toBeInTheDocument()
  })

  it('disables days and presets outside min and max', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(
      <DateRangePicker value={EMPTY} onChange={onChange} referenceDate={reference} min="2026-05-10" max="2026-05-25" />,
    )
    await user.click(trigger())
    expect(day(/9 May 2026/)).toBeDisabled()
    expect(day(/26 May 2026/)).toBeDisabled()
    expect(day(/10 May 2026/)).toBeEnabled()
    expect(screen.getByRole('button', {name: 'This month'})).toBeDisabled()
    expect(screen.getByRole('button', {name: 'Today'})).toBeEnabled()
    await user.click(screen.getByRole('button', {name: 'This month'}))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('uses custom presets instead of the defaults', async () => {
    const onChange = vi.fn()
    const presets = [{id: 'sprint', label: 'Sprint', range: () => ({from: '2026-05-04', to: '2026-05-15'})}]
    const {user} = renderWithUi(<DateRangePicker value={EMPTY} onChange={onChange} presets={presets} referenceDate={reference} />)
    await user.click(trigger())
    const group = screen.getByRole('group', {name: 'Quick ranges'})
    expect(within(group).getAllByRole('button')).toHaveLength(1)
    await user.click(within(group).getByRole('button', {name: 'Sprint'}))
    expect(onChange).toHaveBeenCalledWith({from: '2026-05-04', to: '2026-05-15'})
  })

  it('hides the preset column for an empty preset list', async () => {
    const {user} = renderWithUi(<DateRangePicker value={EMPTY} onChange={() => {}} presets={[]} referenceDate={reference} />)
    await user.click(trigger())
    expect(screen.queryByRole('group')).not.toBeInTheDocument()
  })

  it('does not open when disabled', async () => {
    const {user} = renderWithUi(<DateRangePicker value={EMPTY} onChange={() => {}} disabled />)
    expect(trigger()).toBeDisabled()
    await user.click(trigger())
    expect(screen.queryByRole('grid')).not.toBeInTheDocument()
  })

  it('follows the density tier without size and uses fixed heights with size', () => {
    const {rerender} = renderWithUi(<DateRangePicker value={EMPTY} onChange={() => {}} />)
    expect(trigger()).toHaveClass('h-field', 'w-full')
    rerender(<DateRangePicker value={EMPTY} onChange={() => {}} size="sm" />)
    expect(trigger()).toHaveClass('h-8', 'w-auto')
  })

  it('opens on mount with defaultOpen', () => {
    renderWithUi(<DateRangePicker value={EMPTY} onChange={() => {}} referenceDate={reference} defaultOpen />)
    expect(screen.getByRole('group', {name: 'Quick ranges'})).toBeInTheDocument()
  })

  it('reads in the text step of the other field triggers (field-shell: body-sm)', () => {
    renderWithUi(<DateRangePicker value={{from: null, to: null}} onChange={() => {}} aria-label="Span" size="lg" />)
    const trigger = screen.getByRole('button', {name: /^Span/})
    expect(trigger).toHaveClass('body-sm')
    expect(trigger).not.toHaveClass('body')
  })
})
