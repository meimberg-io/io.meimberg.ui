'use client'

// Default cell renderers by field type. A `cells` override replaces the
// default; both receive the row, the raw value and the field. `FieldValue`
// renders the same content outside a table.

import type {ReactNode} from 'react'
import {Avatar} from '../../atoms/Avatar'
import {Badge} from '../../atoms/Badge'
import {cn} from '../../lib/cn'
import {getFieldTone, isNumericField, type FieldDefinition, type FieldReference} from '../../lib/fields'
import {EMPTY_VALUE} from '../../lib/format'
import type {Tone} from '../../lib/variants'
import {Check} from '../../particles/icons'
import {findOption, formatFieldText, initialsOf, isMissingValue, type CellFormatOptions} from './cell-format'
import type {DataTableCellContext} from './types'

export const TONE_TEXT: Record<Tone, string> = {
  neutral: 'text-foreground',
  primary: 'text-primary',
  success: 'text-success',
  warning: 'text-warning',
  info: 'text-info',
  destructive: 'text-destructive',
}

export interface FieldCellProps<Row> {
  field: FieldDefinition<Row>
  row: Row
  value: unknown
  format: CellFormatOptions
  override?: (context: DataTableCellContext<Row>) => ReactNode
  /** Opens the row; set when the table has `onRowOpen`. Only the primary text cell uses it. */
  onOpen?: () => void
  /** Whether controls inside the cell are part of the tab order. */
  tabbable: boolean
}

function MissingValue() {
  return <span className="text-muted-foreground">{EMPTY_VALUE}</span>
}

export function FieldCell<Row>({field, row, value, format, override, onOpen, tabbable}: FieldCellProps<Row>): ReactNode {
  if (override) return override({row, value, field})
  return <FieldValueContent field={field} row={row} value={value} format={format} align onOpen={onOpen} tabbable={tabbable} />
}

export interface FieldValueContentProps<Row> {
  field: FieldDefinition<Row>
  /** The row the value belongs to; `undefined` for a value that stands alone. */
  row: Row | undefined
  value: unknown
  format: CellFormatOptions
  /** Right-aligns a number across the width it is given, as a table column does. */
  align: boolean
  onOpen?: () => void
  tabbable: boolean
}

/** What a field shows for a value: the default content of a table cell. */
export function FieldValueContent<Row>({field, row, value, format, align, onOpen, tabbable}: FieldValueContentProps<Row>): ReactNode {
  if (isMissingValue(value)) return <MissingValue />
  const tone = getFieldTone(field, value, row)

  if (isNumericField(field)) {
    return <span className={cn(align && 'block text-right', 'tabular-nums', tone && TONE_TEXT[tone])}>{formatFieldText(field, value, format)}</span>
  }

  switch (field.type) {
    case 'text': {
      const text = String(value)
      if (!field.primary) return <span>{text}</span>
      if (!onOpen) return <span className="font-medium">{text}</span>
      return (
        <button
          type="button"
          tabIndex={tabbable ? 0 : -1}
          className="max-w-full cursor-pointer truncate rounded-sm text-left font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={event => {
            event.stopPropagation()
            onOpen()
          }}
        >
          {text}
        </button>
      )
    }
    case 'select': {
      const option = findOption(field, value)
      return <Badge tone={option?.tone ?? 'neutral'}>{option?.label ?? String(value)}</Badge>
    }
    case 'multiSelect':
      return (
        <span className="inline-flex items-center gap-1">
          {(value as unknown[]).map(entry => {
            const option = findOption(field, entry)
            return (
              <Badge key={String(entry)} tone={option?.tone ?? 'neutral'}>
                {option?.label ?? String(entry)}
              </Badge>
            )
          })}
        </span>
      )
    case 'person': {
      const person = value as FieldReference
      return (
        <span className="inline-flex max-w-full items-center gap-2">
          <span aria-hidden className="inline-flex shrink-0">
            <Avatar size="xs" src={person.imageUrl} initials={initialsOf(person.label)} colorSeed={person.id} showTitle={false} />
          </span>
          <span className="truncate">{person.label}</span>
        </span>
      )
    }
    case 'boolean':
      if (value !== true) return null
      return (
        <span className="inline-flex">
          <Check aria-hidden className="size-4" />
          <span className="sr-only">{field.labels?.true ?? format.labels.yes}</span>
        </span>
      )
    default:
      return <span className={tone && TONE_TEXT[tone]}>{formatFieldText(field, value, format)}</span>
  }
}
