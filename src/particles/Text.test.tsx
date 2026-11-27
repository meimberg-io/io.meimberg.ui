import {createRef} from 'react'
import {describe, expect, it} from 'vitest'
import {renderWithUi} from '../testing'
import {Text, TEXT_ALIGN, TEXT_TONE, TEXT_VARIANT, TEXT_WEIGHT} from './Text'

describe('Text particle', () => {
  it('renders a p by default and honours `as`', () => {
    const {container, rerender} = renderWithUi(<Text>Hello</Text>)
    expect(container.querySelector('p')).toBeTruthy()
    for (const tag of ['span', 'div', 'label'] as const) {
      rerender(<Text as={tag}>Hello</Text>)
      expect(container.querySelector(tag)).toBeTruthy()
    }
  })

  it('maps variant, tone, weight and align to their classes', () => {
    const {getByText} = renderWithUi(
      <Text variant="caption" tone="muted" weight="semibold" align="center">
        Hello
      </Text>,
    )
    const el = getByText('Hello')
    expect(el).toHaveClass(TEXT_VARIANT.caption, TEXT_TONE.muted, TEXT_WEIGHT.semibold, TEXT_ALIGN.center)
  })

  it('maps every tone', () => {
    for (const [tone, cls] of Object.entries(TEXT_TONE)) {
      const {getByText, unmount} = renderWithUi(<Text tone={tone as keyof typeof TEXT_TONE}>{tone}</Text>)
      expect(getByText(tone)).toHaveClass(cls)
      unmount()
    }
  })

  it('applies truncate and numeric', () => {
    const {getByText} = renderWithUi(
      <Text truncate numeric>
        Hello
      </Text>,
    )
    expect(getByText('Hello')).toHaveClass('truncate', 'tabular-nums')
  })

  it('merges className, forwards ref, sets data-slot and passes attributes through', () => {
    const ref = createRef<HTMLElement>()
    const {getByText} = renderWithUi(
      <Text ref={ref} className="mt-2" data-testid="t" aria-live="polite">
        Hello
      </Text>,
    )
    const el = getByText('Hello')
    expect(el).toHaveClass('mt-2', 'body')
    expect(el).toHaveAttribute('data-slot', 'text')
    expect(el).toHaveAttribute('data-testid', 't')
    expect(el).toHaveAttribute('aria-live', 'polite')
    expect(ref.current).toBe(el)
  })
})
