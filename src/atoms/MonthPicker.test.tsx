import {describe, expect, it, vi} from 'vitest'
import {screen, within} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {de as deLocale} from 'date-fns/locale'
import {monthPicker as monthPickerDe} from '../i18n/de/monthPicker'
import {MonthPicker} from './MonthPicker'

const reference = new Date(2026, 4, 20)
const german = {locale: 'de-DE', dateLocale: deLocale, messages: {monthPicker: monthPickerDe}}

/** The picker button (with a value the clear button is a second one). */
function trigger(): HTMLElement {
  return document.querySelector('button[aria-haspopup="dialog"]') as HTMLElement
}

function cell(name: string | RegExp): HTMLElement {
  return screen.getByRole('gridcell', {name})
}

describe('MonthPicker', () => {
  it('shows the placeholder without a value and the formatted month with one', () => {
    const {rerender} = renderWithUi(<MonthPicker value={null} onChange={() => {}} data-testid="picker" />)
    expect(screen.getByTestId('picker')).toHaveTextContent('Pick a month…')
    rerender(<MonthPicker value="2026-03" onChange={() => {}} data-testid="picker" />)
    expect(screen.getByTestId('picker')).toHaveTextContent('March 2026')
  })

  it('names the trigger by its aria-label and then the month it shows', () => {
    renderWithUi(<MonthPicker value="2026-03" onChange={() => {}} aria-label="Billing month" />)
    expect(screen.getByRole('button', {name: 'Billing month March 2026'})).toHaveTextContent('March 2026')
  })

  it('prefers the placeholder prop over labels', () => {
    renderWithUi(<MonthPicker value={null} onChange={() => {}} placeholder="Billing month" labels={{placeholder: 'Ignored'}} />)
    expect(trigger()).toHaveTextContent('Billing month')
  })

  it('formats trigger and months with the German date locale', async () => {
    const {user} = renderWithUi(<MonthPicker value="2026-03" onChange={() => {}} />, {providers: german})
    expect(trigger()).toHaveTextContent('März 2026')
    await user.click(trigger())
    expect(cell('Mai 2026')).toHaveTextContent('Mai')
    expect(cell('Dez 2026')).toHaveTextContent('Dez')
    expect(screen.getByRole('button', {name: 'Vorheriges Jahr'})).toBeInTheDocument()
  })

  it('opens on the year of the value, or of the reference date without one', async () => {
    const {user, rerender} = renderWithUi(<MonthPicker value="2024-08" onChange={() => {}} />)
    await user.click(trigger())
    expect(screen.getByText('2024')).toBeInTheDocument()
    expect(cell('Aug 2024')).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{Escape}')
    rerender(<MonthPicker value={null} onChange={() => {}} referenceDate={reference} />)
    await user.click(trigger())
    expect(screen.getByText('2026')).toBeInTheDocument()
    expect(cell('May 2026')).toHaveAttribute('aria-current', 'date')
  })

  it('shows the chosen month of the current month as chosen, not under the mark of today', async () => {
    const {user} = renderWithUi(<MonthPicker value="2026-05" onChange={() => {}} referenceDate={reference} />)
    await user.click(trigger())
    expect(cell('May 2026')).toHaveAttribute('aria-current', 'date')
    expect(cell('May 2026')).toHaveClass('bg-primary', 'text-primary-foreground')
    expect(cell('May 2026')).not.toHaveClass('state-active')
  })

  it('renders twelve months in a 4x3 grid', async () => {
    const {user} = renderWithUi(<MonthPicker value={null} onChange={() => {}} referenceDate={reference} />)
    await user.click(trigger())
    expect(screen.getAllByRole('gridcell')).toHaveLength(12)
    expect(screen.getAllByRole('row')).toHaveLength(3)
    expect(screen.getAllByRole('gridcell').map(c => c.textContent).slice(0, 4)).toEqual(['Jan', 'Feb', 'Mar', 'Apr'])
  })

  it('selects a month, reports YYYY-MM and closes', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<MonthPicker value={null} onChange={onChange} referenceDate={reference} />)
    await user.click(trigger())
    await user.click(cell('Sep 2026'))
    expect(onChange).toHaveBeenCalledWith('2026-09')
    expect(screen.queryByRole('grid')).not.toBeInTheDocument()
  })

  it('changes the year with the header buttons', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<MonthPicker value={null} onChange={onChange} referenceDate={reference} />)
    await user.click(trigger())
    await user.click(screen.getByRole('button', {name: 'Next year'}))
    expect(screen.getByText('2027')).toBeInTheDocument()
    await user.click(screen.getByRole('button', {name: 'Previous year'}))
    await user.click(screen.getByRole('button', {name: 'Previous year'}))
    await user.click(cell('Jan 2025'))
    expect(onChange).toHaveBeenCalledWith('2025-01')
  })

  it('moves in the grid with arrows, crossing the year, and selects with Enter', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<MonthPicker value="2026-12" onChange={onChange} />)
    await user.click(trigger())
    expect(cell('Dec 2026')).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByText('2027')).toBeInTheDocument()
    expect(cell('Jan 2027')).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(cell('May 2027')).toHaveFocus()
    await user.keyboard('{ArrowLeft}{ArrowUp}')
    expect(cell('Dec 2026')).toHaveFocus()
    await user.keyboard('{ArrowUp}{ArrowUp}')
    expect(cell('Apr 2026')).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledWith('2026-04')
  })

  it('changes the year with PageUp and PageDown keeping the month', async () => {
    const {user} = renderWithUi(<MonthPicker value="2026-05" onChange={() => {}} />)
    await user.click(trigger())
    await user.keyboard('{PageDown}')
    expect(screen.getByText('2027')).toBeInTheDocument()
    expect(cell('May 2027')).toHaveFocus()
    await user.keyboard('{PageUp}{PageUp}')
    expect(cell('May 2025')).toHaveFocus()
  })

  it('disables months outside min and max', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<MonthPicker value="2026-05" onChange={onChange} min="2026-03" max="2026-08" />)
    await user.click(trigger())
    expect(cell('Feb 2026')).toHaveAttribute('aria-disabled', 'true')
    expect(cell('Sep 2026')).toHaveAttribute('aria-disabled', 'true')
    expect(cell('Mar 2026')).not.toHaveAttribute('aria-disabled')
    expect(cell('Aug 2026')).not.toHaveAttribute('aria-disabled')
    await user.click(cell('Feb 2026'))
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('button', {name: 'Previous year'})).toBeDisabled()
    expect(screen.getByRole('button', {name: 'Next year'})).toBeDisabled()
  })

  it('clears with the X button without opening the popover', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<MonthPicker value="2026-05" onChange={onChange} />)
    await user.click(screen.getByRole('button', {name: 'Clear month'}))
    expect(onChange).toHaveBeenCalledWith(null)
    expect(screen.queryByRole('grid')).not.toBeInTheDocument()
  })

  it('names the popover', async () => {
    const {user} = renderWithUi(<MonthPicker value={null} onChange={() => {}} />)
    await user.click(trigger())
    expect(screen.getByRole('dialog', {name: 'Month'})).toBeInTheDocument()
  })

  it('names the popover with the German labels', async () => {
    const {user} = renderWithUi(<MonthPicker value={null} onChange={() => {}} />, {providers: german})
    await user.click(trigger())
    expect(screen.getByRole('dialog', {name: 'Monat'})).toBeInTheDocument()
  })

  it('keeps the clear button outside the trigger button', () => {
    renderWithUi(<MonthPicker value="2026-05" onChange={() => {}} />)
    const clear = screen.getByRole('button', {name: 'Clear month'})
    expect(trigger()).not.toContainElement(clear)
    expect(clear.closest('button[aria-haspopup="dialog"]')).toBeNull()
  })

  it('puts the visible month text into the name of each month button', async () => {
    const {user} = renderWithUi(<MonthPicker value={null} onChange={() => {}} referenceDate={reference} />)
    await user.click(trigger())
    for (const gridcell of screen.getAllByRole('gridcell')) {
      const name = gridcell.getAttribute('aria-label') ?? ''
      expect(name.split(' ')).toContain(gridcell.textContent)
    }
  })

  it('hides the clear button when clearable is false', () => {
    renderWithUi(<MonthPicker value="2026-05" onChange={() => {}} clearable={false} />)
    expect(screen.queryByRole('button', {name: 'Clear month'})).not.toBeInTheDocument()
  })

  it('does not open when disabled', async () => {
    const {user} = renderWithUi(<MonthPicker value="2026-05" onChange={() => {}} disabled />)
    expect(trigger()).toBeDisabled()
    await user.click(trigger())
    expect(screen.queryByRole('grid')).not.toBeInTheDocument()
  })

  it('takes the field height without size and fixed heights with size', () => {
    const {rerender} = renderWithUi(<MonthPicker value={null} onChange={() => {}} data-testid="picker" />)
    expect(screen.getByTestId('picker')).toHaveClass('h-field', 'w-full')
    rerender(<MonthPicker value={null} onChange={() => {}} size="md" data-testid="picker" />)
    expect(screen.getByTestId('picker')).toHaveClass('h-7.5', 'w-auto')
  })

  it('opens on mount with defaultOpen', () => {
    renderWithUi(<MonthPicker value={null} onChange={() => {}} referenceDate={reference} defaultOpen />)
    expect(within(screen.getByRole('grid')).getAllByRole('gridcell')).toHaveLength(12)
  })

  it('reads in the text step of the other field triggers (field-shell: body-sm)', () => {
    renderWithUi(<MonthPicker value={null} onChange={() => {}} aria-label="Period" />)
    const trigger = screen.getByRole('button', {name: /^Period/})
    expect(trigger).toHaveClass('body-sm')
    expect(trigger).not.toHaveClass('body')
  })
})
