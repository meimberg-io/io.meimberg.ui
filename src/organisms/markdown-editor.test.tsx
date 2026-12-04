import {describe, expect, it, vi} from 'vitest'
import {fireEvent, screen, waitFor} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {FIELD_INVALID_FRAME_CLASS} from '../atoms/internal/fieldInvalid'
import {MarkdownEditor} from './markdown-editor'

// Tiptap/ProseMirror's contentEditable handling depends on selection APIs that
// jsdom doesn't fully implement. We assert toolbar behaviour only; detailed
// content tests are E2E territory.

describe('MarkdownEditor', () => {
  it('mounts and renders the toolbar with English titles', async () => {
    renderWithUi(<MarkdownEditor value='Hello' onChange={vi.fn()} />)
    expect(await screen.findByRole('button', {name: 'Bold (⌘B)'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Insert image'})).toBeInTheDocument()
  })

  it('overrides toolbar titles via the labels prop', async () => {
    renderWithUi(<MarkdownEditor value='' onChange={vi.fn()} labels={{bold: 'Strong'}} />)
    expect(await screen.findByRole('button', {name: 'Strong'})).toBeInTheDocument()
  })

  it('shows the focus ring of a field while the writing area holds the focus, not the toolbar', async () => {
    const {container} = renderWithUi(<MarkdownEditor value='Hello' onChange={vi.fn()} aria-label='Description' />)
    const area = await screen.findByRole('textbox', {name: 'Description'})
    const frame = container.querySelector('[data-slot="markdown-editor"]') as HTMLElement
    expect(frame).toHaveClass('focus-ring')
    expect(frame).not.toHaveAttribute('data-open')
    fireEvent.focus(area)
    expect(frame).toHaveAttribute('data-open', 'true')
    fireEvent.blur(area)
    expect(frame).not.toHaveAttribute('data-open')
    fireEvent.focus(screen.getByRole('button', {name: 'Bold (⌘B)'}))
    expect(frame).not.toHaveAttribute('data-open')
  })

  it('keeps the role and name of the writing area when the editor renders again', async () => {
    const {rerender} = renderWithUi(<MarkdownEditor value='Hello' onChange={vi.fn()} aria-label='Description' />)
    const area = await screen.findByRole('textbox', {name: 'Description'})
    fireEvent.focus(area)
    rerender(<MarkdownEditor value='Hello' onChange={vi.fn()} aria-label='Description' placeholder='Text' />)
    expect(area).toHaveAttribute('role', 'textbox')
    expect(area).toHaveAttribute('aria-label', 'Description')
    expect(area).toHaveAttribute('aria-multiline', 'true')
  })

  it('marks the frame invalid with the destructive border and focus ring', async () => {
    const {container} = renderWithUi(<MarkdownEditor value='Hello' onChange={vi.fn()} aria-label='Description' invalid />)
    expect(await screen.findByRole('textbox', {name: 'Description'})).toHaveAttribute('aria-invalid', 'true')
    const frame = container.querySelector('[data-slot="markdown-editor"]') as HTMLElement
    expect(frame).toHaveAttribute('data-invalid')
    for (const name of FIELD_INVALID_FRAME_CLASS.split(' ')) expect(frame).toHaveClass(name)
  })

  it('reflects the disabled prop on the wrapper', () => {
    const {container} = renderWithUi(
      <MarkdownEditor value='' onChange={vi.fn()} disabled />,
    )
    // The contenteditable area should be marked non-editable.
    const editable = container.querySelector('[contenteditable]')
    if (editable) {
      expect(editable.getAttribute('contenteditable')).not.toBe('true')
    }
  })

  it('inserts an image via the inline URL popover (Enter submits)', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<MarkdownEditor value='Hello' onChange={onChange} />)
    await user.click(await screen.findByRole('button', {name: 'Insert image'}))
    const input = await screen.findByLabelText('Image URL')
    await user.clear(input)
    await user.type(input, 'https://example.com/a.png{Enter}')
    await waitFor(() => expect(screen.queryByLabelText('Image URL')).not.toBeInTheDocument())
    expect(onChange).toHaveBeenLastCalledWith(expect.stringContaining('![](https://example.com/a.png)'))
  })

  it('closes the URL popover on Escape without changing content', async () => {
    const onChange = vi.fn()
    const {user} = renderWithUi(<MarkdownEditor value='Hello' onChange={onChange} />)
    await user.click(await screen.findByRole('button', {name: 'Link'}))
    const input = await screen.findByLabelText('Link URL')
    expect(input).toHaveValue('https://')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByLabelText('Link URL')).not.toBeInTheDocument())
    expect(onChange).not.toHaveBeenCalled()
  })
})
