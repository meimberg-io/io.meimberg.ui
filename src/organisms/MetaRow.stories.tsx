import type {Meta, StoryObj} from '@storybook/react-vite'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import {Clock, Handshake, ListChecks, Ticket, Users} from '../particles/icons'
import {Form} from './Form'
import {MetaRow} from './MetaRow'

const meta: Meta<typeof MetaRow> = {
  title: '06 Organisms/MetaRow',
  component: MetaRow,
}
export default meta

type Story = StoryObj<typeof MetaRow>

/**
 * Every kind of entry in one row: text, badge, count, link, person, origin and mark stand at the height of the chip family,
 * with one radius and one type, whatever they show.
 */
export const EveryKind: Story = {
  name: 'Every kind of entry',
  args: {
    items: [
      {kind: 'mark', label: 'Sales', icon: Handshake, tone: 'info'},
      {kind: 'badge', label: 'Active', tone: 'success', dot: true},
      {kind: 'badge', label: 'Fair', outline: true},
      {kind: 'person', person: {id: 'ak', label: 'Anna Kranz'}},
      {kind: 'origin', label: 'Tickets', icon: Ticket, reference: 'T-1042'},
      {kind: 'text', text: 'in 3 days', icon: Clock, tone: 'warning'},
      {kind: 'count', count: 4, label: 'Members', icon: Users},
      {kind: 'count', count: 2, label: 'Urgent', tone: 'destructive', solid: true},
      {kind: 'link', label: 'Mail from 12 May', href: '#mail'},
      {kind: 'link', label: 'Ticket system', href: 'https://example.com', external: true},
    ],
  },
}

type Offer = {id: string; due: string | null; amount: number; stage: string; progress: number}

const offerFields = defineFields<Offer>([
  {id: 'due', label: 'Due', type: 'date', tone: (value: string) => (value < '2026-05-01' ? 'destructive' : undefined)},
  {id: 'amount', label: 'Amount', type: 'currency', currency: 'EUR'},
  {
    id: 'stage',
    label: 'Stage',
    type: 'select',
    editable: true,
    options: [
      {value: 'draft', label: 'Draft'},
      {value: 'sent', label: 'Sent', tone: 'info'},
      {value: 'won', label: 'Won', tone: 'success'},
    ],
  },
  {id: 'progress', label: 'Progress', type: 'percent', editable: true, input: 'slider'},
])
const offer: Offer = {id: 'o-1', due: '2026-04-20', amount: 18400, stage: 'sent', progress: 0.6}
const [dueField, amountField] = offerFields

/** A `value` is formatted and toned as its field says, as a cell of its column reads; a missing one shows `empty`. */
export const Values: Story = {
  name: 'Values of fields',
  args: {
    items: [
      {kind: 'value', field: dueField!, row: offer, icon: Clock},
      {kind: 'value', field: amountField!, row: offer},
      {kind: 'value', field: dueField!, row: {...offer, due: null}, empty: 'Unscheduled'},
    ],
  },
}

function OfferHead() {
  const form = useRecordForm<Offer, Offer>({fields: offerFields, record: offer, save: {mode: 'field', saveField: async () => ({ok: true})}})
  return (
    <Form form={form} aria-label="Offer">
      <MetaRow
        items={[
          {kind: 'field', name: 'stage'},
          {kind: 'field', name: 'stage', readOnly: true, id: 'stage-read'},
          {kind: 'field', name: 'progress', presentation: 'control', width: 'lg'},
          {kind: 'count', count: 3, label: 'Open tasks', icon: ListChecks},
        ]}
      />
    </Form>
  )
}

/**
 * Inside a form a `field` stands as a chip of the chip family, editable where its definition allows, or open without
 * its visible label, e.g. a slider, at the same height.
 */
export const BoundFields: Story = {
  name: 'Fields of the form',
  render: () => <OfferHead />,
}
