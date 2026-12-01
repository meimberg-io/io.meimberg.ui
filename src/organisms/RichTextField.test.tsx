import {useState, type ComponentProps} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {act, screen, waitFor} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {richTextField as richTextFieldDe} from '../i18n/de/richTextField'
import {FormField} from '../molecules/FormField'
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

  it('reads an HTML value sanitized on the read surface and never edits it', () => {
    renderWithUi(<Controlled initial={'<h1>Order shipped</h1><p onclick="alert(1)">Your <b>valves</b> are on the way.</p><script>window.hacked = true</script>'} format="html" mode="edit" />)
    const surface = document.querySelector('[data-slot="rich-text-field"]')!
    expect(surface).toHaveAttribute('data-mode', 'read')
    expect(screen.getByRole('heading', {level: 1, name: 'Order shipped'})).toBeInTheDocument()
    expect(screen.getByText('valves').tagName).toBe('B')
    expect(surface.querySelector('script, [onclick]')).toBeNull()
    expect(surface.querySelector('[data-slot="markdown"]')).toHaveAttribute('data-typography', 'damped')
    expect(screen.queryByRole('button', {name: /Edit/})).not.toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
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

  describe('where it reads', () => {
    const HEADINGS = '# Handover\n\nThe report is due.\n\n## Steps\n\nExport it.'

    it('opens the editor on a click on the text, not on a link in it, and shows its edit button only on hover or focus', async () => {
      const {user} = renderWithUi(<Controlled initial={'See the [plan](https://example.com) first.'} mode="read" />)
      const field = () => document.querySelector<HTMLElement>('[data-slot="rich-text-field"]')!
      expect(screen.getByRole('button', {name: 'Edit: Description'})).toHaveClass('opacity-0', 'group-hover/rich:opacity-100', 'focus-visible:opacity-100')
      screen.getByRole('link', {name: 'plan'}).addEventListener('click', event => event.preventDefault())
      await user.click(screen.getByRole('link', {name: 'plan'}))
      expect(field()).toHaveAttribute('data-mode', 'read')
      await user.click(screen.getByText(/first/))
      expect(field()).toHaveAttribute('data-mode', 'editing')
    })

    it('reads as text without a frame, the edit button at its head', () => {
      renderWithUi(<Controlled initial={HEADINGS} mode="read" />)
      const surface = document.querySelector<HTMLElement>('[data-slot="rich-text-field"]')!
      expect(surface).not.toHaveClass('border-[1.5px]')
      expect(surface).not.toHaveClass('bg-card')
      const [content, edit] = [...surface.children]
      expect(content).toContainElement(document.querySelector('[data-slot="rich-text-content"]'))
      expect(edit).toBe(screen.getByRole('button', {name: 'Edit: Description'}))
    })

    it('reads on a muted surface while it only reads, and shows the placeholder on it when empty', () => {
      renderWithUi(<Controlled initial="" readOnly placeholder="Add a note…" />)
      const surface = document.querySelector<HTMLElement>('[data-slot="rich-text-field"]')!
      expect(surface).toHaveClass('border-[1.5px]', 'surface-sunken')
      expect(surface).toHaveTextContent('Add a note…')
    })

    it('damps the headings of the text to the size of the body text', () => {
      renderWithUi(<Controlled initial={HEADINGS} readOnly />)
      const prose = document.querySelector<HTMLElement>('[data-slot="rich-text-content"] .prose')!
      expect(prose).toHaveClass('body-sm', 'prose-headings:text-[length:var(--type-body-sm-size)]', 'prose-headings:font-semibold')
      expect(prose.querySelector('h1')).toHaveTextContent('Handover')
    })

    it('limits a long text to its height and opens it with "Show more"', async () => {
      const height = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(600)
      try {
        const {user} = renderWithUi(<Controlled initial={HEADINGS} mode="read" maxHeight={120} />)
        const content = document.querySelector<HTMLElement>('[data-slot="rich-text-content"]')!
        expect(content.style.maxHeight).toBe('120px')
        expect(content).toHaveAttribute('data-limited', 'true')
        const more = screen.getByRole('button', {name: 'Show more'})
        expect(more).toHaveAttribute('aria-expanded', 'false')
        expect(more).toHaveAttribute('aria-controls', content.id)
        await user.click(more)
        expect(content.style.maxHeight).toBe('')
        expect(screen.getByRole('button', {name: 'Show less'})).toHaveAttribute('aria-expanded', 'true')
      } finally {
        height.mockRestore()
      }
    })

    it('offers no "Show more" while the text fits, nor with `maxHeight` false', () => {
      const height = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(600)
      try {
        renderWithUi(<Controlled initial={HEADINGS} readOnly maxHeight={false} />)
        expect(screen.queryByRole('button', {name: 'Show more'})).toBeNull()
      } finally {
        height.mockRestore()
      }
      renderWithUi(<Controlled initial={HEADINGS} readOnly />)
      expect(screen.queryByRole('button', {name: 'Show more'})).toBeNull()
    })

    it('says "Show more" in German from the app-wide messages', () => {
      const height = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(600)
      try {
        renderWithUi(<Controlled initial={HEADINGS} readOnly />, {messages: {richTextField: richTextFieldDe}})
        expect(screen.getByRole('button', {name: 'Mehr anzeigen'})).toBeInTheDocument()
      } finally {
        height.mockRestore()
      }
    })
  })
})
