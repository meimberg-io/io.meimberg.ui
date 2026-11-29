'use client'

// SaveBar — the bar of explicit saving (R-17): says that something changed,
// counts the errors with a jump to the overview, and offers discard and save.
// It stands only while the form holds changes.

import type {FieldValues} from 'react-hook-form'
import {Button} from '../atoms/Button'
import {recordFormShared, useResolvedRecordForm} from '../hooks/form-context'
import {useLabels} from '../i18n/context'
import {fillLabel} from '../internal/collection/labels'
import {cn} from '../lib/cn'
import type {SaveBarLabels, SaveBarProps} from '../lib/record-components'
import {CircleAlert} from '../particles/icons'
import {CancelButton, SaveButton} from './FormActions'

export type {SaveBarLabels, SaveBarProps} from '../lib/record-components'

const defaultLabels: SaveBarLabels = {
  changed: 'Unsaved changes',
  save: 'Save',
  discard: 'Discard',
  saving: 'Saving…',
  errors: '{count} errors',
  errorsOne: '1 error',
}

export function SaveBar<Row = unknown, Values extends FieldValues = FieldValues, Output = Values>({
  form: given,
  position = 'sticky',
  className,
  labels,
}: SaveBarProps<Row, Values, Output>) {
  const l = useLabels('saveBar', defaultLabels, labels)
  const form = useResolvedRecordForm(given, 'SaveBar')
  if (form.saveMode !== 'explicit' || (!form.dirty && !form.saving)) return null
  const errorCount = form.errors.length
  const jumpToErrors = () => {
    const summary = recordFormShared(form).summary
    if (summary !== null && summary.isConnected) {
      summary.scrollIntoView?.({block: 'nearest'})
      summary.focus()
      return
    }
    const first = form.errors.find(entry => entry.name !== null)
    if (first?.name) form.focusField(first.name)
  }
  return (
    <div
      role="region"
      aria-label={l.changed}
      data-slot="save-bar"
      className={cn(
        'flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border bg-background px-4 py-3 shadow-floating',
        position === 'sticky' && 'sticky bottom-0 z-20',
        className,
      )}
    >
      <span className="body-sm font-medium text-foreground" aria-live="polite">
        {form.saving ? l.saving : l.changed}
      </span>
      {errorCount > 0 && (
        <Button type="button" variant="link" tone="destructive" size="sm" icon={CircleAlert} className="px-0" onClick={jumpToErrors}>
          {errorCount === 1 ? l.errorsOne : fillLabel(l.errors, {count: errorCount})}
        </Button>
      )}
      <div className="ml-auto flex items-center gap-2">
        <CancelButton size="md" disabled={form.saving} onClick={() => form.discard()}>
          {l.discard}
        </CancelButton>
        <SaveButton size="md" type="button" busy={form.saving} labels={{saving: l.saving}} onClick={() => void form.submit()}>
          {l.save}
        </SaveButton>
      </div>
    </div>
  )
}
