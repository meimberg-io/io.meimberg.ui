import {render, screen} from '@testing-library/react'
import {describe, expect, it} from 'vitest'
import {renderWithUi} from '../testing'
import {Count} from './Count'

describe('Count', () => {
  it('rolls a number that changes, up when it grows and down when it shrinks, and not the first one', () => {
    const {rerender} = render(<Count value={12} />)
    const count = () => document.querySelector<HTMLElement>('[data-slot="count"]')!
    expect(count()).not.toHaveAttribute('data-roll')
    expect(count()).toHaveClass('motion-roll')
    rerender(<Count value={13} />)
    expect(count()).toHaveAttribute('data-roll', 'up')
    expect(count()).toHaveTextContent('13')
    rerender(<Count value={4} />)
    expect(count()).toHaveAttribute('data-roll', 'down')
    expect(count()).toHaveTextContent('4')
  })

  it('shows the number as a free surface of its own text colour, muted by default', () => {
    render(<Count value={12} />)
    const count = screen.getByText('12')
    expect(count).toHaveAttribute('data-slot', 'count')
    expect(count).toHaveAttribute('data-form', 'free')
    expect(count).toHaveClass('surface-count', 'tabular-nums', 'text-muted-foreground', 'h-5', 'min-w-5', 'rounded-sm')
  })

  it('takes the colour of its element with tone inherit', () => {
    render(<Count value={3} tone="inherit" />)
    expect(screen.getByText('3')).toHaveClass('text-inherit')
    expect(screen.getByText('3')).not.toHaveClass('text-muted-foreground')
  })

  it('is a compartment flush to the edge of a bordered control with form flush', () => {
    render(<Count value={4} form="flush" />)
    const count = screen.getByText('4')
    expect(count).toHaveAttribute('data-form', 'flush')
    expect(count).toHaveClass('surface-count-flush', 'self-stretch')
    expect(count.className).toContain('-mr-[var(--count-bleed,10px)]')
    expect(count).not.toHaveClass('surface-count')
  })

  it('reads "<max>+" above max and "<value>+" for a lower bound, "+<value>" for what is left over', () => {
    const {rerender} = render(<Count value={100} max={99} />)
    expect(screen.getByText('99+')).toBeInTheDocument()
    rerender(<Count value={99} max={99} />)
    expect(screen.getByText('99')).toBeInTheDocument()
    rerender(<Count value={40} atLeast />)
    expect(screen.getByText('40+')).toBeInTheDocument()
    rerender(<Count value={3} sign />)
    expect(screen.getByText('+3')).toBeInTheDocument()
  })

  it('formats the number in the locale of the app', () => {
    renderWithUi(<Count value={12345} />, {locale: 'de-DE'})
    expect(screen.getByText('12.345')).toBeInTheDocument()
  })

  it('passes attributes through and merges className', () => {
    render(<Count value={1} aria-hidden className="ml-2" data-testid="n" />)
    const count = screen.getByTestId('n')
    expect(count).toHaveAttribute('aria-hidden', 'true')
    expect(count).toHaveClass('ml-2', 'inline-flex')
  })
})
