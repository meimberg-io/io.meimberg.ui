import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {z} from 'zod'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import type {RecordRowChange, RecordSave} from '../lib/record-components'
import {Form} from '../molecules/Form'
import {SaveBar} from '../molecules/SaveBar'
import {RecordRows} from './RecordRows'

const isMobile = vi.hoisted(() => ({value: false}))
vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => isMobile.value}))

beforeEach(() => {
  isMobile.value = false
})

interface Position {
  description: string
  quantity: number | null
  amount: number | null
}

interface Order {
  id: string
  title: string
  positions: Position[]
}

type OrderValues = Omit<Order, 'id'>

const orderFields = defineFields<Order>([{id: 'title', label: 'Title', type: 'text', editable: true}])

const positionFields = defineFields<Position>([
  {id: 'description', label: 'Description', type: 'text', editable: true},
  {id: 'quantity', label: 'Quantity', type: 'number', editable: true},
  {id: 'amount', label: 'Amount', type: 'number', editable: true, aggregate: 'sum'},
])

const order: Order = {
  id: 'O-1',
  title: 'Office move',
  positions: [
    {description: 'Boxes', quantity: 20, amount: 100},
    {description: 'Truck', quantity: 1, amount: 250},
  ],
}

const schema = z.object({
  title: z.string(),
  positions: z.array(
    z.object({
      description: z.string().min(1, 'Describe the position'),
      quantity: z.number().nullable(),
      amount: z.number().positive('Enter an amount above zero').nullable(),
    }),
  ),
})

interface HarnessProps {
  save: RecordSave<OrderValues, OrderValues>
  rowLabel?: (row: Position, index: number) => string
}

function Harness({save, rowLabel}: HarnessProps) {
  const form = useRecordForm<Order, OrderValues>({
    fields: orderFields,
    record: order,
    defaultValues: {title: order.title, positions: order.positions},
    schema,
    save,
  })
  return (
    <Form form={form} aria-label="Order">
      <RecordRows<Position>
        name="positions"
        fields={positionFields}
        createRow={() => ({description: 'New position', quantity: 1, amount: 10})}
        rowLabel={rowLabel}
        aria-label="Positions"
      />
      <output data-testid="dirty">{String(form.dirty)}</output>
      <SaveBar position="static" />
    </Form>
  )
}

const bodyRows = () => Array.from(document.querySelectorAll<HTMLElement>('tbody > tr'))
const cell = (rowIndex: number, columnId: string) => bodyRows()[rowIndex]!.querySelector<HTMLElement>(`td[data-column="${columnId}"]`)!
const footer = () => document.querySelector('tfoot') as HTMLElement
const rowErrors = () => document.querySelector('[data-slot="row-errors"]')

async function editCell(user: ReturnType<typeof userEvent.setup>, rowIndex: number, columnId: string, label: string, text: string) {
  await user.dblClick(cell(rowIndex, columnId))
  const editor = screen.getByRole('textbox', {name: `Edit ${label}`})
  await user.clear(editor)
  await user.type(editor, `${text}{Enter}`)
}

async function deleteRow(user: ReturnType<typeof userEvent.setup>, rowIndex: number) {
  await user.click(within(bodyRows()[rowIndex]!).getByRole('button', {name: 'More actions'}))
  await user.click(await screen.findByRole('menuitem', {name: 'Delete row'}))
}

describe('RecordRows saving explicitly', () => {
  const explicit = (submit: (values: OrderValues) => FormSaveResult = vi.fn(() => ({ok: true as const}))) => ({mode: 'explicit' as const, submit})

  it('shows the rows and their sum in the footer', () => {
    render(<Harness save={explicit()} />)
    expect(screen.getByRole('grid', {name: 'Positions'})).toBeInTheDocument()
    expect(bodyRows()).toHaveLength(2)
    expect(footer()).toHaveTextContent('350')
  })

  it('edits a cell into the form and saves the rows with the record', async () => {
    const user = userEvent.setup()
    const submit = vi.fn<(values: OrderValues) => FormSaveResult>(() => ({ok: true as const}))
    render(<Harness save={explicit(submit)} />)
    await editCell(user, 1, 'amount', 'Amount', '300')
    await waitFor(() => expect(footer()).toHaveTextContent('400'))
    expect(screen.getByTestId('dirty')).toHaveTextContent('true')
    await user.click(screen.getByRole('button', {name: 'Save'}))
    await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
    expect(submit.mock.calls[0]![0].positions).toEqual([
      {description: 'Boxes', quantity: 20, amount: 100},
      {description: 'Truck', quantity: 1, amount: 300},
    ])
  })

  it('adds a row and deletes one after asking', async () => {
    const user = userEvent.setup()
    render(<Harness save={explicit()} />)
    await user.click(screen.getByRole('button', {name: 'Add row'}))
    expect(bodyRows()).toHaveLength(3)
    expect(cell(2, 'description')).toHaveTextContent('New position')
    expect(footer()).toHaveTextContent('360')

    await deleteRow(user, 0)
    const question = await screen.findByRole('alertdialog', {name: 'Delete this row?'})
    await user.click(within(question).getByRole('button', {name: 'Cancel'}))
    expect(bodyRows()).toHaveLength(3)

    await deleteRow(user, 0)
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', {name: 'Delete'}))
    await waitFor(() => expect(bodyRows()).toHaveLength(2))
    expect(cell(0, 'description')).toHaveTextContent('Truck')
    expect(footer()).toHaveTextContent('260')
  })

  it('checks every row against the schema on save and names the row in the message', async () => {
    const user = userEvent.setup()
    const submit = vi.fn<(values: OrderValues) => FormSaveResult>(() => ({ok: true as const}))
    render(<Harness save={explicit(submit)} />)
    await editCell(user, 1, 'description', 'Description', '')
    await user.click(screen.getByRole('button', {name: 'Save'}))
    expect(await screen.findByText('Row 2 · Description: Describe the position')).toBeInTheDocument()
    expect(cell(1, 'description').querySelector('[data-invalid]')).toHaveAttribute('title', 'Describe the position')
    expect(submit).not.toHaveBeenCalled()
    await editCell(user, 1, 'description', 'Description', 'Van')
    await waitFor(() => expect(rowErrors()).toBeNull())
  })

  it('shows errors of the server at the row they name, by the row label', async () => {
    const user = userEvent.setup()
    const submit = vi.fn(() => ({ok: false as const, fieldErrors: {'positions.0.amount': ['Exceeds the budget']}}))
    render(<Harness save={explicit(submit)} rowLabel={row => row.description} />)
    await editCell(user, 0, 'amount', 'Amount', '900')
    await user.click(screen.getByRole('button', {name: 'Save'}))
    expect(await screen.findByText('Boxes · Amount: Exceeds the budget')).toBeInTheDocument()
    expect(cell(0, 'amount').querySelector('[data-invalid]')).toHaveAttribute('title', 'Exceeds the budget')
    expect(cell(0, 'amount')).toHaveTextContent('900')
  })
})

describe('RecordRows saving per field', () => {
  const perField = (saveRow?: (change: RecordRowChange) => unknown) =>
    ({mode: 'field', saveField: vi.fn(() => ({ok: true as const})), saveRow}) as RecordSave<OrderValues, OrderValues>

  it('saves a changed cell at once as one change of its row', async () => {
    const user = userEvent.setup()
    const saveRow = vi.fn<(change: RecordRowChange) => FormSaveResult>(() => ({ok: true as const}))
    render(<Harness save={perField(saveRow)} />)
    await editCell(user, 1, 'amount', 'Amount', '300')
    await waitFor(() => expect(saveRow).toHaveBeenCalledTimes(1))
    expect(saveRow).toHaveBeenCalledWith({
      action: 'update',
      name: 'positions',
      index: 1,
      row: {description: 'Truck', quantity: 1, amount: 300},
      field: 'amount',
      value: 300,
    })
    expect(footer()).toHaveTextContent('400')
    expect(screen.queryByRole('region', {name: 'Unsaved changes'})).not.toBeInTheDocument()
  })

  it('checks the changed cell against the schema by its name and saves nothing invalid', async () => {
    const user = userEvent.setup()
    const saveRow = vi.fn(() => ({ok: true as const}))
    render(<Harness save={perField(saveRow)} />)
    await editCell(user, 0, 'amount', 'Amount', '-5')
    expect(await screen.findByText('Row 1 · Amount: Enter an amount above zero')).toBeInTheDocument()
    expect(saveRow).not.toHaveBeenCalled()
    expect(cell(0, 'amount')).toHaveTextContent('-5')
  })

  it('saves a new and a deleted row at once', async () => {
    const user = userEvent.setup()
    const saveRow = vi.fn<(change: RecordRowChange) => FormSaveResult>(() => ({ok: true as const}))
    render(<Harness save={perField(saveRow)} />)
    await user.click(screen.getByRole('button', {name: 'Add row'}))
    await waitFor(() =>
      expect(saveRow).toHaveBeenCalledWith({action: 'create', name: 'positions', index: 2, row: {description: 'New position', quantity: 1, amount: 10}}),
    )
    await deleteRow(user, 0)
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', {name: 'Delete'}))
    await waitFor(() =>
      expect(saveRow).toHaveBeenLastCalledWith({action: 'delete', name: 'positions', index: 0, row: {description: 'Boxes', quantity: 20, amount: 100}}),
    )
    expect(bodyRows()).toHaveLength(2)
    expect(footer()).toHaveTextContent('260')
  })

  it('shows what the server answered for a row and keeps the change', async () => {
    const user = userEvent.setup()
    const saveRow = vi.fn(() => ({ok: false as const, fieldErrors: {'positions.1.quantity': ['Only one truck is available']}}))
    render(<Harness save={perField(saveRow)} />)
    await editCell(user, 1, 'quantity', 'Quantity', '2')
    expect(await screen.findByText('Row 2 · Quantity: Only one truck is available')).toBeInTheDocument()
    expect(cell(1, 'quantity')).toHaveTextContent('2')
    expect(screen.getByTestId('dirty')).toHaveTextContent('true')
  })

  it('shows a failure of the whole save below the rows', async () => {
    const user = userEvent.setup()
    const saveRow = vi.fn(() => ({ok: false as const, message: 'The order is locked'}))
    render(<Harness save={perField(saveRow)} />)
    await user.click(screen.getByRole('button', {name: 'Add row'}))
    expect(await screen.findByText('The order is locked')).toBeInTheDocument()
  })

  it('shows the rows read only without saveRow', async () => {
    const user = userEvent.setup()
    render(<Harness save={perField()} />)
    expect(screen.queryByRole('button', {name: 'Add row'})).not.toBeInTheDocument()
    expect(within(bodyRows()[0]!).queryByRole('button', {name: 'More actions'})).not.toBeInTheDocument()
    await user.dblClick(cell(0, 'amount'))
    expect(screen.queryByRole('textbox', {name: 'Edit Amount'})).not.toBeInTheDocument()
  })
})
