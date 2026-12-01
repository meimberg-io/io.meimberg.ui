import {render, screen} from '@testing-library/react'
import {describe, expect, it} from 'vitest'
import {axeFindings} from '../internal/axe'
import {ContextTile} from './ContextTile'

describe('ContextTile', () => {
  it('is an image named by its context, in its tint, with the initials drawn', () => {
    render(<ContextTile tint="teal" label="Agentur" initials="AG" />)
    const tile = screen.getByRole('img', {name: 'Agentur'})
    expect(tile).toHaveAttribute('title', 'Agentur')
    expect(tile).toHaveAttribute('data-tint', 'teal')
    expect(tile.className).toContain('bg-context-teal')
    expect(tile.querySelector('[data-initials]')).toHaveAttribute('data-initials', 'AG')
    // Drawn, not written: the initials are no text of the control a tile sits in.
    expect(tile).toHaveTextContent('')
  })

  it('derives the initials from the label and keeps two letters', () => {
    const {container, rerender} = render(<ContextTile tint="green" label="Kunde Nord" />)
    expect(container.querySelector('[data-initials]')).toHaveAttribute('data-initials', 'KN')
    rerender(<ContextTile tint="green" label="Kunde Nord" initials="KNX" />)
    expect(container.querySelector('[data-initials]')).toHaveAttribute('data-initials', 'KN')
    rerender(<ContextTile tint="green" label="agentur" />)
    expect(container.querySelector('[data-initials]')).toHaveAttribute('data-initials', 'AG')
  })

  it('takes the size its place asks for, 22 by default', () => {
    const {container, rerender} = render(<ContextTile tint="sky" label="Beratung" />)
    const tile = () => container.firstElementChild as HTMLElement
    expect(tile().className).toContain('size-5.5')
    for (const [size, box] of [[16, 'size-4'], [28, 'size-7'], [40, 'size-10']] as const) {
      rerender(<ContextTile tint="sky" label="Beratung" size={size} />)
      expect(tile().className).toContain(box)
    }
  })

  it('fills the height of its control with square corners when flush', () => {
    const {container} = render(<ContextTile tint="indigo" label="Beratung" size={28} flush />)
    const tile = container.firstElementChild as HTMLElement
    expect(tile.className).toContain('self-stretch')
    expect(tile.className).toContain('rounded-none')
    expect(tile.className).toContain('w-7')
    expect(tile.className).not.toContain('size-7')
  })

  it('is hidden from assistive technology beside its name', async () => {
    const {container} = render(
      <span>
        <ContextTile tint="plum" label="Privat" decorative />
        Privat
      </span>,
    )
    const tile = container.querySelector('[data-slot="context-tile"]')!
    expect(tile).toHaveAttribute('aria-hidden', 'true')
    expect(tile).not.toHaveAttribute('title')
    expect(screen.queryByRole('img')).toBeNull()
    expect(await axeFindings(container)).toEqual([])
  })
  it('draws the logo instead of tint and initials', () => {
    const {container} = render(<ContextTile tint="teal" label="Agentur" imageUrl="/logo.png" />)
    const tile = container.querySelector('[data-slot="context-tile"]')!
    expect(tile.querySelector('img')).toHaveAttribute('src', '/logo.png')
    expect(tile.querySelector('[data-initials]')).toBeNull()
    expect(tile.className).not.toContain('bg-')
    expect(screen.getByRole('img', {name: 'Agentur'})).toBe(tile)
  })
})
