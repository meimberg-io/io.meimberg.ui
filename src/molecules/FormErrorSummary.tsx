'use client'

// FormErrorSummary — every current message of a form in one box: messages
// about the form as text, a field's message as a link that moves the focus to
// the field, through the tab or section that hides it (`focusField`).

import {useCallback, useId} from 'react'
import type {FieldValues} from 'react-hook-form'
import {recordFormShared, useResolvedRecordForm} from '../hooks/form-context'
import {useLabels} from '../i18n/context'
import {fillLabel} from '../internal/collection/labels'
import {cn} from '../lib/cn'
import type {FormErrorSummaryLabels, FormErrorSummaryProps} from '../lib/record-components'
import {CircleAlert} from '../particles/icons'

export type {FormErrorSummaryLabels, FormErrorSummaryProps} from '../lib/record-components'

const defaultLabels: FormErrorSummaryLabels = {
  title: 'Check {count} entries',
  titleOne: 'Check 1 entry',
}

export function FormErrorSummary<Row = unknown, Values extends FieldValues = FieldValues, Output = Values>({
  form: given,
  className,
  labels,
}: FormErrorSummaryProps<Row, Values, Output>) {
  const l = useLabels('formErrorSummary', defaultLabels, labels)
  const form = useResolvedRecordForm(given, 'FormErrorSummary')
  const headingId = useId()
  const register = useCallback(
    (element: HTMLDivElement | null) => {
      const shared = recordFormShared(form)
      if (element !== null) shared.summary = element
      else if (shared.summary !== null && !shared.summary.isConnected) shared.summary = null
    },
    [form],
  )
  const {errors, focusField} = form
  if (errors.length === 0) return null
  const title = errors.length === 1 ? l.titleOne : fillLabel(l.title, {count: errors.length})
  return (
    <div
      ref={register}
      role="alert"
      aria-labelledby={headingId}
      tabIndex={-1}
      data-slot="form-error-summary"
      className={cn('flex gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}
    >
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive-text" />
      <div className="min-w-0 flex-1">
        <h2 id={headingId} className="body-sm font-semibold">
          {title}
        </h2>
        <ul className="mt-2 flex flex-col gap-1 body-sm">
          {errors.map((entry, index) =>
            entry.name === null ? (
              <li key={`form-${index}`}>{entry.message}</li>
            ) : (
              <li key={entry.name}>
                <button
                  type="button"
                  onClick={() => focusField(entry.name as string)}
                  className="text-left text-destructive-text underline underline-offset-4 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                >
                  <span className="font-medium">{entry.label}</span>: {entry.message}
                </button>
              </li>
            ),
          )}
        </ul>
      </div>
    </div>
  )
}
