'use client'

// RecordFields — several fields of the surrounding `Form` in one layout: label
// above (`stacked`), label in a column beside (`inline`, a property column) or
// a row of compact chips (`chips`, the property row of a dialog, gap 41). The
// fields come as placements; an entry naming no field of the form throws. A
// placement's own `presentation` wins over the one of the fields. With
// `title` the fields stand in a section under a heading as `FormSection` sets it.

import {useId, type ReactNode} from 'react'
import {useResolvedRecordForm} from '../hooks/form-context'
import {cn} from '../lib/cn'
import {resolveFieldEntries, type FieldPlacement} from '../lib/form'
import type {RecordFieldsProps} from '../lib/record-components'
import {RecordField} from './RecordField'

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
      <div data-slot="record-fields" data-layout="chips" className={cn('flex flex-wrap items-start gap-2', className)}>
        {resolved.map(({placement: {field, ...placement}}) => (
          <RecordField key={field} name={field} {...placement} appearance="chip" mode={mode} presentation={placement.presentation ?? presentation} />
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
