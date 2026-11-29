import {describe, expect, it, vi} from 'vitest'
import {fireEvent, render, screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {z} from 'zod'
import {useRecordForm} from '../hooks/use-record-form'
import type {Action} from '../lib/actions'
import {defineFields} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import {RecordFields} from '../molecules/RecordFields'
import {DetailDialogWrapper} from './detail-dialog-wrapper'
import {FormDialog} from './FormDialog'

type Target = {name: string; url: string}

const fields = defineFields<Target>([
  {id: 'name', label: 'Name', type: 'text', editable: true},
  {id: 'url', label: 'Address', type: 'text', editable: true},
])

const schema = z.object({name: z.string().trim().min(1, 'Enter a name'), url: z.string()})

const record: Target = {name: 'Hook', url: 'https://example.test'}

function titleButton(): HTMLButtonElement {
  return document.querySelector('button[data-slot="record-title"]') as HTMLButtonElement
}

function FieldDialog({saveField, onOpenChange = () => {}, titleField}: {saveField: (change: {name: string; value: unknown; parsed: unknown}) => FormSaveResult | Promise<FormSaveResult>; onOpenChange?: (open: boolean) => void; titleField?: string}) {
  const form = useRecordForm<Target, Target>({fields, record, recordKey: 'hook', schema, save: {mode: 'field', saveField}})
  return (
    <FormDialog open onOpenChange={onOpenChange} title="Target" titleField={titleField} form={form}>
      <RecordFields fields={['url']} />
    </FormDialog>
  )
}

describe('FormDialog with a form that saves per field', () => {
  it('shows only Close and no submit', () => {
    render(<FieldDialog saveField={() => ({ok: true})} />)
    expect(screen.getByRole('button', {name: 'Close'})).toBeInTheDocument()
    expect(screen.queryByRole('button', {name: 'Save'})).toBeNull()
    expect(screen.queryByRole('button', {name: 'Cancel'})).toBeNull()
  })

  it('saves a value not saved yet when it closes', async () => {
    const saveField = vi.fn(() => ({ok: true}) as const)
    const onOpenChange = vi.fn()
    render(<FieldDialog saveField={saveField} onOpenChange={onOpenChange} />)
    await userEvent.click(screen.getByRole('button', {name: /Edit Address/}))
    const input = screen.getByRole('textbox', {name: 'Address'})
    // Typed, not yet committed: closing saves it.
    fireEvent.change(input, {target: {value: 'https://example.test/new'}})
    fireEvent.click(screen.getByRole('button', {name: 'Close'}))
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(saveField).toHaveBeenCalledWith(expect.objectContaining({name: 'url', value: 'https://example.test/new'}))
  })

  it('stays open when the save fails and asks before it drops the value', async () => {
    const onOpenChange = vi.fn()
    render(<FieldDialog saveField={() => ({ok: false, fieldErrors: {url: ['Unreachable']}})} onOpenChange={onOpenChange} />)
    await userEvent.click(screen.getByRole('button', {name: /Edit Address/}))
    fireEvent.change(screen.getByRole('textbox', {name: 'Address'}), {target: {value: 'https://broken.test'}})
    fireEvent.click(screen.getByRole('button', {name: 'Close'}))
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', {name: 'Discard'}))
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })
})

describe('FormDialog titleField', () => {
  it('edits the title in place as its field and shows its error under it', async () => {
    const saveField = vi.fn((change: {parsed: unknown}) => ({ok: true, record: {...record, name: String(change.parsed)}}))
    render(<FieldDialog saveField={saveField} titleField="name" />)
    await userEvent.click(titleButton())
    const input = screen.getByRole('textbox', {name: 'Name'})
    await userEvent.clear(input)
    await userEvent.type(input, '  Mail hook  {Enter}')
    await waitFor(() => expect(saveField).toHaveBeenCalled())
    // The schema's trim reaches the save as the parsed value.
    expect(saveField.mock.calls[0][0]).toMatchObject({name: 'name', value: '  Mail hook  ', parsed: 'Mail hook'})

    await userEvent.click(titleButton())
    await userEvent.clear(screen.getByRole('textbox', {name: 'Name'}))
    await userEvent.keyboard('{Enter}')
    const error = await screen.findByText('Enter a name')
    expect(error).toHaveAttribute('data-slot', 'title-error')
    expect(titleButton()).toHaveAttribute('aria-describedby', error.id)
  })

  it('takes Escape in the title for the title, not for the dialog', async () => {
    const onOpenChange = vi.fn()
    render(<FieldDialog saveField={() => ({ok: true})} titleField="name" onOpenChange={onOpenChange} />)
    await userEvent.click(titleButton())
    await userEvent.type(screen.getByRole('textbox', {name: 'Name'}), 'x')
    await userEvent.keyboard('{Escape}')
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', {name: 'Hook'})).toBeInTheDocument()
  })
})

describe('FormDialog explicit saving', () => {
  function ExplicitDialog({submit, onOpenChange, submitShortcut}: {submit: () => FormSaveResult | Promise<FormSaveResult>; onOpenChange: (open: boolean) => void; submitShortcut?: boolean}) {
    const form = useRecordForm<Target, Target>({fields, record, schema, save: {mode: 'explicit', submit}})
    return (
      <FormDialog open onOpenChange={onOpenChange} title="Target" form={form} submitShortcut={submitShortcut}>
        <RecordFields fields={['name', 'url']} />
      </FormDialog>
    )
  }

  it('stays open when the save answers a failure without a message', async () => {
    const onOpenChange = vi.fn()
    const submit = vi.fn(() => ({ok: false}) as const)
    render(<ExplicitDialog submit={submit} onOpenChange={onOpenChange} />)
    await userEvent.click(screen.getByRole('button', {name: 'Save'}))
    await waitFor(() => expect(submit).toHaveBeenCalled())
    await new Promise(resolve => setTimeout(resolve, 20))
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('closes after a save that went through', async () => {
    const onOpenChange = vi.fn()
    render(<ExplicitDialog submit={() => ({ok: true})} onOpenChange={onOpenChange} />)
    await userEvent.click(screen.getByRole('button', {name: 'Save'}))
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })

  it('submits on Cmd+Enter or Ctrl+Enter with submitShortcut, also in a text field', async () => {
    const submit = vi.fn(() => ({ok: true}) as const)
    render(<ExplicitDialog submit={submit} onOpenChange={() => {}} submitShortcut />)
    expect(screen.getByRole('button', {name: 'Save'})).toHaveAttribute('aria-keyshortcuts')
    fireEvent.keyDown(screen.getByRole('textbox', {name: 'Name'}), {key: 'Enter', ctrlKey: true})
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
  })

  it('does not submit on Cmd+Enter without submitShortcut', async () => {
    const submit = vi.fn(() => ({ok: true}) as const)
    render(<ExplicitDialog submit={submit} onOpenChange={() => {}} />)
    fireEvent.keyDown(screen.getByRole('textbox', {name: 'Name'}), {key: 'Enter', metaKey: true})
    await new Promise(resolve => setTimeout(resolve, 20))
    expect(submit).not.toHaveBeenCalled()
  })
})

describe('FormDialog headerActions', () => {
  it('renders actions before the close button; an external one opens a new tab', () => {
    const open: Action = {id: 'open', label: 'Open in tracker', href: 'https://tracker.example.test/1', external: true}
    render(
      <FormDialog open onOpenChange={() => {}} title="Task" headerActions={[open]}>
        body
      </FormDialog>,
    )
    const link = screen.getByRole('link', {name: /Open in tracker/})
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveAccessibleName('Open in tracker (opens in a new tab)')
    const close = screen.getByRole('button', {name: 'Close dialog'})
    expect(link.compareDocumentPosition(close) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})

describe('DetailDialogWrapper with a form', () => {
  function Detail({saveField, onOpenChange = () => {}}: {saveField: () => FormSaveResult; onOpenChange?: (open: boolean) => void}) {
    const form = useRecordForm<Target, Target>({fields, record, schema, save: {mode: 'field', saveField}})
    return (
      <DetailDialogWrapper open onOpenChange={onOpenChange} title="Target" titleField="name" form={form}>
        <RecordFields fields={['url']} />
      </DetailDialogWrapper>
    )
  }

  it('edits the title as its field and binds the body to the form', async () => {
    const saveField = vi.fn(() => ({ok: true}) as const)
    render(<Detail saveField={saveField} />)
    expect(document.querySelector('form')).not.toBeNull()
    await userEvent.click(screen.getByRole('heading', {name: 'Hook'}).querySelector('button') as HTMLButtonElement)
    await userEvent.type(screen.getByRole('textbox', {name: 'Name'}), ' 2{Enter}')
    await waitFor(() => expect(saveField).toHaveBeenCalledWith(expect.objectContaining({name: 'name', value: 'Hook 2'})))
  })

  it('saves what is not saved yet before it closes', async () => {
    const saveField = vi.fn(() => ({ok: true}) as const)
    const onOpenChange = vi.fn()
    render(<Detail saveField={saveField} onOpenChange={onOpenChange} />)
    await userEvent.click(screen.getByRole('button', {name: /Edit Address/}))
    fireEvent.change(screen.getByRole('textbox', {name: 'Address'}), {target: {value: 'https://example.test/b'}})
    fireEvent.click(screen.getByRole('button', {name: 'Close'}))
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(saveField).toHaveBeenCalledWith(expect.objectContaining({name: 'url', value: 'https://example.test/b'}))
  })
})
