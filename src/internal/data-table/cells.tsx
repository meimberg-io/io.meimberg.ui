'use client'

// Default cell renderers by field type. A `cells` override replaces the
// default; both receive the row, the raw value and the field. `FieldValue`
// renders the same content outside a table.

import type {ReactNode} from 'react'
import {Avatar} from '../../atoms/Avatar'
import {Badge} from '../../atoms/Badge'
import {Tag} from '../../atoms/Tag'
import {DueLabel} from '../../atoms/DueLabel'
import {useOptionalCollectionContext} from '../../hooks/collection-context'
import {PercentBar} from '../../particles/PercentBar'
import {WeightDots} from '../../atoms/WeightDots'
import {useUiTimeZone} from '../../i18n/context'
import {cn} from '../../lib/cn'
import {
  fieldRoleOf,
  getFieldTone,
  isNumericField,
  multilineRowsOf,
  numericBoundsOf,
  numericInputOf,
  percentDisplayOf,
  type FieldDefinition,
  type FieldReference,
} from '../../lib/fields'
import {SECRET_MASK} from '../../lib/field-format'
import {multiSelectInputOf} from '../multi-select-input'
import {EMPTY_VALUE} from '../../lib/format'
import type {Tone} from '../../lib/variants'
import {Check, Paperclip} from '../../particles/icons'
import {fieldFilesOf, findOption, formatFieldText, initialsOf, isMissingValue, richTextValueText, type CellFormatOptions} from './cell-format'
import {lineClampStyle} from './table-styles'
import type {ActionLinkComponent} from '../../atoms/ActionButton'
import {DefaultRowLink, ROW_LINK_SLOT, rowLinkClick} from '../row-link'
import {ContextValue, PriorityValue, contextMarkOf, priorityPressureOf} from '../role-value'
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
  /** Opens the row; set when the table has `onRowOpen`. The primary text cell and a field with `opensRow` use it. */
  onOpen?: () => void
  /** The row's address (`rowHref`): the primary text cell and a field with `opensRow` are a link to it. */
  href?: string
  linkComponent?: ActionLinkComponent
  /** Whether controls inside the cell are part of the tab order. */
  tabbable: boolean
  /** A text breaks into lines: up to this many, or `all` of them. Default: one line, cut off. */
  lines?: number | 'all'
}

function MissingValue() {
  return <span className="text-muted-foreground">{EMPTY_VALUE}</span>
}

export function FieldCell<Row>({field, row, value, format, override, onOpen, href, linkComponent, tabbable, lines}: FieldCellProps<Row>): ReactNode {
  const content = override ? (
    override({row, value, field})
  ) : (
    <FieldValueContent field={field} row={row} value={value} format={format} onOpen={onOpen} href={href} linkComponent={linkComponent} tabbable={tabbable} lines={lines} />
  )
  // The primary text opens the row itself.
  if (field.opensRow !== true || (field.type === 'text' && field.primary)) return content
  return (
    <RowOpener onOpen={onOpen} href={href} linkComponent={linkComponent} tabbable={tabbable}>
      {content}
    </RowOpener>
  )
}

const OPENER_CLASS =
  'inline-flex max-w-full min-w-0 cursor-pointer items-center rounded-sm text-left align-middle hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

interface RowOpenerProps {
  onOpen?: () => void
  href?: string
  linkComponent?: ActionLinkComponent
  tabbable: boolean
  children: ReactNode
}

/** The content of a cell with `opensRow` as the control that opens the row: a link to `href`, else a button for `onOpen`. */
function RowOpener({onOpen, href, linkComponent: Link = DefaultRowLink, tabbable, children}: RowOpenerProps) {
  if (href !== undefined) {
    return (
      <Link href={href} data-slot={ROW_LINK_SLOT} tabIndex={tabbable ? 0 : -1} className={OPENER_CLASS} onClick={rowLinkClick(onOpen)}>
        {children}
      </Link>
    )
  }
  if (onOpen === undefined) return children
  return (
    <button
      type="button"
      data-slot="row-opener"
      tabIndex={tabbable ? 0 : -1}
      className={OPENER_CLASS}
      onClick={event => {
        event.stopPropagation()
        onOpen()
      }}
    >
      {children}
    </button>
  )
}

export interface FieldValueContentProps<Row> {
  field: FieldDefinition<Row>
  /** The row the value belongs to; `undefined` for a value that stands alone. */
  row: Row | undefined
  value: unknown
  format: CellFormatOptions
  onOpen?: () => void
  /** The row's address: the primary text is a link to it; a plain click runs `onOpen` instead when given. */
  href?: string
  linkComponent?: ActionLinkComponent
  tabbable: boolean
  /** A text breaks into lines: up to this many, or `all` of them. Default: one line, cut off where the place is too narrow. */
  lines?: number | 'all'
}

/**
 * What a field shows for a value: the default content of a table cell. A number stays inline: the place around it
 * aligns it and cuts it off with an ellipsis.
 */
export function FieldValueContent<Row>({field, row, value, format, onOpen, href, linkComponent: Link = DefaultRowLink, tabbable, lines}: FieldValueContentProps<Row>): ReactNode {
  const timeZone = useUiTimeZone()
  const collectionToday = useOptionalCollectionContext()?.today
  // A due date reads as its distance to today; no date reads as nothing.
  if (fieldRoleOf(field) === 'due') {
    return <DueLabel date={typeof value === 'string' ? value : null} today={format.today ?? collectionToday} timeZone={field.type === 'datetime' ? (field.timeZone ?? format.timeZone) : undefined} />
  }
  if (isMissingValue(value)) return <MissingValue />
  const tone = getFieldTone(field, value, row)

  if (isNumericField(field)) {
    if (field.hideZero === true && value === 0) return null
    const text = formatFieldText(field, value, format)
    if (field.type === 'number' && numericInputOf(field) === 'rating') {
      const bounds = numericBoundsOf(field)
      if (bounds !== null) {
        const dots = <WeightDots value={typeof value === 'number' ? value : null} max={bounds.max} readOnly className="align-middle" />
        if (field.showValue !== true || typeof value !== 'number') return dots
        return (
          <span data-slot="rating-value" className="inline-flex items-center gap-2">
            {dots}
            <span aria-hidden className="caption tabular-nums text-muted-foreground">{`${value} / ${bounds.max}`}</span>
          </span>
        )
      }
    }
    if (field.type === 'percent' && percentDisplayOf(field) === 'bar' && typeof value === 'number') {
      const share = (field.basis ?? 'fraction') === 'fraction' ? value : value / 100
      return (
        <PercentBar share={share} tone={tone} className={cn('inline-flex', tone && TONE_TEXT[tone])}>
          {text}
        </PercentBar>
      )
    }
    return <span className={cn('tabular-nums', tone && TONE_TEXT[tone])}>{text}</span>
  }

  switch (field.type) {
    case 'color':
      return <ColorValue value={String(value)} />
    case 'text': {
      if (field.secret === true) return <span data-slot="secret-value" className="tracking-widest text-muted-foreground">{SECRET_MASK}</span>
      const text = String(value)
      const wraps = lines === 'all' || (lines !== undefined && lines > 1)
      const clamp = typeof lines === 'number' && lines > 1 ? lineClampStyle(lines) : undefined
      // Where the text may take several lines, a text of several lines keeps its breaks.
      const breaks = wraps && multilineRowsOf(field) > 0 && 'whitespace-pre-line'
      if (!field.primary) {
        return (
          <span data-lines={wraps ? lines : undefined} className={cn(wraps && 'break-words', breaks)} style={clamp}>
            {text}
          </span>
        )
      }
      const controlClass = cn(
        'max-w-full cursor-pointer rounded-sm text-left font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        // A block: an inline control would sit on the baseline of its line and make the line higher than its text.
        wraps ? 'block break-words whitespace-normal' : 'truncate',
      )
      // The clamp sits on a child: a control does not lay its own content out as a line box.
      const label = wraps ? (
        <span data-lines={lines} style={clamp}>
          {text}
        </span>
      ) : (
        text
      )
      if (href !== undefined) {
        return (
          <Link href={href} data-slot={ROW_LINK_SLOT} tabIndex={tabbable ? 0 : -1} className={cn(controlClass, !wraps && 'inline-block')} onClick={rowLinkClick(onOpen)}>
            {label}
          </Link>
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
          className={controlClass}
          onClick={event => {
            event.stopPropagation()
            onOpen()
          }}
        >
          {label}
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
      const pressure = priorityPressureOf(field, option)
      if (pressure !== undefined) return <PriorityValue label={option!.label} pressure={pressure} />
      if (fieldRoleOf(field) === 'priority') return <span>{option?.label ?? String(value)}</span>
      const context = contextMarkOf(field, option)
      if (context !== undefined) return <ContextValue mark={context} />
      return (
        <Badge tone={option?.tone ?? 'neutral'} leading={option?.icon && <option.icon aria-hidden className="size-3" />}>
          {option?.label ?? String(value)}
        </Badge>
      )
    }
    case 'multiSelect':
      if (multiSelectInputOf(field) === 'tags') {
        return (
          <span className="inline-flex items-center gap-1">
            {(value as unknown[]).map(entry => (
              <Tag key={String(entry)} label={findOption(field, entry)?.label ?? String(entry)} tint={findOption(field, entry)?.tint} />
            ))}
          </span>
        )
      }
      return (
        <span className="inline-flex items-center gap-1">
          {(value as unknown[]).map(entry => {
            const option = findOption(field, entry)
            return (
              <Badge key={String(entry)} tone={option?.tone ?? 'neutral'} leading={option?.icon && <option.icon aria-hidden className="size-3" />}>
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
          <span className="inline-flex shrink-0">
            <Avatar size="xs" shape="circle" src={person.imageUrl} initials={initialsOf(person.label)} colorSeed={person.id} decorative />
          </span>
          <span className="truncate">{person.label}</span>
        </span>
      )
    }
    case 'reference': {
      const context = contextMarkOf(field, value)
      if (context !== undefined) return <ContextValue mark={context} />
      return <span>{formatFieldText(field, value, format)}</span>
    }
    case 'boolean':
      if (value !== true) return null
      return (
        <span className="inline-flex">
          <Check aria-hidden className="size-4" />
          <span className="sr-only">{field.labels?.true ?? format.labels.yes}</span>
        </span>
      )
    case 'datetime':
      return <span className={cn('tabular-nums', tone && TONE_TEXT[tone])}>{formatFieldText(field, value, {...format, timeZone: format.timeZone ?? timeZone})}</span>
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

/** A colour as a swatch with its hex code. */
export function ColorValue({value}: {value: string}) {
  return (
    <span data-slot="color-value" className="inline-flex max-w-full items-center gap-2">
      <span aria-hidden className="inline-block size-3.5 shrink-0 rounded-sm border border-border" style={{backgroundColor: value}} />
      <span className="truncate font-mono uppercase tabular-nums">{value}</span>
    </span>
  )
}
