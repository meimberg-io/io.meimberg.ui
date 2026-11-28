'use client'

// Auftragsliste — a list page (ST-01) in the variant "evaluation": a wide,
// dense table with the number pinned, hours, amounts and quotas coloured
// against their limits, grouped by order type with the sums of each group and
// of the whole list under the columns. A quota sums up as a ratio of sums.
//
// The page holds nothing about the list: views, filters, search, sorting,
// grouping, columns, column widths and density are the collection's.

import {CollectionTable, ListPage, useCollection, useLocalStorageViews, type UseCollectionOptions} from '../../index'
import {CURRENT_USER} from '../directory'
import {ExampleFrame} from '../frame'
import {TODAY} from '../today'
import {openOrder, orderPageActions, orderRowActions, orderToolbarActions} from './actions'
import {orders} from './data'
import {getOrderId, orderFields, type Order} from './fields'
import {OrderNumberCell} from './OrderCells'
import {orderDefaults, orderViews} from './views'

const CELLS = {id: OrderNumberCell}

const CONTENT = {
  table: <CollectionTable<Order> aria-label="Aufträge" pinned={['id']} cells={CELLS} />,
}

export interface AuftragslisteProps {
  /** Overrides options of the collection, e.g. the snapshot kept in the address or the id its saved views are stored under. */
  options?: Partial<UseCollectionOptions<Order>>
}

/** The page in the frame of the application. The frame provides language and tooltips, so the page reads them like a page of an app does. */
export function Auftragsliste(props: AuftragslisteProps) {
  return (
    <ExampleFrame currentPath="/auftraege" crumbs={[{label: 'Aufträge'}]}>
      <AuftragslistePage {...props} />
    </ExampleFrame>
  )
}

function AuftragslistePage({options}: AuftragslisteProps) {
  const collectionId = options?.id ?? 'orders'
  const [userViews, setUserViews] = useLocalStorageViews(collectionId)
  const collection = useCollection<Order>({
    id: collectionId,
    fields: orderFields,
    rows: orders,
    getRowId: getOrderId,
    views: orderViews,
    userViews,
    onUserViewsChange: setUserViews,
    defaults: orderDefaults,
    currentUser: CURRENT_USER,
    today: TODAY,
    viewCounts: true,
    ...options,
  })

  return (
    <ListPage<Order>
      title="Aufträge"
      description="Stunden, Beträge und Quoten je Auftrag."
      actions={orderPageActions}
      collection={collection}
      content={CONTENT}
      toolbarActions={orderToolbarActions}
      rowActions={orderRowActions}
      onRowOpen={openOrder}
      searchPlaceholder="Aufträge durchsuchen"
    />
  )
}
