import type {Meta, StoryObj} from '@storybook/react-vite'
import {useEffect} from 'react'
import {TextField} from '../atoms/TextField'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import type {SaveBarProps} from '../lib/record-components'
import {Form} from '../organisms/Form'
import {FormErrorSummary} from './FormErrorSummary'
import {FormField} from './FormField'
import {SaveBar} from './SaveBar'

const meta: Meta<typeof SaveBar> = {
  title: '05 Molecules/SaveBar',
  component: SaveBar,
  parameters: {layout: 'padded'},
}
export default meta

type Story = StoryObj<typeof meta>

interface Order {
  title: string
  customer: string
}

const fields = defineFields<Order>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {id: 'customer', label: 'Customer', type: 'text', editable: true},
])

const record: Order = {title: 'Office move, building B', customer: 'Northwind'}

interface OrderFormProps extends Omit<SaveBarProps, 'form'> {
  submit: () => FormSaveResult | Promise<FormSaveResult>
  /** Starts with a changed value, so the bar stands without typing. */
  changed?: boolean
  /** Saves at once, so the bar shows what the save answered. */
  saveOnOpen?: boolean
}

function OrderForm({submit, changed = true, saveOnOpen = false, ...bar}: OrderFormProps) {
  const form = useRecordForm<Order, Order>({fields, record, save: {mode: 'explicit', submit}})
  const {setFieldValue, submit: save} = form
  useEffect(() => {
    if (changed) setFieldValue('title', 'Office move, building C')
    if (saveOnOpen) void save()
  }, [changed, saveOnOpen, setFieldValue, save])
  return (
    <div className="w-[600px] rounded-lg border border-border bg-card">
      <Form form={form} className="flex flex-col gap-4 p-6">
        <FormErrorSummary />
        {fields.map(field => (
          <FormField key={field.id} name={field.id} label={field.label}>
            {binding => (
              <TextField
                ref={binding.ref}
                value={String(binding.value)}
                onChange={event => binding.onChange(event.target.value)}
                aria-invalid={binding.invalid || undefined}
              />
            )}
          </FormField>
        ))}
      </Form>
      <SaveBar form={form} position="static" className="rounded-b-lg" {...bar} />
    </div>
  )
}

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

export const Changed: Story = {
  render: () => <OrderForm submit={() => wait(800)} />,
}

export const WithErrors: Story = {
  render: () => (
    <OrderForm saveOnOpen submit={() => ({ok: false, fieldErrors: {customer: ['No customer of this name'], title: ['Too long']}})} />
  ),
}

export const Saving: Story = {
  render: () => <OrderForm saveOnOpen submit={() => new Promise<void>(() => {})} />,
}

export const Sticky: Story = {
  render: () => (
    <div className="h-[320px] w-[640px] overflow-auto rounded-lg border border-border bg-card">
      <StickyForm />
    </div>
  ),
}

function StickyForm() {
  const form = useRecordForm<Order, Order>({fields, record, save: {mode: 'explicit', submit: () => wait(800)}})
  const {setFieldValue} = form
  useEffect(() => {
    setFieldValue('customer', 'Contoso')
  }, [setFieldValue])
  return (
    <Form form={form}>
      <div className="flex flex-col gap-4 p-6">
        {Array.from({length: 6}, (_, index) => (
          <p key={index} className="body-sm text-muted-foreground">
            Section {index + 1} of a long record. The bar stays at the bottom of the scrolling area.
          </p>
        ))}
      </div>
      <SaveBar />
    </Form>
  )
}

export const CustomLabels: Story = {
  render: () => <OrderForm submit={() => wait(800)} labels={{changed: 'Order not saved yet', save: 'Save order'}} />,
}
