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
import {Check, Paperclip} from '../../particles/icons'
import {fieldFilesOf, findOption, formatFieldText, initialsOf, isMissingValue, richTextValueText, type CellFormatOptions} from './cell-format'
import {lineClampStyle} from './table-styles'
import type {DataTableCellContext} from './types'

export const TONE_TEXT: Record<Tone, string> = {
  neutral: 'text-foreground',
  primary: 'text-primary-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  info: 'text-info-text',
  destructive: 'text-destructive-text',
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
  /** A text breaks into lines: up to this many, or `all` of them. Default: one line, cut off. */
  lines?: number | 'all'
}

function MissingValue() {
  return <span className="text-muted-foreground">{EMPTY_VALUE}</span>
}

export function FieldCell<Row>({field, row, value, format, override, onOpen, tabbable, lines}: FieldCellProps<Row>): ReactNode {
  if (override) return override({row, value, field})
  return <FieldValueContent field={field} row={row} value={value} format={format} onOpen={onOpen} tabbable={tabbable} lines={lines} />
}

export interface FieldValueContentProps<Row> {
  field: FieldDefinition<Row>
  /** The row the value belongs to; `undefined` for a value that stands alone. */
  row: Row | undefined
  value: unknown
  format: CellFormatOptions
  onOpen?: () => void
  tabbable: boolean
  /** A text breaks into lines: up to this many, or `all` of them. Default: one line, cut off where the place is too narrow. */
  lines?: number | 'all'
}

/**
 * What a field shows for a value: the default content of a table cell. A number stays inline: the place around it
 * aligns it and cuts it off with an ellipsis.
 */
export function FieldValueContent<Row>({field, row, value, format, onOpen, tabbable, lines}: FieldValueContentProps<Row>): ReactNode {
  if (isMissingValue(value)) return <MissingValue />
  const tone = getFieldTone(field, value, row)

  if (isNumericField(field)) {
    return <span className={cn('tabular-nums', tone && TONE_TEXT[tone])}>{formatFieldText(field, value, format)}</span>
  }

  switch (field.type) {
    case 'text': {
      const text = String(value)
      const wraps = lines === 'all' || (lines !== undefined && lines > 1)
      const clamp = typeof lines === 'number' && lines > 1 ? lineClampStyle(lines) : undefined
      if (!field.primary) {
        return (
          <span data-lines={wraps ? lines : undefined} className={cn(wraps && 'break-words')} style={clamp}>
            {text}
          </span>
        )
      }
      if (!onOpen) {
        return (
          <span data-lines={wraps ? lines : undefined} className={cn('font-medium', wraps && 'break-words')} style={clamp}>
            {text}
          </span>
        )
      }
      return (
        <button
          type="button"
          tabIndex={tabbable ? 0 : -1}
          className={cn(
            'max-w-full cursor-pointer rounded-sm text-left font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            // A block: an inline button would sit on the baseline of its line and make the line higher than its text.
            wraps ? 'block break-words whitespace-normal' : 'truncate',
          )}
          onClick={event => {
            event.stopPropagation()
            onOpen()
          }}
        >
          {/* The clamp sits on a child: a button does not lay its own content out as a line box. */}
          {wraps ? (
            <span data-lines={lines} style={clamp}>
              {text}
            </span>
          ) : (
            text
          )}
        </button>
      )
    }
    case 'richText': {
      const text = richTextValueText(value)
      if (text === '') return <MissingValue />
      const wraps = lines === 'all' || (lines !== undefined && lines > 1)
      return (
        <span data-lines={wraps ? lines : undefined} className={cn(wraps && 'break-words')} style={typeof lines === 'number' && lines > 1 ? lineClampStyle(lines) : undefined}>
          {text}
        </span>
      )
    }
    case 'files':
      return <FilesValue value={value} />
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

/**
 * The first file by name and the number of the others. The visible text is a summary; assistive technology reads
 * the full list, and the pointer shows it as a tooltip.
 */
function FilesValue({value}: {value: unknown}) {
  const files = fieldFilesOf(value)
  const first = files[0]
  if (first === undefined) return <MissingValue />
  const names = files.map(file => file.name)
  return (
    <span data-slot="files-value" className="inline-flex max-w-full items-center" title={names.join('\n')}>
      <span aria-hidden className="inline-flex min-w-0 items-center gap-1.5">
        <Paperclip className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="truncate">{first.name}</span>
        {files.length > 1 && <span className="shrink-0 text-muted-foreground tabular-nums">+{files.length - 1}</span>}
      </span>
      <ul className="sr-only">
        {names.map((name, index) => (
          <li key={index}>{name}</li>
        ))}
      </ul>
    </span>
  )
}
