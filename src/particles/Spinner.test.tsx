import {render} from '@testing-library/react'
import {describe, expect, it} from 'vitest'
import {Spinner} from './Spinner'

describe('Spinner', () => {
  it('renders a decorative turning circle with the classes of its place', () => {
    const {container} = render(<Spinner className="size-4 text-muted-foreground" />)
    const svg = container.querySelector('svg') as SVGElement
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('data-slot', 'spinner')
    expect(svg.getAttribute('class')).toContain('animate-spin')
    expect(svg.getAttribute('class')).toContain('size-4')
  })
})
