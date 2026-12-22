import {describe, expect, it} from 'vitest'
import {screen, waitFor} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {AutoHeight, Collapse, Reflow, ReflowItem} from './Reflow'

function List({items}: {items: string[]}) {
  return (
    <Reflow as="ul" aria-label="Items">
      {items.map(item => (
        <ReflowItem key={item} as="li">
          {item}
        </ReflowItem>
      ))}
    </Reflow>
  )
}

describe('Reflow', () => {
  it('renders its items in the element it is given', () => {
    renderWithUi(<List items={['A', 'B']} />)
    const list = screen.getByRole('list', {name: 'Items'})
    expect(list.tagName).toBe('UL')
    expect(list).toHaveAttribute('data-slot', 'reflow')
    expect(screen.getAllByRole('listitem').map(item => item.textContent)).toEqual(['A', 'B'])
  })

  it('adds an item that comes and lets one that goes leave', async () => {
    const {rerender} = renderWithUi(<List items={['A', 'B']} />)
    rerender(<List items={['B', 'C']} />)
    expect(screen.getByText('C')).toHaveAttribute('data-slot', 'reflow-item')
    await waitFor(() => expect(screen.queryByText('A')).toBeNull())
    expect(screen.getAllByRole('listitem').map(item => item.textContent)).toEqual(['B', 'C'])
  })
})

describe('AutoHeight', () => {
  it('holds its content in a block that follows its height', () => {
    renderWithUi(
      <AutoHeight className="mt-2">
        <p>Content</p>
      </AutoHeight>,
    )
    const block = screen.getByText('Content').closest('[data-slot="auto-height"]')
    expect(block).toHaveClass('mt-2')
    expect(block).not.toHaveClass('overflow-hidden')
  })
})

describe('Collapse', () => {
  it('shows its content while open and lets it go when it closes', async () => {
    const {rerender} = renderWithUi(<Collapse open={false}>Sub-folders</Collapse>)
    expect(screen.queryByText('Sub-folders')).toBeNull()
    rerender(<Collapse open>Sub-folders</Collapse>)
    expect(screen.getByText('Sub-folders')).toHaveAttribute('data-slot', 'collapse')
    rerender(<Collapse open={false}>Sub-folders</Collapse>)
    await waitFor(() => expect(screen.queryByText('Sub-folders')).toBeNull())
  })
})
