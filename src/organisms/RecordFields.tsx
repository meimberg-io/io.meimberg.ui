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
// A row of chips states the reason of its locked chips (`disabled` with a
// reason) once under the chips, each reason once however many chips it locks;
// each such chip shows its reason as a tooltip and is described by that line.

import {useCallback, useId, useMemo, useState, type ReactNode} from 'react'
import {useResolvedRecordForm} from '../hooks/form-context'
import {cn} from '../lib/cn'
import {resolveFieldEntries, type FieldPlacement} from '../lib/form'
import type {RecordFieldsProps} from '../lib/record-components'
import {ChipReasonsContext, RecordField, type ChipReasons} from '../molecules/RecordField'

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

function FieldsLayout({fields: entries, layout = 'stacked', columns = 1, mode, presentation, className}: Omit<RecordFieldsProps, 'title' | 'description'>) {
  const form = useResolvedRecordForm(undefined, 'RecordFields')
  const resolved = resolveFieldEntries(form.fields, entries)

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

  return (
    <div
      data-slot="record-fields"
      data-layout={layout}
      className={cn('grid gap-x-6', layout === 'inline' ? 'gap-y-2' : 'gap-y-4', COLUMNS[columns], className)}
    >
      {resolved.map(({placement: {field, span = 1, ...placement}}) => (
        <RecordField
          key={field}
          name={field}
          {...placement}
          layout={layout}
          mode={mode}
          presentation={placement.presentation ?? presentation}
          className={columns > 1 ? SPAN[span] : undefined}
        />
      ))}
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
