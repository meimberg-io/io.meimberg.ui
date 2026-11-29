'use client'

// Vorhaben-Detail — a record page (ST-03) that saves per field: the back link
// to the list, the header with the mark of the area, title, badges and four
// actions, three KPI tiles, the weighted progress, and two child collections
// side by side, the objectives and the linked lists. The page reads, and
// changes go through actions: those of the header, of the two sections and
// of each row (R-18), each saving on its own.
//
// The page holds the undertaking, since the example has no server, and
// nothing about the lists or the forms: they are the collections' and the
// actions'.

import {formatISO} from 'date-fns'
import {useMemo, useState} from 'react'
import {
  Badge,
  BadgeDot,
  CollectionList,
  CollectionSection,
  EmptyState,
  Grid,
  KpiTile,
  RecordPage,
  Text,
  formatDateValue,
  toast,
  useCollection,
  useRecordForm,
  useUiLocale,
  type CollectionState,
  type FormSaveResult,
  type RecordBack,
  type RecordSection,
} from '../../index'
import {CheckCircle2, ListChecks, Star, Target} from '../../particles/icons'
import {ContextGlyph} from '../ContextGlyph'
import {ExampleFrame, StaticLink} from '../frame'
import {BucketRow} from './BucketRow'
import {bucketRowActions, bucketSectionActions, objectiveRowActions, objectiveSectionActions, undertakingHeaderActions, type UndertakingDetailHandlers} from './detail-actions'
import {DETAIL_NOW, undertakingRecord} from './detail-data'
import {
  bucketFields,
  countTasks,
  getBucketId,
  getObjectiveId,
  objectiveFields,
  openHistory,
  statusAfterProgress,
  undertakingRecordFields,
  type Bucket,
  type Objective,
  type UndertakingRecord,
} from './detail-fields'
import {CATEGORY_OPTIONS, STATUS_OPTIONS} from './fields'
import {ObjectiveRow} from './ObjectiveRow'
import {ProgressSummary} from './ProgressSummary'

const VIEW_TYPES = ['list']

/** A child collection is a list in the order of its data; with the name as its one column it shows no sums. */
const OBJECTIVE_DEFAULTS: Partial<CollectionState> = {viewType: 'list', columns: ['title'], grouping: null, sort: []}
const BUCKET_DEFAULTS: Partial<CollectionState> = {viewType: 'list', columns: ['name'], grouping: null, sort: []}

/** The time a call to the server takes in the example. */
const LATENCY = 400

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

/** The id of a new child: its prefix and one more than the highest number among the ids of its siblings. */
const nextId = (prefix: string, siblings: readonly {id: string}[]) =>
  `${prefix}${Math.max(0, ...siblings.map(sibling => Number(sibling.id.slice(prefix.length)) || 0)) + 1}`

export interface VorhabenDetailProps {
  /** The undertaking the page shows. Default: the first of the list. */
  undertakingId?: string
  /** Where the back link leads. Default: the list of undertakings. */
  back?: RecordBack
}

/** The page in the frame of the application. */
export function VorhabenDetail({undertakingId = 'v-01', back = {label: 'Vorhaben', href: '/vorhaben'}}: VorhabenDetailProps) {
  // The undertaking as the server keeps it; the example has none.
  const [record, setRecord] = useState(() => undertakingRecord(undertakingId)!)
  return (
    <ExampleFrame currentPath="/vorhaben" crumbs={[{label: 'Vorhaben', href: '/vorhaben'}, {label: record.title}]}>
      <VorhabenDetailPage record={record} onChange={setRecord} back={back} />
    </ExampleFrame>
  )
}

interface VorhabenDetailPageProps {
  record: UndertakingRecord
  onChange: (change: (current: UndertakingRecord) => UndertakingRecord) => void
  back: RecordBack
}

function VorhabenDetailPage({record, onChange, back}: VorhabenDetailPageProps) {
  const locale = useUiLocale()

  const handlers = useMemo<UndertakingDetailHandlers>(() => {
    const save = async (change: (current: UndertakingRecord) => UndertakingRecord): Promise<FormSaveResult> => {
      await wait(LATENCY)
      onChange(change)
      return {ok: true}
    }
    const updateObjectives = (change: (objectives: Objective[]) => Objective[]) => save(current => ({...current, objectives: change(current.objectives)}))
    const updateBuckets = (change: (buckets: Bucket[]) => Bucket[]) => save(current => ({...current, buckets: change(current.buckets)}))
    return {
      update: patch => save(current => ({...current, ...patch})),
      updateObjective: (id, patch) =>
        updateObjectives(objectives =>
          objectives.map(objective =>
            objective.id !== id
              ? objective
              : {...objective, ...patch, status: patch.progress === undefined ? objective.status : statusAfterProgress(objective, patch.progress)},
          ),
        ),
      addObjective: ({title, description, weight}) =>
        updateObjectives(objectives => [...objectives, {id: nextId(`${record.id}-z`, objectives), title, description, weight, progress: 0, open: 0, status: 'open'}]),
      addTask: async ({title, objective, bucket, priority}) => {
        const result = await save(current => ({
          ...current,
          objectives: current.objectives.map(entry => (entry.id === objective ? {...entry, open: entry.open + 1} : entry)),
          buckets: current.buckets.map(entry => (entry.id === bucket ? {...entry, tasks: {...entry.tasks, [priority]: entry.tasks[priority] + 1}} : entry)),
        }))
        toast.success(`„${title}" ist angelegt.`)
        return result
      },
      linkBucket: ({name, source}) =>
        updateBuckets(buckets => [
          ...buckets,
          {id: nextId(`${record.id}-l`, buckets), name, source, tasks: {urgent: 0, high: 0, normal: 0, low: 0}, syncedAt: formatISO(DETAIL_NOW)},
        ]),
      unlinkBucket: id => {
        onChange(current => ({...current, buckets: current.buckets.filter(bucket => bucket.id !== id)}))
        toast('Die Liste ist nicht mehr verknüpft.')
      },
      sync: async bucketId => {
        await updateBuckets(buckets => buckets.map(bucket => (bucketId === undefined || bucket.id === bucketId ? {...bucket, syncedAt: formatISO(DETAIL_NOW)} : bucket)))
      },
    }
  }, [onChange, record.id])

  // The page reads; the form exists for the page type and holds the undertaking's own fields.
  const form = useRecordForm({
    fields: undertakingRecordFields,
    record,
    recordKey: record.id,
    save: {mode: 'field', saveField: ({name, value}) => handlers.update({[name]: value})},
  })

  const objectives = useCollection<Objective>({
    id: `undertaking-objectives-${record.id}`,
    fields: objectiveFields,
    rows: record.objectives,
    getRowId: getObjectiveId,
    defaults: OBJECTIVE_DEFAULTS,
    viewTypes: VIEW_TYPES,
  })
  const buckets = useCollection<Bucket>({
    id: `undertaking-buckets-${record.id}`,
    fields: bucketFields,
    rows: record.buckets,
    getRowId: getBucketId,
    defaults: BUCKET_DEFAULTS,
    viewTypes: VIEW_TYPES,
  })

  const status = STATUS_OPTIONS.find(option => option.value === record.status)
  const category = CATEGORY_OPTIONS.find(option => option.value === record.category)
  const open = record.objectives.reduce((total, objective) => total + objective.open, 0)
  const reached = record.objectives.filter(objective => objective.status === 'reached').length
  const done = record.done.reduce((total, week) => total + week, 0)
  const bucketTasks = record.buckets.reduce((total, bucket) => total + countTasks(bucket.tasks), 0)

  const sections: RecordSection[] = [
    {id: 'progress', title: 'Fortschritt', content: <ProgressSummary objectives={record.objectives} />},
    {
      id: 'objectives',
      title: 'Ziele',
      width: 'half',
      framed: false,
      content: (
        <CollectionSection<Objective> title={<SectionTitle label="Ziele" count={record.objectives.length} />} actions={objectiveSectionActions(handlers)} collection={objectives} footer={false}>
          <CollectionList<Objective>
            aria-label="Ziele"
            renderRow={objective => <ObjectiveRow objective={objective} />}
            rowActions={objective => objectiveRowActions(objective, handlers)}
            empty={<EmptyState title="Noch keine Ziele" description="Ein Ziel sagt, woran das Vorhaben gemessen wird." />}
          />
        </CollectionSection>
      ),
    },
    {
      id: 'buckets',
      title: 'Verknüpfte Listen',
      width: 'half',
      framed: false,
      content: (
        <CollectionSection<Bucket>
          title={<SectionTitle label="Verknüpfte Listen" count={record.buckets.length} />}
          description={`${bucketTasks} offene Aufgaben`}
          actions={bucketSectionActions(handlers)}
          linkComponent={StaticLink}
          collection={buckets}
          footer={false}
        >
          <CollectionList<Bucket>
            aria-label="Verknüpfte Listen"
            renderRow={bucket => <BucketRow bucket={bucket} />}
            rowActions={bucket => bucketRowActions(bucket, handlers)}
            empty={<EmptyState title="Keine Liste verknüpft" description="Verknüpfte Listen bringen ihre offenen Aufgaben in das Vorhaben." />}
          />
        </CollectionSection>
      ),
    },
  ]

  return (
    <RecordPage
      form={form}
      title={record.title}
      description={record.description === '' ? undefined : record.description}
      leading={<ContextGlyph context={record.context} size="lg" />}
      status={
        <Badge tone={status?.tone} leading={<BadgeDot />}>
          {status?.label}
        </Badge>
      }
      meta={
        <>
          <Badge variant="outline">{category?.label}</Badge>
          {record.focus && (
            <Badge tone="warning" leading={<Star aria-hidden className="size-3" />}>
              Im Fokus
            </Badge>
          )}
          {record.due !== null && (
            <Text as="span" variant="caption" tone="neutral">
              Nächster Meilenstein {formatDateValue(record.due, locale)}
            </Text>
          )}
        </>
      }
      actions={undertakingHeaderActions(record, handlers)}
      linkComponent={StaticLink}
      back={back}
      kpis={
        <Grid columns={{base: 1, md: 3}} gap="md">
          <KpiTile
            label="Offene Aufgaben"
            value={open}
            sublabel={`in ${record.buckets.length} ${record.buckets.length === 1 ? 'Liste' : 'Listen'}`}
            icon={ListChecks}
            sparklineValues={openHistory(open, record.opened, record.done)}
          />
          <KpiTile label="Erledigt" value={done} sublabel="in den letzten sechs Wochen" icon={CheckCircle2} tone="success" sparklineValues={record.done} />
          <KpiTile label="Ziele erreicht" value={reached} sublabel={`von ${record.objectives.length} Zielen`} icon={Target} sparklineValues={record.trend} />
        </Grid>
      }
      sections={sections}
    />
  )
}

/** The name of a section with the number of its entries. */
function SectionTitle({label, count}: {label: string; count: number}) {
  return (
    <>
      {label}{' '}
      <Text as="span" variant="body-sm" tone="neutral" weight="regular" numeric>
        ({count})
      </Text>
    </>
  )
}
