// The value of a field outside a table: the same content a table cell shows.
// The stories read the invented work orders of the DataTable stories.

import type {Meta, StoryObj} from '@storybook/react-vite'
import {Badge} from '../atoms/Badge'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {defineFields} from '../lib/fields'
import {getWorkOrderId, reportWorkOrderFields, workOrderFields, workOrders, type WorkOrder} from '../internal/data-table/story-data'
import {DataTable} from '../organisms/DataTable'
import {FieldValue} from './FieldValue'

const meta: Meta<typeof FieldValue> = {
  title: '03 Molecules/FieldValue',
  component: FieldValue,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

const ORDER = workOrders[6]!
const LATE_ORDER = workOrders.find(order => order.utilisation !== null && order.utilisation > 1.05) ?? ORDER

function FieldList({order, fields = workOrderFields}: {order: WorkOrder; fields?: typeof workOrderFields}) {
  return (
    <dl className="grid max-w-md grid-cols-[8rem_1fr] items-center gap-x-4 gap-y-2">
      {fields.map(field => (
        <div key={field.id} className="contents">
          <dt className="caption text-muted-foreground">{field.label}</dt>
          <dd className="body min-w-0">
            <FieldValue field={field} row={order} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

export const Default: Story = {
  name: 'Every field type',
  render: () => <FieldList order={ORDER} />,
}

export const Tones: Story = {
  name: 'Tone by threshold and by row',
  render: () => <FieldList order={LATE_ORDER} fields={reportWorkOrderFields.filter(field => ['title', 'due', 'hoursPlanned', 'hoursBooked', 'utilisation'].includes(field.id))} />,
}

export const OwnValue: Story = {
  name: 'A value without a row, aligned like a column',
  render: () => {
    const budget = workOrderFields.find(field => field.id === 'budget')!
    return (
      <div className="flex w-48 flex-col gap-2">
        <FieldValue field={budget} value={1250} align />
        <FieldValue field={budget} value={98000.5} align />
        <FieldValue field={budget} value={null} align />
      </div>
    )
  },
}

// A custom cell keeps the default content and adds to it.
export const InACustomCell: Story = {
  name: 'Inside a custom cell',
  render: () => (
    <DataTable<WorkOrder>
      fields={workOrderFields.map(field => (field.id === 'utilisation' ? {...field, width: 200} : field))}
      rows={workOrders.slice(0, 8)}
      getRowId={getWorkOrderId}
      columns={['title', 'status', 'hoursBooked', 'utilisation']}
      cells={{
        utilisation: ({field, row, value}) => (
          <span className="flex items-center justify-end gap-2">
            {typeof value === 'number' && value > 1.05 && (
              <Badge compact tone="destructive">
                Over plan
              </Badge>
            )}
            <FieldValue field={field} row={row} />
          </span>
        ),
      }}
    />
  ),
}

export const GermanLocale: Story = {
  render: () => (
    <UiI18nProvider {...de}>
      <FieldList order={ORDER} />
    </UiI18nProvider>
  ),
}

interface Objective {
  id: string
  title: string
  progress: number
  weight: number
  notes: string
}

const objectiveFields = defineFields<Objective>([
  {id: 'title', label: 'Objective', type: 'text', primary: true},
  {id: 'progress', label: 'Progress', type: 'percent', display: 'bar', thresholds: [{from: 1, tone: 'success'}], width: 160},
  {id: 'weight', label: 'Weight', type: 'number', input: 'rating', width: 120},
  {id: 'notes', label: 'Notes', type: 'text', multiline: true, wrap: 3},
])

const OBJECTIVES: Objective[] = [
  {id: 'o-1', title: 'Migrate the archive', progress: 0.35, weight: 4, notes: 'Export done.\nImport waits for the new schema.'},
  {id: 'o-2', title: 'Train the support team', progress: 1, weight: 2, notes: 'Two sessions held.'},
  {id: 'o-3', title: 'Retire the old portal', progress: 0.8, weight: 5, notes: 'Redirects in place.\nDNS in two weeks.\nThen shut down.'},
]

/**
 * A `percent` field with `display: 'bar'` reads as a bar beside its value, in the tone of the value; a `number` field with
 * `input: 'rating'` reads as its dots, named "4 of 5"; a `multiline` text keeps its breaks where it wraps.
 */
export const BarRatingAndLines: Story = {
  name: 'Percent as a bar, rating, several lines',
  render: () => (
    <div className="flex flex-col gap-6">
      <dl className="grid max-w-md grid-cols-[8rem_1fr] items-center gap-x-4 gap-y-2">
        {objectiveFields.map(field => (
          <div key={field.id} className="contents">
            <dt className="caption text-muted-foreground">{field.label}</dt>
            <dd className="body min-w-0">
              <FieldValue field={field} row={OBJECTIVES[0]} wrap />
            </dd>
          </div>
        ))}
      </dl>
      <DataTable fields={objectiveFields} rows={OBJECTIVES} getRowId={row => row.id} />
    </div>
  ),
}
