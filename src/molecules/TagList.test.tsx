import {describe, expect, it} from 'vitest'
import {screen} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {TAG_LIST_MAX, TagList} from './TagList'

const tags = [{label: 'Call', tint: 'sky' as const}, {label: 'Short', tint: 'olive' as const}, {label: 'Marker', tint: 'plum' as const}, {label: 'External', tint: 'sand' as const}, {label: 'Draft'}]

describe('TagList', () => {
  it('shows up to three tags and counts the rest, named in its tooltip', () => {
    const {container} = renderWithUi(<TagList tags={tags} />)
    expect(TAG_LIST_MAX).toBe(3)
    expect(screen.getByText('Call')).toBeInTheDocument()
    expect(screen.getByText('Marker')).toBeInTheDocument()
    expect(screen.queryByText('External')).toBeNull()
    const rest = container.querySelector('[data-slot="count"]')!
    expect(rest).toHaveTextContent('+2')
    expect(rest).toHaveAttribute('title', 'External, Draft')
  })

  it('shows every tag without a count while they fit into max', () => {
    const {container} = renderWithUi(<TagList tags={tags.slice(0, 2)} max={2} />)
    expect(container.querySelector('[data-slot="count"]')).toBeNull()
    expect(container.querySelectorAll('[data-slot="tag-list"] > *')).toHaveLength(2)
  })

  it('renders nothing without tags', () => {
    const {container} = renderWithUi(<TagList tags={[]} />)
    expect(container.querySelector('[data-slot="tag-list"]')).toBeNull()
  })
})
