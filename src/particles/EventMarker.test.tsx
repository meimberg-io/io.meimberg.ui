import {render, screen} from '@testing-library/react'
import {describe, expect, it} from 'vitest'
import {axeFindings} from '../internal/axe'
import {avatarColorsOf} from '../lib/avatar-colors'
import {Mail} from './icons'
import {EventMarker} from './EventMarker'

/** A colour as the browser normalises it. */
function cssColour(value: string): string {
  const probe = document.createElement('span')
  probe.style.backgroundColor = value
  return probe.style.backgroundColor
}

function fallbackColour(container: HTMLElement): string {
  return container.querySelector<HTMLElement>('[data-initials]')!.parentElement!.style.backgroundColor
}

describe('EventMarker', () => {
  it('shows a person as a circle with drawn initials, coloured as Avatar colours them', () => {
    const {container} = render(<EventMarker person={{id: 'p-1', label: 'Ben Okafor'}} label="Ben Okafor" />)
    const marker = screen.getByRole('img', {name: 'Ben Okafor'})
    expect(marker).toHaveAttribute('data-kind', 'person')
    expect(marker.className).toContain('size-6')
    expect(container.querySelector('[data-initials]')).toHaveAttribute('data-initials', 'BO')
    expect(fallbackColour(container)).toBe(cssColour(avatarColorsOf('p-1').backgroundColor))
  })

  it('colours a person without an id by the label', () => {
    const {container} = render(<EventMarker person={{label: 'Ana Lopez'}} label="Ana Lopez" size={20} />)
    const marker = container.firstElementChild as HTMLElement
    expect(marker.className).toContain('size-5')
    expect(fallbackColour(container)).toBe(cssColour(avatarColorsOf('Ana Lopez').backgroundColor))
  })

  it('shows the system as a circle with the glyph of its origin, never a letter', () => {
    const {container} = render(<EventMarker icon={Mail} label="Created from a mail" />)
    const marker = screen.getByRole('img', {name: 'Created from a mail'})
    expect(marker).toHaveAttribute('data-kind', 'system')
    expect(marker.querySelector('svg')).not.toBeNull()
    expect(container.querySelector('[data-initials]')).toBeNull()
    expect(marker).toHaveTextContent('')
  })

  it('is hidden from assistive technology beside its name', async () => {
    const {container} = render(
      <p>
        <EventMarker person={{label: 'Ben Okafor'}} label="Ben Okafor" decorative /> Ben Okafor
      </p>,
    )
    expect(screen.queryByRole('img')).toBeNull()
    expect(container.querySelector('[data-slot="event-marker"]')).toHaveAttribute('aria-hidden', 'true')
    expect(await axeFindings(container)).toEqual([])
  })
})
