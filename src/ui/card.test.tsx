import {describe, expect, it} from 'vitest'
import {render, screen} from '@testing-library/react'
import {Card, CardSecondary} from './card'

describe('Card', () => {
  it('is not interactive by default', () => {
    render(<Card data-testid="card" />)
    expect(screen.getByTestId('card').className).not.toContain('hover-card')
  })

  it('interactive adds the hover accent and pointer cursor', () => {
    render(<Card data-testid="card" interactive />)
    const card = screen.getByTestId('card')
    expect(card.className).toContain('hover-card')
    expect(card.className).toContain('cursor-pointer')
    expect(card).not.toHaveAttribute('interactive')
  })
})

describe('Card as the surface-card role', () => {
  it('takes the role and clips its secondary area only while it holds one', () => {
    render(
      <>
        <Card data-testid="plain" />
        <Card data-testid="with">
          <CardSecondary>values</CardSecondary>
        </Card>
      </>,
    )
    expect(screen.getByTestId('plain')).toHaveClass('surface-card')
    expect(screen.getByTestId('with')).toHaveClass('surface-card', 'has-[>[data-slot=card-secondary]]:overflow-hidden')
  })
})

describe('CardSecondary', () => {
  const area = () => document.querySelector<HTMLElement>('[data-slot="card-secondary"]')!

  it('is closed without content: no height, inert', () => {
    render(<CardSecondary />)
    expect(area()).toHaveAttribute('data-state', 'closed')
    expect(area()).toHaveAttribute('inert')
    expect(area()).toHaveClass('grid-rows-[0fr]')
  })

  it('opens with values: rows animate between 0fr and 1fr over the layout motion', () => {
    render(<CardSecondary>invoice</CardSecondary>)
    expect(area()).toHaveAttribute('data-state', 'open')
    expect(area()).not.toHaveAttribute('inert')
    expect(area()).toHaveClass('data-[state=open]:grid-rows-[1fr]', 'transition-[grid-template-rows]', 'motion-layout')
    expect(screen.getByText('invoice')).toBeVisible()
  })

  it('stays closed with open={false}, content kept but not focusable', () => {
    render(
      <CardSecondary open={false} end={<input aria-label="Search" />}>
        invoice
      </CardSecondary>,
    )
    expect(area()).toHaveAttribute('data-state', 'closed')
    expect(area()).toHaveAttribute('inert')
  })

  it('opens and closes with its content', () => {
    const {rerender} = render(<CardSecondary open={false}>invoice</CardSecondary>)
    expect(area()).toHaveAttribute('inert')
    rerender(<CardSecondary open>invoice</CardSecondary>)
    expect(area()).toHaveAttribute('data-state', 'open')
    rerender(<CardSecondary>{null}</CardSecondary>)
    expect(area()).toHaveAttribute('data-state', 'closed')
  })

  it('opens for an input alone and puts it at the right edge', () => {
    render(<CardSecondary end={<input aria-label="Search" />} />)
    expect(area()).toHaveAttribute('data-state', 'open')
    const end = area().querySelector('[data-slot="card-secondary-end"]')!
    expect(end).toHaveClass('ml-auto')
    expect(end.querySelector('input')).toBeInTheDocument()
  })

  it('draws the ground one step below the card with a hairline above, padded like the card', () => {
    render(<CardSecondary>invoice</CardSecondary>)
    const body = area().querySelector('[data-slot="card-secondary-body"]')!
    expect(body).toHaveClass('surface-secondary', 'px-card-x', 'py-card-y')
    expect(area().querySelector('[data-slot="card-secondary-values"]')).toHaveClass('flex-wrap')
  })
})
