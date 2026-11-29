'use client'

// The list in client mode with its state in the address: the page gets all
// rows, the collection filters, sorts and groups them, and `useUrlCollection`
// keeps view, filters, search, sorting and display in the query string. A
// reload or a copied link opens the same list.
//
// A row is a link to the record page (`rowHref`): a click opens it, Cmd/Ctrl-
// click or the middle button in a new tab. The link carries the list's address
// in `from`, so the record page pages through the list as it stands and leads
// back to it.

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  CollectionList,
  CollectionTable,
  ListPage,
  toast,
  useCollection,
  useLocalStorageViews,
  type Action,
  type RowActions,
} from '@meimberg/ui'
import { Check, List, Plus, Table2 } from '@meimberg/ui/icons'
import { useUrlCollection } from '@meimberg/ui/next'
import { REQUEST_VIEW_TYPES, TODAY, getRequestId, requestDefaults, requestFields, requestViews, type ServiceRequest } from './requests'

const pageActions: Action[] = [{ id: 'create', label: 'Neue Anfrage', icon: Plus, href: '/requests/new', create: true }]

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

function bulkActions(selected: ServiceRequest[]): Action[] {
  return [{ id: 'done', label: 'Erledigen', icon: Check, run: () => void toast.success(`${selected.length} Anfragen erledigt`) }]
}

export function RequestsList({ rows }: { rows: ServiceRequest[] }) {
  const query = useSearchParams()?.toString() ?? ''
  const requestHref = (request: ServiceRequest) => `/requests/${request.id}?from=${encodeURIComponent(query)}`
  const [userViews, setUserViews] = useLocalStorageViews('requests')
  // Both hooks read one configuration, so they resolve the same views with the same defaults.
  const config = { fields: requestFields, views: requestViews, userViews, defaults: requestDefaults, viewTypes: REQUEST_VIEW_TYPES }
  const address = useUrlCollection(config)
  const collection = useCollection({
    ...config,
    id: 'requests',
    rows,
    getRowId: getRequestId,
    onUserViewsChange: setUserViews,
    today: TODAY,
    ...address,
  })

  return (
    <ListPage
      title="Anfragen"
      description="Client-Betrieb: Ansicht, Filter, Suche und Sortierung stehen in der Adresse. Eine Zeile ist ein Verweis auf die Anfrage."
      actions={pageActions}
      linkComponent={Link}
      collection={collection}
      rowHref={requestHref}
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
