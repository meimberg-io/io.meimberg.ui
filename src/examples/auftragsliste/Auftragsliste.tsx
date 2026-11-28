'use client'

// Auftragsliste — a list page (ST-01) in the variant "evaluation": a wide,
// dense table with number and title pinned, hours, amounts and quotas with
// thresholds, grouped by order type with sums per group and in the footer.
//
// The page holds nothing about the list: views, filters, search, sorting,
// grouping, columns and density are the collection's.

import {CollectionTable, ListPage, useCollection, useLocalStorageViews, type UseCollectionOptions} from '../../index'
import {DURATION_FORMAT} from '../display'
import {ExampleFrame} from '../frame'
import {TODAY} from '../today'
import {openOrder, orderPageActions, orderRowActions, orderToolbarActions} from './actions'
import {orders} from './data'
import {getOrderId, orderFields, type Order} from './fields'
import {orderDefaults, orderViews} from './views'

const DISPLAY_OPTIONS = [DURATION_FORMAT]

const CONTENT = {
  table: <CollectionTable<Order> aria-label="Aufträge" pinned={['id', 'title']} maxHeight={640} />,
}

export interface AuftragslisteProps {
  /** Overrides options of the collection, e.g. the snapshot kept in the address or the id its saved views are stored under. */
  options?: Partial<UseCollectionOptions<Order>>
}

export function Auftragsliste({options}: AuftragslisteProps) {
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
    today: TODAY,
    ...options,
  })

  return (
    <ExampleFrame currentPath="/auftraege" crumbs={[{label: 'Aufträge'}]}>
      <ListPage<Order>
        title="Aufträge"
        description="Stunden, Beträge und Quoten je Auftrag."
        actions={orderPageActions}
        collection={collection}
        content={CONTENT}
        displayOptions={DISPLAY_OPTIONS}
        toolbarActions={orderToolbarActions}
        rowActions={orderRowActions}
        onRowOpen={openOrder}
        searchPlaceholder="Aufträge durchsuchen"
      />
    </ExampleFrame>
  )
}
