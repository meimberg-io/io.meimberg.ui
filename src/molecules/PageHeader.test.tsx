import {describe, expect, it, vi} from 'vitest'
import {screen} from '@testing-library/react'
import {Plus} from '../particles/icons'
import {renderWithUi} from '../testing'
import {PageHeader} from './PageHeader'

describe('PageHeader', () => {
  it('renders the title', () => {
    renderWithUi(<PageHeader title='My page' />)
    expect(screen.getByRole('heading', {name: 'My page'})).toBeInTheDocument()
  })

  it('renders the description', () => {
    renderWithUi(<PageHeader title='X' description='A description' />)
    expect(screen.getByText('A description')).toBeInTheDocument()
  })

  it('renders the action button when actionLabel + onAction are given', async () => {
    const onAction = vi.fn()
    const {user} = renderWithUi(
      <PageHeader title='X' actionLabel='Add' actionIcon={Plus} onAction={onAction} />,
    )
    const button = screen.getByRole('button', {name: /Add/})
    expect(button).not.toHaveAttribute('data-testid')
    expect(button.querySelector('svg')).not.toBeNull()
    await user.click(button)
    expect(onAction).toHaveBeenCalledOnce()
  })

  it('renders no action area without actions', () => {
    renderWithUi(<PageHeader title='X' />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('renders leading and meta slots', () => {
    const {container} = renderWithUi(
      <PageHeader title='Project' leading={<span>Glyph</span>} meta={<span>3 members</span>} />,
    )
    expect(container.querySelector('[data-slot="leading"]')).toHaveTextContent('Glyph')
    expect(container.querySelector('[data-slot="meta"]')).toHaveTextContent('3 members')
  })

  it('wraps its actions where the header stacks and keeps them in one row beside the title', () => {
    const {container} = renderWithUi(
      <PageHeader title='X'>
        <button type='button'>One</button>
        <button type='button'>Two</button>
      </PageHeader>,
    )
    expect(container.querySelector('[data-slot="actions"]')).toHaveClass('flex-wrap', 'sm:shrink-0')
  })

  it('passes className and HTML attributes through to the root', () => {
    renderWithUi(<PageHeader title='X' className='mb-4' data-testid='header' />)
    const root = screen.getByTestId('header')
    expect(root.className).toContain('mb-4')
    expect(root.className).not.toContain('mb-8')
  })

  it('frames the header as a card with framed and keeps the margin below', () => {
    renderWithUi(<PageHeader title='X' framed data-testid='header' />)
    const root = screen.getByTestId('header')
    expect(root).toHaveAttribute('data-framed')
    expect(root).toHaveClass('rounded-lg', 'border', 'bg-card', 'shadow-card', 'mb-6')
  })

  it('is not framed by default', () => {
    renderWithUi(<PageHeader title='X' data-testid='header' />)
    expect(screen.getByTestId('header')).not.toHaveAttribute('data-framed')
    expect(screen.getByTestId('header')).not.toHaveClass('bg-card')
  })
})
