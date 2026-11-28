'use client'

// FieldValue — the value of a field as the table shows it: formatted by the
// field type, with the option's badge, the person's avatar and the tone of
// thresholds or of the field's `tone` function. A custom cell, a row of a
// list or a detail field builds on it instead of formatting on its own.

import type {HTMLAttributes} from 'react'
import {useLabels, useUiLocale} from '../i18n/context'
import {FieldValueContent} from '../internal/data-table/cells'
import {defaultLabels, type DataTableLabels} from '../internal/data-table/labels'
import {cn} from '../lib/cn'
import {getFieldValue, isNumericField, wrapLinesOf, type FieldDefinition} from '../lib/fields'
import type {DurationDisplay} from '../lib/format'

export type FieldValueLabels = Pick<DataTableLabels, 'yes' | 'no'>

export interface FieldValueProps<Row> extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  field: FieldDefinition<Row>
  /** The row the value is read from. A `tone` function of the field receives it. */
  row?: Row
  /** The value to show instead of the one `row` holds, e.g. an aggregate or a draft. */
  value?: unknown
  /** Right-aligns a number across the width of the element, as a table column does. Default false. */
  align?: boolean
  /**
   * Breaks a text into the lines the field's `wrap` names and cuts the rest off, as the table cell of a wrapping
   * field does. Default false: the text is one run and breaks as its place breaks it.
   */
  wrap?: boolean
  /** Overrides the display of duration fields; a view option. */
  durationDisplay?: DurationDisplay
  /** Renders the primary text field as a button that calls this. */
  onOpen?: () => void
  labels?: Partial<FieldValueLabels>
}

export function FieldValue<Row>({field, row, value, align = false, wrap = false, durationDisplay, onOpen, labels, className, ...rest}: FieldValueProps<Row>) {
  const locale = useUiLocale()
  const tableLabels = useLabels('dataTable', defaultLabels, labels)
  const shown = value !== undefined ? value : row !== undefined ? getFieldValue(field, row) : undefined
  return (
    // Aligned as a table cell aligns it: the number stays inline, so a place too narrow cuts it off with an ellipsis.
    <span data-slot="field-value" className={cn(align && 'block', align && isNumericField(field) && 'truncate text-right', className)} {...rest}>
      <FieldValueContent
        field={field}
        row={row}
        value={shown}
        format={{locale, durationDisplay, labels: tableLabels}}
        onOpen={onOpen}
        tabbable
        lines={wrap && wrapLinesOf(field) > 1 ? wrapLinesOf(field) : undefined}
      />
    </span>
  )
}
