import {describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {z} from 'zod'
import {useRecordForm} from '../hooks/use-record-form'
import {UiI18nProvider} from '../i18n/context'
import {formPage as formPageDe} from '../i18n/de/formPage'
import type {Action} from '../lib/actions'
import {defineFields} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import type {RecordBack} from '../lib/record'
import type {FormPageSection} from '../lib/record-components'
import {RecordRows} from '../organisms/RecordRows'
import {FormPage} from './FormPage'

interface Position {
  item: string
  quantity: number | null
}

interface Order {
  id: string
  customer: string
  reference: string
  note: string
  positions: Position[]
}

type OrderValues = Omit<Order, 'id'>

// The definitions start with the note, the page shows it last: the error order follows the page.
const fields = defineFields<Order>([
  {id: 'note', label: 'Note', type: 'text'},
  {id: 'customer', label: 'Customer', type: 'text'},
  {id: 'reference', label: 'Reference', type: 'text'},
])

const positionFields = defineFields<Position>([
  {id: 'item', label: 'Item', type: 'text', editable: true},
  {id: 'quantity', label: 'Quantity', type: 'number', editable: true},
])

const schema = z.object({
  customer: z.string().min(2, 'Name the customer'),
  reference: z.string().min(2, 'Enter a reference'),
  note: z.string(),
  positions: z.array(z.object({item: z.string(), quantity: z.number().nullable()})),
})

const order: Order = {id: 'A-7', customer: 'Northwind', reference: 'PO-1', note: '', positions: [{item: 'Toner', quantity: 2}]}

const sections: FormPageSection[] = [
  {id: 'customer', title: 'Customer', description: 'Who orders', fields: ['customer', 'reference'], columns: 2},
  {id: 'positions', title: 'Positions', content: <RecordRows<Position> name="positions" fields={positionFields} createRow={() => ({item: '', quantity: null})} aria-label="Order positions" />},
  {id: 'note', title: 'Note', width: 'half', fields: ['note']},
]

interface OrderPageProps {
  record?: Order
  submit?: (values: OrderValues) => FormSaveResult | Promise<FormSaveResult>
  cancel?: RecordBack
  footerActions?: Action[]
}

function OrderPage({record, submit = () => ({ok: true}), cancel, footerActions}: OrderPageProps) {
  const form = useRecordForm<Order, OrderValues>({
    fields,
    record,
    defaultValues:
      record === undefined
        ? {customer: '', reference: '', note: '', positions: []}
        : {customer: record.customer, reference: record.reference, note: record.note, positions: record.positions},
    schema,
    save: {mode: 'explicit', submit},
  })
  return (
    <FormPage
      form={form}
      title={record === undefined ? 'New order' : `Order ${record.id}`}
      description="Orders save as a whole."
      sections={sections}
      cancel={cancel}
      footerActions={footerActions}
    />
  )
}

const textbox = (name: string) => screen.getByRole('textbox', {name})

describe('FormPage', () => {
  it('shows title, description and its sections, and edits every field it places of a stored record', () => {
    render(<OrderPage record={order} />)
    expect(screen.getByRole('heading', {level: 1, name: 'Order A-7'})).toBeInTheDocument()
    expect(screen.getByText('Orders save as a whole.')).toBeInTheDocument()
    expect(screen.getByRole('form', {name: 'Order A-7'})).toBeInTheDocument()
    const customer = screen.getByRole('region', {name: 'Customer'})
    expect(within(customer).getByText('Who orders')).toBeInTheDocument()
    expect(textbox('Customer')).toHaveValue('Northwind')
    expect(textbox('Customer')).toBeEnabled()
    expect(textbox('Reference')).toHaveValue('PO-1')
    expect(document.querySelector('[data-section="positions"]')).toHaveAccessibleName('Positions')
    expect(document.querySelector('[data-section="positions"]')).toContainElement(screen.getByRole('group', {name: 'Order positions'}))
  })

  it('reads the fields of a section quietly with its presentation; a placement keeps its own', () => {
    function QuietPage() {
      const form = useRecordForm<Order, OrderValues>({
        fields,
        record: order,
        defaultValues: {customer: order.customer, reference: order.reference, note: order.note, positions: order.positions},
        schema,
        save: {mode: 'explicit', submit: () => ({ok: true})},
      })
      return (
        <FormPage
          form={form}
          title="Order A-7"
          sections={[{id: 'customer', title: 'Customer', presentation: 'quiet', fields: ['customer', {field: 'reference', presentation: 'control'}]}]}
        />
      )
    }
    render(<QuietPage />)
    expect(screen.getByRole('button', {name: /^Edit Customer/})).toHaveTextContent('Northwind')
    expect(screen.queryByRole('textbox', {name: 'Customer'})).toBeNull()
    expect(textbox('Reference')).toHaveValue('PO-1')
  })

  it('creates a record from empty fields, child rows included', async () => {
    const user = userEvent.setup()
    const submit = vi.fn((): FormSaveResult => ({ok: true}))
    render(<OrderPage submit={submit} />)
    expect(screen.getByRole('heading', {level: 1, name: 'New order'})).toBeInTheDocument()
    await user.type(textbox('Customer'), 'Contoso')
    await user.type(textbox('Reference'), 'PO-9')
    await user.click(screen.getByRole('button', {name: 'Add row'}))
    await user.click(screen.getByRole('button', {name: 'Save'}))
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
    expect(submit.mock.calls[0]).toEqual([
      {customer: 'Contoso', reference: 'PO-9', note: '', positions: [{item: '', quantity: null}]},
      expect.objectContaining({dirtyNames: expect.arrayContaining(['customer', 'reference', 'positions'])}),
    ])
  })

  it('shows the errors of the server in the overview, which jumps to the field, and focuses the first invalid field', async () => {
    const user = userEvent.setup()
    render(<OrderPage record={order} submit={() => ({ok: false, fieldErrors: {note: ['Say why'], reference: ['The reference is taken']}})} />)
    await user.type(textbox('Customer'), ' Ltd')
    await user.click(screen.getByRole('button', {name: 'Save'}))
    const summary = await screen.findByRole('alert', {name: 'Check 2 entries'})
    const links = within(summary).getAllByRole('button')
    expect(links.map(link => link.textContent)).toEqual(['Reference: The reference is taken', 'Note: Say why'])
    await waitFor(() => expect(textbox('Reference')).toHaveFocus())
    await user.click(within(summary).getByRole('button', {name: 'Note: Say why'}))
    await waitFor(() => expect(textbox('Note')).toHaveFocus())
    expect(textbox('Customer')).toHaveValue('Northwind Ltd')
  })

  it('does not submit invalid values and focuses the first invalid field in page order, also on Cmd+S', async () => {
    const user = userEvent.setup()
    const submit = vi.fn((): FormSaveResult => ({ok: true}))
    render(<OrderPage record={order} submit={submit} />)
    await user.clear(textbox('Reference'))
    await user.clear(textbox('Customer'))
    await user.click(textbox('Note'))
    await user.keyboard('{Control>}s{/Control}')
    await waitFor(() => expect(textbox('Customer')).toHaveFocus())
    expect(screen.getByRole('alert', {name: 'Check 2 entries'})).toBeInTheDocument()
    expect(submit).not.toHaveBeenCalled()
  })

  it('asks before cancel drops changes, then discards them and runs the cancel', async () => {
    const user = userEvent.setup()
    const onCancel = vi.fn()
    render(<OrderPage record={order} cancel={{onClick: onCancel}} />)
    await user.click(screen.getByRole('button', {name: 'Cancel'}))
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()

    await user.type(textbox('Customer'), '!')
    await user.click(screen.getByRole('button', {name: 'Cancel'}))
    await user.click(await screen.findByRole('button', {name: 'Keep editing'}))
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(textbox('Customer')).toHaveValue('Northwind!')

    await user.click(screen.getByRole('button', {name: 'Cancel'}))
    await user.click(await screen.findByRole('button', {name: 'Discard and leave'}))
    await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(2))
    expect(textbox('Customer')).toHaveValue('Northwind')
  })

  it('leads cancel through a link that the leave guard asks about', async () => {
    const user = userEvent.setup()
    const followed = vi.fn()
    render(<OrderPage record={order} cancel={{href: '/orders', label: 'Back to orders', onClick: followed}} />)
    const link = screen.getByRole('link', {name: 'Back to orders'})
    expect(link).toHaveAttribute('href', '/orders')
    link.addEventListener('click', event => event.preventDefault())

    await user.type(textbox('Customer'), '!')
    await user.click(link)
    const question = await screen.findByRole('alertdialog', {name: 'Discard unsaved changes?'})
    expect(followed).not.toHaveBeenCalled()
    await user.click(within(question).getByRole('button', {name: 'Discard and leave'}))
    await waitFor(() => expect(followed).toHaveBeenCalledTimes(1))
  })

  it('keeps the footer in view at the bottom and places side actions before cancel and save', async () => {
    const user = userEvent.setup()
    const print = vi.fn()
    render(<OrderPage record={order} cancel={{onClick: () => {}}} footerActions={[{id: 'print', label: 'Print', run: print}]} />)
    const footer = document.querySelector('[data-slot="form-page-footer"]') as HTMLElement
    expect(footer).toHaveClass('sticky', 'bottom-0')
    const buttons = within(footer).getAllByRole('button').map(button => button.textContent)
    expect(buttons).toEqual(['Print', 'Cancel', 'Save'])
    await user.click(within(footer).getByRole('button', {name: 'Print'}))
    expect(print).toHaveBeenCalledTimes(1)
  })

  it('shows the busy save and disables cancel while it saves', async () => {
    const user = userEvent.setup()
    let finish: (result: FormSaveResult) => void = () => {}
    render(<OrderPage record={order} cancel={{onClick: () => {}}} submit={() => new Promise<FormSaveResult>(resolve => (finish = resolve))} />)
    await user.type(textbox('Customer'), '!')
    await user.click(screen.getByRole('button', {name: 'Save'}))
    await waitFor(() => expect(screen.getByRole('button', {name: 'Cancel'})).toBeDisabled())
    expect(document.querySelector('[data-slot="form-page-footer"] [aria-busy="true"]')).not.toBeNull()
    finish({ok: true})
    await waitFor(() => expect(screen.getByRole('button', {name: 'Cancel'})).toBeEnabled())
  })

  it('stacks the sections and places them by width from lg on', () => {
    render(<OrderPage record={order} />)
    const note = document.querySelector('[data-section="note"]') as HTMLElement
    const customer = document.querySelector('[data-section="customer"]') as HTMLElement
    expect(note).toHaveClass('col-span-12', 'lg:col-span-6')
    expect(customer).toHaveClass('col-span-12', 'lg:col-span-12')
  })

  it('renders German labels from the app-wide messages', () => {
    render(
      <UiI18nProvider messages={{formPage: formPageDe}}>
        <OrderPage record={order} cancel={{onClick: () => {}}} />
      </UiI18nProvider>,
    )
    expect(screen.getByRole('button', {name: 'Speichern'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Abbrechen'})).toBeInTheDocument()
  })
})
