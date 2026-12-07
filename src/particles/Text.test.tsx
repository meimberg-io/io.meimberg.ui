import {readFileSync} from 'node:fs'
import path from 'node:path'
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
      <Text variant="caption" tone="neutral" weight="semibold" align="center">
        Hello
      </Text>,
    )
    const el = getByText('Hello')
    expect(el).toHaveClass(TEXT_VARIANT.caption, TEXT_TONE.neutral, TEXT_WEIGHT.semibold, TEXT_ALIGN.center)
  })

  it('maps every tone', () => {
    for (const [tone, cls] of Object.entries(TEXT_TONE)) {
      const {getByText, unmount} = renderWithUi(<Text tone={tone as keyof typeof TEXT_TONE}>{tone}</Text>)
      expect(getByText(tone)).toHaveClass(cls)
      unmount()
    }
  })

  it('uses the foreground colour without a tone', () => {
    const {getByText} = renderWithUi(<Text>Hello</Text>)
    expect(getByText('Hello')).toHaveClass('text-foreground')
  })

  it('passes htmlFor on a label', () => {
    const {getByText} = renderWithUi(
      <Text as="label" htmlFor="field">
        Hello
      </Text>,
    )
    expect(getByText('Hello')).toHaveAttribute('for', 'field')
  })

  it('adds block to a truncated inline element only', () => {
    const {getByText, rerender} = renderWithUi(
      <Text as="span" truncate>
        Hello
      </Text>,
    )
    expect(getByText('Hello')).toHaveClass('block', 'truncate')
    rerender(
      <Text as="label" truncate>
        Hello
      </Text>,
    )
    expect(getByText('Hello')).toHaveClass('block', 'truncate')
    rerender(
      <Text as="p" truncate>
        Hello
      </Text>,
    )
    expect(getByText('Hello')).not.toHaveClass('block')
  })

  it('maps its lookup tables to literal class names', () => {
    expect(TEXT_VARIANT).toEqual({body: 'body', 'body-sm': 'body-sm', caption: 'caption'})
    expect(TEXT_TONE).toEqual({
      neutral: 'text-muted-foreground',
      primary: 'text-primary-text',
      success: 'text-success-text',
      warning: 'text-warning-text',
      info: 'text-info-text',
      destructive: 'text-destructive-text',
      ai: 'text-ai-text',
    })
    expect(TEXT_WEIGHT).toEqual({regular: 'font-normal', medium: 'font-medium', semibold: 'font-semibold'})
    expect(TEXT_ALIGN).toEqual({start: 'text-start', center: 'text-center', end: 'text-end'})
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

  it('documents only tones that exist', () => {
    const source = readFileSync(path.resolve(process.cwd(), 'src/particles/Text.tsx'), 'utf8')
    const documented = [...source.matchAll(/^\s*\*.*tone="(\w+)"/gm)].map(match => match[1])
    expect(documented.length).toBeGreaterThan(0)
    for (const tone of documented) expect(Object.keys(TEXT_TONE)).toContain(tone)
  })
})
