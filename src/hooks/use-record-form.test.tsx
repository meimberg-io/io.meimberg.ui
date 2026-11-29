import {afterEach, describe, expect, it, vi} from 'vitest'
import {act, renderHook, waitFor} from '@testing-library/react'
import type {Resolver, ResolverResult} from 'react-hook-form'
import {z} from 'zod'
import {defineFields} from '../lib/fields'
import type {UseRecordFormOptions} from '../lib/record-components'
import {registerFormLabel} from './form-context'
import {FIELD_SAVED_DURATION, sameFieldValue, useRecordForm} from './use-record-form'

interface Order {
  id: string
  title: string
  budget: number | null
  spent: number | null
}

interface OrderValues {
  title: string
  budget: number | null
  spent: number | null
  positions?: {amount: number}[]
}

const fields = defineFields<Order>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {id: 'budget', label: 'Budget', type: 'currency', currency: 'EUR', editable: true},
  {id: 'spent', label: 'Spent', type: 'currency', currency: 'EUR', editable: true},
])

const order: Order = {id: 'A-1', title: 'Office move', budget: 1000, spent: 200}

function setup(options: Partial<UseRecordFormOptions<Order, OrderValues>> & Pick<UseRecordFormOptions<Order, OrderValues>, 'save'>) {
  return renderHook((props: Partial<UseRecordFormOptions<Order, OrderValues>>) => useRecordForm<Order, OrderValues>({fields, record: order, ...options, ...props}), {
    initialProps: {},
  })
}

afterEach(() => {
  vi.useRealTimers()
})

describe('useRecordForm', () => {
  it('starts from the values of the record', () => {
    const {result} = setup({save: {mode: 'explicit', submit: () => undefined}})
    expect(result.current.methods.getValues()).toEqual({title: 'Office move', budget: 1000, spent: 200})
    expect(result.current.record).toBe(order)
    expect(result.current.dirty).toBe(false)
    expect(result.current.leaveGuard).toBe(true)
    expect(result.current.commitRow).toBeNull()
  })

  it('starts with child rows from the record for every name the start values list, as after a save', () => {
    const withRows = {...order, positions: [{amount: 10}, {amount: 20}]}
    const {result} = renderHook(() =>
      useRecordForm({
        fields,
        record: withRows,
        defaultValues: {positions: [], note: 'kept'},
        save: {mode: 'explicit', submit: () => undefined},
      }),
    )
    expect(result.current.methods.getValues()).toEqual({title: 'Office move', budget: 1000, spent: 200, positions: [{amount: 10}, {amount: 20}], note: 'kept'})
    expect(result.current.dirty).toBe(false)
  })

  it('starts over when the record key changes and drops what it holds', () => {
    const {result, rerender} = setup({recordKey: 'A-1', save: {mode: 'explicit', submit: () => undefined}})
    act(() => result.current.setFieldValue('title', 'Draft'))
    expect(result.current.dirty).toBe(true)
    const other = {...order, id: 'A-2', title: 'Server room'}
    rerender({recordKey: 'A-2', record: other})
    expect(result.current.methods.getValues('title')).toBe('Server room')
    expect(result.current.dirty).toBe(false)
    expect(result.current.record).toBe(other)
  })

  it('starts over from the default values when the record key changes without a record', () => {
    const options = (recordKey: string): UseRecordFormOptions<Order, OrderValues> => ({
      fields,
      recordKey,
      defaultValues: {title: 'New order', budget: 500} as OrderValues,
      save: {mode: 'explicit', submit: () => undefined},
    })
    const {result, rerender} = renderHook(({key}: {key: string}) => useRecordForm<Order, OrderValues>(options(key)), {
      initialProps: {key: 'closed'},
    })
    act(() => result.current.setFieldValue('title', 'Draft'))
    rerender({key: 'new'})
    expect(result.current.methods.getValues('title')).toBe('New order')
    expect(result.current.methods.getValues('budget')).toBe(500)
    expect(result.current.dirty).toBe(false)
  })

  it('settles with a record written inline, a new object on every render', () => {
    const {result, rerender} = renderHook(() =>
      useRecordForm<Order, OrderValues>({fields, record: {...order}, save: {mode: 'explicit', submit: () => undefined}}),
    )
    rerender()
    act(() => result.current.setFieldValue('title', 'Draft'))
    rerender()
    expect(result.current.methods.getValues('title')).toBe('Draft')
    expect(result.current.dirty).toBe(true)
  })

  it('takes another record object whole without changes, and into the untouched fields while it holds some', () => {
    const {result, rerender} = setup({save: {mode: 'explicit', submit: () => undefined}})
    const refreshed = {...order, spent: 300}
    rerender({record: refreshed})
    expect(result.current.methods.getValues('spent')).toBe(300)

    act(() => result.current.setFieldValue('title', 'Draft'))
    const again = {...refreshed, spent: 400}
    rerender({record: again})
    expect(result.current.methods.getValues('title')).toBe('Draft')
    expect(result.current.methods.getValues('spent')).toBe(400)
    expect(result.current.record).toBe(again)
  })

  it('reads saved for a moment after a field saved', async () => {
    vi.useFakeTimers({shouldAdvanceTime: true})
    const {result} = setup({save: {mode: 'field', saveField: () => undefined}})
    act(() => result.current.setFieldValue('title', 'Office move 2'))
    await act(async () => {
      expect(await result.current.commitField('title')).toBe(true)
    })
    expect(result.current.fieldStatus('title')).toBe('saved')
    act(() => vi.advanceTimersByTime(FIELD_SAVED_DURATION))
    expect(result.current.fieldStatus('title')).toBe('idle')
  })

  it('saves a value once while its save runs', async () => {
    let finish: () => void = () => {}
    const saveField = vi.fn(() => new Promise<void>(resolve => (finish = resolve)))
    const {result} = setup({save: {mode: 'field', saveField}})
    act(() => result.current.setFieldValue('title', 'Office move 2'))
    let first: Promise<boolean> = Promise.resolve(false)
    let second: Promise<boolean> = Promise.resolve(false)
    act(() => {
      first = result.current.commitField('title')
      second = result.current.commitField('title')
    })
    await waitFor(() => expect(saveField).toHaveBeenCalledTimes(1))
    expect(result.current.fieldStatus('title')).toBe('saving')
    expect(result.current.saving).toBe(true)
    expect(result.current.dirty).toBe(true)
    await act(async () => {
      finish()
      expect(await first).toBe(true)
      expect(await second).toBe(true)
    })
    expect(saveField).toHaveBeenCalledTimes(1)
    expect(result.current.dirty).toBe(false)
  })

  it('validates through a resolver instead of a schema', async () => {
    const resolver: Resolver<OrderValues, unknown, OrderValues> = (values): ResolverResult<OrderValues, OrderValues> => {
      if (values.title !== '') return {values, errors: {}}
      return {values: {}, errors: {title: {type: 'required', message: 'Required by the resolver'}}}
    }
    const submit = vi.fn()
    const {result} = setup({resolver, save: {mode: 'explicit', submit}})
    act(() => result.current.setFieldValue('title', ''))
    await act(async () => {
      expect(await result.current.submit()).toBe(false)
    })
    expect(submit).not.toHaveBeenCalled()
    expect(result.current.errors).toEqual([{name: 'title', label: 'Title', message: 'Required by the resolver'}])
  })

  it('shows an issue of the schema about the values as a whole as a message about the form', async () => {
    const schema = z
      .object({title: z.string(), budget: z.number().nullable(), spent: z.number().nullable()})
      .refine(values => (values.spent ?? 0) <= (values.budget ?? 0), 'Spent exceeds the budget')
    const {result} = setup({schema, save: {mode: 'explicit', submit: () => undefined}})
    act(() => result.current.setFieldValue('spent', 5000))
    await act(async () => {
      expect(await result.current.submit()).toBe(false)
    })
    expect(result.current.errors).toEqual([{name: null, label: '', message: 'Spent exceeds the budget'}])
  })

  it('starts over from the submitted values when the answer holds no record', async () => {
    const {result} = setup({save: {mode: 'explicit', submit: () => ({ok: true})}})
    act(() => result.current.setFieldValue('title', 'Renamed'))
    await act(async () => {
      expect(await result.current.submit()).toBe(true)
    })
    expect(result.current.dirty).toBe(false)
    expect(result.current.methods.getValues('title')).toBe('Renamed')
    expect(result.current.record).toBe(order)
  })

  it('starts over from the stored record when the answer holds one', async () => {
    const stored = {...order, title: 'Renamed (stored)'}
    const {result} = setup({save: {mode: 'explicit', submit: () => ({ok: true, record: stored})}})
    act(() => result.current.setFieldValue('title', 'Renamed'))
    await act(async () => {
      await result.current.submit()
    })
    expect(result.current.methods.getValues('title')).toBe('Renamed (stored)')
    expect(result.current.record).toBe(stored)
  })

  it('takes over from a stored record every name it holds, also one without a definition', async () => {
    const stored = {...order, title: 'Office move (stored)', positions: [{amount: 30}]} as Order
    const {result} = setup({
      defaultValues: {title: 'Office move', budget: 1000, spent: 200, positions: [{amount: 10}], note: 'kept'} as OrderValues,
      save: {mode: 'explicit', submit: () => ({ok: true, record: stored})},
    })
    act(() => result.current.setFieldValue('positions', [{amount: 20}]))
    await act(async () => {
      expect(await result.current.submit()).toBe(true)
    })
    expect(result.current.methods.getValues()).toEqual({title: 'Office move (stored)', budget: 1000, spent: 200, positions: [{amount: 30}], note: 'kept'})
    expect(result.current.dirty).toBe(false)
  })

  it('names a field by the registered label of the longest prefix that covers it', async () => {
    const {result} = setup({
      defaultValues: {title: 'Office move', budget: 1000, spent: 200, positions: [{amount: 10}, {amount: 20}]},
      save: {mode: 'explicit', submit: () => ({ok: false, fieldErrors: {'positions.0.amount': ['Too much'], 'positions.1.amount': ['Too little']}})},
    })
    const unregisterRows = registerFormLabel(result.current, 'positions', name => `Row ${Number(name.split('.')[1]) + 1} · Amount`)
    const unregisterFirst = registerFormLabel(result.current, 'positions.0', () => 'First position')
    act(() => result.current.setFieldValue('title', 'Changed'))
    await act(async () => {
      await result.current.submit()
    })
    expect(result.current.errors.map(entry => entry.label)).toEqual(['First position', 'Row 2 · Amount'])
    unregisterFirst()
    unregisterRows()
  })

  it('counts a field whose check failed outside a commit as unsaved until it is back at its stored value', async () => {
    const schema = z.object({
      title: z.string(),
      budget: z.number().nullable(),
      spent: z.number().nullable(),
      positions: z.array(z.object({amount: z.number().max(100, 'Too much')})),
    })
    const {result} = setup({
      schema,
      defaultValues: {title: 'Office move', budget: 1000, spent: 200, positions: [{amount: 10}]},
      save: {mode: 'field', saveField: () => undefined, saveRow: () => undefined},
    })
    act(() => result.current.setFieldValue('positions', [{amount: 500}]))
    expect(result.current.dirty).toBe(false)
    await act(async () => {
      expect(await result.current.methods.trigger('positions.0.amount')).toBe(false)
    })
    expect(result.current.dirty).toBe(true)
    expect(result.current.fieldStatus('positions')).toBe('error')

    act(() => result.current.setFieldValue('positions', [{amount: 10}]))
    expect(result.current.dirty).toBe(false)
    expect(result.current.errors).toEqual([])
  })

  it('counts a field whose save failed as unsaved until it is back at its stored value', async () => {
    const {result} = setup({save: {mode: 'field', saveField: () => ({ok: false, message: 'Locked'})}})
    act(() => result.current.setFieldValue('title', 'Renamed'))
    await act(async () => {
      expect(await result.current.commitField('title')).toBe(false)
    })
    expect(result.current.dirty).toBe(true)
    act(() => result.current.setFieldValue('title', 'Office move'))
    expect(result.current.dirty).toBe(false)
    expect(result.current.fieldStatus('title')).toBe('idle')
  })

  describe('child rows per field', () => {
    const rowsDefaults = {title: 'Office move', budget: 1000, spent: 200, positions: [{amount: 10}]}

    it('saves a change to a row and marks the rows field saved', async () => {
      const saveRow = vi.fn(() => ({ok: true as const}))
      const {result} = setup({defaultValues: rowsDefaults, save: {mode: 'field', saveField: () => undefined, saveRow}})
      expect(result.current.commitRow).not.toBeNull()
      act(() => result.current.setFieldValue('positions', [{amount: 20}]))
      const change = {action: 'update' as const, name: 'positions', index: 0, row: {amount: 20}, field: 'amount', value: 20}
      await act(async () => {
        expect(await result.current.commitRow!(change)).toBe(true)
      })
      expect(saveRow).toHaveBeenCalledWith(change)
      expect(result.current.fieldStatus('positions')).toBe('saved')
    })

    it('shows the errors of a failed row save at the row fields', async () => {
      const saveRow = vi.fn(async () => ({ok: false as const, fieldErrors: {'positions.0.amount': ['Too much']}}))
      const {result} = setup({defaultValues: rowsDefaults, save: {mode: 'field', saveField: () => undefined, saveRow}})
      act(() => result.current.setFieldValue('positions', [{amount: 99999}]))
      await act(async () => {
        expect(await result.current.commitRow!({action: 'update', name: 'positions', index: 0, row: {amount: 99999}, field: 'amount', value: 99999})).toBe(false)
      })
      expect(result.current.errors).toEqual([{name: 'positions.0.amount', label: 'positions.0.amount', message: 'Too much'}])
      expect(result.current.fieldStatus('positions')).toBe('error')
      expect(result.current.methods.getValues('positions')).toEqual([{amount: 99999}])
    })
  })
})

describe('sameFieldValue', () => {
  it('treats missing values as equal and compares lists and objects by content', () => {
    expect(sameFieldValue(null, '')).toBe(true)
    expect(sameFieldValue(undefined, null)).toBe(true)
    expect(sameFieldValue(['a', 'b'], ['a', 'b'])).toBe(true)
    expect(sameFieldValue(['a'], ['b'])).toBe(false)
    expect(sameFieldValue({from: '2026-01-01', to: null}, {from: '2026-01-01', to: null})).toBe(true)
    expect(sameFieldValue({from: '2026-01-01', to: null}, {from: '2026-01-02', to: null})).toBe(false)
    expect(sameFieldValue(0, null)).toBe(false)
  })
})
