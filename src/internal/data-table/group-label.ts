import {NO_GROUP_KEY, formatGroupLabel} from '../../lib/collection-rows'
import {formatFieldText} from '../../lib/field-format'
import type {FieldDefinition} from '../../lib/fields'
import type {CellFormatOptions} from './cell-format'
import {groupKeyValue} from './group-key'
import type {GroupModel} from './list-model'
import type {DataTableGroupLabelContext} from './types'

/**
 * The label of a group header: the server's label, or `formatGroupLabel` of `lib/collection-rows` for the group's
 * key. A group without rows reads its value from the key, e.g. the label of an option.
 */
export function defaultGroupLabel<Row>(
  field: FieldDefinition<Row>,
  group: GroupModel<Row>,
  format: CellFormatOptions,
  noValueLabel: string,
): string {
  if (group.label !== undefined) return group.label
  const options = {...format, labels: {...format.labels, noValue: noValueLabel}}
  if (group.rows.length === 0 && group.key !== NO_GROUP_KEY) {
    const known = groupKeyValue(field, group.key)
    if (known !== null) return formatFieldText(field, known.value, options)
  }
  return formatGroupLabel(field, group.key, group.rows, options)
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
