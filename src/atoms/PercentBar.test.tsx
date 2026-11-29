import {render} from '@testing-library/react'
import {describe, expect, it} from 'vitest'
import {PercentBar} from './PercentBar'

const fill = () => document.querySelector<HTMLElement>('[data-slot="percent-bar-fill"]')!

describe('PercentBar', () => {
  it('fills the bar by the share and shows the text beside it', () => {
    const {container} = render(<PercentBar share={0.25}>25 %</PercentBar>)
    expect(fill().style.width).toBe('25%')
    expect(container).toHaveTextContent('25 %')
  })

  it('stays full above 1 and empty below 0 and without a share', () => {
    const {rerender} = render(<PercentBar share={1.4} />)
    expect(fill().style.width).toBe('100%')
    rerender(<PercentBar share={-0.2} />)
    expect(fill().style.width).toBe('0%')
    rerender(<PercentBar share={null} />)
    expect(fill().style.width).toBe('0%')
  })

  it('hides the bar from assistive technology; the text carries the value', () => {
    render(<PercentBar share={0.5}>50 %</PercentBar>)
    expect(document.querySelector('[data-slot="percent-bar-track"]')).toHaveAttribute('aria-hidden', 'true')
  })

  it('colours the fill by its tone, the primary colour without one', () => {
    const {rerender} = render(<PercentBar share={0.5} />)
    expect(fill()).toHaveClass('bg-primary')
    rerender(<PercentBar share={0.5} tone="destructive" />)
    expect(fill()).toHaveClass('bg-destructive')
  })
})
