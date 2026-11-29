import {createRef} from 'react'
import {describe, expect, it} from 'vitest'
import {renderWithUi} from '../testing'
import {Surface, SURFACE_ELEVATION, SURFACE_LEVEL, SURFACE_PADDING, SURFACE_RADIUS} from './Surface'

describe('Surface particle', () => {
  it('renders a div with level 1, radius lg and no padding by default', () => {
    const {getByTestId} = renderWithUi(<Surface data-testid="s" />)
    const el = getByTestId('s')
    expect(el.tagName).toBe('DIV')
    expect(el).toHaveClass(SURFACE_LEVEL[1], SURFACE_RADIUS.lg)
    expect(el).not.toHaveClass('border')
  })

  it('honours `as`', () => {
    const {getByTestId} = renderWithUi(<Surface as="section" data-testid="s" />)
    expect(getByTestId('s').tagName).toBe('SECTION')
  })

  it('maps every level', () => {
    for (const level of [0, 1, 2, 3] as const) {
      const {getByTestId, unmount} = renderWithUi(<Surface level={level} data-testid="s" />)
      expect(getByTestId('s')).toHaveClass(SURFACE_LEVEL[level])
      unmount()
    }
  })

  it('maps bordered, radius, elevation and padding', () => {
    const {getByTestId} = renderWithUi(
      <Surface bordered radius="xl" elevation="floating" padding="lg" data-testid="s" />,
    )
    expect(getByTestId('s')).toHaveClass(
      'border',
      SURFACE_RADIUS.xl,
      SURFACE_ELEVATION.floating,
      SURFACE_PADDING.lg,
    )
  })

  it('maps its lookup tables to literal class names', () => {
    expect(SURFACE_LEVEL).toEqual({0: 'bg-surface-0', 1: 'bg-surface-1', 2: 'bg-surface-2', 3: 'bg-surface-3'})
    expect(SURFACE_RADIUS).toEqual({
      none: 'rounded-none',
      sm: 'rounded-sm',
      md: 'rounded-md',
      lg: 'rounded-lg',
      xl: 'rounded-xl',
    })
    expect(SURFACE_ELEVATION).toEqual({
      none: '',
      card: 'shadow-card',
      floating: 'shadow-floating',
      modal: 'shadow-modal',
    })
    expect(SURFACE_PADDING).toEqual({none: '', sm: 'p-3', md: 'p-4', lg: 'p-6'})
  })

  it('merges className, forwards ref and sets data-slot', () => {
    const ref = createRef<HTMLElement>()
    const {getByTestId} = renderWithUi(<Surface ref={ref} className="mt-2" data-testid="s" />)
    const el = getByTestId('s')
    expect(el).toHaveClass('mt-2')
    expect(el).toHaveAttribute('data-slot', 'surface')
    expect(ref.current).toBe(el)
  })
})
