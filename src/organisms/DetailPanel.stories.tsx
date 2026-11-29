// The detail of a list with detail (ST-02) on its own, in a frame of the width
// it has beside a list. Inside a `ListDetailPage` it closes, opens fully and
// moves to the next entry through the page; see the stories of that page.

import type {MetaItem} from '../molecules/MetaRow'
import type {ReactNode} from 'react'
import type {Decorator, Meta, StoryObj} from '@storybook/react-vite'
import {useRecordForm} from '../hooks/use-record-form'
import type {Action} from '../lib/actions'
import type {FieldDefinition} from '../lib/fields'
import type {FieldEntry, FormSaveResult} from '../lib/form'
import type {RecordSave} from '../lib/record-components'
import {Archive, Check, Clock, X} from '../particles/icons'
import {STATUS_OPTIONS, serviceRequestFields, serviceRequests, type ServiceRequest} from './collection-story-data'
import {DetailPanel} from './DetailPanel'

/** The area beside the list: 420 px wide, as high as the viewport allows. */
const inDetailArea: Decorator = Story => (
  <div className="flex h-[640px] max-h-svh w-[420px] max-w-full flex-col overflow-hidden rounded-lg border bg-card">
    <Story />
  </div>
)

// The props are a union of form and fields with record, so the stories render and take no args.
const meta: Meta = {
  title: '04 Organisms/DetailPanel',
  component: DetailPanel,
  parameters: {layout: 'padded'},
  decorators: [inDetailArea],
}
export default meta

type Story = StoryObj

type Values = Record<string, unknown>

const request = serviceRequests[2]!
const ENTRIES: FieldEntry[] = ['title', 'priority', 'team', 'owner', 'due', 'estimate', 'cost', 'billable']
const EDITABLE = new Set(['title', 'priority', 'due', 'estimate', 'billable'])
const editableFields: FieldDefinition<ServiceRequest>[] = serviceRequestFields.map(field => (EDITABLE.has(field.id) ? {...field, editable: true} : field))

const requestStatus = STATUS_OPTIONS.find(option => option.value === request.status)
const status: MetaItem[] = [{kind: 'badge', label: requestStatus?.label ?? request.status, tone: requestStatus?.tone, dot: true}]

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

function ReadPanel(props: {actions?: Action[]; loading?: boolean; error?: {title?: string; description?: string; onRetry?: () => void}; content?: ReactNode}) {
  return (
    <DetailPanel<ServiceRequest, Values, Values>
      title={request.title}
      identifier={request.id}
      status={status}
      fields={serviceRequestFields}
      record={request}
      entries={ENTRIES}
      fullHref={`#/requests/${request.id}`}
      onClose={() => {}}
      {...props}
    />
  )
}

function FormPanel({save}: {save: RecordSave<Values, Values>}) {
  const form = useRecordForm<ServiceRequest, Values>({fields: editableFields, record: request, recordKey: request.id, save})
  return <DetailPanel title={request.title} identifier={request.id} status={status} form={form} entries={ENTRIES} fullHref={`#/requests/${request.id}`} onClose={() => {}} />
}

/** Fields and record without a form: the detail only shows. */
export const ReadOnly: Story = {
  render: () => <ReadPanel content={<p className="body-sm text-muted-foreground">Reported by phone, call back before noon.</p>} />,
}

/** Saved per field, as the record page of the request: what the definitions mark editable turns into its input on click. */
export const SavedPerField: Story = {
  render: () => (
    <FormPanel
      save={{
        mode: 'field',
        saveField: async (): Promise<FormSaveResult> => {
          await wait(400)
          return {ok: true}
        },
      }}
    />
  ),
}

/** Saved as a whole: the inputs stand open, the save bar appears with the first change and stays at the bottom. */
export const SavedExplicitly: Story = {
  render: () => (
    <FormPanel
      save={{
        mode: 'explicit',
        submit: async (): Promise<FormSaveResult> => {
          await wait(400)
          return {ok: false, message: 'The request was changed by someone else.', fieldErrors: {due: ['The due date lies in a closed period.']}}
        },
      }}
    />
  ),
}

/** The actions of the record: the first is primary, two more are buttons, the rest a menu; each with its key. */
export const WithActionsAndShortcuts: Story = {
  render: () => (
    <ReadPanel
      actions={[
        {id: 'accept', label: 'Accept', icon: Check, shortcut: 'a', run: () => wait(400)},
        {id: 'decline', label: 'Decline', icon: X, shortcut: 'x', tone: 'destructive', run: () => wait(400)},
        {id: 'defer', label: 'Defer', icon: Clock, shortcut: 'd', run: () => {}},
        {id: 'archive', label: 'Archive', icon: Archive, shortcut: 'e', run: () => {}},
      ]}
    />
  ),
}

export const Loading: Story = {
  render: () => <ReadPanel loading />,
}

export const Error: Story = {
  render: () => <ReadPanel error={{title: 'The request could not be loaded', description: 'The service did not answer.', onRetry: () => {}}} />,
}
