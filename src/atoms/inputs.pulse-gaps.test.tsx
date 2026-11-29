import {useState} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {fireEvent, render, screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useRecordForm} from '../hooks/use-record-form'
import type {Action} from '../lib/actions'
import {defineFields, type FieldFile} from '../lib/fields'
import {ActionMenuItems} from '../molecules/ActionMenu'
import {Form} from '../molecules/Form'
import {RecordFields} from '../molecules/RecordFields'
import {DropdownMenu, DropdownMenuContent, DropdownMenuTrigger} from '../ui/dropdown-menu'
import {FileField} from './FileField'
import {SegmentedControl} from './SegmentedControl'
import {TextField} from './TextField'

describe('SegmentedControl without a value', () => {
  it('shows no thumb, keeps the tab stop on the first segment and chooses with an arrow key', () => {
    const onChange = vi.fn()
    render(<SegmentedControl aria-label="Scope" value={null} options={[{value: 'a', label: 'A'}, {value: 'b', label: 'B'}]} onChange={onChange} />)
    const [first, second] = screen.getAllByRole('radio')
    expect(first).toHaveAttribute('tabindex', '0')
    expect(second).toHaveAttribute('tabindex', '-1')
    expect(document.querySelector('[data-slot="thumb"]')).toHaveAttribute('hidden')
    fireEvent.keyDown(screen.getByRole('radiogroup'), {key: 'ArrowRight'})
    expect(onChange).toHaveBeenCalledWith('a')
  })
})

describe('FileField deferred and with previews', () => {
  it('holds a chosen file without uploading and lists it', async () => {
    const onChange = vi.fn()
    function Held() {
      const [value, setValue] = useState<(FieldFile | File)[]>([])
      return (
        <FileField<FieldFile | File>
          deferred
          aria-label="Attachments"
          value={value}
          onChange={next => {
            onChange(next)
            setValue(next)
          }}
        />
      )
    }
    render(<Held />)
    const input = document.querySelector('[data-slot="file-input"]') as HTMLInputElement
    const file = new File(['x'], 'plan.pdf', {type: 'application/pdf'})
    await userEvent.upload(input, file)
    expect(onChange).toHaveBeenCalledWith([file])
    expect(screen.getByText('plan.pdf').closest('[data-slot="file"]')).toHaveAttribute('data-held', 'true')
  })

  it('shows a thumbnail per image with preview="image"', () => {
    render(<FileField aria-label="Photos" preview="image" value={[{id: 'p1', name: 'site.jpg', type: 'image/jpeg', url: 'https://example.test/site.jpg'}]} onChange={() => {}} />)
    expect(document.querySelector('[data-slot="file-thumbnail"]')).toHaveAttribute('src', 'https://example.test/site.jpg')
  })

  it('shows one round picture with remove with preview="avatar"', async () => {
    const onChange = vi.fn()
    render(<FileField aria-label="Picture" preview="avatar" deferred value={[{id: 'p1', name: 'me.jpg', type: 'image/jpeg', url: 'https://example.test/me.jpg'}]} onChange={onChange} />)
    expect(screen.getByRole('img', {name: 'me.jpg'})).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', {name: 'Remove me.jpg'}))
    expect(onChange).toHaveBeenCalledWith([])
  })
})

describe('TextField that grows', () => {
  it('sets its height from its text between rows and maxRows', () => {
    render(<TextField as="textarea" aria-label="Note" rows={2} maxRows={4} value="one" onChange={() => {}} />)
    const area = screen.getByRole('textbox', {name: 'Note'})
    expect(area.style.height).not.toBe('')
    expect(area.style.resize).toBe('none')
  })
})

describe('Form submitShortcut', () => {
  const fields = defineFields<{note: string}>([{id: 'note', label: 'Note', type: 'text', multiline: {min: 2, max: 6}}])

  function Capture({submitShortcut, submit}: {submitShortcut?: boolean; submit: () => {ok: true}}) {
    const form = useRecordForm({fields, save: {mode: 'explicit', submit}})
    return (
      <Form form={form} submitShortcut={submitShortcut}>
        <RecordFields fields={['note']} />
      </Form>
    )
  }

  it('submits on Cmd+Enter in a text area with submitShortcut', async () => {
    const submit = vi.fn(() => ({ok: true}) as const)
    render(<Capture submitShortcut submit={submit} />)
    fireEvent.keyDown(screen.getByRole('textbox', {name: 'Note'}), {key: 'Enter', metaKey: true})
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
  })

  it('does not without it', async () => {
    const submit = vi.fn(() => ({ok: true}) as const)
    render(<Capture submit={submit} />)
    fireEvent.keyDown(screen.getByRole('textbox', {name: 'Note'}), {key: 'Enter', metaKey: true})
    await new Promise(resolve => setTimeout(resolve, 20))
    expect(submit).not.toHaveBeenCalled()
  })
})

describe('external actions in a menu', () => {
  it('open in a new tab and say so', async () => {
    const actions: Action[] = [{id: 'open', label: 'Open in tracker', href: 'https://tracker.example.test/1', external: true}]
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
        <DropdownMenuContent>
          <ActionMenuItems actions={actions} />
        </DropdownMenuContent>
      </DropdownMenu>,
    )
    await userEvent.click(screen.getByRole('button', {name: 'Menu'}))
    const item = await screen.findByRole('menuitem', {name: /Open in tracker/})
    expect(item).toHaveAttribute('target', '_blank')
    expect(item).toHaveAttribute('rel', 'noopener noreferrer')
    expect(item).toHaveTextContent('opens in a new tab')
  })
})
