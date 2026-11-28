import {createRef} from 'react'
import {describe, expect, it} from 'vitest'
import {renderWithUi} from '../testing'
import {Stack, STACK_ALIGN, STACK_DIRECTION, STACK_GAP, STACK_JUSTIFY} from './Stack'

describe('Stack particle', () => {
  it('renders a vertical flex div with gap md by default', () => {
    const {getByTestId} = renderWithUi(<Stack data-testid="s" />)
    const el = getByTestId('s')
    expect(el.tagName).toBe('DIV')
    expect(el).toHaveClass('flex', STACK_DIRECTION.vertical, STACK_GAP.md)
  })

  it('honours `as`', () => {
    const {getByTestId} = renderWithUi(<Stack as="ul" data-testid="s" />)
    expect(getByTestId('s').tagName).toBe('UL')
  })

  it('maps direction, align, justify and wrap', () => {
    const {getByTestId} = renderWithUi(
      <Stack direction="horizontal" align="baseline" justify="between" wrap data-testid="s" />,
    )
    expect(getByTestId('s')).toHaveClass(
      STACK_DIRECTION.horizontal,
      STACK_ALIGN.baseline,
      STACK_JUSTIFY.between,
      'flex-wrap',
    )
  })

  it('maps every gap', () => {
    for (const [gap, cls] of Object.entries(STACK_GAP)) {
      const {getByTestId, unmount} = renderWithUi(
        <Stack gap={gap as keyof typeof STACK_GAP} data-testid="s" />,
      )
      expect(getByTestId('s')).toHaveClass(cls)
      unmount()
    }
    expect(STACK_GAP.density).toBe('gap-density')
    expect(STACK_GAP.section).toBe('gap-section')
  })

  it('maps its lookup tables to literal class names', () => {
    expect(STACK_DIRECTION).toEqual({vertical: 'flex-col', horizontal: 'flex-row'})
    expect(STACK_GAP).toEqual({
      none: 'gap-0',
      xs: 'gap-1',
      sm: 'gap-2',
      md: 'gap-3',
      lg: 'gap-4',
      xl: 'gap-6',
      density: 'gap-density',
      section: 'gap-section',
    })
    expect(STACK_ALIGN).toEqual({
      start: 'items-start',
      center: 'items-center',
      end: 'items-end',
      stretch: 'items-stretch',
      baseline: 'items-baseline',
    })
    expect(STACK_JUSTIFY).toEqual({
      start: 'justify-start',
      center: 'justify-center',
      end: 'justify-end',
      between: 'justify-between',
    })
  })

  it('merges className, forwards ref and sets data-slot', () => {
    const ref = createRef<HTMLElement>()
    const {getByTestId} = renderWithUi(<Stack ref={ref} className="p-2" data-testid="s" />)
    const el = getByTestId('s')
    expect(el).toHaveClass('p-2')
    expect(el).toHaveAttribute('data-slot', 'stack')
    expect(ref.current).toBe(el)
  })
})
