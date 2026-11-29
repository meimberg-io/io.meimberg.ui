import {render} from '@testing-library/react'
import {describe, expect, it} from 'vitest'
import {de} from '../i18n/de'
import {axeFindings} from '../internal/axe'
import {renderWithUi} from '../testing'
import {DueLabel} from './DueLabel'

// Sunday, 29 November 2026.
const TODAY = new Date(2026, 10, 29)

function label(date: string | null, options: {display?: 'relative' | 'date'} = {}) {
  const {container} = render(<DueLabel date={date} today={TODAY} {...options} />)
  return container.querySelector<HTMLElement>('[data-slot="due-label"]')
}

describe('DueLabel', () => {
  it('names how far the date is from today, up to the day after tomorrow', () => {
    expect(label('2026-11-27')).toHaveTextContent('2 days ago')
    expect(label('2026-11-28')).toHaveTextContent('yesterday')
    expect(label('2026-11-29')).toHaveTextContent('today')
    expect(label('2026-11-30')).toHaveTextContent('tomorrow')
    expect(label('2026-12-01')).toHaveTextContent('in 2 days')
  })

  it('names a later date by its day, with the year only outside this one', () => {
    expect(label('2026-12-11')).toHaveTextContent('Fri, Dec 11')
    expect(label('2027-01-04')).toHaveTextContent('Mon, Jan 4, 2027')
  })

  it('colours the date by its pressure: late and today loud, soon plain, later muted', () => {
    const late = label('2026-11-27')!
    expect(late).toHaveAttribute('data-status', 'late')
    expect(late.className).toContain('text-pressure-1-text')
    expect(late.className).toContain('font-semibold')
    const today = label('2026-11-29')!
    expect(today.className).toContain('text-pressure-2-text')
    expect(today.className).toContain('font-semibold')
    const soon = label('2026-11-30')!
    expect(soon).toHaveAttribute('data-status', 'soon')
    expect(soon.className).toContain('text-foreground')
    expect(soon.className).not.toContain('font-semibold')
    expect(label('2026-12-11')!.className).toContain('text-muted-foreground')
  })

  it('shows nothing without a date, not a dash', () => {
    expect(label(null)).toBeNull()
    expect(label('')).toBeNull()
    expect(label('not a date')).toBeNull()
  })

  it('is a time element with the day and the full date as its tooltip and a clock before it', () => {
    const element = label('2026-11-27')!
    expect(element.tagName).toBe('TIME')
    expect(element).toHaveAttribute('datetime', '2026-11-27')
    expect(element).toHaveAttribute('title', 'Friday, November 27, 2026')
    expect(element.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('shows the date itself, coloured by its pressure, with `display="date"`', () => {
    const element = label('2026-11-27', {display: 'date'})!
    expect(element).toHaveTextContent('Fri, Nov 27')
    expect(element.className).toContain('text-pressure-1-text')
  })

  it('reads the day of a datetime value in its time zone', () => {
    // 23:30 UTC on the 28th is the 29th in Berlin.
    const {container} = render(<DueLabel date="2026-11-28T23:30:00Z" today={TODAY} timeZone="Europe/Berlin" />)
    expect(container).toHaveTextContent('today')
  })

  it('speaks German with the German package', async () => {
    const {container} = renderWithUi(
      <p>
        <DueLabel date="2026-11-27" today={TODAY} />
        <DueLabel date="2026-11-28" today={TODAY} />
        <DueLabel date="2026-11-29" today={TODAY} />
        <DueLabel date="2026-11-30" today={TODAY} />
        <DueLabel date="2026-12-01" today={TODAY} />
        <DueLabel date="2026-12-11" today={TODAY} />
      </p>,
      {messages: de.messages, locale: de.locale},
    )
    expect([...container.querySelectorAll('time')].map(element => element.textContent)).toEqual([
      'seit 2 Tagen',
      'seit gestern',
      'heute',
      'morgen',
      'in 2 Tagen',
      'Fr., 11. Dez.',
    ])
    expect(await axeFindings(container)).toEqual([])
  })
})
