// Type tests of the S-04 contract: they hold when `pnpm run typecheck` passes.

import {describe, expect, expectTypeOf, it} from 'vitest'
import type {FieldValues} from 'react-hook-form'
import {z} from 'zod'
import {z as z3} from 'zod/v3'
import {defineFields} from './fields'
import type {DetailPanelProps, RecordForm, UseRecordFormOptions} from './record-components'
import type {RecordSection} from './record'

interface Ticket {
  id: string
  title: string
  hours: number | null
}

const ticketFields = defineFields<Ticket>([
  {id: 'title', label: 'Titel', type: 'text', editable: true},
  {id: 'hours', label: 'Stunden', type: 'duration', editable: true},
])

/** Infers as `useRecordForm` does. */
function options<Row, Values extends FieldValues, Output = Values>(value: UseRecordFormOptions<Row, Values, Output>) {
  return value
}

describe('the S-04 contract', () => {
  it('infers the values and what submit receives from a zod 4 and a zod 3 schema', () => {
    const v4 = options({
      fields: ticketFields,
      schema: z.object({title: z.string().min(1), hours: z.string().transform(Number)}),
      save: {
        mode: 'explicit',
        submit: values => {
          expectTypeOf(values).toEqualTypeOf<{title: string; hours: number}>()
        },
      },
    })
    const v3 = options({
      fields: ticketFields,
      schema: z3.object({title: z3.string().min(1), hours: z3.string().transform(Number)}),
      save: {
        mode: 'field',
        saveField: change => {
          expectTypeOf(change.values).toEqualTypeOf<{title: string; hours: string}>()
        },
      },
    })
    expect(v4.save.mode).toBe('explicit')
    expect(v3.save.mode).toBe('field')
  })

  it('lets a detail panel either edit through a form or show a record', () => {
    type Panel = DetailPanelProps<Ticket, {title: string}, {title: string}>
    const form = {} as RecordForm<Ticket, {title: string}>
    const record: Ticket = {id: 't-1', title: 'Drucker', hours: 30}
    const editing: Panel = {title: 'Drucker', form}
    const showing: Panel = {title: 'Drucker', fields: ticketFields, record}
    // @ts-expect-error a panel takes a form or fields with a record, not both
    const both: Panel = {title: 'Drucker', form, fields: ticketFields, record}
    expect([editing, showing, both]).toHaveLength(3)
  })

  it('keeps fields, content and a pinned action apart in a section', () => {
    const fields: RecordSection = {id: 'basis', title: 'Basis', fields: ['title']}
    const content: RecordSection = {id: 'notes', title: 'Notizen', content: 'Text', framed: false}
    // @ts-expect-error a pinned action section has no fields
    const mixed: RecordSection = {id: 'workflow', title: 'Workflow', fields: ['title'], action: {id: 'book', label: 'Buchen'}}
    expect([fields, content, mixed]).toHaveLength(3)
  })
})
