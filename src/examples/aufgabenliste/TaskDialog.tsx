'use client'

// Creating and editing a task in a dialog (ST-04 as a dialog). The dialog
// holds the draft; the page gets the finished task on submit.

import {useState} from 'react'
import {DatePicker, DurationField, FormDialog, FormField, FormRow, FormSection, Select, TextField} from '../../index'
import {Switch} from '../../ui/switch'
import {CONTEXT_OPTIONS, LISTS, PRIORITY_OPTIONS, type Task, type TaskContext, type TaskPriority} from './fields'

/** What the form edits: a task without its id and its done state. */
export type TaskDraft = Omit<Task, 'id' | 'done'>

export const EMPTY_DRAFT: TaskDraft = {
  title: '',
  description: '',
  context: 'clients',
  list: 'relaunch',
  priority: 'p3',
  due: null,
  effort: null,
  waiting: false,
  tags: [],
  note: '',
}

const CONTEXT_CHOICES = CONTEXT_OPTIONS.map(option => ({value: option.value as TaskContext, label: option.label}))
const PRIORITY_CHOICES = PRIORITY_OPTIONS.map(option => ({value: option.value as TaskPriority, label: option.label}))

export interface TaskDialogProps {
  /** The task to edit, or `null` for a new one. */
  task: Task | null
  onSave: (draft: TaskDraft) => void
  onClose: () => void
}

export function TaskDialog({task, onSave, onClose}: TaskDialogProps) {
  const [draft, setDraft] = useState<TaskDraft>(task ?? EMPTY_DRAFT)
  const change = (patch: Partial<TaskDraft>) => setDraft(current => ({...current, ...patch}))
  const lists = LISTS.filter(list => list.context === draft.context)
  const title = draft.title.trim()

  return (
    <FormDialog
      open
      onOpenChange={open => {
        if (!open) onClose()
      }}
      caption={task === null ? 'Neue Aufgabe' : 'Aufgabe bearbeiten'}
      title={title === '' ? 'Ohne Titel' : title}
      submitLabel={task === null ? 'Anlegen' : 'Speichern'}
      submitDisabled={title === ''}
      onSubmit={() => onSave({...draft, title})}
      onCancel={onClose}
    >
      <FormSection title="Aufgabe">
        <FormField label="Titel" required>
          <TextField value={draft.title} onChange={event => change({title: event.target.value})} placeholder="Was ist zu tun?" />
        </FormField>
        <FormField label="Beschreibung">
          <TextField as="textarea" rows={2} value={draft.description} onChange={event => change({description: event.target.value})} />
        </FormField>
      </FormSection>

      <FormSection title="Einordnung">
        <FormRow cols={2}>
          <FormField label="Kontext">
            <Select
              value={draft.context}
              options={CONTEXT_CHOICES}
              // The list belongs to the context: a new context takes its first list.
              onChange={context => change({context, list: LISTS.find(list => list.context === context)?.value ?? draft.list})}
            />
          </FormField>
          <FormField label="Liste">
            <Select value={draft.list} options={lists} onChange={list => change({list})} />
          </FormField>
        </FormRow>
        <FormRow cols={2}>
          <FormField label="Priorität">
            <Select value={draft.priority} options={PRIORITY_CHOICES} onChange={priority => change({priority})} />
          </FormField>
          <FormField label="Termin">
            <DatePicker value={draft.due} onChange={due => change({due})} />
          </FormField>
        </FormRow>
        <FormRow cols={2}>
          <FormField label="Aufwand" hint="Stunden:Minuten">
            <DurationField value={draft.effort} onChange={effort => change({effort})} min={0} />
          </FormField>
          <FormField label="Wartet auf Antwort">
            <Switch checked={draft.waiting} onCheckedChange={waiting => change({waiting})} />
          </FormField>
        </FormRow>
      </FormSection>

      <FormSection title="Notiz">
        <FormField label="Eigene Notiz">
          <TextField as="textarea" rows={2} value={draft.note} onChange={event => change({note: event.target.value})} />
        </FormField>
      </FormSection>
    </FormDialog>
  )
}
