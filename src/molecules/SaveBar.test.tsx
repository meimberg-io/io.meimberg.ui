import {describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useRecordForm} from '../hooks/use-record-form'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {defineFields} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import type {SaveBarProps} from '../lib/record-components'
import {Form} from '../organisms/Form'
import {FormErrorSummary} from './FormErrorSummary'
import {FormField} from './FormField'
import {SaveBar} from './SaveBar'

interface Note {
  title: string
}

const fields = defineFields<Note>([{id: 'title', label: 'Title', type: 'text', editable: true}])

function NoteForm({
  submit,
  mode = 'explicit',
  summary = false,
  bar = {},
}: {
  submit: () => FormSaveResult | Promise<FormSaveResult>
  mode?: 'explicit' | 'field'
  summary?: boolean
  bar?: Omit<SaveBarProps, 'form'>
}) {
  const form = useRecordForm<Note, Note>({
    fields,
    record: {title: 'Draft'},
    save: mode === 'explicit' ? {mode, submit} : {mode, saveField: submit},
  })
  return (
    <Form form={form}>
      {summary && <FormErrorSummary />}
      <FormField name="title" label="Title">
        {binding => <input ref={binding.ref} value={String(binding.value)} onChange={event => binding.onChange(event.target.value)} />}
      </FormField>
      <SaveBar {...bar} />
    </Form>
  )
}

describe('SaveBar', () => {
  it('stands only while the form holds changes', async () => {
    const user = userEvent.setup()
    render(<NoteForm submit={() => undefined} />)
    expect(screen.queryByRole('region', {name: 'Unsaved changes'})).not.toBeInTheDocument()
    await user.type(screen.getByLabelText('Title'), '!')
    const bar = screen.getByRole('region', {name: 'Unsaved changes'})
    expect(bar).toHaveClass('sticky')
    await user.clear(screen.getByLabelText('Title'))
    await user.type(screen.getByLabelText('Title'), 'Draft')
    expect(screen.queryByRole('region', {name: 'Unsaved changes'})).not.toBeInTheDocument()
  })

  it('is not shown for a form that saves per field', async () => {
    const user = userEvent.setup()
    render(<NoteForm mode="field" submit={() => ({ok: false})} />)
    await user.type(screen.getByLabelText('Title'), '!')
    expect(screen.queryByRole('region', {name: 'Unsaved changes'})).not.toBeInTheDocument()
  })

  it('shows the save as busy while it runs', async () => {
    const user = userEvent.setup()
    let finish: () => void = () => {}
    render(<NoteForm submit={() => new Promise<void>(resolve => (finish = resolve))} />)
    await user.type(screen.getByLabelText('Title'), '!')
    await user.click(screen.getByRole('button', {name: 'Save'}))
    const bar = screen.getByRole('region', {name: 'Unsaved changes'})
    await waitFor(() => expect(within(bar).getByText('Saving…', {selector: '[aria-live]'})).toBeInTheDocument())
    expect(within(bar).getByRole('button', {name: 'Discard'})).toBeDisabled()
    finish()
    await waitFor(() => expect(screen.queryByRole('region', {name: 'Unsaved changes'})).not.toBeInTheDocument())
  })

  it('counts the errors and jumps to the overview', async () => {
    const user = userEvent.setup()
    render(<NoteForm summary submit={() => ({ok: false, fieldErrors: {title: ['Taken']}})} />)
    await user.type(screen.getByLabelText('Title'), '!')
    await user.click(screen.getByRole('button', {name: 'Save'}))
    await user.click(await screen.findByRole('button', {name: '1 error'}))
    expect(screen.getByRole('alert')).toHaveFocus()
  })

  it('jumps to the first field with an error without an overview', async () => {
    const user = userEvent.setup()
    render(<NoteForm submit={() => ({ok: false, fieldErrors: {title: ['Taken']}})} />)
    await user.type(screen.getByLabelText('Title'), '!')
    await user.click(screen.getByRole('button', {name: 'Save'}))
    await user.click(await screen.findByRole('button', {name: '1 error'}))
    await waitFor(() => expect(screen.getByLabelText('Title')).toHaveFocus())
  })

  it('discards the changes', async () => {
    const user = userEvent.setup()
    const submit = vi.fn()
    render(<NoteForm submit={submit} bar={{position: 'static'}} />)
    await user.type(screen.getByLabelText('Title'), '!')
    expect(screen.getByRole('region', {name: 'Unsaved changes'})).not.toHaveClass('sticky')
    await user.click(screen.getByRole('button', {name: 'Discard'}))
    expect(screen.getByLabelText('Title')).toHaveValue('Draft')
    expect(submit).not.toHaveBeenCalled()
  })

  it('takes labels per instance and from the app', async () => {
    const user = userEvent.setup()
    const {unmount} = render(<NoteForm submit={() => undefined} bar={{labels: {save: 'Store'}}} />)
    await user.type(screen.getByLabelText('Title'), '!')
    expect(screen.getByRole('button', {name: 'Store'})).toBeInTheDocument()
    unmount()

    render(
      <UiI18nProvider messages={de.messages}>
        <NoteForm submit={() => undefined} />
      </UiI18nProvider>,
    )
    await user.type(screen.getByLabelText('Title'), '!')
    const bar = screen.getByRole('region', {name: 'Ungespeicherte Änderungen'})
    expect(within(bar).getByRole('button', {name: 'Speichern'})).toBeInTheDocument()
    expect(within(bar).getByRole('button', {name: 'Verwerfen'})).toBeInTheDocument()
  })
})
