'use client'

import {
  CollectionList,
  CollectionTable,
  ListPage,
  defineFields,
  toast,
  useCollection,
  type Action,
  type CollectionView,
  type RowActions,
} from '@meimberg/ui'
import { Check, List, Plus, Table2 } from '@meimberg/ui/icons'

interface ServiceRequest {
  id: string
  title: string
  status: 'new' | 'active' | 'done'
  team: string
  due: string
  /** Minutes. */
  estimate: number
}

const fields = defineFields<ServiceRequest>([
  { id: 'id', label: 'Nr.', type: 'text', width: 96 },
  { id: 'title', label: 'Titel', type: 'text', primary: true },
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'new', label: 'Neu', tone: 'neutral' },
      { value: 'active', label: 'In Arbeit', tone: 'primary' },
      { value: 'done', label: 'Erledigt', tone: 'success' },
    ],
  },
  {
    id: 'team',
    label: 'Team',
    type: 'select',
    options: [
      { value: 'desk', label: 'Service Desk' },
      { value: 'network', label: 'Netzwerk' },
    ],
  },
  { id: 'due', label: 'Fällig', type: 'date' },
  { id: 'estimate', label: 'Aufwand', type: 'duration', aggregate: 'sum' },
])

const rows: ServiceRequest[] = [
  { id: 'A-101', title: 'Toner im Empfang tauschen', status: 'new', team: 'desk', due: '2026-05-21', estimate: 15 },
  { id: 'A-102', title: 'Router im Lager aktualisieren', status: 'active', team: 'network', due: '2026-05-22', estimate: 90 },
  { id: 'A-103', title: 'Arbeitsplatz für neue Kollegin einrichten', status: 'active', team: 'desk', due: '2026-05-25', estimate: 120 },
  { id: 'A-104', title: 'Zugriff auf die Ablage zurücksetzen', status: 'done', team: 'desk', due: '2026-05-18', estimate: 20 },
  { id: 'A-105', title: 'WLAN im Besprechungsraum prüfen', status: 'new', team: 'network', due: '2026-05-27', estimate: 45 },
  { id: 'A-106', title: 'Lizenz der Zeichensoftware verlängern', status: 'done', team: 'desk', due: '2026-05-15', estimate: 30 },
]

const views: CollectionView[] = [
  { id: 'all', label: 'Alle', state: {}, pinnedFilters: ['status'] },
  {
    id: 'open',
    label: 'Offen',
    state: { filters: [{ field: 'status', operator: 'in', values: ['new', 'active'] }], grouping: 'team' },
    pinnedFilters: ['status', 'team'],
  },
]

const pageActions: Action[] = [{ id: 'create', label: 'Neue Anfrage', icon: Plus, run: () => void toast('Hier öffnet das Formular.') }]

function rowActions(request: ServiceRequest): RowActions {
  return {
    primary: {
      id: 'done',
      label: 'Erledigen',
      icon: Check,
      disabled: request.status === 'done' ? 'Schon erledigt' : false,
      run: () => void toast.success(`${request.id} erledigt`),
    },
  }
}

function bulkActions(requests: ServiceRequest[]): Action[] {
  return [{ id: 'done', label: 'Erledigen', icon: Check, run: () => void toast.success(`${requests.length} Anfragen erledigt`) }]
}

export default function RequestsPage() {
  const requests = useCollection({ id: 'requests', fields, rows, getRowId: request => request.id, views, viewTypes: ['table', 'list'] })

  return (
    <ListPage
      title="Anfragen"
      description="Eine Listenseite: Ansichten, Filter, Anzeige und Suche lesen dieselbe Sammlung."
      actions={pageActions}
      collection={requests}
      viewTypes={[
        { key: 'table', label: 'Tabelle', icon: Table2 },
        { key: 'list', label: 'Liste', icon: List },
      ]}
      rowActions={rowActions}
      bulkActions={bulkActions}
      searchPlaceholder="Anfragen durchsuchen"
      content={{
        table: <CollectionTable<ServiceRequest> pinned={['id']} />,
        list: (
          <CollectionList<ServiceRequest>
            renderRow={request => (
              <span className="flex min-w-0 items-baseline gap-3">
                <span className="caption text-muted-foreground">{request.id}</span>
                <span className="truncate font-medium">{request.title}</span>
              </span>
            )}
          />
        ),
      }}
    />
  )
}
