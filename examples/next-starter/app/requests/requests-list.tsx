'use client'

// The list in client mode with its state in the address: the page gets all
// rows, the collection filters, sorts and groups them, and `useUrlCollection`
// keeps view, filters, search, sorting and display in the query string. A
// reload or a copied link opens the same list.

import { useMemo } from 'react'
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
import { TODAY, getRequestId, requestDefaults, requestFields, requestViews, requests, type ServiceRequest } from './requests'

const VIEW_TYPES = ['table', 'list']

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

function bulkActions(selected: ServiceRequest[]): Action[] {
  return [{ id: 'done', label: 'Erledigen', icon: Check, run: () => void toast.success(`${selected.length} Anfragen erledigt`) }]
}

export function RequestsList() {
  const [userViews, setUserViews] = useLocalStorageViews('requests')
  // The address may name a view the user saved, so it reads the shipped views and the user's.
  const views = useMemo(() => [...requestViews, ...userViews], [userViews])
  const address = useUrlCollection({ fields: requestFields, views, defaults: requestDefaults, viewTypes: VIEW_TYPES })
  const collection = useCollection({
    id: 'requests',
    fields: requestFields,
    rows: requests,
    getRowId: getRequestId,
    views: requestViews,
    userViews,
    onUserViewsChange: setUserViews,
    defaults: requestDefaults,
    viewTypes: VIEW_TYPES,
    today: TODAY,
    ...address,
  })

  return (
    <ListPage
      title="Anfragen"
      description="Client-Betrieb: Ansicht, Filter, Suche und Sortierung stehen in der Adresse."
      actions={pageActions}
      collection={collection}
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
