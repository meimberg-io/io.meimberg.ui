'use client'

// Übersicht — the overview of one area (ST-06) on `Page`: above the page
// header a strip that switches the area; the header, framed as a panel, names
// the area with its mark, the day, how fresh its lists are and its two
// actions; under it five key figures with their curve and the change since
// last week, the undertakings of the area as tiles, and two columns of task
// panels.
//
// The task panels are framed sections, each a card around its title and rows.
//
// The outer component holds which area is shown, as a route would; the page
// holds the tasks, since the example has no server. Every list on the page
// is a collection of its own and keeps its sorting and grouping itself.

import {format} from 'date-fns'
import {useCallback, useMemo, useState} from 'react'
import {
  CollectionSection,
  CollectionTiles,
  Grid,
  KpiTile,
  Page,
  Stack,
  Text,
  formatDateValue,
  formatRelativeTime,
  toast,
  useCollection,
  useDateLocale,
  useUiLocale,
  type Action,
  type CollectionDensity,
  type KpiDelta,
} from '../../index'
import {AddIcon, RefreshCw} from '../../particles/icons'
import {tasks as initialTasks} from '../aufgabenliste/data'
import type {Task} from '../aufgabenliste/fields'
import {ContextGlyph} from '../ContextGlyph'
import {CONTEXTS, contextOf, type ContextId} from '../contexts'
import {dueState} from '../due'
import {ExampleFrame} from '../frame'
import {TODAY, TODAY_ISO} from '../today'
import {undertakings} from '../vorhaben/data'
import {getUndertakingId, undertakingFields, type Undertaking} from '../vorhaben/fields'
import {UndertakingTile} from '../vorhaben/UndertakingTile'
import {AreaSwitcher, type AreaCount} from './AreaSwitcher'
import {AREA_FIGURES, OVERVIEW_NOW, curve, type FigureId} from './data'
import {taskFieldsByDay, weekDefaults} from './fields'
import {TaskPanel} from './TaskPanel'

const TILE_VIEW = ['tiles']
const TILE_DEFAULTS = {viewType: 'tiles', sort: [{field: 'progress', direction: 'desc'} as const]}

/** The actions of an area: the first is the main button of the page header. */
const AREA_ACTIONS: Action[] = [
  {id: 'create', label: 'Neue Aufgabe', icon: AddIcon, create: true, run: () => void toast('Hier öffnet das Formular für eine neue Aufgabe.')},
  {id: 'refresh', label: 'Aktualisieren', icon: RefreshCw, run: () => void toast.success('Die Listen sind auf dem neuesten Stand.')},
]

/** The action of the undertakings: a link to all of them. */
const ALL_UNDERTAKINGS: Action[] = [{id: 'all', label: 'Alle anzeigen', href: '/vorhaben', link: true}]

/** The change of a figure since last week; fewer is better for everything but finished tasks. */
function change(now: number, before: number, moreIsBetter = false): KpiDelta {
  const value = now - before
  const direction = value > 0 ? 'up' : value < 0 ? 'down' : 'flat'
  return {value, direction, isPositive: moreIsBetter ? value > 0 : value < 0}
}

export interface UebersichtProps {
  /** The area the overview opens with. Default: the first. */
  context?: ContextId
  /** The density of every list on the page. Default: the density each list has of its own. */
  density?: CollectionDensity
}

/** The page in the frame of the application. The frame provides language and tooltips, so the page reads them like a page of an app does. */
export function Uebersicht({context: initialContext = CONTEXTS[0]!.value, density}: UebersichtProps) {
  // The area is part of the address in an application; the example has no router and keeps it here.
  const [context, setContext] = useState(initialContext)
  return (
    <ExampleFrame currentPath={`/bereiche/${context}`} crumbs={[{label: 'Bereiche', href: '/bereiche'}, {label: contextOf(context).label}]}>
      <UebersichtPage key={context} context={context} density={density} onContextChange={setContext} />
    </ExampleFrame>
  )
}

interface UebersichtPageProps {
  context: ContextId
  density?: CollectionDensity
  onContextChange: (next: ContextId) => void
}

function UebersichtPage({context, density, onContextChange}: UebersichtPageProps) {
  const locale = useUiLocale()
  const dateLocale = useDateLocale()
  const [tasks, setTasks] = useState(initialTasks)
  const toggleDone = useCallback((task: Task) => setTasks(current => current.map(entry => (entry.id === task.id ? {...entry, done: !entry.done} : entry))), [])

  const counts = useMemo(
    () =>
      Object.fromEntries(
        CONTEXTS.map(area => [
          area.value,
          {
            undertakings: undertakings.filter(undertaking => undertaking.context === area.value).length,
            openTasks: tasks.filter(task => task.context === area.value && !task.done).length,
          },
        ]),
      ) as Record<ContextId, AreaCount>,
    [tasks],
  )

  const own = useMemo(() => tasks.filter(task => task.context === context), [tasks, context])
  const open = useMemo(() => own.filter(task => !task.done), [own])
  const panels = useMemo(
    () => ({
      today: open.filter(task => dueState(task.due) === 'overdue' || dueState(task.due) === 'today'),
      week: open.filter(task => dueState(task.due) === 'thisWeek'),
      backlog: open.filter(task => task.due === null && (task.priority === 'p1' || task.priority === 'p2')),
      waiting: open.filter(task => task.waiting),
    }),
    [open],
  )

  const ownUndertakings = useMemo(() => undertakings.filter(undertaking => undertaking.context === context), [context])
  const undertakingCollection = useCollection<Undertaking>({
    id: `overview-undertakings-${context}`,
    fields: undertakingFields,
    rows: ownUndertakings,
    getRowId: getUndertakingId,
    defaults: useMemo(() => (density === undefined ? TILE_DEFAULTS : {...TILE_DEFAULTS, density}), [density]),
    viewTypes: TILE_VIEW,
    today: TODAY,
  })

  const figures = AREA_FIGURES[context]
  const now: Record<FigureId, number> = {
    open: open.length,
    overdue: open.filter(task => dueState(task.due) === 'overdue').length,
    today: open.filter(task => dueState(task.due) === 'today').length,
    done: own.length - open.length,
    incoming: figures.incoming,
  }
  const figure = (id: FigureId, moreIsBetter = false) => ({
    value: now[id],
    sparklineValues: curve(now[id], figures.steps[id]),
    delta: change(now[id], figures.lastWeek[id], moreIsBetter),
  })

  return (
    <Page
      title={contextOf(context).label}
      leading={<ContextGlyph context={context} size="lg" />}
      description={`${format(TODAY, 'EEEE', {locale: dateLocale})}, ${formatDateValue(TODAY_ISO, locale)} · Stand: ${formatRelativeTime(figures.syncedAt, {locale, now: OVERVIEW_NOW})}`}
      actions={AREA_ACTIONS}
      aboveHeader={<AreaSwitcher value={context} onChange={onContextChange} counts={counts} />}
      framedHeader
    >
      <Stack gap="lg">
        <Grid columns={{base: 2, md: 3, xl: 5}} gap="md">
          <KpiTile label="Offen" sublabel="Aufgaben" {...figure('open')} />
          <KpiTile label="Überfällig" tone={now.overdue > 0 ? 'destructive' : 'neutral'} {...figure('overdue')} />
          <KpiTile label="Heute fällig" tone={now.today > 0 ? 'warning' : 'neutral'} {...figure('today')} />
          <KpiTile label="Erledigt" sublabel="diese Woche" tone="success" {...figure('done', true)} />
          <KpiTile label="Eingang" sublabel="zu sichten" {...figure('incoming')} />
        </Grid>

        <CollectionSection<Undertaking>
          title={
            <>
              Vorhaben{' '}
              <Text as="span" variant="body-sm" tone="neutral" weight="regular" numeric>
                ({ownUndertakings.length})
              </Text>
            </>
          }
          actions={ALL_UNDERTAKINGS}
          collection={undertakingCollection}
          footer={false}
        >
          <CollectionTiles<Undertaking> aria-label="Vorhaben" minTileWidth="19rem" renderTile={undertaking => <UndertakingTile undertaking={undertaking} showContext={false} showDescription={false} />} />
        </CollectionSection>

        <Grid columns={{base: 1, lg: 3}} gap="lg">
          <Stack gap="lg" className="lg:col-span-2">
            <TaskPanel id={`overview-today-${context}`} title="Heute fällig" tasks={panels.today} allHref="/aufgaben?view=today" empty="Heute ist nichts fällig." density={density} onToggleDone={toggleDone} />
            <TaskPanel
              id={`overview-week-${context}`}
              title="Diese Woche"
              tasks={panels.week}
              fields={taskFieldsByDay}
              defaults={weekDefaults}
              allHref="/aufgaben"
              empty="Für den Rest der Woche steht nichts an."
              density={density}
              onToggleDone={toggleDone}
            />
          </Stack>
          <Stack gap="lg">
            <TaskPanel
              id={`overview-backlog-${context}`}
              title="Rückstand"
              description="Dringend und hoch, ohne Termin"
              tasks={panels.backlog}
              empty="Kein Rückstand."
              density={density}
              onToggleDone={toggleDone}
            />
            <TaskPanel
              id={`overview-waiting-${context}`}
              title="Wartet"
              description="Aufgaben, die auf eine Antwort warten"
              tasks={panels.waiting}
              allHref="/aufgaben?view=waiting"
              empty="Nichts wartet auf eine Antwort."
              density={density}
              onToggleDone={toggleDone}
            />
          </Stack>
        </Grid>
      </Stack>
    </Page>
  )
}
