// What a table takes from its caller for the frame around it: the accessible
// name and the `data-*` attributes.

import type {DataTableLabels} from './labels'
import type {DataTableProps} from './types'

/** The `data-*` attributes of the props. */
export function dataAttributes(props: object): Record<string, string | number | boolean> {
  const result: Record<string, string | number | boolean> = {}
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('data-') && (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')) result[key] = value
  }
  return result
}

/** The accessible name of the table: `aria-labelledby`, else `aria-label`, else the region label. */
export function tableName<Row>(props: Pick<DataTableProps<Row>, 'aria-label' | 'aria-labelledby'>, labels: Pick<DataTableLabels, 'region'>) {
  const labelledBy = props['aria-labelledby']
  return {
    'aria-labelledby': labelledBy,
    'aria-label': labelledBy ? undefined : (props['aria-label'] ?? labels.region),
  }
}
