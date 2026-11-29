'use client'

// RecordValue — the value of one field of a form, read only and bound by name.
// It follows the value as it stands, a draft included, so a passive place such
// as the head of a dialog shows what the form below it holds. No label, no
// input, no error: those stay with the field's `RecordField`.

import type {FieldValues} from 'react-hook-form'
import {useWatch} from 'react-hook-form'
import {useKnownOptions, useResolvedRecordForm} from '../hooks/form-context'
import {cn} from '../lib/cn'
import {isMissingFieldValue} from '../lib/field-format'
import type {RecordValueProps} from '../lib/record-components'
import {FieldValue} from './FieldValue'
import {withCreatedOptions} from '../internal/field-option-loads'

export type {RecordValueProps} from '../lib/record-components'

export function RecordValue<Row = unknown, Values extends FieldValues = FieldValues, Output = Values>({
  name,
  form: given,
  display,
  placeholder,
  className,
}: RecordValueProps<Row, Values, Output>) {
  const form = useResolvedRecordForm(given, 'RecordValue')
  const value: unknown = useWatch({control: form.methods.control, name})
  const created = useKnownOptions(form, name)
  const definition = form.fields.find(candidate => candidate.id === name)
  if (definition === undefined) throw new Error(`No field "${name}" among the fields of the form.`)
  const field = withCreatedOptions(definition, created)

  if (isMissingFieldValue(value)) {
    if (placeholder === undefined || placeholder === null || placeholder === false) return null
    return (
      <span data-slot="record-value" data-empty="" className={cn('text-muted-foreground', className)}>
        {placeholder}
      </span>
    )
  }
  return (
    <span data-slot="record-value" className={cn('inline-flex min-w-0 items-center gap-2', className)}>
      {display ? display({field, value, record: form.record}) : <FieldValue field={field} value={value} />}
    </span>
  )
}
