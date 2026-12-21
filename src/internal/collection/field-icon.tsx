// The icon that stands for a field as a whole, by its role or kind: the segment of the grouping by that field and the
// well of its quick filter while nothing is chosen show the same one, so a field reads alike wherever it appears.

import {createElement} from 'react'
import {fieldRoleOf, type FieldDefinition} from '../../lib/fields'
import type {IconComponent} from '../../lib/variants'
import {CalendarDays, Flag, LayoutGrid, Layers, User} from '../../particles/icons'

/** The icon of a field: its own `icon`, else the grid of all contexts, a flag, a calendar, a person, else stacked layers. */
export function fieldIconOf<Row>(field: FieldDefinition<Row>): IconComponent {
  if (field.icon) return field.icon
  const role = fieldRoleOf(field)
  if (role === 'context') return LayoutGrid
  if (role === 'priority') return Flag
  if (role === 'due' || field.type === 'date' || field.type === 'datetime' || field.type === 'month') return CalendarDays
  if (field.type === 'person') return User
  return Layers
}

/** The icon of a field as an element, decorative. */
export function FieldIcon<Row>({field, className}: {field: FieldDefinition<Row>; className?: string}) {
  return createElement(fieldIconOf(field), {'aria-hidden': true, className})
}
