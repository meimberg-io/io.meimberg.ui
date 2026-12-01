'use client'

// What a row or a tile of a collection shows by the roles of its fields
// (`FieldRole`), beside the parts the app renders: the circle the record is
// ticked off with, in the colour of its priority and checked while its done
// field is set; the due date; the tile of its context; and the quiet form of
// a done record (title struck through in the muted colour). A collection without
// such a field adds nothing.
//
// The circle ticks the record off through the entry's form (`rowForm`): where
// the done field is editable for the row, a click sets it and saves it as any
// bound field saves. Without the form, or where the field is not editable, the
// circle only reads.

import type {ReactNode} from 'react'
import {useWatch} from 'react-hook-form'
import {useCollectionContext} from '../../hooks/collection-context'
import {useRecordFormContext} from '../../hooks/form-context'
import {DueLabel} from '../../atoms/DueLabel'
import {PriorityCheck} from '../../atoms/PriorityCheck'
import {findFieldOption} from '../../lib/field-format'
import {fieldRoleOf, getFieldValue, isFieldEditable, type FieldDefinition, type FieldRole} from '../../lib/fields'
import type {Pressure} from '../../lib/visual-language'
import {ContextTile} from '../../particles/ContextTile'
import {contextMarkOf, priorityPressureOf} from '../role-value'

/** The pressure of a record whose priority names none: it reads as "some time". */
const NO_PRESSURE: Pressure = 4

/** The parts the roles give one entry. */
export interface EntryRoleParts {
  /** The circle the record is ticked off with; `undefined` without a priority field. */
  check?: ReactNode
  /** The collection has a due field: the date stands in a column of its own, empty for a record without one. */
  dueColumn: boolean
  /** The due date; `null` for a record without one. */
  due: ReactNode
  /** The collection has a context field: its tile stands at the very end, its place empty for a record without one. */
  contextColumn: boolean
  /** The tile of the record's context; `null` for a record without one. */
  context: ReactNode
  /** The record is done: the title is struck through in the muted colour, its date quiet. */
  done: boolean
}

/** The parts of one entry; `bound` says whether the entry has a form of its own (`rowForm`). */
export type EntryRoles<Row> = (row: Row, bound: boolean) => EntryRoleParts

/** The first field of each role among the fields. */
function fieldsByRole<Row>(fields: readonly FieldDefinition<Row>[]): Partial<Record<FieldRole, FieldDefinition<Row>>> {
  const byRole: Partial<Record<FieldRole, FieldDefinition<Row>>> = {}
  for (const field of fields) {
    const role = fieldRoleOf(field)
    if (role !== undefined && byRole[role] === undefined) byRole[role] = field
  }
  return byRole
}

/** The text that names a record: its primary text field, else its first field. */
function titleOf<Row>(fields: readonly FieldDefinition<Row>[], row: Row): string {
  const field = fields.find(candidate => candidate.type === 'text' && candidate.primary) ?? fields[0]
  const value = field === undefined ? undefined : getFieldValue(field, row)
  return value == null ? '' : String(value)
}

/** The circle before an entry of a list: 16 px, one step below the title's line. */
const ENTRY_CHECK_SIZE = 16

interface BoundCheckProps {
  name: string
  pressure: Pressure
  label: string
}

/** The circle of an entry with a form: checked while the form's done field is set, ticking it off saves the field. */
function BoundCheck({name, pressure, label}: BoundCheckProps) {
  const form = useRecordFormContext()!
  const checked = useWatch({control: form.methods.control, name}) === true
  return (
    <PriorityCheck
      size={ENTRY_CHECK_SIZE}
      pressure={pressure}
      state={checked ? 'done' : 'open'}
      label={label}
      onCheckedChange={next => {
        form.setFieldValue(name, next)
        void form.commitField(name)
      }}
    />
  )
}

/**
 * The parts the roles of the collection's fields give its entries, or `undefined` for a collection without a field
 * of a role a list shows.
 */
export function useEntryRoles<Row>(): EntryRoles<Row> | undefined {
  const collection = useCollectionContext<Row>()
  const {fields, today} = collection
  const {priority, due, context, done} = fieldsByRole(fields)
  if (priority === undefined && due === undefined && context === undefined && done === undefined) return undefined
  const priorityField = priority?.type === 'select' ? priority : undefined
  return (row, bound) => {
    const isDone = done !== undefined && getFieldValue(done, row) === true
    let check: ReactNode
    if (priorityField !== undefined) {
      const option = findFieldOption(priorityField, getFieldValue(priorityField, row))
      const pressure = priorityPressureOf(priorityField, option) ?? NO_PRESSURE
      const label = titleOf(fields, row)
      check =
        bound && done !== undefined && isFieldEditable(done, row) ? (
          <BoundCheck name={done.id} pressure={pressure} label={label} />
        ) : (
          <PriorityCheck size={ENTRY_CHECK_SIZE} pressure={pressure} state={isDone ? 'done' : 'open'} label={label} />
        )
    }
    const dueValue = due === undefined ? undefined : getFieldValue(due, row)
    const contextValue = context === undefined ? undefined : getFieldValue(context, row)
    const mark =
      context === undefined ? undefined : contextMarkOf(context, context.type === 'select' ? findFieldOption(context, contextValue) : contextValue)
    return {
      check,
      dueColumn: due !== undefined,
      // A done record presses no more: its date reads quiet.
      due: typeof dueValue === 'string' && dueValue !== '' ? <DueLabel date={dueValue} today={today} className={isDone ? 'font-normal text-muted-foreground' : undefined} /> : null,
      contextColumn: context !== undefined,
      context: mark === undefined ? null : <ContextTile tint={mark.tint} label={mark.label} initials={mark.initials} imageUrl={mark.imageUrl} size={22} />,
      done: isDone,
    }
  }
}
