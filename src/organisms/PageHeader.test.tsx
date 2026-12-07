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

  it('renders its actions as data: the first as the primary button, up to two more outline, the rest in a menu', async () => {
    const run = vi.fn()
    const {user} = renderWithUi(
      <PageHeader
        title='X'
        actions={[
          {id: 'add', label: 'Add', icon: Plus, run},
          {id: 'sync', label: 'Sync'},
          {id: 'export', label: 'Export'},
          {id: 'archive', label: 'Archive'},
        ]}
      />,
    )
    const add = screen.getByRole('button', {name: 'Add'})
    expect(add.querySelector('svg')).not.toBeNull()
    expect(screen.getByRole('button', {name: 'Sync'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Export'})).toBeInTheDocument()
    expect(screen.queryByRole('button', {name: 'Archive'})).not.toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'More actions'})).toBeInTheDocument()
    await user.click(add)
    expect(run).toHaveBeenCalledOnce()
  })

  it('renders no action area while every action is hidden', () => {
    const {container} = renderWithUi(<PageHeader title='X' actions={[{id: 'add', label: 'Add', hidden: true}]} />)
    expect(container.querySelector('[data-slot="actions"]')).toBeNull()
  })

  it('renders no action area without actions', () => {
    renderWithUi(<PageHeader title='X' />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('renders leading and meta slots', () => {
    const {container} = renderWithUi(
      <PageHeader title='Project' leading={<span>Glyph</span>} meta={[{kind: 'text', text: '3 members'}, false]} />,
    )
    expect(container.querySelector('[data-slot="leading"]')).toHaveTextContent('Glyph')
    expect(container.querySelector('[data-slot="meta"]')).toHaveTextContent('3 members')
  })

  it('wraps its actions where the header stacks and keeps them in one row beside the title', () => {
    const {container} = renderWithUi(
      <PageHeader
        title='X'
        actions={[
          {id: 'one', label: 'One'},
          {id: 'two', label: 'Two'},
        ]}
      />,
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
    expect(root).toHaveClass('surface-card', 'mb-6')
  })

  it('places the eyebrow above the heading, outside it, and spreads the title block', () => {
    const {container} = renderWithUi(<PageHeader title='Market' eyebrow='Step 2 of 7' />)
    expect(screen.getByRole('heading', {name: 'Market'})).toBeInTheDocument()
    const eyebrow = container.querySelector('[data-slot="eyebrow"]')!
    expect(eyebrow).toHaveTextContent('Step 2 of 7')
    expect(eyebrow).toHaveClass('caption', 'mb-1.5', 'text-muted-foreground')
    expect(eyebrow.parentElement).toHaveClass('flex-1')
  })

  it('spans the eyebrow over the actions and sets them level with the last line of the title block', () => {
    const {container} = renderWithUi(
      <PageHeader title='Market' eyebrow='Step 2 of 7' description='The market' actions={[{id: 'go', label: 'Go', run: () => {}}]} />,
    )
    const heading = container.querySelector('[data-slot="heading"]')!
    const actions = container.querySelector<HTMLElement>('[data-slot="actions"]')!
    expect(heading.firstElementChild).toHaveAttribute('data-slot', 'eyebrow')
    expect(heading).toContainElement(actions)
    expect(actions).toHaveClass('sm:self-end')
  })

  it('shows the visual at the end, after the actions, decorative and over the full height', () => {
    const {container} = renderWithUi(
      <PageHeader title='Market' visual={<span>icon</span>} actions={[{id: 'go', label: 'Go', run: () => {}}]} />,
    )
    const visual = container.querySelector('[data-slot="visual"]')!
    expect(visual).toHaveAttribute('aria-hidden')
    expect(visual).toHaveClass('self-stretch', 'hidden', 'sm:flex')
    expect(visual.previousElementSibling).toHaveAttribute('data-slot', 'actions')
  })

  it('lets the visual of a framed header reach the edges of the card, closed off by a hairline', () => {
    const {container} = renderWithUi(<PageHeader title='Market' framed visual={<span>icon</span>} data-testid='header' />)
    expect(screen.getByTestId('header')).toHaveClass('overflow-hidden')
    expect(container.querySelector('[data-slot="visual"]')).toHaveClass('-my-4', '-mr-4', 'md:-my-5', 'md:-mr-4.5', 'border-l')
  })

  it('keeps the visual inside the padding when the header is not framed', () => {
    const {container} = renderWithUi(<PageHeader title='Market' visual={<span>icon</span>} />)
    expect(container.querySelector('[data-slot="visual"]')).not.toHaveClass('-mr-4')
  })

  it('pads a framed header like the head of a section card', () => {
    renderWithUi(<PageHeader title='X' framed data-testid='header' />)
    expect(screen.getByTestId('header')).toHaveClass('md:px-4.5')
  })

  it('is not framed by default', () => {
    renderWithUi(<PageHeader title='X' data-testid='header' />)
    expect(screen.getByTestId('header')).not.toHaveAttribute('data-framed')
    expect(screen.getByTestId('header')).not.toHaveClass('bg-card')
  })
})
