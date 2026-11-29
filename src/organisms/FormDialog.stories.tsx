import type {Meta, StoryObj} from '@storybook/react-vite'
import {useEffect, useRef, useState, type ReactNode} from 'react'
import {FormDialog, type FormDialogPurpose, type FormDialogSize} from './FormDialog'
import {FormSection} from '../molecules/FormSection'
import {FormRow} from '../molecules/FormRow'
import {FormField} from '../molecules/FormField'
import {FormHelpText} from '../molecules/FormHelpText'
import {TextField} from '../atoms/TextField'
import {SegmentedControl, type SegmentedControlOption} from '../atoms/SegmentedControl'
import {Button} from '../atoms/Button'
import {Check, DeleteIcon, FolderKanban, Star, Trash2, UserPlus} from '../particles/icons'
import type {IconComponent, Tone} from '../lib/variants'
import {expect, userEvent, waitFor, within} from 'storybook/test'
import {z} from 'zod'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields, type FieldOption} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import {RecordFields} from '../molecules/RecordFields'

const meta: Meta<typeof FormDialog> = {
  title: '04 Organisms/FormDialog',
  component: FormDialog,
  parameters: {layout: 'fullscreen'},
}
export default meta

type Story = StoryObj<typeof FormDialog>

type ProjectType = 'internal' | 'client'
const PROJECT_TYPES: ReadonlyArray<SegmentedControlOption<ProjectType>> = [
  {value: 'internal', label: 'Internal'},
  {value: 'client', label: 'Client'},
]

function Trigger({label, onClick}: {label: string; onClick: () => void}) {
  return (
    <div className="p-6">
      <Button size="lg" onClick={onClick}>{label}</Button>
    </div>
  )
}

function SimpleDialog({
  purpose = 'create',
  submitBusy = false,
  submitDisabled = false,
  viewOnly = false,
  footerInfo,
  headerEnd,
  size,
  icon,
  iconTone,
}: {
  purpose?: FormDialogPurpose
  submitBusy?: boolean
  submitDisabled?: boolean
  viewOnly?: boolean
  footerInfo?: string
  headerEnd?: ReactNode
  size?: FormDialogSize
  icon?: IconComponent
  iconTone?: Tone
}) {
  const [open, setOpen] = useState(true)
  const [name, setName] = useState('Website relaunch')
  const [type, setType] = useState<ProjectType>('internal')
  return (
    <>
      <Trigger label="Open dialog" onClick={() => setOpen(true)} />
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        caption="New project"
        title="Configure project"
        headerEnd={headerEnd}
        size={size}
        icon={icon}
        iconTone={iconTone}
        purpose={viewOnly ? undefined : purpose}
        submitBusy={submitBusy}
        submitDisabled={submitDisabled}
        footerInfo={footerInfo}
        onSubmit={() => setOpen(false)}
      >
        <FormSection title="Basics">
          <FormField label="Name" required>
            <TextField value={name} onChange={e => setName(e.target.value)} />
          </FormField>
          <FormRow cols={2}>
            <FormField label="Type">
              <SegmentedControl value={type} options={PROJECT_TYPES} onChange={setType} />
            </FormField>
            <FormField label="Short code" hint="(optional)">
              <TextField placeholder="WEB" />
            </FormField>
          </FormRow>
          <FormHelpText>Internal projects are only visible to your team.</FormHelpText>
        </FormSection>
      </FormDialog>
    </>
  )
}

export const Default: Story = {
  render: () => <SimpleDialog footerInfo="Members are notified after creation" />,
}

/** The context of the dialog. */
const projectContext = (
  <>
    <FolderKanban className="size-4" aria-hidden />
    <span className="body-sm">Acme Corp · Website</span>
  </>
)

/**
 * `headerEnd` holds passive content at the end of the title line, before the close button, e.g. the context the
 * dialog acts in. In a wide dialog it stands beside the title.
 */
export const WithHeaderEnd: Story = {
  name: 'Header end',
  render: () => <SimpleDialog headerEnd={projectContext} />,
}

/** In a narrow dialog, and in the bottom sheet below `md`, the content of `headerEnd` moves under the title. */
export const WithHeaderEndNarrow: Story = {
  name: 'Header end, narrow',
  render: () => <SimpleDialog headerEnd={projectContext} size="sm" />,
}

/** A dialog that saves a record: the submit says "Save" with a check; one that creates says "Create" with a plus. */
export const SavePurpose: Story = {
  render: () => <SimpleDialog purpose="save" footerInfo="Goes live immediately" />,
}

/** The icon of the kind of record before caption and title, in a tone of the theme. */
export const WithIcon: Story = {
  render: () => <SimpleDialog icon={FolderKanban} iconTone="primary" />,
}

/** The widths are steps: `sm`, `md` (default), `lg`, `xl`. */
export const Wide: Story = {
  render: () => <SimpleDialog size="lg" icon={Star} iconTone="warning" />,
}

export const DestructiveTone: Story = {
  render: () => {
    function DestructiveDemo() {
      const [open, setOpen] = useState(true)
      return (
        <>
          <Trigger label="Open dialog" onClick={() => setOpen(true)} />
          <FormDialog
            open={open}
            onOpenChange={setOpen}
            caption="Delete project"
            title="Delete “Website relaunch”?"
            submitLabel="Delete permanently"
            submitTone="destructive"
            onSubmit={() => setOpen(false)}
          >
            <p className="body-sm text-muted-foreground">
              All tasks in this project will be archived. This action cannot be undone.
            </p>
          </FormDialog>
        </>
      )
    }
    return <DestructiveDemo />
  },
}

export const Busy: Story = {
  render: () => <SimpleDialog submitBusy />,
}

export const SubmitDisabled: Story = {
  render: () => <SimpleDialog submitDisabled footerInfo="Required fields are missing" />,
}

export const ViewOnly: Story = {
  render: () => <SimpleDialog viewOnly />,
}

export const WithHeroTint: Story = {
  render: () => {
    function TintedDemo() {
      const [open, setOpen] = useState(true)
      return (
        <>
          <Trigger label="Open dialog" onClick={() => setOpen(true)} />
          <FormDialog
            open={open}
            onOpenChange={setOpen}
            caption="New project"
            title="Website relaunch"
            heroTint="hsl(220 100% 50%)"
            hero={
              <div className="rounded-lg border border-border bg-card p-3 caption text-muted-foreground">
                Preview slot — e.g. a live preview card.
              </div>
            }
            purpose="create"
            onSubmit={() => setOpen(false)}
          >
            <FormSection title="Source">
              <FormField label="Repository">
                <TextField placeholder="github.com/acme/website" />
              </FormField>
            </FormSection>
          </FormDialog>
        </>
      )
    }
    return <TintedDemo />
  },
}

export const WithFooterActions: Story = {
  render: () => {
    function ActionsDemo() {
      const [open, setOpen] = useState(true)
      return (
        <>
          <Trigger label="Open dialog" onClick={() => setOpen(true)} />
          <FormDialog
            open={open}
            onOpenChange={setOpen}
            caption="Request"
            title="How should this be handled?"
            cancelLabel="Close"
            footerActions={[
              {id: 'approve', label: 'Approve', icon: Check, run: () => {}},
              {id: 'assign', label: 'Assign', icon: UserPlus, run: () => {}},
              {id: 'forward', label: 'Forward to purchasing', run: () => {}},
            ]}
            secondaryActions={[{id: 'delete', label: 'Delete', icon: DeleteIcon, tone: 'destructive', run: () => {}}]}
          >
            <p className="body-sm text-muted-foreground">
              Parallel answers stand beside the close button as outline buttons, the third in the menu; a side action such as
              delete stands on the left.
            </p>
          </FormDialog>
        </>
      )
    }
    return <ActionsDemo />
  },
}

// --- With form state (ST-04 as a dialog) -------------------------------------

interface Task {
  id: string
  title: string
  owner: string | null
  status: string | null
  due: string | null
  estimate: number | null
  budget: number | null
  share: number | null
  start: string | null
  labels: string[]
  location: string
  contact: string
  note: string
}

type TaskValues = Omit<Task, 'id'>

const people: FieldOption[] = [
  {value: 'laura', label: 'Laura Callahan'},
  {value: 'michael', label: 'Michael Suyama'},
]

const statuses: FieldOption[] = [
  {value: 'open', label: 'Open'},
  {value: 'progress', label: 'In progress'},
  {value: 'done', label: 'Done'},
]

const taskFields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text'},
  {id: 'owner', label: 'Owner', type: 'select', options: people},
  {id: 'status', label: 'Status', type: 'select', options: statuses},
  {id: 'due', label: 'Due', type: 'date'},
  {id: 'estimate', label: 'Estimate', type: 'duration'},
  {id: 'budget', label: 'Budget', type: 'currency', currency: 'EUR'},
  {id: 'share', label: 'Share of the project', type: 'percent'},
  {id: 'start', label: 'Start time', type: 'time'},
  {
    id: 'labels',
    label: 'Labels',
    type: 'multiSelect',
    options: [
      {value: 'design', label: 'Design'},
      {value: 'billing', label: 'Billing'},
    ],
  },
  {id: 'location', label: 'Location', type: 'text'},
  {id: 'contact', label: 'Contact', type: 'text'},
  {id: 'note', label: 'Note', type: 'text'},
])

const taskSchema = z.object({
  title: z.string().min(3, 'Enter at least three characters'),
  owner: z.string().nullable(),
  status: z.string().nullable(),
  due: z.string().nullable(),
  estimate: z.number().nullable(),
  budget: z.number().nullable(),
  share: z.number().nullable(),
  start: z.string().nullable(),
  labels: z.array(z.string()),
  location: z.string(),
  contact: z.string(),
  note: z.string(),
})

const storedTaskValues: TaskValues = {
  title: 'Prepare the office move',
  owner: 'laura',
  status: 'progress',
  due: '2026-12-11',
  estimate: 240,
  budget: 1800,
  share: 0.25,
  start: '09:00',
  labels: ['design'],
  location: 'Floor 3, east wing',
  contact: 'Facility desk',
  note: 'Coordinate with IT for the network.',
}

const storedTask: Task = {id: 'T-311', ...storedTaskValues}

const pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

/** A server that refuses the title "fail". */
async function saveTask(values: TaskValues): Promise<FormSaveResult> {
  await pause(600)
  if (values.title === 'fail') return {ok: false, fieldErrors: {title: ['A task with this title exists already']}}
  return {ok: true}
}

function TaskDialog({change}: {change?: Partial<TaskValues>}) {
  const [open, setOpen] = useState(true)
  const form = useRecordForm<Task, TaskValues>({
    fields: taskFields,
    record: storedTask,
    defaultValues: storedTaskValues,
    schema: taskSchema,
    save: {mode: 'explicit', submit: saveTask},
  })
  const changed = useRef(false)
  useEffect(() => {
    if (change === undefined || changed.current) return
    changed.current = true
    for (const [name, value] of Object.entries(change)) form.setFieldValue(name, value)
  }, [change, form])
  return (
    <>
      <Trigger label="Edit task" onClick={() => setOpen(true)} />
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        caption={storedTask.id}
        title="Edit task"
        form={form}
        secondaryActions={[{id: 'delete', label: 'Delete', icon: Trash2, tone: 'destructive', run: () => setOpen(false)}]}
      >
        <FormSection title="Task">
          <RecordFields fields={['title', 'owner', 'status']} />
        </FormSection>
        <FormSection title="Planning">
          <RecordFields fields={['due', 'start', 'estimate', 'budget', 'share']} columns={2} />
        </FormSection>
        <FormSection title="Details">
          <RecordFields fields={['labels', 'location', 'contact', 'note']} />
        </FormSection>
      </FormDialog>
    </>
  )
}

/**
 * A dialog with form state whose body is longer than the viewport: the body scrolls, header and footer stay. The
 * title "fail" fails on the server; Escape, a click outside and cancel ask once something changed.
 */
export const LongFormWithState: Story = {
  render: () => <TaskDialog />,
}

/** Something changed and the user pressed Escape: the dialog asks before it drops the changes. */
export const LeaveConfirmation: Story = {
  render: () => <TaskDialog change={{title: 'Prepare the office move to floor 4'}} />,
  play: async () => {
    const body = within(document.body)
    const dialog = await body.findByRole('dialog', {name: 'Edit task'})
    await waitFor(() => expect(within(dialog).getByRole('textbox', {name: 'Title'})).toHaveValue('Prepare the office move to floor 4'))
    await userEvent.keyboard('{Escape}')
    const question = await body.findByRole('alertdialog', {name: 'Discard unsaved changes?'})
    await waitFor(() => expect(question.contains(document.activeElement)).toBe(true))
  },
}

// --- A record that saves per field, its title, the head's actions and the submit shortcut ------------------------

interface Workpiece {
  id: string
  title: string
  station: string | null
  note: string
}

const workpieceFields = defineFields<Workpiece>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {id: 'station', label: 'Station', type: 'select', editable: true, options: [{value: 'cut', label: 'Cutting'}, {value: 'weld', label: 'Welding'}, {value: 'paint', label: 'Painting'}]},
  {id: 'note', label: 'Note', type: 'text', editable: true, multiline: {min: 2, max: 10}},
])

const workpieceSchema = z.object({title: z.string().trim().min(1, 'Enter a title'), station: z.string().nullable(), note: z.string()})

const workpiece: Workpiece = {id: 'W-12', title: 'Frame bracket', station: 'weld', note: ''}

const openInPlanner = {id: 'planner', label: 'Open in planner', icon: FolderKanban, href: 'https://planner.example.test/w-12', external: true}

function WorkpieceDialog({failTitle = false}: {failTitle?: boolean}) {
  const [open, setOpen] = useState(true)
  const form = useRecordForm<Workpiece, Omit<Workpiece, 'id'>>({
    fields: workpieceFields,
    record: workpiece,
    recordKey: workpiece.id,
    schema: workpieceSchema,
    save: {
      mode: 'field',
      saveField: async change => {
        await new Promise(resolve => setTimeout(resolve, 400))
        return failTitle && change.name === 'title' ? {ok: false, fieldErrors: {title: ['This title is taken']}} : {ok: true}
      },
    },
  })
  return (
    <>
      <Trigger label="Open workpiece" onClick={() => setOpen(true)} />
      <FormDialog open={open} onOpenChange={setOpen} caption="Workpiece" title="Workpiece" titleField="title" form={form} headerActions={[openInPlanner]}>
        <RecordFields fields={['station', 'note']} />
      </FormDialog>
    </>
  )
}

/**
 * Gaps 108, 109, 124: a form that saves per field shows only "Close", which saves what is not saved yet first. The
 * title is the field `title`, edited in place with its saving state; the head holds an action that opens the planner
 * in a new tab.
 */
export const SavesPerField: Story = {
  name: 'Saves per field, title as field, head actions',
  render: () => <WorkpieceDialog />,
}

/** Gap 109: the title's error stands under it; the dialog stays open while the title holds a value not saved. */
export const TitleError: Story = {
  name: 'Title with an error',
  render: () => <WorkpieceDialog failTitle />,
}

function CaptureDialog() {
  const [open, setOpen] = useState(true)
  const [confirmed, setConfirmed] = useState(false)
  const form = useRecordForm<Workpiece, Omit<Workpiece, 'id'>>({
    fields: workpieceFields,
    defaultValues: {title: 'Quick note', station: null, note: ''},
    schema: workpieceSchema,
    save: {
      mode: 'explicit',
      // Without confirming, the save is cancelled: `{ok: false}` without a message keeps the dialog open.
      submit: () => (confirmed ? {ok: true} : {ok: false}),
    },
  })
  return (
    <>
      <Trigger label="Capture" onClick={() => setOpen(true)} />
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="Capture"
        form={form}
        submitShortcut
        footerInfo="Cmd+Enter or Ctrl+Enter saves"
        footerActions={[{id: 'confirm', label: 'Confirmed', pressed: confirmed, run: () => setConfirmed(current => !current)}]}
      >
        <RecordFields fields={['note']} />
      </FormDialog>
    </>
  )
}

/** Gaps 115, 126: Cmd+Enter submits from the growing text area; a save cancelled without a message keeps it open. */
export const SubmitShortcutAndCancelledSave: Story = {
  name: 'Submit shortcut, cancelled save',
  render: () => <CaptureDialog />,
}
