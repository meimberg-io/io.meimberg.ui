import {createRef} from 'react'
import {describe, expect, it} from 'vitest'
import {renderWithUi} from '../testing'
import {Heading, HEADING_ELEMENT, HEADING_LEVEL, HEADING_TONE} from './Heading'

describe('Heading particle', () => {
  it('renders h1-h3 for the level and applies the matching role class', () => {
    for (const level of [1, 2, 3] as const) {
      const {getByRole, unmount} = renderWithUi(<Heading level={level}>Title</Heading>)
      const el = getByRole('heading', {level})
      expect(el.tagName).toBe(`H${level}`)
      expect(el).toHaveClass(HEADING_LEVEL[level])
      unmount()
    }
  })

  it('lets `as` override the element while keeping the visual level', () => {
    const {getByRole} = renderWithUi(
      <Heading level={2} as="h3">
        Title
      </Heading>,
    )
    const el = getByRole('heading', {level: 3})
    expect(el).toHaveClass(HEADING_LEVEL[2])
  })

  it('maps tone and truncate', () => {
    const {getByRole} = renderWithUi(
      <Heading level={1} tone="neutral" truncate>
        Title
      </Heading>,
    )
    expect(getByRole('heading')).toHaveClass(HEADING_TONE.neutral, 'truncate')
  })

  it('uses the foreground colour without a tone', () => {
    const {getByRole} = renderWithUi(<Heading level={1}>Title</Heading>)
    expect(getByRole('heading')).toHaveClass('text-foreground')
  })

  it('adds block to a truncated span', () => {
    const {getByText} = renderWithUi(
      <Heading level={1} as="span" truncate>
        Title
      </Heading>,
    )
    expect(getByText('Title')).toHaveClass('block', 'truncate')
  })

  it('maps its lookup tables to literal class names', () => {
    expect(HEADING_LEVEL).toEqual({1: 'heading-1', 2: 'heading-2', 3: 'heading-3'})
    expect(HEADING_ELEMENT).toEqual({1: 'h1', 2: 'h2', 3: 'h3'})
    expect(HEADING_TONE).toEqual({neutral: 'text-muted-foreground'})
  })

  it('merges className, forwards ref and sets data-slot', () => {
    const ref = createRef<HTMLElement>()
    const {getByRole} = renderWithUi(
      <Heading level={1} ref={ref} className="mb-2" data-testid="h">
        Title
      </Heading>,
    )
    const el = getByRole('heading')
    expect(el).toHaveClass('mb-2')
    expect(el).toHaveAttribute('data-slot', 'heading')
    expect(el).toHaveAttribute('data-testid', 'h')
    expect(ref.current).toBe(el)
  })
})
