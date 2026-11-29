import type {Meta, StoryObj} from '@storybook/react-vite'
import {useState} from 'react'
import {z} from 'zod'
import {Button} from '../atoms/Button'
import type {Action} from '../lib/actions'
import {defineFields} from '../lib/fields'
import {actionInput, type FormSaveResult} from '../lib/form'
import {ActionMenu} from '../molecules/ActionMenu'
import {Page} from '../templates/Page'
import {ActionInputDialog} from './ActionInputDialog'

const meta: Meta<typeof ActionInputDialog> = {
  title: '04 Organisms/ActionInputDialog',
  component: ActionInputDialog,
  parameters: {layout: 'fullscreen'},
}
export default meta

type Story = StoryObj<typeof meta>

interface Transition {
  status: string | null
  comment: string
  notify: boolean
}

const fields = defineFields<Transition>([
  {
    id: 'status',
    label: 'New status',
    type: 'select',
    options: [
      {value: 'waiting', label: 'Waiting for the requester'},
      {value: 'done', label: 'Done'},
    ],
  },
  {id: 'comment', label: 'Comment', type: 'text'},
  {id: 'notify', label: 'Notify the requester', type: 'boolean'},
])

const schema = z.object({
  status: z.string().nullable().refine(value => value !== null, 'Choose a status'),
  comment: z.string().min(5, 'Write at least five characters'),
  notify: z.boolean(),
})

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

/** A server that refuses the comment `fail`. */
async function changeStatus(values: Transition): Promise<FormSaveResult> {
  await wait(700)
  if (values.comment.trim() === 'fail') return {ok: false, message: 'The ticket was closed meanwhile.', fieldErrors: {comment: ['Explain why it is reopened']}}
  return {ok: true}
}

const transition: Action = {
  id: 'transition',
  label: 'Change status',
  input: actionInput<Transition>({
    title: 'Change the status',
    description: 'The comment goes into the history and, if chosen, to the requester.',
    submitLabel: 'Change status',
    fields,
    schema,
    defaultValues: () => ({status: 'waiting', notify: true}),
    submit: changeStatus,
  }),
}

const book: Action = {
  id: 'book',
  label: 'Book time',
  input: actionInput<{hours: number | null}>({
    fields: [{id: 'hours', label: 'Hours', type: 'number', decimals: 1, unit: 'h'}],
    schema: z.object({hours: z.number({message: 'Enter the hours'}).positive('Enter the hours')}),
    submit: async () => wait(500),
  }),
}

/** The page is the host: the header and the menu open the same dialog. The comment `fail` fails on the server. */
export const FromThePage: Story = {
  render: () => (
    <Page
      title="Printer on floor 3 jams"
      actions={[transition, {id: 'assign', label: 'Assign to me', run: () => {}}, book]}
    >
      <div className="flex items-center gap-2 rounded-lg border border-border bg-card p-4">
        <span className="body-sm flex-1">Row of the ticket list</span>
        <ActionMenu actions={[transition, book]} label="Ticket actions" />
      </div>
    </Page>
  ),
}

/** Used on its own with a state of its own. */
export const Controlled: Story = {
  render: () => {
    function Controlled() {
      const [open, setOpen] = useState(true)
      return (
        <div className="p-6">
          <Button onClick={() => setOpen(true)}>Change status</Button>
          <ActionInputDialog action={transition} open={open} onOpenChange={setOpen} />
        </div>
      )
    }
    return <Controlled />
  },
}
