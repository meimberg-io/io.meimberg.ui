import {render, screen} from '@testing-library/react'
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

  it('is passive without a name: no progressbar, the bar hidden', () => {
    render(<PercentBar share={0.5}>50 %</PercentBar>)
    expect(screen.queryByRole('progressbar')).toBeNull()
  })

  it('with a label stands alone as a progressbar named by it, the value above the bar', () => {
    render(
      <PercentBar share={0.454} label="Progress" tone="success">
        45 %
      </PercentBar>,
    )
    const bar = screen.getByRole('progressbar', {name: 'Progress'})
    expect(bar).toHaveAttribute('aria-valuemin', '0')
    expect(bar).toHaveAttribute('aria-valuemax', '100')
    expect(bar).toHaveAttribute('aria-valuenow', '45')
    expect(bar).toHaveAttribute('aria-valuetext', '45 %')
    expect(bar.querySelector('[data-slot="percent-bar-label"]')).toHaveTextContent('Progress')
    expect(bar.querySelector('[data-slot="percent-bar-value"]')).toHaveTextContent('45 %')
    expect(fill()).toHaveClass('bg-success')
  })

  it('with aria-label alone is a progressbar too, its value text the formatted share', () => {
    render(<PercentBar share={1.3} aria-label="Delivered" />)
    const bar = screen.getByRole('progressbar', {name: 'Delivered'})
    expect(bar).toHaveAttribute('aria-valuenow', '100')
    expect(bar.getAttribute('aria-valuetext')).toMatch(/^100\s?%$/)
    expect(bar.querySelector('[data-slot="percent-bar-label"]')).toBeNull()
  })

  it('a progressbar without a share has no value', () => {
    render(<PercentBar share={null} aria-label="Delivered" />)
    expect(screen.getByRole('progressbar')).not.toHaveAttribute('aria-valuenow')
  })

  it('size="sm" draws a thin line', () => {
    const {container} = render(<PercentBar share={0.3} size="sm" />)
    expect(container.querySelector('[data-slot="percent-bar-track"]')).toHaveClass('h-0.5')
    expect(container.querySelector('[data-slot="percent-bar"]')).toHaveAttribute('data-size', 'sm')
  })
})
