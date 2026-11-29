// What the cells of the table format with: the public functions of
// `lib/field-format` under the names the table uses, and the format options
// of a table, whose labels are complete.

import type {GroupRowsLabels} from '../../lib/collection-rows'
import type {FieldFormatOptions} from '../../lib/field-format'
import type {DataTableLabels} from './labels'

export {
  fieldFilesOf,
  findFieldOption as findOption,
  formatFieldAggregate as formatAggregate,
  formatFieldText,
  isMissingFieldValue as isMissingValue,
  richTextValueText,
} from '../../lib/field-format'

export interface CellFormatOptions extends FieldFormatOptions {
  /** Yes and no of boolean fields; with the labels of the date groups a group header reads in the app's language. */
  labels: Pick<DataTableLabels, 'yes' | 'no'> & Partial<GroupRowsLabels>
  /** The user's day a due date reads against (`role: 'due'`). Default: that of the collection, else the runtime's. */
  today?: Date
}

export function initialsOf(label: string): string {
  const words = label.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  const first = words[0]!
  const last = words.length > 1 ? words[words.length - 1]! : ''
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
}
