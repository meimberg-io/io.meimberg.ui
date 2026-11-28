import {getFieldValue, type FieldDefinition} from '../../lib/fields'
import {formatFieldText, type CellFormatOptions} from './cell-format'
import {NO_GROUP_KEY, type GroupModel} from './list-model'

/** The label of a group header: the server's label, or the field's text for the group's value. */
export function defaultGroupLabel<Row>(
  field: FieldDefinition<Row>,
  group: GroupModel<Row>,
  format: CellFormatOptions,
  noValueLabel: string,
): string {
  if (group.label !== undefined) return group.label
  if (group.key === NO_GROUP_KEY || group.rows.length === 0) return noValueLabel
  return formatFieldText(field, getFieldValue(field, group.rows[0]!), format)
}
