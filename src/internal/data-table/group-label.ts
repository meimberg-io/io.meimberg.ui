import {formatGroupLabel} from '../../lib/collection-rows'
import type {FieldDefinition} from '../../lib/fields'
import type {CellFormatOptions} from './cell-format'
import type {GroupModel} from './list-model'
import type {DataTableGroupLabelContext} from './types'

/** The label of a group header: the server's label, or `formatGroupLabel` of `lib/collection-rows` for the group's key. */
export function defaultGroupLabel<Row>(
  field: FieldDefinition<Row>,
  group: GroupModel<Row>,
  format: CellFormatOptions,
  noValueLabel: string,
): string {
  if (group.label !== undefined) return group.label
  return formatGroupLabel(field, group.key, group.rows, {...format, labels: {...format.labels, noValue: noValueLabel}})
}

/** What the renderers of a group header receive: the field, the key, the rows and the default label. */
export function groupContextOf<Row>(
  field: FieldDefinition<Row>,
  group: GroupModel<Row>,
  format: CellFormatOptions,
  noValueLabel: string,
): DataTableGroupLabelContext<Row> {
  return {field, key: group.key, rows: group.rows, label: defaultGroupLabel(field, group, format, noValueLabel)}
}
