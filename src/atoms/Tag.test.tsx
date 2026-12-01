import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {describe, expect, it, vi} from 'vitest'
import {renderWithUi} from '../testing'
import {de} from '../i18n/de'
import {CONTEXT_TINTS} from '../lib/visual-language'
import {Tag, TagAddButton} from './Tag'

describe('Tag', () => {
  it('is a round soft element of 20 px, neutral without a tint', () => {
    render(<Tag label="urgent" />)
    const tag = screen.getByText('urgent').closest('[data-slot="tag"]')!
    expect(tag).toHaveClass('h-5', 'rounded-full', 'text-[11px]', 'font-medium', 'state-soft', 'tint-neutral')
    expect(tag.className).not.toMatch(/\bborder\b/)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it.each(CONTEXT_TINTS)('takes the tint %s of its vocabulary', tint => {
    render(<Tag label="x" tint={tint} />)
    const tag = screen.getByText('x').closest('[data-slot="tag"]')!
    expect(tag).toHaveClass('state-soft', `tint-context-${tint}`)
    expect(tag).toHaveAttribute('data-tint', tint)
    expect(tag).not.toHaveClass('tint-neutral')
  })

  it('removes itself with a button named by its label', async () => {
    const onRemove = vi.fn()
    renderWithUi(<Tag label="invoice" onRemove={onRemove} />)
    await userEvent.click(screen.getByRole('button', {name: 'Remove invoice'}))
    expect(onRemove).toHaveBeenCalledOnce()
  })

  it('reads its remove button in German with the language pack', () => {
    renderWithUi(<Tag label="Rechnung" onRemove={() => {}} />, {messages: de.messages})
    expect(screen.getByRole('button', {name: 'Rechnung entfernen'})).toBeInTheDocument()
  })

  it('disables the remove button', () => {
    renderWithUi(<Tag label="a" onRemove={() => {}} disabled />)
    expect(screen.getByRole('button', {name: 'Remove a'})).toBeDisabled()
  })
})

describe('TagAddButton', () => {
  it('is a dashed button in the shape of a tag with the default text', async () => {
    const onClick = vi.fn()
    renderWithUi(<TagAddButton onClick={onClick} />)
    const button = screen.getByRole('button', {name: 'Add tag'})
    expect(button).toHaveClass('h-5', 'rounded-full', 'border-dashed')
    expect(button).toHaveAttribute('type', 'button')
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('takes its text from the children', () => {
    renderWithUi(<TagAddButton>New label</TagAddButton>)
    expect(screen.getByRole('button', {name: 'New label'})).toBeInTheDocument()
  })
})
