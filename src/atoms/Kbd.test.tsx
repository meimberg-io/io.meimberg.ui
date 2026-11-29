import {render} from '@testing-library/react'
import {describe, expect, it} from 'vitest'
import {Kbd} from './Kbd'

describe('Kbd', () => {
  it('renders one key cap per key inside a kbd', () => {
    const {container} = render(<Kbd shortcut="mod+shift+k" />)
    const outer = container.querySelector('[data-slot="kbd"]')
    expect(outer?.tagName).toBe('KBD')
    expect(Array.from(outer?.querySelectorAll('kbd') ?? []).map(cap => cap.textContent)).toEqual(['Ctrl', 'Shift', 'K'])
  })

  it('prints a character key as it is typed', () => {
    const {container} = render(<Kbd shortcut="?" />)
    expect(container.textContent).toBe('?')
  })

  it('passes attributes on', () => {
    const {container} = render(<Kbd shortcut="j" aria-hidden className="ml-auto" />)
    const outer = container.querySelector('[data-slot="kbd"]')
    expect(outer).toHaveAttribute('aria-hidden', 'true')
    expect(outer).toHaveClass('ml-auto')
  })
})
