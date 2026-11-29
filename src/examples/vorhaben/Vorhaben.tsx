'use client'

// Vorhaben — a list page (ST-01) with a grid of tiles (AA-03): a count line
// in the header, KPI tiles that set the status filter, two pinned filters and
// the search, and the tiles in two groups with the ones in focus first. The
// group in focus stands also while no undertaking is in it, with a hint; in
// any other grouping the tiles in focus stand out as a whole.
//
// The page holds the undertakings, since the example has no server, and
// nothing about the list: filters, search, sorting and grouping are the
// collection's.

import {useCallback, useMemo, useState} from 'react'
import {
  Badge,
  CollectionTiles,
  Grid,
  KpiTile,
  ListPage,
  formatPercent,
  useCollection,
  useLocalStorageViews,
  useUiLocale,
  type DataTableGroupLabelContext,
  type UseCollectionOptions,
} from '../../index'
import {Star} from '../../particles/icons'
import {ExampleFrame} from '../frame'
import {TODAY} from '../today'
import {openUndertaking, undertakingPageActions, undertakingRowActions, type UndertakingHandlers} from './actions'
import {undertakings as initialUndertakings} from './data'
import {STATUS_OPTIONS, getUndertakingId, openTasks, undertakingFields, type Undertaking, type UndertakingStatus} from './fields'
import {UndertakingTile} from './UndertakingTile'
import {undertakingDefaults, undertakingViews} from './views'

const VIEW_TYPES = ['tiles']

/** How many undertakings there were in each of the last weeks, oldest first; the last value is today's. */
const history = (now: number, steps: number[]) => [...steps.map(step => Math.max(now - step, 0)), now]

/** The group in focus carries a star before its label. */
const focusGroupLabel = ({rows, label}: DataTableGroupLabelContext<Undertaking>) =>
  rows[0]?.focus ? (
    <span className="inline-flex items-center gap-2">
      <Star aria-hidden className="size-4 text-warning" />
      {label}
    </span>
  ) : (
    label
  )

/** The undertakings in focus stand in wider tiles, so their descriptions have room. */
const focusTileWidth = ({key}: DataTableGroupLabelContext<Undertaking>) => (key === 'true' ? '26rem' : undefined)

const statusTone = (undertaking: Undertaking) => STATUS_OPTIONS.find(option => option.value === undertaking.status)?.tone

const inFocus = (undertaking: Undertaking) => undertaking.focus

/** The group in focus without an undertaking says how one gets there. */
const focusGroupEmpty = () => 'Noch kein Vorhaben im Fokus. Ein Vorhaben kommt über „In den Fokus nehmen“ in seinem Menü hierher.'

/** What each of the two groups is. */
const focusGroupDescription = ({rows}: DataTableGroupLabelContext<Undertaking>) =>
  rows[0]?.focus ? 'Daran wird in diesem Quartal zuerst gearbeitet.' : 'Laufen mit, wenn Zeit bleibt.'

/** The undertakings of a group that run and that are planned, each as a small count. */
function statusSummary({rows}: DataTableGroupLabelContext<Undertaking>) {
  return STATUS_OPTIONS.filter(option => option.value !== 'done').map(option => {
    const count = rows.filter(undertaking => undertaking.status === option.value).length
    return count > 0 ? (
      <Badge key={option.value} compact tone={option.tone}>
        {count} {option.value === 'active' ? 'laufen' : 'geplant'}
      </Badge>
    ) : null
  })
}

export interface VorhabenProps {
  /** Overrides options of the collection, e.g. the snapshot kept in the address or the id its saved views are stored under. */
  options?: Partial<UseCollectionOptions<Undertaking>>
  /** Opens an undertaking, from a click on its tile. Default: a toast that names it. */
  onOpen?: (undertaking: Undertaking) => void
}

/** The page in the frame of the application. The frame provides language and tooltips, so the page reads them like a page of an app does. */
export function Vorhaben(props: VorhabenProps) {
  return (
    <ExampleFrame currentPath="/vorhaben" crumbs={[{label: 'Vorhaben'}]}>
      <VorhabenPage {...props} />
    </ExampleFrame>
  )
}

function VorhabenPage({options, onOpen = openUndertaking}: VorhabenProps) {
  const [items, setItems] = useState(initialUndertakings)
  const locale = useUiLocale()
  const collectionId = options?.id ?? 'undertakings'
  const [userViews, setUserViews] = useLocalStorageViews(collectionId)
  const collection = useCollection<Undertaking>({
    id: collectionId,
    fields: undertakingFields,
    rows: items,
    getRowId: getUndertakingId,
    views: undertakingViews,
    userViews,
    onUserViewsChange: setUserViews,
    defaults: undertakingDefaults,
    viewTypes: VIEW_TYPES,
    today: TODAY,
    ...options,
  })

  const handlers = useMemo<UndertakingHandlers>(
    () => ({
      update: (undertaking, patch) => setItems(current => current.map(entry => (entry.id === undertaking.id ? {...entry, ...patch} : entry))),
    }),
    [],
  )
  const rowActions = useCallback((undertaking: Undertaking) => undertakingRowActions(undertaking, handlers), [handlers])
  const groupedByFocus = collection.state.grouping === 'focus'
  const content = useMemo(
    () => ({
      tiles: (
        <CollectionTiles<Undertaking>
          aria-label="Vorhaben"
          minTileWidth="19rem"
          // Under a group the title of a tile stands one level below the heading of the group; only the group in focus shows descriptions.
          renderTile={(undertaking, {group}) => (
            <UndertakingTile undertaking={undertaking} titleAs={group === null ? 'h3' : 'h4'} showDescription={!groupedByFocus || undertaking.focus} />
          )}
          groupTileWidth={groupedByFocus ? focusTileWidth : undefined}
          tileTone={statusTone}
          tileEmphasis={groupedByFocus ? undefined : inFocus}
          alwaysGroups={groupedByFocus ? ['true'] : undefined}
          groupEmpty={groupedByFocus ? focusGroupEmpty : undefined}
          groupLabel={groupedByFocus ? focusGroupLabel : undefined}
          groupDescription={groupedByFocus ? focusGroupDescription : undefined}
          groupSummary={statusSummary}
        />
      ),
    }),
    [groupedByFocus],
  )

  // Header line and tiles count all undertakings, whatever the list is filtered by.
  const withStatus = (status: UndertakingStatus) => items.filter(undertaking => undertaking.status === status).length
  const tasks = items.reduce((total, undertaking) => total + openTasks(undertaking), 0)
  const progress = items.length > 0 ? items.reduce((total, undertaking) => total + undertaking.progress, 0) / items.length : 0

  return (
    <ListPage<Undertaking>
      title="Vorhaben"
      description={`${items.length} Vorhaben · ${tasks} offene Aufgaben · Fortschritt im Schnitt ${formatPercent(progress, {locale})}`}
      actions={undertakingPageActions}
      collection={collection}
      intro={
        <Grid columns={{base: 2, lg: 4}} gap="md">
          <KpiTile label="Alle" value={items.length} sublabel="Vorhaben" sparklineValues={history(items.length, [4, 2, 2, 1, 0])} filter={{field: 'status'}} />
          <KpiTile
            label="Läuft"
            value={withStatus('active')}
            sublabel="in Arbeit"
            tone="success"
            sparklineValues={history(withStatus('active'), [3, 3, 1, 2, 0])}
            filter={{field: 'status', value: 'active'}}
          />
          <KpiTile
            label="Geplant"
            value={withStatus('planning')}
            sublabel="in Vorbereitung"
            sparklineValues={history(withStatus('planning'), [2, 1, 2, 1, 0])}
            filter={{field: 'status', value: 'planning'}}
          />
          <KpiTile label="Abgeschlossen" value={withStatus('done')} sublabel="in diesem Jahr" variant="muted" filter={{field: 'status', value: 'done'}} />
        </Grid>
      }
      content={content}
      rowActions={rowActions}
      onRowOpen={onOpen}
      searchPlaceholder="Vorhaben durchsuchen"
      countIn="toolbar"
    />
  )
}
