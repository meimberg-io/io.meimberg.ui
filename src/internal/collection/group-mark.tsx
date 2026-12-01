'use client'

// The mark before the label of a group header, the same in table, row list and
// tiles: the icon of the option the group stands for in its tone, else the dot
// of its tone, as the filters show the value; the picture of a person, or of a
// reference that has one. A group of any other value has none.
//
// A field with a role marks its groups by it (`FieldRole`): a context its tile,
// a priority the dot of its pressure, a due date grouped by `due` the time the
// group stands for (alert while late, clock for today, calendar beyond). The
// groups of late and of today's rows are loud: their head stands on the soft
// band of their pressure (`groupPressureOf`).

import type {ReactNode} from 'react'
import {Avatar} from '../../atoms/Avatar'
import {cn} from '../../lib/cn'
import {findFieldOption} from '../../lib/field-format'
import {dateGroupByOf, fieldRoleOf, type FieldDefinition, type FieldReference} from '../../lib/fields'
import type {Pressure} from '../../lib/visual-language'
import {ContextTile} from '../../particles/ContextTile'
import {CalendarDays, Clock, TriangleAlert} from '../../particles/icons'
import {initialsOf} from '../data-table/cell-format'
import {groupKeyValue} from '../data-table/group-key'
import type {GroupMark} from '../record-list/types'
import {contextMarkOf, PressureDot, priorityPressureOf} from '../role-value'
import {OptionMark} from './option-mark'

/** The icon of each group of a grouping by due date that has a date. */
const DUE_GROUP_ICONS = {overdue: TriangleAlert, today: Clock, thisWeek: CalendarDays, nextWeek: CalendarDays, later: CalendarDays} as const

/** The loud groups of a grouping by due date and their level of the pressure scale. */
const DUE_GROUP_PRESSURE: Partial<Record<string, Pressure>> = {overdue: 1, today: 2}

/** Whether the field is a due date grouped by how far its date is away. */
function groupsByDue<Row>(field: FieldDefinition<Row>): boolean {
  return fieldRoleOf(field) === 'due' && dateGroupByOf(field) === 'due'
}

/**
 * The level of the pressure scale the head of the group `key` stands on: late rows 1 and today's rows 2 of a due date
 * grouped by `due`; `undefined` for a quiet head.
 */
export function groupPressureOf<Row>(field: FieldDefinition<Row>, key: string): Pressure | undefined {
  return groupsByDue(field) ? DUE_GROUP_PRESSURE[key] : undefined
}

/** The mark of the group `key` of `field`, or `undefined` for a value without one. */
export function groupMarkOf<Row>(field: FieldDefinition<Row>, key: string, rows: readonly Row[] = []): GroupMark | undefined {
  if (groupsByDue(field)) {
    const icon = DUE_GROUP_ICONS[key as keyof typeof DUE_GROUP_ICONS]
    return icon === undefined ? undefined : {icon}
  }
  if (field.type !== 'select' && field.type !== 'reference' && field.type !== 'person') return undefined
  const known = groupKeyValue(field, key, rows)
  if (known === null || known.value === null) return undefined
  const context = contextMarkOf(field, field.type === 'select' ? findFieldOption(field, known.value) : known.value)
  if (context !== undefined) return {context}
  if (field.type === 'select') {
    const option = findFieldOption(field, known.value)
    const pressure = priorityPressureOf(field, option)
    if (pressure !== undefined) return {pressure}
    return option === undefined || (option.icon === undefined && option.tone === undefined && option.tint === undefined) ? undefined : {icon: option.icon, tone: option.tone, tint: option.tint}
  }
  const reference = known.value as FieldReference
  return field.type === 'person' || reference.imageUrl !== undefined ? {person: reference} : undefined
}

/** The mark of a group at the size of the header's text; a context's tile at 22 px. */
export function GroupMarkView({mark, className}: {mark: GroupMark | undefined; className?: string}): ReactNode {
  if (mark === undefined) return null
  if ('person' in mark) {
    const {person} = mark
    return (
      <span data-slot="group-mark" className={cn('inline-flex shrink-0', className)}>
        <Avatar size="xs" src={person.imageUrl} initials={initialsOf(person.label)} colorSeed={person.id} decorative className="size-4 text-[9px]" />
      </span>
    )
  }
  if ('context' in mark) {
    const {context} = mark
    return (
      <span data-slot="group-mark" className={cn('inline-flex shrink-0 items-center', className)}>
        <ContextTile tint={context.tint} label={context.label} initials={context.initials} imageUrl={context.imageUrl} size={22} decorative />
      </span>
    )
  }
  if ('pressure' in mark) {
    return (
      <span data-slot="group-mark" className={cn('inline-flex size-4 shrink-0 items-center justify-center', className)}>
        <PressureDot pressure={mark.pressure} />
      </span>
    )
  }
  if (mark.icon === undefined && mark.tone === undefined && mark.tint === undefined) return null
  return (
    <span data-slot="group-mark" className={cn('inline-flex shrink-0 items-center', className)}>
      <OptionMark icon={mark.icon} tone={mark.tone} tint={mark.tint} className="size-4" />
    </span>
  )
}
