import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EditIcon } from '../particles/icons'
import { CardActions } from './CardActions'

const actions = (edit = vi.fn(), archive = vi.fn()) => ({
  primary: { id: 'edit', label: 'Edit', icon: EditIcon, run: edit },
  menu: [{ id: 'archive', label: 'Archive', run: archive }],
})

describe('CardActions', () => {
  it('shows the direct action as its icon and the rest in a menu, in the size of the zone', () => {
    render(<CardActions actions={actions()} />)
    expect(screen.getByRole('button', { name: 'Edit' }).querySelector('svg')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Edit' })).not.toHaveTextContent('Edit')
    expect(screen.getByRole('button', { name: 'More actions' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Archive' })).not.toBeInTheDocument()
  })

  it('click on card body invokes the card onClick', async () => {
    const onCardClick = vi.fn()
    const edit = vi.fn()
    render(
      <div data-testid='card' onClick={onCardClick}>
        Card body
        <CardActions actions={actions(edit)} />
      </div>,
    )
    await userEvent.click(screen.getByTestId('card'))
    expect(onCardClick).toHaveBeenCalledOnce()
    expect(edit).not.toHaveBeenCalled()
  })

  it('click on an action does NOT bubble to the card, the action runs', async () => {
    const onCardClick = vi.fn()
    const edit = vi.fn()
    const archive = vi.fn()
    render(
      <div onClick={onCardClick}>
        Card body
        <CardActions actions={actions(edit, archive)} />
      </div>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    await userEvent.click(screen.getByRole('button', { name: 'More actions' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Archive' }))
    expect(edit).toHaveBeenCalledOnce()
    expect(archive).toHaveBeenCalledOnce()
    expect(onCardClick).not.toHaveBeenCalled()
  })

  it('permanent prop removes the hover-reveal gate', () => {
    const { rerender, container } = render(<CardActions actions={actions()} />)
    expect(container.firstChild).toHaveClass('hover-reveal')
    rerender(<CardActions actions={actions()} permanent />)
    expect(container.firstChild).not.toHaveClass('hover-reveal')
  })

  it('renders nothing without a visible action', () => {
    const { container } = render(<CardActions actions={{ primary: { id: 'a', label: 'A', hidden: true }, menu: [] }} />)
    expect(container).toBeEmptyDOMElement()
  })
})
