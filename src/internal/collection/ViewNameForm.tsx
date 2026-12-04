'use client'

// The form that names a view, for "Save as new view" and "Rename": a name field, Cancel and the submit button, which
// stays off while the name is empty.

import {useId, useState, type FormEvent} from 'react'
import {Button} from '../../atoms/Button'
import {TextField} from '../../atoms/TextField'
import type {ViewTabsLabels} from './labels'

export interface ViewNameFormProps {
  initial: string
  submitLabel: string
  labels: ViewTabsLabels
  onSubmit: (name: string) => void
  onCancel: () => void
}

export function ViewNameForm({initial, submitLabel, labels, onSubmit, onCancel}: ViewNameFormProps) {
  const [name, setName] = useState(initial)
  const id = useId()
  const trimmed = name.trim()
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (trimmed !== '') onSubmit(trimmed)
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="caption font-medium text-muted-foreground">
          {labels.viewName}
        </label>
        <TextField id={id} className="h-7.5 body-sm" value={name} onChange={event => setName(event.target.value)} autoComplete="off" />
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          {labels.cancel}
        </Button>
        <Button type="submit" size="sm" disabled={trimmed === ''}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
