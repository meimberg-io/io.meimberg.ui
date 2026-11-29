// The history of an invented service request: messages, changes and events
// over several days. Every story reads a fixed moment, so the day headings and
// the relative times stay the same in each run.

import {useState} from 'react'
import type {Meta, StoryObj} from '@storybook/react-vite'
import {fireEvent, userEvent, within} from 'storybook/test'
import {defineFields} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import type {RecordHistoryEntry} from '../lib/record'
import type {RecordHistoryProps} from '../lib/record-components'
import {Globe} from '../particles/icons'
import {RecordHistory} from './RecordHistory'

interface ServiceRequest {
  status: string
  priority: string
  due: string | null
  estimate: number | null
  budget: number | null
  description: string
  attachments: {id: string; name: string}[]
  owner: {id: string; label: string} | null
}

const fields = defineFields<ServiceRequest>([
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    options: [
      {value: 'new', label: 'New'},
      {value: 'progress', label: 'In progress'},
      {value: 'review', label: 'In review'},
      {value: 'done', label: 'Done'},
    ],
  },
  {
    id: 'priority',
    label: 'Priority',
    type: 'select',
    role: 'priority',
    options: [
      {value: 'low', label: 'Low', pressure: 4},
      {value: 'high', label: 'High', pressure: 2},
    ],
  },
  {id: 'due', label: 'Due', type: 'date', role: 'due'},
  {id: 'estimate', label: 'Estimate', type: 'duration'},
  {id: 'budget', label: 'Budget', type: 'currency', currency: 'EUR'},
  {id: 'description', label: 'Description', type: 'richText'},
  {id: 'attachments', label: 'Attachments', type: 'files'},
  {id: 'owner', label: 'Owner', type: 'person'},
])

const mara = {id: 'p-1', label: 'Mara Lind'}
const jonas = {id: 'p-2', label: 'Jonas Albers'}
const ida = {id: 'p-3', label: 'Ida Wenger'}

const NOW = new Date('2026-11-29T10:00:00Z')
const now = () => NOW

const recent: RecordHistoryEntry[] = [
  {
    id: 'h-14',
    kind: 'message',
    at: '2026-11-29T09:42:00Z',
    author: mara,
    text: 'The movers confirmed **Tuesday, 8:00**. I added the floor plan to the attachments.',
  },
  {id: 'h-13', kind: 'change', at: '2026-11-29T09:40:00Z', author: mara, changes: [{field: 'attachments', from: [], to: [{id: 'f-1', name: 'floor-plan-b.pdf'}]}]},
  {
    id: 'h-12',
    kind: 'change',
    at: '2026-11-29T07:15:00Z',
    author: jonas,
    changes: [
      {field: 'status', from: 'progress', to: 'review'},
      {field: 'estimate', from: 360, to: 450},
    ],
  },
  {
    id: 'h-11',
    kind: 'message',
    at: '2026-11-28T16:05:00Z',
    author: jonas,
    text: 'Open points:\n\n- keys for room 2.14\n- parking permit for the truck\n\nSee the [checklist](https://example.com/checklist).',
  },
  {id: 'h-10', kind: 'change', at: '2026-11-28T15:30:00Z', author: ida, changes: [{field: 'due', from: '2026-12-04', to: '2026-12-01'}]},
  {id: 'h-09', kind: 'change', at: '2026-11-28T08:10:00Z', author: ida, changes: [{field: 'budget', from: 4800, to: 5250}]},
  {id: 'h-08', kind: 'message', at: '2026-11-26T13:20:00Z', author: ida, text: 'Budget approved by facilities.'},
  {
    id: 'h-07',
    kind: 'change',
    at: '2026-11-26T11:00:00Z',
    author: mara,
    changes: [{field: 'description', from: 'Move team B.', to: '## Scope\n\nMove **team B** to building C, floor 2, including the *archive*.'}],
  },
]

const older: RecordHistoryEntry[] = [
  {id: 'h-06', kind: 'change', at: '2026-11-20T10:00:00Z', author: jonas, changes: [{field: 'owner', from: null, to: mara}]},
  {id: 'h-05', kind: 'change', at: '2026-11-20T09:58:00Z', author: jonas, changes: [{field: 'priority', from: 'low', to: 'high'}]},
  {id: 'h-04', kind: 'message', at: '2026-11-19T15:45:00Z', author: jonas, text: 'Taking this one, will coordinate with facilities.'},
  {id: 'h-03', kind: 'change', at: '2026-11-19T15:40:00Z', author: jonas, changes: [{field: 'status', from: 'new', to: 'progress'}]},
  {id: 'h-02', kind: 'change', at: '2026-11-18T08:30:00Z', changes: [{field: 'owner', from: ida, to: null}]},
  {id: 'h-01', kind: 'event', at: '2026-11-18T08:00:00Z', text: 'Request created from the service portal', icon: Globe},
]

const all = [...recent, ...older]

const meta: Meta<typeof RecordHistory<ServiceRequest>> = {
  title: '06 Organisms/RecordHistory',
  component: RecordHistory,
  parameters: {layout: 'padded'},
  args: {entries: all, fields, timeZone: 'Europe/Berlin', now},
  decorators: [
    Story => (
      <div className="max-w-2xl">
        <Story />
      </div>
    ),
  ],
}
export default meta

type Story = StoryObj<typeof meta>

const accept = (): FormSaveResult => ({ok: true})

/** Sends into the shown entries and loads the older ones after a moment, as an app with a server would. */
function LiveHistory(props: Partial<RecordHistoryProps<ServiceRequest>>) {
  const [entries, setEntries] = useState(recent)
  const [loading, setLoading] = useState(false)
  const loadMore = () => {
    setLoading(true)
    setTimeout(() => {
      setEntries(current => [...current, ...older])
      setLoading(false)
    }, 800)
  }
  const submit = async (text: string): Promise<FormSaveResult> => {
    await new Promise(resolve => setTimeout(resolve, 600))
    setEntries(current => [{id: `new-${current.length}`, kind: 'message', at: NOW.toISOString(), author: mara, text}, ...current])
    return {ok: true}
  }
  return (
    <RecordHistory<ServiceRequest>
      fields={fields}
      timeZone="Europe/Berlin"
      now={now}
      {...props}
      entries={entries}
      hasMore={entries.length < all.length}
      loading={loading}
      onLoadMore={loadMore}
      compose={{submit, author: mara, ...props.compose}}
    />
  )
}

/** Messages and changes over several days with a composer; "Load older" brings the first days. */
export const ManyEntries: Story = {
  render: () => <LiveHistory />,
}

export const WithRichTextComposer: Story = {
  render: () => <LiveHistory compose={{richText: true, submit: accept}} />,
}

/** Every entry loaded: the end of the history stands below the oldest one. */
export const EndOfHistory: Story = {
  args: {hasMore: false, onLoadMore: () => {}, compose: {submit: accept}},
}

/** Oldest first, as in a conversation: older entries load above, the composer stands below. */
export const OldestFirst: Story = {
  args: {entries: recent, order: 'oldest', hasMore: true, onLoadMore: () => {}, compose: {submit: accept}},
}

export const Empty: Story = {
  args: {entries: [], compose: {submit: accept}},
}

/** The send failed: its message stands below the input, the draft stays. */
export const SendingError: Story = {
  args: {
    entries: recent,
    compose: {submit: (): FormSaveResult => ({ok: false, message: 'The request is closed. Reopen it to add messages.'})},
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement)
    // `userEvent.type` loses its text when the browser window has no system focus: Chrome then fires no focus event,
    // user-event never wraps the field's value setter, and React's value tracker swallows the input event. The value
    // comes as an input event instead.
    fireEvent.input(canvas.getByRole('textbox'), {target: {value: 'Can we move the date to Wednesday?'}})
    await userEvent.click(canvas.getByRole('button', {name: /send|senden/i}))
  },
}

/** Older entries are loading. */
export const LoadingMore: Story = {
  args: {entries: recent, hasMore: true, loading: true, onLoadMore: () => {}},
}

/** Loading older entries failed; retry stands in place of the button. */
export const LoadingMoreError: Story = {
  args: {entries: recent, hasMore: true, onLoadMore: () => {}, error: {title: 'Older entries could not be loaded.', onRetry: () => {}}},
}

/** The first entries are loading. */
export const Loading: Story = {
  args: {entries: [], loading: true},
}

export const LoadError: Story = {
  args: {entries: [], error: {description: 'The server did not answer in time.', onRetry: () => {}}},
}

/** The last message inside a section that names it (gap 87): no heading, filter, days, composer or loading. */
export const CompactLastMessage: Story = {
  args: {variant: 'compact', filter: 'messages', limit: 1},
  decorators: [
    Story => (
      <section aria-labelledby="last-message" className="flex flex-col gap-3 rounded-lg border border-border p-4">
        <h3 id="last-message" className="heading-3">
          Last message
        </h3>
        <Story />
      </section>
    ),
  ],
}

/** The compact form with a title of its own, e.g. in the property column of a record page. */
export const CompactWithTitle: Story = {
  args: {variant: 'compact', filter: 'messages', limit: 1, title: 'Last message'},
}
