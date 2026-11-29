'use client'

// The form of one entry of a list with `rowForm`: the row as the record, its
// id as the record's key, saving per field through the list's `save`. It is
// mounted with the entry, so a virtualised list holds forms only for the rows
// in view.

import type {ReactNode} from 'react'
import type {FieldValues} from 'react-hook-form'
import {RecordFormProvider} from '../../hooks/form-context'
import {useRecordForm} from '../../hooks/use-record-form'
import type {FieldDefinition} from '../../lib/fields'
import {RecordFieldScope} from '../../molecules/RecordField'
import type {RowFormSpec} from './types'

export interface RowFormScopeProps<Row> {
  row: Row
  /** The row's id: the form starts over when the entry shows another row. */
  id: string
  spec: RowFormSpec<Row> & {fields: readonly FieldDefinition<Row>[]}
  children: ReactNode
}

export function RowFormScope<Row>({row, id, spec, children}: RowFormScopeProps<Row>) {
  const form = useRecordForm<Row, FieldValues, unknown>({
    fields: spec.fields,
    record: row,
    recordKey: id,
    schema: spec.schema,
    save: {mode: 'field', saveField: change => spec.save(row, change)},
    // Every field saves when the user is done with it; there is nothing left to lose by leaving.
    leaveGuard: false,
  })
  return (
    <RecordFormProvider form={form}>
      <RecordFieldScope edits="editable">{children}</RecordFieldScope>
    </RecordFormProvider>
  )
}
