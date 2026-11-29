import {useMemo} from 'react'
import {useCollectionContext} from '../../hooks/collection-context'
import type {FieldDefinition} from '../../lib/fields'
import type {RowFormSpec} from './types'

/** The row form of a content component bound to a collection, its fields defaulting to the collection's. */
export function useRowForm<Row>(spec: RowFormSpec<Row> | undefined): (RowFormSpec<Row> & {fields: readonly FieldDefinition<Row>[]}) | undefined {
  const {fields} = useCollectionContext<Row>()
  return useMemo(() => (spec === undefined ? undefined : {...spec, fields: spec.fields ?? fields}), [spec, fields])
}
