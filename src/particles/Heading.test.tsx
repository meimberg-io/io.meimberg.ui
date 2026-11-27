import {createRef} from 'react'
import {describe, expect, it} from 'vitest'
import {renderWithUi} from '../testing'
import {Heading, HEADING_LEVEL, HEADING_TONE} from './Heading'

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
      <Heading level={1} tone="muted" truncate>
        Title
      </Heading>,
    )
    expect(getByRole('heading')).toHaveClass(HEADING_TONE.muted, 'truncate')
  })

  it('merges className, forwards ref and sets data-slot', () => {
    const ref = createRef<HTMLHeadingElement>()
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
