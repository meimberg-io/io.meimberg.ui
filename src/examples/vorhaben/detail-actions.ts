// The actions of the detail page of an undertaking as data: the four of the
// header, those of the two sections and those of a row. An action changes
// the undertaking through the handlers the page passes in; actions that ask
// for something first carry their small form (R-18). Each one answers as a
// save does, so a refused value shows at its field.

import {z} from 'zod'
import {actionInput, defineFields, type FormSaveResult} from '../../collection'
import {toast, type Action, type RowActions} from '../../index'
import {AddIcon, EditIcon, ExternalLink, Gauge, Inbox, Link2, ListPlus, RefreshCw, Scale, Unlink} from '../../particles/icons'
import {CATEGORY_OPTIONS, STATUS_OPTIONS, type UndertakingCategory, type UndertakingStatus} from './fields'
import {MAX_WEIGHT, SOURCE_OPTIONS, type Bucket, type BucketSource, type Objective, type UndertakingRecord} from './detail-fields'

/** What the actions change; the page owns the undertaking. Each handler stands for a call to the server. */
export interface UndertakingDetailHandlers {
  update: (patch: Partial<UndertakingRecord>) => Promise<FormSaveResult>
  updateObjective: (id: string, patch: Pick<Partial<Objective>, 'progress' | 'weight'>) => Promise<FormSaveResult>
  addObjective: (objective: Pick<Objective, 'title' | 'description' | 'weight'>) => Promise<FormSaveResult>
  addTask: (task: TaskValues) => Promise<FormSaveResult>
  linkBucket: (bucket: Pick<Bucket, 'name' | 'source'>) => Promise<FormSaveResult>
  unlinkBucket: (id: string) => void
  sync: (bucketId?: string) => Promise<void>
}

const PRIORITY_OPTIONS = [
  {value: 'urgent', label: 'Dringend', tone: 'destructive' as const},
  {value: 'high', label: 'Hoch', tone: 'warning' as const},
  {value: 'normal', label: 'Normal', tone: 'info' as const},
  {value: 'low', label: 'Niedrig'},
]

export interface TaskValues {
  title: string
  objective: string
  bucket: string
  priority: 'urgent' | 'high' | 'normal' | 'low'
}

interface EditValues {
  title: string
  description: string
  status: UndertakingStatus
  category: UndertakingCategory
  due: string | null
  focus: boolean
}

const editFields = defineFields<EditValues>([
  {id: 'title', label: 'Titel', type: 'text'},
  {id: 'description', label: 'Beschreibung', type: 'text'},
  {id: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS},
  {id: 'category', label: 'Kategorie', type: 'select', options: CATEGORY_OPTIONS},
  {id: 'due', label: 'Nächster Meilenstein', type: 'date'},
  {id: 'focus', label: 'Im Fokus', type: 'boolean'},
])

const editSchema = z.object({
  title: z.string().trim().min(3, 'Ein Titel hat mindestens drei Zeichen.'),
  description: z.string(),
  status: z.enum(['planning', 'active', 'done'], {message: 'Wähle einen Status.'}),
  category: z.enum(['growth', 'quality', 'organisation'], {message: 'Wähle eine Kategorie.'}),
  due: z.string().nullable(),
  focus: z.boolean(),
})

const progressSchema = z.number({message: 'Gib den Fortschritt an.'}).min(0, 'Der Fortschritt liegt zwischen 0 und 100 %.').max(1, 'Der Fortschritt liegt zwischen 0 und 100 %.')
const weightSchema = z
  .number({message: 'Gib eine Gewichtung an.'})
  .int(`Die Gewichtung ist eine ganze Zahl von 1 bis ${MAX_WEIGHT}.`)
  .min(1, `Die Gewichtung ist eine ganze Zahl von 1 bis ${MAX_WEIGHT}.`)
  .max(MAX_WEIGHT, `Die Gewichtung ist eine ganze Zahl von 1 bis ${MAX_WEIGHT}.`)

const captureFields = defineFields<{note: string}>([{id: 'note', label: 'Notiz', type: 'text'}])

/**
 * The actions of the header. The first is the main button; the page header shows two more as buttons and the
 * rest in its menu.
 */
export function undertakingHeaderActions(record: UndertakingRecord, handlers: UndertakingDetailHandlers): Action[] {
  const capture: Action = {
    id: 'capture',
    label: 'Erfassen',
    icon: Inbox,
    shortcut: 'c',
    input: actionInput<{note: string}>({
      title: 'Gedanken erfassen',
      description: 'Die Notiz landet im Eingang des Vorhabens und wird später zur Aufgabe oder verworfen.',
      submitLabel: 'In den Eingang',
      fields: captureFields,
      schema: z.object({note: z.string().trim().min(1, 'Schreib ein paar Worte auf.')}),
      submit: () => {
        toast.success('Die Notiz liegt im Eingang.')
        return {ok: true}
      },
    }),
  }

  const edit: Action = {
    id: 'edit',
    label: 'Bearbeiten',
    icon: EditIcon,
    input: actionInput<EditValues>({
      title: 'Vorhaben bearbeiten',
      submitLabel: 'Speichern',
      fields: editFields,
      entries: ['title', 'description', 'status', 'category', {field: 'due', actions: ['clear']}, 'focus'],
      schema: editSchema,
      defaultValues: () => ({
        title: record.title,
        description: record.description,
        status: record.status,
        category: record.category,
        due: record.due,
        focus: record.focus,
      }),
      submit: values => handlers.update(values),
    }),
  }

  const sync: Action = {
    id: 'sync',
    label: 'Synchronisieren',
    icon: RefreshCw,
    run: async () => {
      await handlers.sync()
      toast.success('Alle verknüpften Listen sind abgeglichen.')
    },
  }

  const task: Action = {
    id: 'task',
    label: 'Aufgabe anlegen',
    icon: ListPlus,
    disabled: record.buckets.length === 0 ? 'Erst eine Liste verknüpfen' : undefined,
    input: actionInput<TaskValues>({
      title: 'Neue Aufgabe',
      submitLabel: 'Anlegen',
      fields: defineFields<TaskValues>([
        {id: 'title', label: 'Aufgabe', type: 'text'},
        {id: 'objective', label: 'Ziel', type: 'select', options: record.objectives.map(objective => ({value: objective.id, label: objective.title}))},
        {id: 'bucket', label: 'Liste', type: 'select', options: record.buckets.map(bucket => ({value: bucket.id, label: bucket.name}))},
        {id: 'priority', label: 'Priorität', type: 'select', options: PRIORITY_OPTIONS},
      ]),
      schema: z.object({
        title: z.string().trim().min(1, 'Beschreib die Aufgabe.'),
        objective: z.string({message: 'Wähle das Ziel, dem die Aufgabe dient.'}),
        bucket: z.string({message: 'Wähle die Liste, in der die Aufgabe steht.'}),
        priority: z.enum(['urgent', 'high', 'normal', 'low'], {message: 'Wähle eine Priorität.'}),
      }),
      defaultValues: () => ({priority: 'normal', bucket: record.buckets[0]?.id}),
      submit: values => handlers.addTask(values),
    }),
  }

  return [capture, edit, sync, task]
}

/** The actions in the header of the objectives. */
export function objectiveSectionActions(handlers: UndertakingDetailHandlers): Action[] {
  return [
    {
      id: 'add-objective',
      label: 'Neues Ziel',
      icon: AddIcon,
      input: actionInput<{title: string; description: string; weight: number}>({
        title: 'Neues Ziel',
        submitLabel: 'Anlegen',
        fields: defineFields<{title: string; description: string; weight: number}>([
          {id: 'title', label: 'Ziel', type: 'text'},
          {id: 'description', label: 'Beschreibung', type: 'text'},
          {id: 'weight', label: 'Gewichtung', type: 'number', decimals: 0, description: `1 bis ${MAX_WEIGHT}`},
        ]),
        schema: z.object({
          title: z.string().trim().min(3, 'Ein Ziel hat mindestens drei Zeichen.'),
          description: z.string(),
          weight: weightSchema,
        }),
        defaultValues: () => ({weight: 3}),
        submit: values => handlers.addObjective(values),
      }),
    },
  ]
}

/** What a row of an objective offers: its progress and its weight, each on its own (R-18). */
export function objectiveRowActions(objective: Objective, handlers: UndertakingDetailHandlers): RowActions {
  const progress: Action = {
    id: 'progress',
    label: 'Fortschritt ändern',
    icon: Gauge,
    input: actionInput<{progress: number}>({
      title: `Fortschritt: ${objective.title}`,
      submitLabel: 'Speichern',
      fields: defineFields<{progress: number}>([{id: 'progress', label: 'Fortschritt', type: 'percent'}]),
      schema: z.object({progress: progressSchema}),
      defaultValues: () => ({progress: objective.progress}),
      submit: values => handlers.updateObjective(objective.id, values),
    }),
  }
  const weight: Action = {
    id: 'weight',
    label: 'Gewichtung ändern',
    icon: Scale,
    input: actionInput<{weight: number}>({
      title: `Gewichtung: ${objective.title}`,
      submitLabel: 'Speichern',
      fields: defineFields<{weight: number}>([{id: 'weight', label: 'Gewichtung', type: 'number', decimals: 0, description: `1 bis ${MAX_WEIGHT}`}]),
      schema: z.object({weight: weightSchema}),
      defaultValues: () => ({weight: objective.weight}),
      submit: values => handlers.updateObjective(objective.id, values),
    }),
  }
  return {primary: progress, menu: [weight]}
}

interface LinkValues {
  name: string
  source: BucketSource
}

/** The actions in the header of the linked lists. */
export function bucketSectionActions(handlers: UndertakingDetailHandlers): Action[] {
  return [
    {
      id: 'link',
      label: 'Liste verknüpfen',
      icon: Link2,
      input: actionInput<LinkValues>({
        title: 'Liste verknüpfen',
        description: 'Die offenen Aufgaben der Liste zählen ab dem nächsten Abgleich zum Vorhaben.',
        submitLabel: 'Verknüpfen',
        fields: defineFields<LinkValues>([
          {id: 'source', label: 'Quelle', type: 'select', options: SOURCE_OPTIONS},
          {id: 'name', label: 'Liste', type: 'text'},
        ]),
        schema: z.object({
          source: z.enum(['tasks', 'tickets', 'mail', 'board'], {message: 'Wähle die Quelle.'}),
          name: z.string().trim().min(1, 'Nenne die Liste.'),
        }),
        defaultValues: () => ({source: 'tasks'}),
        submit: values => handlers.linkBucket(values),
      }),
    },
    {
      id: 'sync-all',
      label: 'Alle abgleichen',
      icon: RefreshCw,
      run: async () => {
        await handlers.sync()
        toast.success('Alle verknüpften Listen sind abgeglichen.')
      },
    },
  ]
}

/** What a row of a linked list offers. */
export function bucketRowActions(bucket: Bucket, handlers: UndertakingDetailHandlers): RowActions {
  return {
    primary: {
      id: 'sync',
      label: 'Abgleichen',
      icon: RefreshCw,
      run: async () => {
        await handlers.sync(bucket.id)
        toast.success(`„${bucket.name}" ist abgeglichen.`)
      },
    },
    menu: [
      {id: 'open', label: 'In der Quelle öffnen', icon: ExternalLink, href: `/listen/${bucket.id}`},
      {id: 'unlink', label: 'Verknüpfung lösen', icon: Unlink, tone: 'destructive', run: () => handlers.unlinkBucket(bucket.id)},
    ],
  }
}
