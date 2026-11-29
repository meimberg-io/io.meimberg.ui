import type {Meta, StoryObj} from '@storybook/react-vite'
import {z} from 'zod'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import type {RecordRowChange, RecordRowsProps, RecordSave} from '../lib/record-components'
import {Form} from '../molecules/Form'
import {FormErrorSummary} from '../molecules/FormErrorSummary'
import {RecordField} from '../molecules/RecordField'
import {SaveBar} from '../molecules/SaveBar'
import {CopyIcon} from '../particles/icons'
import {RecordRows} from './RecordRows'

const meta: Meta<typeof RecordRows> = {
  title: '04 Organisms/RecordRows',
  component: RecordRows,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

interface Position {
  description: string
  quantity: number | null
  price: number | null
}

interface Order {
  id: string
  title: string
  positions: Position[]
}

type OrderValues = Omit<Order, 'id'>

const orderFields = defineFields<Order>([{id: 'title', label: 'Order', type: 'text', editable: true}])

const positionFields = defineFields<Position>([
  {id: 'description', label: 'Description', type: 'text', editable: true, width: 280},
  {id: 'quantity', label: 'Quantity', type: 'number', editable: true, aggregate: 'sum'},
  {id: 'price', label: 'Price', type: 'currency', currency: 'EUR', editable: true, aggregate: 'sum'},
])

const order: Order = {
  id: 'A-2026-118',
  title: 'Office move, floor 3',
  positions: [
    {description: 'Moving boxes', quantity: 40, price: 160},
    {description: 'Truck with driver, half a day', quantity: 1, price: 480},
    {description: 'Disposal of old furniture', quantity: 1, price: 220},
  ],
}

const schema = z.object({
  title: z.string().min(3, 'Name the order'),
  positions: z
    .array(
      z.object({
        description: z.string().min(1, 'Describe the position'),
        quantity: z.number({message: 'Enter a quantity'}).positive('Enter a quantity above zero'),
        price: z.number({message: 'Enter a price'}).min(0, 'A price cannot be negative'),
      }),
    )
    .min(1, 'An order needs at least one position'),
})

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

/** A server that refuses a total above 5,000 EUR. */
async function submitOrder(values: OrderValues): Promise<FormSaveResult> {
  await wait(700)
  const total = values.positions.reduce((sum, position) => sum + (position.price ?? 0), 0)
  if (total > 5000) {
    const index = values.positions.findIndex(position => (position.price ?? 0) > 1000)
    return {ok: false, message: 'The order exceeds the budget of 5,000 EUR.', fieldErrors: index < 0 ? {} : {[`positions.${index}.price`]: ['Too expensive for this budget']}}
  }
  return {ok: true}
}

async function saveRow(change: RecordRowChange): Promise<FormSaveResult> {
  await wait(500)
  if (change.action === 'update' && change.field === 'quantity' && Number(change.value) > 100) {
    return {ok: false, fieldErrors: {[`${change.name}.${change.index}.quantity`]: ['The warehouse holds at most 100']}}
  }
  return {ok: true}
}

function OrderForm({save, rows}: {save: RecordSave<OrderValues, OrderValues>; rows?: Partial<RecordRowsProps<Position>>}) {
  const form = useRecordForm<Order, OrderValues>({
    fields: orderFields,
    record: order,
    defaultValues: {title: order.title, positions: order.positions},
    schema,
    save,
  })
  return (
    <div className="w-[760px] rounded-lg border border-border bg-card">
      <Form form={form} className="flex flex-col gap-4 p-6">
        <FormErrorSummary />
        <RecordField name="title" />
        <RecordRows<Position>
          name="positions"
          fields={positionFields}
          createRow={() => ({description: '', quantity: 1, price: 0})}
          rowLabel={(row, index) => row.description || `Position ${index + 1}`}
          rowActions={row => [{id: 'duplicate', label: 'Duplicate', icon: CopyIcon, run: () => form.setFieldValue('positions', [...form.methods.getValues('positions'), {...row}])}]}
          aria-label="Positions"
          {...rows}
        />
        {form.saveMode === 'explicit' && <SaveBar position="static" />}
      </Form>
    </div>
  )
}

/** Rows save with the order. Double-click a cell to edit; a total above 5,000 EUR fails on the server. */
export const Explicit: Story = {
  render: () => <OrderForm save={{mode: 'explicit', submit: submitOrder}} />,
}

/** Each change of a row saves at once; a quantity above 100 fails on the server. */
export const PerRow: Story = {
  render: () => <OrderForm save={{mode: 'field', saveField: () => wait(400), saveRow}} />,
}

/** A record that saves per field without `saveRow` shows its rows read only. */
export const ReadOnly: Story = {
  render: () => <OrderForm save={{mode: 'field', saveField: () => wait(400)}} />,
}

/**
 * `numbered` puts the place of each row in a first column, `reorderable` moves rows through "Move up" and "Move
 * down" in the row menu or with Alt+ArrowUp and Alt+ArrowDown on a focused cell. Both keep the rows in their own
 * order, so the headers do not sort. The footer counts with `labels.rowCount` and `labels.rowCountOne`.
 */
export const NumberedAndReorderable: Story = {
  name: 'Numbered and reorderable',
  render: () => (
    <OrderForm
      save={{mode: 'explicit', submit: submitOrder}}
      rows={{numbered: true, reorderable: true, labels: {rowCount: '{count} positions', rowCountOne: '{count} position'}}}
    />
  ),
}

/** In field mode a move saves at once as a `move` change. */
export const ReorderablePerRow: Story = {
  name: 'Reorderable, per row',
  render: () => <OrderForm save={{mode: 'field', saveField: () => wait(400), saveRow}} rows={{numbered: true, reorderable: true}} />,
}
