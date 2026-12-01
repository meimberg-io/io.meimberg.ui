import {describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useState} from 'react'
import {z} from 'zod'
import {useRecordForm} from '../hooks/use-record-form'
import type {Action} from '../lib/actions'
import {defineFields} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import {RecordFields} from './RecordFields'
import {Star} from '../particles/icons'
import {UiI18nProvider} from '../i18n/context'
import {form as formDe} from '../i18n/de/form'
import {formDialog as formDialogDe} from '../i18n/de/formDialog'
import {FormDialog} from './FormDialog'

describe('FormDialog', () => {
  it('renders caption, title and body when open', () => {
    render(
      <FormDialog
        open
        onOpenChange={() => {}}
        caption="New project"
        title="Configure project"
        submitLabel="Create"
        onSubmit={() => {}}
      >
        <p>Body content</p>
      </FormDialog>,
    )
    expect(screen.getByText('New project')).toBeInTheDocument()
    expect(screen.getByRole('heading', {name: 'Configure project'})).toBeInTheDocument()
    expect(screen.getByText('Body content')).toBeInTheDocument()
  })

  it('shows passive content at the end of the title line, before the close button', () => {
    render(
      <FormDialog open onOpenChange={() => {}} title="Configure project" headerEnd={<span>Acme Corp</span>}>
        body
      </FormDialog>,
    )
    const end = document.querySelector('[data-slot="header-end"]') as HTMLElement
    expect(end).toHaveTextContent('Acme Corp')
    const titleBlock = screen.getByRole('heading', {name: 'Configure project'}).parentElement as HTMLElement
    const line = end.parentElement as HTMLElement
    expect(titleBlock.parentElement).toBe(line)
    // Under the title in a narrow dialog, beside it from the container width `md` on.
    expect(line).toHaveClass('flex-col', '@md/dialog-header:flex-row')
    expect(line.parentElement).toHaveClass('@container/dialog-header')
    const close = screen.getByRole('button', {name: 'Close dialog'})
    expect(line.parentElement!.nextElementSibling).toContainElement(close)
    expect(end.compareDocumentPosition(close) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('renders no header end without content', () => {
    render(
      <FormDialog open onOpenChange={() => {}} title="Configure project">
        body
      </FormDialog>,
    )
    expect(document.querySelector('[data-slot="header-end"]')).toBeNull()
  })

  it('renders submit + cancel buttons in form mode', () => {
    render(
      <FormDialog
        open
        onOpenChange={() => {}}
        title="t"
        submitLabel="Create"
        onSubmit={() => {}}
      >
        body
      </FormDialog>,
    )
    expect(screen.getByRole('button', {name: 'Create'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Cancel'})).toBeInTheDocument()
  })

  it('omits the submit button in view-only mode (no submitLabel)', () => {
    render(
      <FormDialog open onOpenChange={() => {}} title="Details">
        body
      </FormDialog>,
    )
    expect(screen.queryByRole('button', {name: 'Create'})).not.toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Close'})).toBeInTheDocument()
  })

  it('fires onSubmit when the submit button is clicked', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <FormDialog open onOpenChange={() => {}} title="t" submitLabel="OK" onSubmit={onSubmit}>
        body
      </FormDialog>,
    )
    await user.click(screen.getByRole('button', {name: 'OK'}))
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('marks the submit busy, spins the icon and ignores clicks while submitBusy', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <FormDialog open onOpenChange={() => {}} title="t" submitLabel="OK" submitBusy onSubmit={onSubmit}>
        body
      </FormDialog>,
    )
    const submit = screen.getByRole('button', {name: 'OK'})
    expect(submit).toHaveAttribute('aria-busy', 'true')
    expect(submit).toHaveAttribute('data-busy', 'true')
    // Busy is not disabled — no disabled look, clicks are swallowed by Button.
    expect(submit).not.toBeDisabled()
    expect(submit.querySelector('svg.animate-spin')).toBeTruthy()
    expect(screen.getByRole('button', {name: 'Cancel'})).toBeDisabled()
    await user.click(submit)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('does not fire onSubmit when submitDisabled', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <FormDialog open onOpenChange={() => {}} title="t" submitLabel="OK" submitDisabled onSubmit={onSubmit}>
        body
      </FormDialog>,
    )
    expect(screen.getByRole('button', {name: 'OK'})).toBeDisabled()
    await user.click(screen.getByRole('button', {name: 'OK'}))
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('takes label and icon of the submit from its purpose: save with a check, create with a plus', () => {
    const {rerender} = render(
      <FormDialog open onOpenChange={() => {}} title="t" purpose="save" onSubmit={() => {}}>
        body
      </FormDialog>,
    )
    let submit = screen.getByRole('button', {name: 'Save'})
    expect(submit).toHaveClass('tint-primary')
    expect(submit.querySelector('svg.lucide-check')).toBeTruthy()
    rerender(
      <FormDialog open onOpenChange={() => {}} title="t" purpose="create" onSubmit={() => {}}>
        body
      </FormDialog>,
    )
    submit = screen.getByRole('button', {name: 'Create'})
    expect(submit).toHaveClass('tint-primary')
    expect(submit.querySelector('svg.lucide-plus')).toBeTruthy()
  })

  it('names the create purpose in the language of the app, and keeps a submit label of its own', () => {
    const {rerender} = render(
      <UiI18nProvider messages={{formDialog: formDialogDe}}>
        <FormDialog open onOpenChange={() => {}} title="t" purpose="create" onSubmit={() => {}}>
          body
        </FormDialog>
      </UiI18nProvider>,
    )
    expect(screen.getByRole('button', {name: 'Anlegen'})).toBeInTheDocument()
    rerender(
      <FormDialog open onOpenChange={() => {}} title="t" purpose="create" submitLabel="Create ticket" onSubmit={() => {}}>
        body
      </FormDialog>,
    )
    expect(screen.getByRole('button', {name: 'Create ticket'}).querySelector('svg.lucide-plus')).toBeTruthy()
  })

  it('makes a destructive submit red and without icon', () => {
    render(
      <FormDialog open onOpenChange={() => {}} title="t" submitLabel="Delete" submitTone="destructive" onSubmit={() => {}}>
        body
      </FormDialog>,
    )
    const submit = screen.getByRole('button', {name: 'Delete'})
    expect(submit).toHaveClass('tint-destructive')
    expect(submit.querySelector('svg')).toBeNull()
  })

  it('replaces the icon of the submit with the spinner while busy', () => {
    render(
      <FormDialog open onOpenChange={() => {}} title="t" submitLabel="OK" submitBusy onSubmit={() => {}}>
        body
      </FormDialog>,
    )
    const submit = screen.getByRole('button', {name: 'OK'})
    expect(submit.querySelector('svg.lucide-check')).toBeNull()
    expect(submit.querySelector('svg.animate-spin')).toBeTruthy()
  })

  it('takes its width as a step and shows an icon in the tone it is given', () => {
    const {rerender} = render(
      <FormDialog open onOpenChange={() => {}} title="t">
        body
      </FormDialog>,
    )
    expect(screen.getByRole('dialog').style.maxWidth).toBe('620px')
    expect(screen.getByRole('dialog').querySelector('[data-slot="dialog-icon"]')).toBeNull()
    rerender(
      <FormDialog open onOpenChange={() => {}} title="t" size="lg" icon={Star} iconTone="success">
        body
      </FormDialog>,
    )
    expect(screen.getByRole('dialog').style.maxWidth).toBe('800px')
    const icon = screen.getByRole('dialog').querySelector<HTMLElement>('[data-slot="dialog-icon"]')!
    expect(icon).toHaveAttribute('data-tone', 'success')
    expect(icon).toHaveClass('state-soft', 'tint-success')
    expect(icon.querySelector('svg.lucide-star')).toBeTruthy()
  })

  it('renders both footer buttons at size md, Cancel as ghost', () => {
    render(
      <FormDialog open onOpenChange={() => {}} title="t" submitLabel="OK" onSubmit={() => {}}>
        body
      </FormDialog>,
    )
    expect(screen.getByRole('button', {name: 'OK'})).toHaveClass('h-9')
    const cancel = screen.getByRole('button', {name: 'Cancel'})
    expect(cancel).toHaveClass('h-9')
    expect(cancel).not.toHaveClass('tint-primary')
  })

  it('puts submitTestId on the submit button and className on the shell', () => {
    render(
      <FormDialog
        open
        onOpenChange={() => {}}
        title="t"
        submitLabel="OK"
        submitTestId="save-project"
        className="custom-shell"
        onSubmit={() => {}}
      >
        body
      </FormDialog>,
    )
    expect(screen.getByTestId('save-project')).toHaveAccessibleName('OK')
    expect(screen.getByRole('dialog')).toHaveClass('custom-shell', 'form-dialog-shell')
  })

  it('renders footerInfo and footerActions as outline buttons before cancel, the rest in a menu', () => {
    render(
      <FormDialog
        open
        onOpenChange={() => {}}
        title="t"
        submitLabel="OK"
        onSubmit={() => {}}
        footerInfo="Syncs right after creation"
        footerActions={[
          {id: 'approve', label: 'Approve'},
          {id: 'assign', label: 'Assign'},
          {id: 'forward', label: 'Forward'},
        ]}
      >
        body
      </FormDialog>,
    )
    expect(screen.getByText('Syncs right after creation')).toBeInTheDocument()
    const footer = screen.getByRole('dialog').querySelector<HTMLElement>('[data-slot="footer-actions"]')!
    expect(within(footer).getByRole('button', {name: 'Approve'})).toBeInTheDocument()
    expect(within(footer).getByRole('button', {name: 'Assign'})).toBeInTheDocument()
    expect(within(footer).queryByRole('button', {name: 'Forward'})).not.toBeInTheDocument()
    expect(within(footer).getByRole('button', {name: 'More actions'})).toBeInTheDocument()
    const order = Array.from(screen.getByRole('dialog').querySelectorAll('[data-slot="form-dialog-footer"] button')).map(button => button.textContent)
    expect(order.slice(-3)).toEqual(['Assign', 'Cancel', 'OK'])
  })

  it('calls onCancel (not onOpenChange) when explicit onCancel is provided', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <FormDialog
        open
        onOpenChange={onOpenChange}
        title="t"
        submitLabel="OK"
        onSubmit={() => {}}
        onCancel={onCancel}
      >
        body
      </FormDialog>,
    )
    await user.click(screen.getByRole('button', {name: 'Cancel'}))
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('overrides labels via the labels prop', () => {
    render(
      <FormDialog open onOpenChange={() => {}} title="t" labels={{close: 'Done', closeHero: 'Dismiss'}}>
        body
      </FormDialog>,
    )
    expect(screen.getByRole('button', {name: 'Done'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Dismiss'})).toBeInTheDocument()
  })

  it('prefers an explicit cancelLabel over labels', () => {
    render(
      <FormDialog open onOpenChange={() => {}} title="t" cancelLabel="Back" labels={{close: 'Done'}}>
        body
      </FormDialog>,
    )
    expect(screen.getByRole('button', {name: 'Back'})).toBeInTheDocument()
  })

  it('renders German labels from the app-wide messages', () => {
    render(
      <UiI18nProvider messages={{formDialog: formDialogDe}}>
        <FormDialog open onOpenChange={() => {}} title="t" submitLabel="OK" onSubmit={() => {}}>
          body
        </FormDialog>
      </UiI18nProvider>,
    )
    expect(screen.getByRole('button', {name: 'Abbrechen'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Dialog-Hero schließen'})).toBeInTheDocument()
  })
})

interface Task {
  id: string
  title: string
  note: string
}

type TaskValues = Omit<Task, 'id'>

const taskFields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text'},
  {id: 'note', label: 'Note', type: 'text'},
])

const taskSchema = z.object({
  title: z.string().min(3, 'Enter at least three characters'),
  note: z.string(),
})

const task: Task = {id: 'T-1', title: 'Order toner', note: 'Floor 3'}

interface TaskDialogProps {
  submit?: (values: TaskValues) => FormSaveResult | Promise<FormSaveResult>
  onOpenChange?: (open: boolean) => void
  initialOpen?: boolean
  secondaryActions?: Action[]
}

function TaskDialog({submit = () => ({ok: true}), onOpenChange, initialOpen = true, secondaryActions}: TaskDialogProps) {
  const [open, setOpen] = useState(initialOpen)
  const form = useRecordForm<Task, TaskValues>({fields: taskFields, record: task, schema: taskSchema, save: {mode: 'explicit', submit}})
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Edit task
      </button>
      <FormDialog
        open={open}
        onOpenChange={next => {
          setOpen(next)
          onOpenChange?.(next)
        }}
        title="Edit task"
        form={form}
        secondaryActions={secondaryActions}
      >
        <RecordFields fields={['title', 'note']} />
      </FormDialog>
    </>
  )
}

const taskDialog = () => screen.getByRole('dialog', {name: 'Edit task'})
const titleInput = () => within(taskDialog()).getByRole('textbox', {name: 'Title'})

describe('FormDialog with a form', () => {
  it('starts with the focus in the first field and edits every field it places', async () => {
    render(<TaskDialog />)
    await waitFor(() => expect(titleInput()).toHaveFocus())
    expect(titleInput()).toHaveValue('Order toner')
    expect(within(taskDialog()).getByRole('textbox', {name: 'Note'})).toBeEnabled()
    expect(within(taskDialog()).getByRole('button', {name: 'Save'})).toBeInTheDocument()
  })

  it('closes on Escape without asking while nothing changed', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    render(<TaskDialog onOpenChange={onOpenChange} />)
    await waitFor(() => expect(titleInput()).toHaveFocus())
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', {name: 'Edit task'})).not.toBeInTheDocument())
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('asks before Escape drops changes, keeps them on "keep editing" and discards them on leaving', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    render(<TaskDialog onOpenChange={onOpenChange} />)
    await waitFor(() => expect(titleInput()).toHaveFocus())
    await user.type(titleInput(), '!')

    await user.keyboard('{Escape}')
    await user.click(await screen.findByRole('button', {name: 'Keep editing'}))
    expect(taskDialog()).toBeInTheDocument()
    expect(titleInput()).toHaveValue('Order toner!')
    expect(onOpenChange).not.toHaveBeenCalled()

    titleInput().focus()
    await user.keyboard('{Escape}')
    await user.click(await screen.findByRole('button', {name: 'Discard'}))
    await waitFor(() => expect(screen.queryByRole('dialog', {name: 'Edit task'})).not.toBeInTheDocument())
    expect(onOpenChange).toHaveBeenCalledWith(false)

    await user.click(screen.getByRole('button', {name: /^Edit task/}))
    await waitFor(() => expect(titleInput()).toHaveValue('Order toner'))
  })

  it('asks with the wording of a dialog, in German from the app-wide messages', async () => {
    const user = userEvent.setup()
    render(
      <UiI18nProvider messages={{form: formDe}}>
        <TaskDialog />
      </UiI18nProvider>,
    )
    await waitFor(() => expect(titleInput()).toHaveFocus())
    await user.type(titleInput(), '!')
    await user.keyboard('{Escape}')
    const question = await screen.findByRole('alertdialog', {name: 'Änderungen verwerfen?'})
    expect(question).toHaveTextContent('Die Änderungen in diesem Dialog gehen verloren.')
    expect(within(question).getByRole('button', {name: 'Verwerfen'})).toBeInTheDocument()
    expect(within(question).getByRole('button', {name: /^Weiter bearbeiten/})).toBeInTheDocument()
  })

  it('asks on a click outside, on the close button and on cancel', async () => {
    const user = userEvent.setup()
    render(<TaskDialog />)
    await waitFor(() => expect(titleInput()).toHaveFocus())
    await user.type(titleInput(), '!')

    await user.click(document.querySelector('.form-dialog-overlay') as HTMLElement)
    await user.click(await screen.findByRole('button', {name: 'Keep editing'}))
    expect(taskDialog()).toBeInTheDocument()

    await user.click(within(taskDialog()).getByRole('button', {name: 'Close dialog'}))
    await user.click(await screen.findByRole('button', {name: 'Keep editing'}))
    expect(taskDialog()).toBeInTheDocument()

    await user.click(within(taskDialog()).getByRole('button', {name: 'Cancel'}))
    await user.click(await screen.findByRole('button', {name: 'Discard'}))
    await waitFor(() => expect(screen.queryByRole('dialog', {name: 'Edit task'})).not.toBeInTheDocument())
  })

  it('shows the errors of the server in the overview and moves the focus to the first invalid field', async () => {
    const user = userEvent.setup()
    render(<TaskDialog submit={() => ({ok: false, message: 'The task was changed meanwhile.', fieldErrors: {note: ['Name a room']}})} />)
    await waitFor(() => expect(titleInput()).toHaveFocus())
    await user.click(within(taskDialog()).getByRole('button', {name: 'Save'}))
    const summary = await within(taskDialog()).findByRole('alert', {name: 'Check 2 entries'})
    expect(summary).toHaveTextContent('The task was changed meanwhile.')
    expect(summary).toHaveTextContent('Name a room')
    await waitFor(() => expect(within(taskDialog()).getByRole('textbox', {name: 'Note'})).toHaveFocus())
    expect(taskDialog()).toBeInTheDocument()
  })

  it('moves the focus to the first invalid field after a failed check, also on Cmd+S', async () => {
    const user = userEvent.setup()
    const submit = vi.fn(() => ({ok: true}) as const)
    render(<TaskDialog submit={submit} />)
    await waitFor(() => expect(titleInput()).toHaveFocus())
    await user.clear(titleInput())
    within(taskDialog()).getByRole('textbox', {name: 'Note'}).focus()
    await user.keyboard('{Meta>}s{/Meta}')
    await waitFor(() => expect(titleInput()).toHaveFocus())
    expect(within(taskDialog()).getByRole('alert', {name: 'Check 1 entry'})).toHaveTextContent('Enter at least three characters')
    expect(submit).not.toHaveBeenCalled()
  })

  it('closes once the save went through and returns the focus to the element that opened it', async () => {
    const user = userEvent.setup()
    const submit = vi.fn(() => ({ok: true}) as const)
    const onOpenChange = vi.fn()
    render(<TaskDialog submit={submit} onOpenChange={onOpenChange} initialOpen={false} />)
    await user.click(screen.getByRole('button', {name: /^Edit task/}))
    await waitFor(() => expect(titleInput()).toHaveFocus())
    await user.type(titleInput(), '!')
    await user.click(within(taskDialog()).getByRole('button', {name: 'Save'}))
    await waitFor(() => expect(screen.queryByRole('dialog', {name: 'Edit task'})).not.toBeInTheDocument())
    expect(submit).toHaveBeenCalledWith({title: 'Order toner!', note: 'Floor 3'}, expect.anything())
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', {name: /^Edit task/})).toHaveFocus())
  })

  it('ignores Escape and disables cancel while it saves', async () => {
    const user = userEvent.setup()
    let finish: (result: FormSaveResult) => void = () => {}
    render(<TaskDialog submit={() => new Promise<FormSaveResult>(resolve => (finish = resolve))} />)
    await waitFor(() => expect(titleInput()).toHaveFocus())
    await user.type(titleInput(), '!')
    await user.click(within(taskDialog()).getByRole('button', {name: 'Save'}))
    await waitFor(() => expect(within(taskDialog()).getByRole('button', {name: 'Cancel'})).toBeDisabled())
    await user.keyboard('{Escape}')
    expect(taskDialog()).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    finish({ok: true})
    await waitFor(() => expect(screen.queryByRole('dialog', {name: 'Edit task'})).not.toBeInTheDocument())
  })

  it('keeps the footer outside the scrolling body', () => {
    render(<TaskDialog />)
    const body = taskDialog().querySelector('[data-slot="form-dialog-body"]') as HTMLElement
    const footer = taskDialog().querySelector('[data-slot="form-dialog-footer"]') as HTMLElement
    expect(body).toHaveClass('form-dialog-body')
    expect(body).toContainElement(titleInput())
    expect(body).not.toContainElement(footer)
    expect(footer).toContainElement(within(taskDialog()).getByRole('button', {name: 'Save'}))
    expect(body.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('renders side actions in the footer, left of cancel and submit', async () => {
    const user = userEvent.setup()
    const remove = vi.fn()
    render(<TaskDialog secondaryActions={[{id: 'delete', label: 'Delete', tone: 'destructive', run: remove}]} />)
    const footer = taskDialog().querySelector('[data-slot="form-dialog-footer"]') as HTMLElement
    const deleteButton = within(footer).getByRole('button', {name: 'Delete'})
    expect(deleteButton.compareDocumentPosition(within(footer).getByRole('button', {name: 'Cancel'})) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    await user.click(deleteButton)
    expect(remove).toHaveBeenCalledTimes(1)
  })

  it('returns the focus to the element that opened it without a form as well', async () => {
    const user = userEvent.setup()
    function Plain() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open
          </button>
          <FormDialog open={open} onOpenChange={setOpen} title="Plain">
            body
          </FormDialog>
        </>
      )
    }
    render(<Plain />)
    await user.click(screen.getByRole('button', {name: 'Open'}))
    await user.click(await screen.findByRole('button', {name: 'Close'}))
    await waitFor(() => expect(screen.getByRole('button', {name: 'Open'})).toHaveFocus())
  })
})
