import {describe, expect, it, vi} from 'vitest'
import {act, renderHook, waitFor} from '@testing-library/react'
import {z} from 'zod'
import {defineFields} from '../lib/fields'
import type {UseRecordFormOptions} from '../lib/record-components'
import {useRecordForm} from './use-record-form'

interface Order {
  id: string
  title: string
  owner: string | null
}

type OrderValues = {title: string; owner: string | null}

const fields = defineFields<Order>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {id: 'owner', label: 'Owner', type: 'text', editable: true},
])

const order: Order = {id: 'A-1', title: 'Office move', owner: null}

function setup(options: Pick<UseRecordFormOptions<Order, OrderValues>, 'save'> & Partial<UseRecordFormOptions<Order, OrderValues>>) {
  return renderHook((props: Partial<UseRecordFormOptions<Order, OrderValues>>) => useRecordForm<Order, OrderValues>({fields, record: order, recordKey: order.id, ...options, ...props}), {
    initialProps: {},
  })
}

describe('a record loaded again while the form holds changes', () => {
  it('explicit: takes the untouched fields and keeps the changed ones', () => {
    const {result, rerender} = setup({save: {mode: 'explicit', submit: () => ({ok: true})}})
    act(() => result.current.setFieldValue('title', 'Office move east'))
    rerender({record: {...order, owner: 'Ana'}})
    expect(result.current.methods.getValues()).toEqual({title: 'Office move east', owner: 'Ana'})
    expect(result.current.dirty).toBe(true)
    // The loaded value is where the form now starts: discarding keeps it.
    act(() => result.current.discard())
    expect(result.current.methods.getValues()).toEqual({title: 'Office move', owner: 'Ana'})
  })

  it('explicit: sends only the changed field as dirty', async () => {
    const submit = vi.fn<(values: OrderValues, context: {dirtyNames: string[]}) => {ok: true}>(() => ({ok: true}))
    const {result, rerender} = setup({save: {mode: 'explicit', submit}})
    act(() => result.current.setFieldValue('title', 'Office move east'))
    rerender({record: {...order, owner: 'Ana'}})
    await act(() => result.current.submit())
    expect(submit.mock.calls[0][1].dirtyNames).toEqual(['title'])
  })

  it('field: takes the fields without a value to save', () => {
    const {result, rerender} = setup({save: {mode: 'field', saveField: () => new Promise(() => {})}})
    act(() => result.current.setFieldValue('title', 'Draft'))
    rerender({record: {...order, owner: 'Ana'}})
    expect(result.current.methods.getValues()).toEqual({title: 'Draft', owner: 'Ana'})
  })
})

describe('saveField gets the parsed value', () => {
  it('passes what the schema returns beside the raw value', async () => {
    const saveField = vi.fn(() => ({ok: true}) as const)
    const schema = z.object({title: z.string().trim().min(1), owner: z.string().nullable()})
    const {result} = setup({schema, save: {mode: 'field', saveField}})
    act(() => result.current.setFieldValue('title', '  Office  '))
    await act(() => result.current.commitField('title'))
    expect(saveField).toHaveBeenCalledWith(expect.objectContaining({name: 'title', value: '  Office  ', parsed: 'Office'}))
  })

  it('parses with the stored values when another field holds a draft that fails', async () => {
    const save = vi.fn(() => ({ok: true}) as const)
    const schema = z.object({title: z.string().trim().min(1), owner: z.string().max(3).nullable()})
    const {result} = setup({schema, save: {mode: 'field', saveField: save}})
    act(() => result.current.setFieldValue('owner', 'far too long'))
    act(() => result.current.setFieldValue('title', ' Office '))
    await act(() => result.current.commitField('title'))
    expect(save).toHaveBeenCalledWith(expect.objectContaining({name: 'title', parsed: 'Office'}))
  })

  it('passes the value itself without a schema', async () => {
    const saveField = vi.fn(() => ({ok: true}) as const)
    const {result} = setup({save: {mode: 'field', saveField}})
    act(() => result.current.setFieldValue('title', ' x '))
    await act(() => result.current.commitField('title'))
    expect(saveField).toHaveBeenCalledWith(expect.objectContaining({value: ' x ', parsed: ' x '}))
  })
})

describe('commitPending and discard per field', () => {
  it('saves every field not saved yet and tells whether all went through', async () => {
    const saveField = vi.fn((change: {name: string}) => (change.name === 'owner' ? {ok: false as const, message: 'No'} : {ok: true as const}))
    const {result} = setup({save: {mode: 'field', saveField}})
    act(() => {
      result.current.setFieldValue('title', 'New')
      result.current.setFieldValue('owner', 'Ben')
    })
    let ok = true
    await act(async () => {
      ok = await result.current.commitPending()
    })
    expect(ok).toBe(false)
    expect(saveField.mock.calls.map(([change]) => change.name).sort()).toEqual(['owner', 'title'])
    expect(result.current.fieldStatus('owner')).toBe('error')
    act(() => result.current.discard())
    expect(result.current.methods.getValues().owner).toBeNull()
    expect(result.current.methods.getValues().title).toBe('New')
    expect(result.current.fieldStatus('owner')).toBe('idle')
  })

  it('resolves true at once in explicit mode', async () => {
    const {result} = setup({save: {mode: 'explicit', submit: () => ({ok: true})}})
    await expect(result.current.commitPending()).resolves.toBe(true)
  })
})

describe('the only option left', () => {
  it('is chosen and saved after the field it depends on', async () => {
    type Task = {id: string; area: string | null; list: string | null}
    const taskFields = defineFields<Task>([
      {id: 'area', label: 'Area', type: 'select', editable: true, options: [{value: 'a', label: 'A'}, {value: 'b', label: 'B'}]},
      {
        id: 'list',
        label: 'List',
        type: 'select',
        editable: true,
        dependsOn: 'area',
        selectOnlyOption: true,
        options: [{value: 'a1', label: 'A1'}, {value: 'b1', label: 'B1'}, {value: 'b2', label: 'B2'}],
        optionsFor: context => (context.area === 'a' ? [{value: 'a1', label: 'A1'}] : [{value: 'b1', label: 'B1'}, {value: 'b2', label: 'B2'}]),
      },
    ])
    const saveField = vi.fn<(change: {name: string}) => {ok: true}>(() => ({ok: true}))
    const {result} = renderHook(() =>
      useRecordForm<Task, Record<string, unknown>>({fields: taskFields, record: {id: 't', area: 'b', list: 'b2'}, save: {mode: 'field', saveField}}),
    )
    act(() => result.current.setFieldValue('area', 'a'))
    expect(result.current.methods.getValues().list).toBe('a1')
    expect(result.current.clearedBy('list')).toBeNull()
    await act(() => result.current.commitField('area'))
    await waitFor(() => expect(saveField).toHaveBeenCalledTimes(2))
    expect(saveField.mock.calls.map(([change]) => change.name)).toEqual(['area', 'list'])
  })
})
