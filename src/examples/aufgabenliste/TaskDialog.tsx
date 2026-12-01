'use client'

// Creating and editing a task in a dialog (ST-04 as a dialog). The form state
// is the library's: `useRecordForm` holds the values, checks them against the
// schema and saves them explicitly; the dialog asks before it drops changes.
// The dialog only places fields and names its side action; its head shows the
// area the form holds, also while a new task gets one. Cmd+Enter or Ctrl+Enter
// saves from anywhere in the dialog.

import {ActionInputHostProvider, FormDialog, RecordFields, RecordValue, useRecordForm, type FieldEntry, type FormSaveResult} from '../../index'
import {ContextGlyph} from '../ContextGlyph'
import {contextOf, type ContextId} from '../contexts'
import {taskMoveAction, type TaskHandlers} from './actions'
import type {Task} from './fields'
import {NEW_TASK, taskFormFields, taskSchema, type TaskValues} from './form'

/** Title and the two texts, one under the other. */
const TEXT_FIELDS: FieldEntry[] = ['title', 'description', {field: 'note', placeholder: 'Notiz hinzufügen…'}]

/** The goal of the task: first the area, then a goal of that area, which clears inside its field. */
const GOAL_FIELDS: FieldEntry[] = ['context', {field: 'goal', placeholder: 'Ohne Ziel', actions: ['clear']}]

/**
 * The property row: status, priority, date, effort, waiting and tags as chips of one family; the date clears from its
 * chip, the tags stand as chips beside the one that adds them. The list reads only: it follows the area or moves
 * through the side action.
 */
const PROPERTY_CHIPS: FieldEntry[] = [
  'done',
  'priority',
  {field: 'due', placeholder: 'Fälligkeit', actions: ['clear']},
  {field: 'effort', placeholder: 'Aufwand'},
  'waiting',
  {field: 'tags', placeholder: 'Tag hinzufügen'},
  {field: 'list', readOnly: true, placeholder: 'Bucket des Kontexts'},
]

export interface TaskDialogProps {
  /** The task to edit, or `null` for a new one. */
  task: Task | null
  /** Saves the values; answers like a server action. */
  onSave: (values: TaskValues) => FormSaveResult | Promise<FormSaveResult>
  /** Runs the side action "In Bucket verschieben". */
  handlers: TaskHandlers
  onClose: () => void
}

export function TaskDialog({task, onSave, handlers, onClose}: TaskDialogProps) {
  const form = useRecordForm<Task, TaskValues>({
    fields: taskFormFields,
    record: task ?? undefined,
    recordKey: task?.id ?? 'new',
    defaultValues: task === null ? NEW_TASK : undefined,
    schema: taskSchema,
    save: {mode: 'explicit', submit: onSave},
  })
  // A move saves on its own; it waits until the changes in the dialog are saved or dropped.
  const move = task === null ? undefined : [taskMoveAction(task, handlers, form.dirty ? 'Erst speichern oder verwerfen' : undefined)]

  return (
    // The dialog stands outside the page, so it brings the host that opens the input of its side action.
    <ActionInputHostProvider>
      <FormDialog
        open
        onOpenChange={open => {
          if (!open) onClose()
        }}
        form={form}
        headerEnd={
          <RecordValue
            name="context"
            display={({value}) => (
              <>
                {/* The glyph names the area for assistive technology. */}
                <span aria-hidden className="body-sm">
                  {contextOf(value as ContextId).label}
                </span>
                <ContextGlyph context={value as ContextId} />
              </>
            )}
          />
        }
        title={task === null ? 'Aufgabe anlegen' : task.title}
        purpose={task === null ? 'create' : 'save'}
        submitShortcut
        secondaryActions={move}
      >
        <RecordFields fields={TEXT_FIELDS} />
        <RecordFields fields={GOAL_FIELDS} columns={2} />
        <RecordFields fields={PROPERTY_CHIPS} layout="chips" />
      </FormDialog>
    </ActionInputHostProvider>
  )
}
