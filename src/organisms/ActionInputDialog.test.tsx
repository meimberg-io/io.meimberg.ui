import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useState} from 'react'
import {z} from 'zod'
import {useRecordForm} from '../hooks/use-record-form'
import type {Action} from '../lib/actions'
import {defineFields} from '../lib/fields'
import {actionInput, type FormSaveResult} from '../lib/form'
import type {RecordSave} from '../lib/record-components'
import {ActionButton} from '../atoms/ActionButton'
import {ActionMenu} from '../atoms/ActionMenu'
import {Form} from './Form'
import {RecordField} from '../molecules/RecordField'
import {Page} from '../templates/Page'
import {renderZone} from '../internal/collection/test-harness'
import {ActionInputDialog, ActionInputHostProvider} from './ActionInputDialog'
import {BulkActionBar} from './BulkActionBar'
import type {ServiceRequest} from './collection-story-data'
import {DataTable} from './DataTable'

const isMobile = vi.hoisted(() => ({value: false}))
vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => isMobile.value}))

beforeEach(() => {
  isMobile.value = false
})

interface Transition {
  status: string | null
  comment: string
}

const transitionFields = defineFields<Transition>([
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    options: [
      {value: 'waiting', label: 'Waiting'},
      {value: 'done', label: 'Done'},
    ],
  },
  {id: 'comment', label: 'Comment', type: 'text'},
])

const transitionSchema = z.object({
  status: z.string({message: 'Choose a status'}).nullable().refine(value => value !== null, 'Choose a status'),
  comment: z.string().min(3, 'Write at least three characters'),
})

function transition(submit: (values: Transition) => FormSaveResult | Promise<FormSaveResult>, extra: Partial<Action> = {}): Action {
  return {
    id: 'transition',
    label: 'Change status',
    input: actionInput<Transition>({
      title: 'Change the status',
      description: 'The requester gets the comment by mail.',
      submitLabel: 'Change',
      fields: transitionFields,
      schema: transitionSchema,
      defaultValues: () => ({status: 'waiting'}),
      submit,
    }),
    ...extra,
  }
}

const dialog = () => screen.getByRole('dialog', {name: 'Change the status'})

async function fillAndSubmit(user: ReturnType<typeof userEvent.setup>, comment: string) {
  const comments = within(dialog()).getByRole('textbox', {name: 'Comment'})
  await user.clear(comments)
  await user.type(comments, comment)
  await user.click(within(dialog()).getByRole('button', {name: 'Change'}))
}

interface Ticket {
  id: string
  title: string
}

const ticketFields = defineFields<Ticket>([{id: 'title', label: 'Title', type: 'text', editable: true}])

function RecordWithAction({save, action}: {save: RecordSave<{title: string}, {title: string}>; action: Action}) {
  const form = useRecordForm<Ticket, {title: string}>({fields: ticketFields, record: {id: 'T-1', title: 'Printer jams'}, save})
  return (
    <Page title="Printer jams" actions={[action]}>
      <Form form={form} aria-label="Ticket">
        <RecordField name="title" />
      </Form>
    </Page>
  )
}

const recordSaves: [string, () => RecordSave<{title: string}, {title: string}>][] = [
  ['per field', () => ({mode: 'field', saveField: vi.fn(() => ({ok: true as const}))})],
  ['explicitly', () => ({mode: 'explicit', submit: vi.fn(() => ({ok: true as const}))})],
]

describe.each(recordSaves)('An action with input on a record that saves %s', (_mode, makeSave) => {
  it('opens its form from the page header, runs with the values and closes', async () => {
    const user = userEvent.setup()
    const save = makeSave()
    const submit = vi.fn<(values: Transition) => FormSaveResult>(() => ({ok: true as const}))
    render(<RecordWithAction save={save} action={transition(submit)} />)
    await user.click(screen.getByRole('button', {name: 'Change status'}))
    expect(within(dialog()).getByRole('combobox', {name: 'Status'})).toHaveFocus()
    expect(within(dialog()).getByText('The requester gets the comment by mail.')).toBeInTheDocument()
    expect(within(dialog()).getByRole('combobox', {name: 'Status'})).toHaveTextContent('Waiting')
    await fillAndSubmit(user, 'Waiting for the part')
    await waitFor(() => expect(submit).toHaveBeenCalledWith({status: 'waiting', comment: 'Waiting for the part'}))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    if (save.mode === 'field') expect(save.saveField).not.toHaveBeenCalled()
    else expect(save.submit).not.toHaveBeenCalled()
  })

  it('validates its small form before it runs', async () => {
    const user = userEvent.setup()
    const submit = vi.fn(() => ({ok: true as const}))
    render(<RecordWithAction save={makeSave()} action={transition(submit)} />)
    await user.click(screen.getByRole('button', {name: 'Change status'}))
    await fillAndSubmit(user, 'no')
    expect(await within(dialog()).findAllByText('Write at least three characters')).not.toHaveLength(0)
    expect(submit).not.toHaveBeenCalled()
  })
})

describe('ActionInputDialog', () => {
  it('shows the errors of the run at the fields and in the overview and stays open', async () => {
    const user = userEvent.setup()
    const submit = vi.fn(() => ({ok: false as const, message: 'The ticket was closed meanwhile', fieldErrors: {comment: ['Mention the part number']}}))
    render(<Page title="Ticket" actions={[transition(submit)]} />)
    await user.click(screen.getByRole('button', {name: 'Change status'}))
    await fillAndSubmit(user, 'Waiting')
    expect(await within(dialog()).findByText('The ticket was closed meanwhile')).toBeInTheDocument()
    expect(within(dialog()).getAllByText('Mention the part number').length).toBeGreaterThan(0)
    expect(within(dialog()).getByRole('textbox', {name: 'Comment'})).toHaveValue('Waiting')
  })

  it('names a run that throws as failed', async () => {
    const user = userEvent.setup()
    const submit = vi.fn(async () => {
      throw new Error('')
    })
    render(<Page title="Ticket" actions={[transition(submit)]} />)
    await user.click(screen.getByRole('button', {name: 'Change status'}))
    await fillAndSubmit(user, 'Waiting')
    expect(await within(dialog()).findByText('Saving failed.')).toBeInTheDocument()
  })

  it('starts each opening from the default values and calls onDone after a run', async () => {
    const user = userEvent.setup()
    const onDone = vi.fn()
    render(
      <Page title="Ticket">
        <ActionButton action={transition(() => ({ok: true}))} onDone={onDone} />
      </Page>,
    )
    await user.click(screen.getByRole('button', {name: 'Change status'}))
    await user.type(within(dialog()).getByRole('textbox', {name: 'Comment'}), 'Half')
    await user.click(within(dialog()).getByRole('button', {name: 'Cancel'}))
    const question = await screen.findByRole('alertdialog', {name: 'Discard changes?'})
    expect(question).toHaveTextContent('The changes in this dialog are lost.')
    await user.click(within(question).getByRole('button', {name: 'Discard'}))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(onDone).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', {name: 'Change status'}))
    expect(within(dialog()).getByRole('textbox', {name: 'Comment'})).toHaveValue('')
    await fillAndSubmit(user, 'Done now')
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1))
  })

  it('opens from an action menu and from the row menu of a table', async () => {
    const user = userEvent.setup()
    const submit = vi.fn<(values: Transition) => FormSaveResult>(() => ({ok: true as const}))
    const rows = [{id: 'T-1', title: 'Printer jams'}]
    render(
      <Page title="Tickets">
        <ActionMenu actions={[transition(submit)]} label="Ticket actions" />
        <DataTable<Ticket>
          aria-label="Tickets"
          fields={[...ticketFields]}
          rows={rows}
          getRowId={row => row.id}
          rowActions={() => ({menu: [transition(submit, {id: 'row-transition'})]})}
        />
      </Page>,
    )
    await user.click(screen.getByRole('button', {name: 'Ticket actions'}))
    await user.click(await screen.findByRole('menuitem', {name: 'Change status'}))
    await fillAndSubmit(user, 'From the menu')
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    const row = document.querySelector('tbody > tr') as HTMLElement
    await user.click(within(row).getByRole('button', {name: 'More actions'}))
    await user.click(await screen.findByRole('menuitem', {name: 'Change status'}))
    await fillAndSubmit(user, 'From the row')
    await waitFor(() => expect(submit).toHaveBeenLastCalledWith({status: 'waiting', comment: 'From the row'}))
  })

  it('opens from the bulk bar with the selected rows', async () => {
    const submit = vi.fn<(values: Transition) => FormSaveResult>(() => ({ok: true as const}))
    const {user} = renderZone(
      <ActionInputHostProvider>
        <BulkActionBar<ServiceRequest> actions={rows => [transition(submit, {label: `Change status of ${rows.length}`})]} />
      </ActionInputHostProvider>,
      {initialSelection: ['SR-2002', 'SR-2005']},
    )
    await user.click(await screen.findByRole('button', {name: 'Change status of 2'}))
    await fillAndSubmit(user, 'All of them')
    await waitFor(() => expect(submit).toHaveBeenCalledWith({status: 'waiting', comment: 'All of them'}))
  })

  it('is opened by its own state when used directly', async () => {
    const user = userEvent.setup()
    const submit = vi.fn(() => ({ok: true as const}))
    function Direct() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open
          </button>
          <ActionInputDialog action={transition(submit)} open={open} onOpenChange={setOpen} />
        </>
      )
    }
    render(<Direct />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', {name: 'Open'}))
    await fillAndSubmit(user, 'Directly')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(submit).toHaveBeenCalledTimes(1)
  })

  it('takes a destructive tone into its submit button', async () => {
    const user = userEvent.setup()
    render(
      <ActionInputHostProvider>
        <ActionButton action={transition(() => ({ok: true}), {tone: 'destructive'})} />
      </ActionInputHostProvider>,
    )
    await user.click(screen.getByRole('button', {name: 'Change status'}))
    expect(within(dialog()).getByRole('button', {name: 'Change'}).className).toMatch(/destructive/)
  })

  it('takes an ai tone into its submit button', async () => {
    const user = userEvent.setup()
    render(
      <ActionInputHostProvider>
        <ActionButton action={transition(() => ({ok: true}), {tone: 'ai'})} />
      </ActionInputHostProvider>,
    )
    await user.click(screen.getByRole('button', {name: 'Change status'}))
    expect(within(dialog()).getByRole('button', {name: 'Change'}).className).toContain('tint-ai')
  })

  it('names the mistake when no host opens the action', async () => {
    const user = userEvent.setup()
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<ActionButton action={transition(() => ({ok: true}))} />)
    await user.click(screen.getByRole('button', {name: 'Change status'}))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(error).toHaveBeenCalledWith(expect.stringContaining('The action "transition" has an input but no host opens it.'))
    error.mockRestore()
  })
})
