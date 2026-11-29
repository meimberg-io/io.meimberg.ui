// What the task dialog edits and how a save is checked: the fields of the
// form, its schema, the values of a new task and the rules the server keeps.
// Data only, so a server action checks with the same schema.

import {z} from 'zod'
import {formErrorsFromIssues, validateSchema, type FormSaveResult} from '../../collection'
import {CONTEXTS, type ContextId} from '../contexts'
import {GOALS, LISTS, taskFields, type Task} from './fields'

/** What the dialog edits: a task without its id and its list, which follows the area or moves on its own. */
export type TaskValues = Omit<Task, 'id' | 'list'>

const FORM_FIELDS = new Set<string>(['title', 'description', 'note', 'context', 'goal', 'done', 'priority', 'due', 'effort', 'waiting', 'tags'])

/** The fields of the dialog's form, a subset of the task's fields. */
export const taskFormFields = taskFields.filter(field => FORM_FIELDS.has(field.id))

const CONTEXT_IDS = CONTEXTS.map(context => context.value) as [ContextId, ...ContextId[]]

export const taskSchema = z
  .object({
    title: z.string().trim().min(1, 'Gib einen Titel ein.').max(120, 'Der Titel ist länger als 120 Zeichen.'),
    description: z.string(),
    note: z.string().max(2000, 'Die Notiz ist länger als 2000 Zeichen.'),
    context: z.enum(CONTEXT_IDS),
    // A select of the library may report a cleared goal as an empty string; both mean "no goal".
    goal: z
      .string()
      .nullable()
      .transform(goal => (goal === '' ? null : goal)),
    done: z.boolean(),
    priority: z.enum(['p1', 'p2', 'p3', 'p4']),
    due: z.string().nullable(),
    effort: z.number().min(0, 'Der Aufwand ist negativ.').nullable(),
    waiting: z.boolean(),
    tags: z.array(z.string()),
  })
  .refine(values => values.goal === null || GOALS.some(goal => goal.value === values.goal && goal.context === values.context), {
    message: 'Das Ziel gehört zu einem anderen Bereich.',
    path: ['goal'],
  })

export const NEW_TASK: TaskValues = {
  title: '',
  description: '',
  note: '',
  context: 'clients',
  goal: null,
  done: false,
  priority: 'p3',
  due: null,
  effort: null,
  waiting: false,
  tags: [],
}

/** The list a task with these values stands in: its own while the area stays, else the first list of the new area. */
export function listFor(values: Pick<TaskValues, 'context'>, task: Task | null): string {
  if (task !== null && task.context === values.context) return task.list
  return LISTS.find(list => list.context === values.context)!.value
}

/**
 * Checks a save as the server would: the schema once more, then that no other task of the same list carries the
 * title. `id` is the task saved, or `null` for a new one.
 */
export async function checkTaskSave(input: unknown, list: string, tasks: readonly Task[], id: string | null): Promise<Exclude<FormSaveResult, void | undefined>> {
  const parsed = await validateSchema(taskSchema, input)
  if (!parsed.ok) return {ok: false, ...formErrorsFromIssues(parsed.issues)}
  const title = parsed.value.title.toLocaleLowerCase('de')
  if (tasks.some(task => task.id !== id && task.list === list && task.title.toLocaleLowerCase('de') === title)) {
    return {ok: false, fieldErrors: {title: ['In dieser Liste gibt es schon eine Aufgabe mit diesem Titel.']}}
  }
  return {ok: true}
}
