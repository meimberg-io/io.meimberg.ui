import {describe, expect, it, vi} from 'vitest'
import {screen} from '@testing-library/react'
import {Inbox} from '../particles/icons'
import {renderWithUi} from '../testing'
import {EmptyState} from './EmptyState'

describe('EmptyState', () => {
  it('renders title and description', () => {
    renderWithUi(
      <EmptyState icon={Inbox} title='No items' description='Add your first one' />,
    )
    expect(screen.getByRole('heading', {name: 'No items'})).toBeInTheDocument()
    expect(screen.getByText('Add your first one')).toBeInTheDocument()
  })

  it('renders the title as a level 3 heading, or as the element it is given', () => {
    const {rerender} = renderWithUi(<EmptyState title='No items' description='Add your first one' />)
    expect(screen.getByRole('heading', {level: 3, name: 'No items'})).toBeInTheDocument()
    rerender(<EmptyState title='No items' description='Add your first one' titleAs='h2' />)
    expect(screen.getByRole('heading', {level: 2, name: 'No items'})).toBeInTheDocument()
    rerender(<EmptyState title='No items' description='Add your first one' titleAs='p' variant='dashed' />)
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
    expect(screen.getByText('No items').tagName).toBe('P')
  })

  it('renders a creating action as the primary button and runs it', async () => {
    const run = vi.fn()
    const {user} = renderWithUi(
      <EmptyState icon={Inbox} title='Empty' description='Add' action={{id: 'add', label: 'Add new', create: true, run}} />,
    )
    const button = screen.getByRole('button', {name: 'Add new'})
    expect(button.className).toContain('tint-primary')
    await user.click(button)
    expect(run).toHaveBeenCalledOnce()
  })

  it('renders any other action with a frame, and a link action as a link', () => {
    const {rerender} = renderWithUi(<EmptyState title='Empty' description='Add' action={{id: 'retry', label: 'Try again', run: vi.fn()}} />)
    expect(screen.getByRole('button', {name: 'Try again'}).className).toContain('border')
    rerender(<EmptyState title='Empty' description='Add' action={{id: 'new', label: 'Create', href: '/new', link: true}} />)
    expect(screen.getByRole('link', {name: 'Create'})).toHaveAttribute('href', '/new')
  })

  it('renders no button without an action', () => {
    renderWithUi(<EmptyState icon={Inbox} title='Empty' description='Add' />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('names an action that does nothing in the console during development (A-62)', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    renderWithUi(<EmptyState title='Empty' description='Add' action={{id: 'accounts', label: 'To the accounts'}} />)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"accounts" neither runs, navigates'))
    warn.mockRestore()
  })

  it('variant defaults to plain; dashed renders the dashed frame', () => {
    const {rerender} = renderWithUi(<EmptyState data-testid='empty' title='T' description='D' />)
    expect(screen.getByTestId('empty').className).not.toContain('border-dashed')
    rerender(<EmptyState data-testid='empty' variant='dashed' title='T' description='D' />)
    expect(screen.getByTestId('empty').className).toContain('border-dashed')
  })

  it('merges className on both variants', () => {
    const {rerender} = renderWithUi(<EmptyState data-testid='empty' className='py-8' title='T' description='D' />)
    expect(screen.getByTestId('empty').className).toContain('py-8')
    rerender(<EmptyState data-testid='empty' variant='dashed' className='p-6' title='T' description='D' />)
    expect(screen.getByTestId('empty').className).toContain('p-6')
    expect(screen.getByTestId('empty').className).not.toContain('p-12')
  })
})
