// Options loaded for a stored value before any input opens, the loaded options as the app reads them, and fields
// that depend on several others.

import {type ReactNode} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {act, screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useWatch, type Control} from 'react-hook-form'
import {renderWithUi} from '../testing'
import {defineFields, type FieldDefinition, type FieldOption} from '../lib/fields'
import type {FieldEntry} from '../lib/form'
import type {RecordForm, RecordSave} from '../lib/record-components'
import {Form} from '../molecules/Form'
import {RecordFieldScope} from '../molecules/RecordField'
import {RecordFields} from '../molecules/RecordFields'
import {RecordValue} from '../molecules/RecordValue'
import {useRecordForm} from './use-record-form'

type Values = Record<string, unknown>

function Probe({control}: {control: Control}) {
  const values = useWatch({control})
  return <output data-testid="values">{JSON.stringify(values)}</output>
}

function values(): Values {
  return JSON.parse(screen.getByTestId('values').textContent ?? '{}') as Values
}

interface HarnessProps {
  fields: FieldDefinition<Values>[]
  entries?: FieldEntry[]
  record?: Values
  save?: RecordSave<Values, Values>
  onForm?: (form: RecordForm<Values, Values>) => void
  children?: (form: RecordForm<Values, Values>) => ReactNode
}

function Harness({fields, entries, record, save = {mode: 'explicit', submit: () => ({ok: true})}, onForm, children}: HarnessProps) {
  const form = useRecordForm<Values, Values>({fields, record, save})
  onForm?.(form)
  return (
    <Form form={form}>
      <RecordFieldScope edits="placed">
        {entries !== undefined && <RecordFields fields={entries} />}
        {children?.(form)}
      </RecordFieldScope>
      <Probe control={form.methods.control as unknown as Control} />
    </Form>
  )
}

const ACCOUNTS: FieldOption[] = [
  {value: 'north', label: 'North'},
  {value: 'south', label: 'South'},
]

interface Queue extends FieldOption {
  kinds: string[]
}

const QUEUES: Record<string, Queue[]> = {
  north: [{value: 'q1', label: 'Queue north', kinds: ['Defect', 'Request']}],
  south: [{value: 'q2', label: 'Queue south', kinds: ['Order']}],
}

function queueFields(loadOptionsFor: (context: Record<string, unknown>) => Promise<FieldOption[]>, editable = true) {
  return defineFields<Values>([
    {id: 'account', label: 'Account', type: 'select', options: ACCOUNTS, editable},
    {id: 'queue', label: 'Queue', type: 'select', dependsOn: 'account', options: [], loadOptionsFor, editable},
  ])
}

describe('a stored value of loaded options', () => {
  it('loads at once and reads by its label before the input opens', async () => {
    const load = vi.fn(async (context: Record<string, unknown>) => QUEUES[context.account as string] ?? [])
    renderWithUi(
      <Harness fields={queueFields(load)} record={{account: 'north', queue: 'q1'}} save={{mode: 'field', saveField: () => ({ok: true})}} entries={['queue']} />,
    )
    expect(await screen.findByText('Queue north')).toBeInTheDocument()
    expect(load).toHaveBeenCalledTimes(1)
    expect(load).toHaveBeenCalledWith({account: 'north'}, expect.objectContaining({signal: expect.any(AbortSignal)}))
  })

  it('reads by its label where it only reads, without any input of the field', async () => {
    const load = vi.fn(async (context: Record<string, unknown>) => QUEUES[context.account as string] ?? [])
    renderWithUi(<Harness fields={queueFields(load)} record={{account: 'south', queue: 'q2'}}>{() => <RecordValue name="queue" />}</Harness>)
    expect(await screen.findByText('Queue south')).toBeInTheDocument()
  })

  it('shares one load between the form and the input that opens', async () => {
    const load = vi.fn(async (context: Record<string, unknown>) => QUEUES[context.account as string] ?? [])
    renderWithUi(<Harness fields={queueFields(load)} record={{account: 'north', queue: 'q1'}} entries={['queue']} />)
    const trigger = screen.getByRole('combobox', {name: 'Queue'})
    await waitFor(() => expect(trigger).toHaveTextContent('Queue north'))
    await userEvent.click(trigger)
    expect(await screen.findByRole('option', {name: 'Queue north'})).toBeInTheDocument()
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('does not load for an empty value, a value the options name, or a field still waiting', async () => {
    const load = vi.fn(async () => QUEUES.north)
    const fields = defineFields<Values>([
      {id: 'account', label: 'Account', type: 'select', options: ACCOUNTS},
      {id: 'queue', label: 'Queue', type: 'select', dependsOn: 'account', options: [{value: 'q1', label: 'Queue north'}], loadOptionsFor: load},
      {id: 'other', label: 'Other', type: 'select', dependsOn: 'account', options: [], loadOptionsFor: load},
    ])
    renderWithUi(<Harness fields={fields} record={{account: null, queue: 'q1', other: null}} entries={['queue', 'other']} />)
    await act(async () => {})
    expect(load).not.toHaveBeenCalled()
  })
})

describe('optionsOf and loadOptions', () => {
  it('lends the loaded options with the properties of the app, and their status', async () => {
    let resolve: (options: Queue[]) => void = () => {}
    const load = vi.fn(() => new Promise<FieldOption[]>(done => (resolve = done)))
    renderWithUi(
      <Harness fields={queueFields(load)} record={{account: 'north', queue: 'q1'}}>
        {form => {
          const {options, status} = form.optionsOf<Queue>('queue')
          return (
            <p data-testid="kinds">
              {status}: {options.flatMap(option => option.kinds).join(', ')}
            </p>
          )
        }}
      </Harness>,
    )
    await waitFor(() => expect(screen.getByTestId('kinds')).toHaveTextContent('loading:'))
    await act(async () => resolve(QUEUES.north))
    expect(screen.getByTestId('kinds')).toHaveTextContent('ready: Defect, Request')
  })

  it('stays idle without a reason to load, until loadOptions asks', async () => {
    const load = vi.fn(async (context: Record<string, unknown>) => QUEUES[context.account as string] ?? [])
    let form: RecordForm<Values, Values> | undefined
    renderWithUi(
      <Harness fields={queueFields(load)} record={{account: 'south', queue: null}} onForm={current => (form = current)}>
        {current => <p data-testid="status">{current.optionsOf('queue').status}</p>}
      </Harness>,
    )
    expect(screen.getByTestId('status')).toHaveTextContent('idle')
    let loaded: readonly FieldOption[] = []
    await act(async () => {
      loaded = await form!.loadOptions('queue')
    })
    expect(loaded.map(option => option.value)).toEqual(['q2'])
    expect(screen.getByTestId('status')).toHaveTextContent('ready')
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('gives the options of a select without a loader, and nothing for a field that waits', async () => {
    let form: RecordForm<Values, Values> | undefined
    const load = vi.fn(async () => QUEUES.north)
    renderWithUi(<Harness fields={queueFields(load)} record={{account: null, queue: null}} onForm={current => (form = current)} />)
    expect(form!.optionsOf('account')).toEqual({options: ACCOUNTS, status: 'ready'})
    expect(form!.optionsOf('unknown')).toEqual({options: [], status: 'ready'})
    await expect(form!.loadOptions('queue')).resolves.toEqual([])
    expect(load).not.toHaveBeenCalled()
  })
})

describe('a field that depends on several fields', () => {
  const SCOPES: FieldOption[] = [
    {value: 'mail', label: 'Mail'},
    {value: 'board', label: 'Board'},
  ]

  function sourceFields(load: (context: Record<string, unknown>) => Promise<FieldOption[]>) {
    return defineFields<Values>([
      {id: 'account', label: 'Account', type: 'select', options: ACCOUNTS},
      {id: 'scope', label: 'Scope', type: 'select', options: SCOPES},
      {id: 'source', label: 'Source', type: 'select', dependsOn: ['account', 'scope'], options: [], loadOptionsFor: load},
    ])
  }

  const sourcesOf = async (context: Record<string, unknown>) => [{value: `${context.account}-${context.scope}`, label: `Source ${context.account} ${context.scope}`}]

  it('waits for each of them and names those it still waits for', async () => {
    renderWithUi(<Harness fields={sourceFields(sourcesOf)} record={{account: null, scope: null, source: null}} entries={['account', 'scope', 'source']} />)
    expect(screen.getByText('Choose Account and Scope first')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('combobox', {name: 'Account'}))
    await userEvent.click(await screen.findByRole('option', {name: 'North'}))
    expect(screen.getByText('Choose Scope first')).toBeInTheDocument()
    expect(screen.getByRole('combobox', {name: 'Source'})).toBeDisabled()
  })

  it('loads with the values of all of them, once per combination', async () => {
    const load = vi.fn(sourcesOf)
    renderWithUi(<Harness fields={sourceFields(load)} record={{account: 'north', scope: 'mail', source: null}} entries={['account', 'scope', 'source']} />)
    await userEvent.click(screen.getByRole('combobox', {name: 'Source'}))
    await userEvent.click(await screen.findByRole('option', {name: 'Source north mail'}))
    expect(load).toHaveBeenLastCalledWith({account: 'north', scope: 'mail'}, expect.objectContaining({signal: expect.any(AbortSignal)}))

    await userEvent.click(screen.getByRole('combobox', {name: 'Scope'}))
    await userEvent.click(await screen.findByRole('option', {name: 'Board'}))
    expect(values().source).toBeNull()
    expect(screen.getByText('Cleared because Scope changed')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('combobox', {name: 'Source'}))
    expect(await screen.findByRole('option', {name: 'Source north board'})).toBeInTheDocument()
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('is cleared by a change of either of them', async () => {
    renderWithUi(<Harness fields={sourceFields(sourcesOf)} record={{account: 'north', scope: 'mail', source: 'north-mail'}} entries={['account', 'scope', 'source']} />)
    await userEvent.click(screen.getByRole('combobox', {name: 'Account'}))
    await userEvent.click(await screen.findByRole('option', {name: 'South'}))
    expect(values().source).toBeNull()
    expect(screen.getByText('Cleared because Account changed')).toBeInTheDocument()
  })
})
