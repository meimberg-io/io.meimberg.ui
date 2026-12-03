'use client'

// RecordFields — several fields of the surrounding `Form` in one layout: label
// above (`stacked`), label in a column beside (`inline`), the rows of a
// property column (`property`, one under the other, columns ignored) or
// a row of chips (`chips`, the head row of a record, gap 41), each of one
// family in height, radius and type, a field that only reads included. The
// fields come as placements; an entry naming no field of the form throws. A
// placement's own `presentation` wins over the one of the fields. With
// `title` the fields stand in a section under a heading as `FormSection` sets it.
//
// An inline layout of one column shares one label column over the whole card (`InlineGridContext`): as wide as the
// longest label, labels right-aligned, below 28rem of the card the label above its value. `SEPARATOR` entries stand
// as hairlines between sub-groups; leading, trailing and repeated ones are dropped, and `property` and `chips` have
// none. Adjacent fields shown on request (`collapsed`) without a value merge into one row, see `FieldRows`.
//
// A row of chips states the reason of its locked chips (`disabled` with a
// reason) once under the chips, each reason once however many chips it locks;
// each such chip shows its reason as a tooltip and is described by that line.

import {useCallback, useEffect, useId, useMemo, useState, type ReactNode} from 'react'
import {useWatch} from 'react-hook-form'
import {Button} from '../atoms/Button'
import {useResolvedRecordForm} from '../hooks/form-context'
import {useLabels} from '../i18n/context'
import {INLINE_GRID, INLINE_GRID_CONTAINER, INLINE_GRID_VALUE_ROW, InlineGridContext} from '../internal/inline-field-frame'
import {cn} from '../lib/cn'
import {isMissingFieldValue} from '../lib/field-format'
import {resolveFieldEntries, type FieldPlacement, type ResolvedFieldEntry} from '../lib/form'
import {fieldEntriesOf, isSeparator, type RecordSectionEntry} from '../lib/record'
import type {RecordFieldsProps} from '../lib/record-components'
import {AddIcon} from '../particles/icons'
import {ChipReasonsContext, DEFAULT_RECORD_FIELD_LABELS, RecordField, useEditsPlacement, type ChipReasons} from '../molecules/RecordField'

export type {RecordFieldsProps} from '../lib/record-components'

const COLUMNS: Record<NonNullable<RecordFieldsProps['columns']>, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-3',
  4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
}

const SPAN: Record<NonNullable<FieldPlacement['span']>, string> = {
  1: '',
  2: 'md:col-span-2',
  3: 'md:col-span-3',
  full: 'col-span-full',
}

export function RecordFields({title, description, className, ...props}: RecordFieldsProps) {
  const headingId = useId()
  if (title === undefined || title === null || title === false) return <FieldsLayout {...props} className={className} />
  return (
    <section data-slot="record-fields-section" aria-labelledby={headingId} className={cn('flex flex-col', className)}>
      <div className="dlg-section mb-3">
        <span id={headingId}>{title}</span>
        {description !== undefined && description !== null && <span className="text-muted-foreground font-normal normal-case tracking-normal">{description as ReactNode}</span>}
      </div>
      <FieldsLayout {...props} />
    </section>
  )
}

/** An entry of the fields as laid out: a field at its place, a hairline, or several adjacent empty fields shown on request as one row. */
type LayoutItem<Row> =
  | {kind: 'field'; resolved: ResolvedFieldEntry<Row>}
  | {kind: 'separator'}
  | {kind: 'group'; resolved: ResolvedFieldEntry<Row>[]}

/** The separators of `entries` that stand between fields: none first, last or twice in a row. */
function separatorsBetween(entries: readonly RecordSectionEntry[]): RecordSectionEntry[] {
  const kept: RecordSectionEntry[] = []
  for (const entry of entries) {
    if (isSeparator(entry) && (kept.length === 0 || isSeparator(kept[kept.length - 1]))) continue
    kept.push(entry)
  }
  while (kept.length > 0 && isSeparator(kept[kept.length - 1])) kept.pop()
  return kept
}

function FieldsLayout({fields: entries, layout = 'stacked', columns = 1, mode, presentation, className}: Omit<RecordFieldsProps, 'title' | 'description'>) {
  const form = useResolvedRecordForm(undefined, 'RecordFields')
  const resolved = resolveFieldEntries(form.fields, fieldEntriesOf(entries))

  if (layout === 'chips') {
    return (
      <ChipRow className={className}>
        {resolved.map(({placement: {field, ...placement}}) => (
          <RecordField key={field} name={field} {...placement} appearance="chip" mode={mode} presentation={placement.presentation ?? presentation} />
        ))}
      </ChipRow>
    )
  }

  if (layout === 'property') {
    return (
      <div data-slot="record-fields" data-layout={layout} className={cn('flex min-w-0 flex-col', className)}>
        {resolved.map(({placement: {field, ...placement}}) => (
          <RecordField key={field} name={field} {...placement} layout="property" mode={mode} presentation={placement.presentation ?? presentation} />
        ))}
      </div>
    )
  }

  const shared = layout === 'inline' && columns === 1
  const grid = (
    <div
      data-slot="record-fields"
      data-layout={layout}
      data-label-column={shared || undefined}
      className={cn(shared ? INLINE_GRID : cn('grid gap-x-6', layout === 'inline' ? 'gap-y-2' : 'gap-y-4', COLUMNS[columns]), className)}
    >
      <FieldRows entries={separatorsBetween(entries)} layout={layout} columns={columns} mode={mode} presentation={presentation} />
    </div>
  )
  if (!shared) return grid
  return (
    <InlineGridContext.Provider value>
      <div data-slot="record-fields-container" className={INLINE_GRID_CONTAINER}>
        {grid}
      </div>
    </InlineGridContext.Provider>
  )
}

interface FieldRowsProps {
  entries: readonly RecordSectionEntry[]
  layout: 'stacked' | 'inline'
  columns: NonNullable<RecordFieldsProps['columns']>
  mode: RecordFieldsProps['mode']
  presentation: RecordFieldsProps['presentation']
}

/**
 * The rows of a stacked or inline layout. Adjacent fields shown on request (`collapsed`) that hold no value stand as
 * one row naming their labels, which opens all of them at once; a field with a value or an error always stands open,
 * and so does one once shown.
 */
function FieldRows({entries, layout, columns, mode, presentation}: FieldRowsProps) {
  const form = useResolvedRecordForm(undefined, 'RecordFields')
  const resolvedEntries = useMemo(
    () => entries.map(entry => (isSeparator(entry) ? entry : resolveFieldEntries(form.fields, [entry])[0])),
    [entries, form.fields],
  )
  const l = useLabels('recordField', DEFAULT_RECORD_FIELD_LABELS)
  const edits = useEditsPlacement(form, mode)
  const grouping = resolvedEntries.some(entry => !isSeparator(entry) && entry.placement.collapsed !== undefined)
  const values = useWatch({control: form.methods.control, disabled: !grouping}) as Record<string, unknown> | undefined
  const current = values ?? (grouping ? (form.methods.getValues() as Record<string, unknown>) : {})
  const [opened, setOpened] = useState<ReadonlySet<string>>(() => new Set())
  const open = useCallback((ids: readonly string[]) => setOpened(previous => (ids.every(id => previous.has(id)) ? previous : new Set([...previous, ...ids]))), [])

  const registerReveal = form.registerReveal
  useEffect(() => {
    if (!grouping) return
    return registerReveal(target => open([target]))
  }, [grouping, registerReveal, open])

  const isOpen = (entry: ResolvedFieldEntry<unknown>) => {
    const id = entry.placement.field
    return opened.has(id) || !isMissingFieldValue(current[id]) || form.errors.some(error => error.name === id)
  }
  // A field with a value or an error stays open once shown, even when its value is cleared again.
  const shownNow = grouping
    ? resolvedEntries.flatMap(entry => (!isSeparator(entry) && entry.placement.collapsed !== undefined && !opened.has(entry.placement.field) && isOpen(entry) ? [entry.placement.field] : []))
    : []
  if (shownNow.length > 0) setOpened(previous => new Set([...previous, ...shownNow]))

  const items: LayoutItem<unknown>[] = []
  let pending: ResolvedFieldEntry<unknown>[] = []
  const flush = () => {
    if (pending.length === 1) items.push({kind: 'field', resolved: pending[0]})
    else if (pending.length > 1) items.push({kind: 'group', resolved: pending})
    pending = []
  }
  for (const entry of resolvedEntries) {
    if (isSeparator(entry)) {
      flush()
      items.push({kind: 'separator'})
    } else if (entry.placement.collapsed !== undefined && edits(entry.field, entry.placement) && !isOpen(entry)) {
      pending.push(entry)
    } else {
      flush()
      items.push({kind: 'field', resolved: entry})
    }
  }
  flush()

  const inGrid = layout === 'inline' && columns === 1
  return (
    <>
      {items.map((item, index) => {
        if (item.kind === 'separator') {
          return <hr key={`separator-${index}`} data-slot="record-separator" className="col-span-full m-0 border-0 border-t border-border" />
        }
        if (item.kind === 'group') {
          const ids = item.resolved.map(entry => entry.placement.field)
          return (
            <CollapsedGroup
              key={`group-${ids.join('+')}`}
              labels={item.resolved.map(entry => entry.placement.label ?? entry.field.label)}
              hint={l.revealGroupEmpty}
              className={inGrid ? INLINE_GRID_VALUE_ROW : columns > 1 ? 'col-span-full' : undefined}
              onOpen={() => {
                open(ids)
                form.focusField(ids[0])
              }}
            />
          )
        }
        const {field, span = 1, ...placement} = item.resolved.placement
        // A field the user opened stands as an ordinary field: its own placement no longer collapses it.
        const stands = opened.has(field) && placement.collapsed !== undefined ? {...placement, collapsed: undefined} : placement
        return (
          <RecordField
            key={field}
            name={field}
            {...stands}
            layout={layout}
            mode={mode}
            presentation={placement.presentation ?? presentation}
            className={columns > 1 ? SPAN[span] : undefined}
          />
        )
      })}
    </>
  )
}

interface CollapsedGroupProps {
  labels: readonly string[]
  hint: string
  className: string | undefined
  onOpen: () => void
}

/** Several adjacent empty fields shown on request as one row; one press opens all of them. */
function CollapsedGroup({labels, hint, className, onOpen}: CollapsedGroupProps) {
  return (
    <div data-slot="record-field-group" className={cn('flex min-w-0', className)}>
      <Button variant="link" size="sm" icon={AddIcon} className="h-auto min-h-0 min-w-0 justify-start px-0 py-0.5 text-left whitespace-normal" onClick={onOpen}>
        {labels.join(', ')}
        <span data-slot="record-field-group-hint" className="ml-1.5 font-normal text-muted-foreground">
          {hint}
        </span>
      </Button>
    </div>
  )
}

/** The chips and, under them, each reason that locks one of them, once. */
function ChipRow({className, children}: {className: string | undefined; children: ReactNode}) {
  const baseId = useId()
  // The reason of each locked chip by its field, in the order the chips registered.
  const [locked, setLocked] = useState<ReadonlyMap<string, string>>(() => new Map())
  const register = useCallback((name: string, reason: string) => {
    setLocked(current => (current.get(name) === reason ? current : new Map(current).set(name, reason)))
    return () =>
      setLocked(current => {
        if (current.get(name) !== reason) return current
        const next = new Map(current)
        next.delete(name)
        return next
      })
  }, [])
  const reasons = useMemo(() => [...new Set(locked.values())], [locked])
  const context = useMemo<ChipReasons>(
    () => ({
      register,
      idOf: reason => {
        const index = reasons.indexOf(reason)
        return index < 0 ? undefined : `${baseId}-reason-${index}`
      },
    }),
    [register, reasons, baseId],
  )
  // The reasons follow the chips as a sibling, so the chips keep their place in the tree when a reason comes or goes.
  return (
    <ChipReasonsContext.Provider value={context}>
      <div data-slot="record-fields" data-layout="chips" className={cn('flex flex-wrap items-start gap-2', className)}>
        {children}
      </div>
      {reasons.length > 0 && (
        <div data-slot="chip-reasons" className="mt-1.5 flex flex-col gap-0.5">
          {reasons.map((reason, index) => (
            <p key={reason} id={`${baseId}-reason-${index}`} className="caption text-muted-foreground">
              {reason}
            </p>
          ))}
        </div>
      )}
    </ChipReasonsContext.Provider>
  )
}
