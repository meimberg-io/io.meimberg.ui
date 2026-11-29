// The form page (ST-04 as a page) on an invented order: customer, delivery,
// positions as child rows and a note. It saves explicitly; the footer stays at
// the bottom of the scrolling area. Every story stands in an area with the
// height of the viewport, like the main area of the app frame. Below 640 px the
// footer's buttons take the full width; switch the Storybook viewport to see it.

import {useEffect, useRef} from 'react'
import type {Decorator, Meta, StoryObj} from '@storybook/react-vite'
import {z} from 'zod'
import {InfoBanner} from '../molecules/InfoBanner'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields, type FieldOption} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import type {FormPageSection} from '../lib/record-components'
import {RecordRows} from '../organisms/RecordRows'
import {Printer} from '../particles/icons'
import {FormPage} from './FormPage'

/** An area with a definite height that scrolls, as the main area of `AppShell` is. */
const inMainArea: Decorator = Story => (
  <div className="h-svh overflow-auto">
    <Story />
  </div>
)

const meta: Meta<typeof FormPage> = {
  title: '07 Templates/FormPage',
  component: FormPage,
  parameters: {layout: 'fullscreen'},
  decorators: [inMainArea],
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
  customer: string | null
  contact: string
  reference: string
  priority: string | null
  delivery: string | null
  window: string | null
  labels: string[]
  note: string
  positions: Position[]
}

type OrderValues = Omit<Order, 'id'>

const customers: FieldOption[] = [
  {value: 'northwind', label: 'Northwind Traders'},
  {value: 'contoso', label: 'Contoso Ltd'},
  {value: 'fabrikam', label: 'Fabrikam'},
]

const priorities: FieldOption[] = [
  {value: 'low', label: 'Low'},
  {value: 'normal', label: 'Normal'},
  {value: 'high', label: 'High'},
]

const labelOptions: FieldOption[] = [
  {value: 'fragile', label: 'Fragile'},
  {value: 'express', label: 'Express'},
  {value: 'pickup', label: 'Pickup'},
]

const fields = defineFields<Order>([
  {id: 'customer', label: 'Customer', type: 'select', options: customers},
  {id: 'contact', label: 'Contact person', type: 'text'},
  {id: 'reference', label: 'Customer reference', type: 'text'},
  {id: 'priority', label: 'Priority', type: 'select', options: priorities},
  {id: 'delivery', label: 'Delivery date', type: 'date'},
  {id: 'window', label: 'Delivery window', type: 'time'},
  {id: 'labels', label: 'Labels', type: 'multiSelect', options: labelOptions},
  {id: 'note', label: 'Note for the warehouse', type: 'text'},
])

const positionFields = defineFields<Position>([
  {id: 'description', label: 'Description', type: 'text', editable: true, width: 280},
  {id: 'quantity', label: 'Quantity', type: 'number', editable: true, aggregate: 'sum'},
  {id: 'price', label: 'Price', type: 'currency', currency: 'EUR', editable: true, aggregate: 'sum'},
])

const schema = z.object({
  customer: z.string({message: 'Choose a customer'}).nullable().refine(value => value !== null, 'Choose a customer'),
  contact: z.string().min(2, 'Name a contact person'),
  reference: z.string(),
  priority: z.string().nullable(),
  delivery: z.string().nullable(),
  window: z.string().nullable(),
  labels: z.array(z.string()),
  note: z.string(),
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

const sections: FormPageSection[] = [
  {
    id: 'customer',
    title: 'Customer',
    description: 'Who orders and how to reach them.',
    columns: 2,
    fields: ['customer', 'contact', {field: 'reference', span: 'full', description: 'Appears on the delivery note.'}],
  },
  {id: 'delivery', title: 'Delivery', width: 'half', fields: ['delivery', 'window']},
  {id: 'handling', title: 'Handling', width: 'half', fields: ['priority', 'labels']},
  {
    id: 'positions',
    title: 'Positions',
    description: 'Double-click a cell to edit it.',
    content: (
      <RecordRows<Position>
        name="positions"
        fields={positionFields}
        createRow={() => ({description: '', quantity: 1, price: 0})}
        rowLabel={(row, index) => row.description || `Position ${index + 1}`}
        aria-label="Positions"
      />
    ),
  },
  {id: 'note', title: 'Note', fields: ['note']},
]

const emptyOrder: OrderValues = {
  customer: null,
  contact: '',
  reference: '',
  priority: 'normal',
  delivery: null,
  window: null,
  labels: [],
  note: '',
  positions: [],
}

const storedValues: OrderValues = {
  customer: 'northwind',
  contact: 'Laura Callahan',
  reference: 'PO-4471',
  priority: 'high',
  delivery: '2026-12-03',
  window: '08:00',
  labels: ['fragile'],
  note: 'Ring at the side entrance.',
  positions: [
    {description: 'Moving boxes', quantity: 40, price: 160},
    {description: 'Truck with driver, half a day', quantity: 1, price: 480},
  ],
}

const storedOrder: Order = {id: 'A-2026-118', ...storedValues}

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

/** A server that refuses the reference `PO-0000` and a total above 5,000 EUR. */
async function saveOrder(values: OrderValues): Promise<FormSaveResult> {
  await wait(700)
  if (values.reference === 'PO-0000') return {ok: false, fieldErrors: {reference: ['This reference is used by order A-2026-097']}}
  const total = values.positions.reduce((sum, position) => sum + (position.price ?? 0), 0)
  if (total > 5000) return {ok: false, message: 'The order exceeds the budget of 5,000 EUR.'}
  return {ok: true}
}

function CreateOrderPage() {
  const form = useRecordForm<Order, OrderValues>({fields, defaultValues: emptyOrder, schema, save: {mode: 'explicit', submit: saveOrder}})
  return (
    <FormPage
      form={form}
      title="New order"
      description="Saves as a whole. Leaving with changes asks first; the reference PO-0000 fails on the server."
      sections={sections}
      submitLabel="Create order"
      cancel={{href: '#orders', label: 'Cancel'}}
    />
  )
}

/** A new order: every field empty and editable, positions as child rows, the footer at the bottom. */
export const Create: Story = {
  render: () => <CreateOrderPage />,
}

/** The server answers the first save with a message about the order and two field errors. */
function EditWithServerErrorsPage() {
  const form = useRecordForm<Order, OrderValues>({
    fields,
    record: storedOrder,
    defaultValues: storedValues,
    schema,
    save: {
      mode: 'explicit',
      submit: async (): Promise<FormSaveResult> => ({
        ok: false,
        message: 'The order was changed by Michael Suyama in the meantime.',
        fieldErrors: {reference: ['This reference is used by order A-2026-097'], 'positions.1.price': ['The price list allows at most 450 EUR']},
      }),
    },
  })
  const submitted = useRef(false)
  useEffect(() => {
    if (submitted.current) return
    submitted.current = true
    void form.submit()
  }, [form])
  return (
    <FormPage
      form={form}
      title={`Order ${storedOrder.id}`}
      description="Edits the stored order; every field the page places can be changed."
      sections={sections}
      cancel={{href: '#orders'}}
      footerActions={[{id: 'print', label: 'Print', icon: Printer, run: () => window.print()}]}
      banner={<InfoBanner tone="info">The delivery note is sent once the order is saved.</InfoBanner>}
    />
  )
}

export const EditWithServerErrors: Story = {
  render: () => <EditWithServerErrorsPage />,
}
