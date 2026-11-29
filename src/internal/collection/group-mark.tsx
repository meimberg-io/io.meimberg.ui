'use client'

// The mark before the label of a group header, the same in table, row list and
// tiles: the icon of the option the group stands for in its tone, else the dot
// of its tone, as the filters show the value; the picture of a person, or of a
// reference that has one. A group of any other value has none.

import type {ReactNode} from 'react'
import {Avatar} from '../../atoms/Avatar'
import {cn} from '../../lib/cn'
import {findFieldOption} from '../../lib/field-format'
import type {FieldDefinition, FieldReference} from '../../lib/fields'
import {initialsOf} from '../data-table/cell-format'
import {groupKeyValue} from '../data-table/group-key'
import type {GroupMark} from '../record-list/types'
import {OptionMark} from './option-mark'

/** The mark of the group `key` of `field`, or `undefined` for a value without one. */
export function groupMarkOf<Row>(field: FieldDefinition<Row>, key: string, rows: readonly Row[] = []): GroupMark | undefined {
  if (field.type !== 'select' && field.type !== 'reference' && field.type !== 'person') return undefined
  const known = groupKeyValue(field, key, rows)
  if (known === null || known.value === null) return undefined
  if (field.type === 'select') {
    const option = findFieldOption(field, known.value)
    return option === undefined || (option.icon === undefined && option.tone === undefined) ? undefined : {icon: option.icon, tone: option.tone}
  }
  const reference = known.value as FieldReference
  return field.type === 'person' || reference.imageUrl !== undefined ? {person: reference} : undefined
}

/** The mark of a group at the size of the header's text. */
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
  if (mark.icon === undefined && mark.tone === undefined) return null
  return (
    <span data-slot="group-mark" className={cn('inline-flex shrink-0 items-center', className)}>
      <OptionMark icon={mark.icon} tone={mark.tone} className="size-4" />
    </span>
  )
}
