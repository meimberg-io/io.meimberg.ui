import {render} from '@testing-library/react'
import {describe, expect, it} from 'vitest'
import {BadgeDot} from './BadgeDot'

describe('BadgeDot', () => {
  it('renders a decorative current-color dot', () => {
    const {container} = render(<BadgeDot className="extra" />)
    const dot = container.firstElementChild as HTMLElement
    expect(dot).toHaveAttribute('aria-hidden')
    expect(dot.className).toContain('bg-current')
    expect(dot.className).toContain('extra')
  })
})
