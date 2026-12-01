'use client'

// The grouping above a list (R-09, E-12): "Flat" and one segment per field the collection may be grouped by, as a
// segment group at the right of the views. Each segment has an icon by the kind of its field; below `md` only the
// icons stand, named by their label. A collection with more groupable fields than a segment group holds
// (`MAX_GROUP_SEGMENTS`) keeps the choice in the display menu, as one without groupable fields has none.

import {SegmentedControl} from '../../atoms/SegmentedControl'
import {useCollectionContext} from '../../hooks/collection-context'
import {useLabels} from '../../i18n/context'
import {fieldRoleOf, isGroupableField, type FieldDefinition} from '../../lib/fields'
import type {IconComponent} from '../../lib/variants'
import {CalendarDays, Flag, Layers, List, Square, User} from '../../particles/icons'
import {defaultToolbarLabels, fillLabel} from './labels'

/** The most fields the grouping above the list offers as segments; with more it stays in the display menu. */
const MAX_GROUP_SEGMENTS = 4

/** The fields the grouping above the list offers as segments; `null` when there is none, or too many for a segment group. */
export function groupingSegmentFields<Row>(fields: readonly FieldDefinition<Row>[]): FieldDefinition<Row>[] | null {
  const groupable = fields.filter(isGroupableField)
  return groupable.length === 0 || groupable.length > MAX_GROUP_SEGMENTS ? null : groupable
}

function groupIconOf<Row>(field: FieldDefinition<Row>): IconComponent {
  const role = fieldRoleOf(field)
  if (role === 'context') return Square
  if (role === 'priority') return Flag
  if (role === 'due' || field.type === 'date' || field.type === 'datetime' || field.type === 'month') return CalendarDays
  if (field.type === 'person') return User
  return Layers
}

const FLAT = ''

export function GroupingControl<Row>({className}: {className?: string}) {
  const collection = useCollectionContext<Row>()
  const l = useLabels('toolbar', defaultToolbarLabels)
  const fields = groupingSegmentFields(collection.fields)
  if (fields === null) return null
  const options = [
    {value: FLAT, label: <span className="hidden md:inline">{l.groupFlat}</span>, ariaLabel: l.groupFlat, icon: List},
    ...fields.map(field => {
      // The segment shows the field; its accessible name keeps the preposition ("By context") and contains what it shows.
      return {value: field.id, label: <span className="hidden md:inline">{field.label}</span>, ariaLabel: fillLabel(l.groupBy, {field: field.label}), icon: groupIconOf(field)}
    }),
  ]
  return (
    <div data-slot="grouping" className={className}>
      <SegmentedControl
        size="xs"
        aria-label={l.grouping}
        value={collection.state.grouping ?? FLAT}
        options={options}
        onChange={next => collection.setGrouping(next === FLAT ? null : next)}
      />
    </div>
  )
}
