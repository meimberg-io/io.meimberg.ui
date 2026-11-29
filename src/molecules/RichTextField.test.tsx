import {useState, type ComponentProps} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {act, screen, waitFor} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {richTextField as richTextFieldDe} from '../i18n/de/richTextField'
import {FormField} from './FormField'
import {RichTextField} from './RichTextField'

// TipTap needs selection APIs jsdom lacks: the tests cover the states, names and commit moments, not typing.

function Controlled({initial = '**Bold** text', ...props}: Partial<ComponentProps<typeof RichTextField>> & {initial?: string}) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <RichTextField aria-label="Description" {...props} value={value} onChange={setValue} />
      <button type="button">Outside</button>
    </>
  )
}

describe('RichTextField', () => {
  it('stands open as a multi-line text box named by its label', async () => {
    renderWithUi(<Controlled />)
    const box = await screen.findByRole('textbox', {name: 'Description'})
    expect(box).toHaveAttribute('aria-multiline', 'true')
    expect(screen.getByRole('button', {name: 'Bold (⌘B)'})).toBeInTheDocument()
  })

  it('commits when the focus leaves the editor, not while it moves to the toolbar', async () => {
    const onCommit = vi.fn()
    renderWithUi(<Controlled onCommit={onCommit} />)
    const box = await screen.findByRole('textbox', {name: 'Description'})
    act(() => box.focus())
    act(() => screen.getByRole('button', {name: 'Bold (⌘B)'}).focus())
    await act(async () => new Promise(resolve => setTimeout(resolve, 5)))
    expect(onCommit).not.toHaveBeenCalled()
    act(() => screen.getByRole('button', {name: 'Outside'}).focus())
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
  })

  it('keeps marks, lists and links in the basic toolbar', async () => {
    renderWithUi(<Controlled toolbar="basic" />)
    expect(await screen.findByRole('button', {name: 'Bold (⌘B)'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Bullet list'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Link'})).toBeInTheDocument()
    expect(screen.queryByRole('button', {name: 'Heading 1'})).not.toBeInTheDocument()
    expect(screen.queryByRole('button', {name: 'Insert image'})).not.toBeInTheDocument()
  })

  it('marks the editor invalid and describes it', async () => {
    renderWithUi(<Controlled invalid aria-describedby="hint" />)
    const box = await screen.findByRole('textbox', {name: 'Description'})
    expect(box).toHaveAttribute('aria-invalid', 'true')
    expect(box).toHaveAttribute('aria-describedby', 'hint')
  })

  it('reads as text in read mode and edits after the edit button until Done', async () => {
    const onCommit = vi.fn()
    const {user} = renderWithUi(<Controlled mode="read" onCommit={onCommit} />)
    expect(screen.getByText('Bold').tagName).toBe('STRONG')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', {name: 'Edit: Description'}))
    expect(await screen.findByRole('textbox', {name: 'Description'})).toBeInTheDocument()
    await user.click(screen.getByRole('button', {name: 'Done'}))
    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', {name: 'Edit: Description'})).toHaveFocus())
  })

  it('turns back into text when the focus leaves the editor in read mode', async () => {
    const onCommit = vi.fn()
    const {user} = renderWithUi(<Controlled mode="read" onCommit={onCommit} />)
    await user.click(screen.getByRole('button', {name: 'Edit: Description'}))
    const box = await screen.findByRole('textbox', {name: 'Description'})
    // The editor opened from the button takes the focus itself.
    await waitFor(() => expect(box).toHaveFocus())
    act(() => screen.getByRole('button', {name: 'Outside'}).focus())
    await waitFor(() => expect(onCommit).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('shows only the text with readOnly, and the empty label without text', () => {
    renderWithUi(<Controlled initial="" readOnly />)
    expect(screen.getByText('No text')).toBeInTheDocument()
    expect(screen.queryByRole('button', {name: /Edit/})).not.toBeInTheDocument()
  })

  it('offers no edit button when disabled', () => {
    renderWithUi(<Controlled mode="read" disabled />)
    expect(screen.queryByRole('button', {name: /Edit/})).not.toBeInTheDocument()
  })

  it('takes its name from the surrounding FormField', async () => {
    const {user} = renderWithUi(
      <FormField label="Notes">
        <RichTextField value="" onChange={() => {}} mode="read" />
      </FormField>,
    )
    expect(screen.getByRole('button', {name: 'Edit Notes'})).toBeInTheDocument()
    await user.click(screen.getByRole('button', {name: 'Edit Notes'}))
    expect(await screen.findByRole('textbox', {name: 'Notes'})).toBeInTheDocument()
  })

  it('reads its labels from the app-wide messages', () => {
    renderWithUi(<Controlled initial="" mode="read" />, {messages: {richTextField: richTextFieldDe}})
    expect(screen.getByText('Kein Text')).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Bearbeiten: Description'})).toBeInTheDocument()
  })
})
