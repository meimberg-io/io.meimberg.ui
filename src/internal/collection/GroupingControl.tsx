'use client'

// The grouping above a list (R-09, E-12), a segment group of the views' form: the caption "Group by", then "None" and one segment per field the collection
// may be grouped by, as a segment group at the right of the views. The segments show their labels only, the caption
// before them; `compact`, which the view bar sets so the views keep their room, drops the caption and shows an icon
// by the kind of each field, named by its label. A collection with more groupable fields than a segment group holds
// (`MAX_GROUP_SEGMENTS`) keeps the choice in the display menu, as one without groupable fields has none.

import type {KeyboardEvent} from 'react'
import {useCollectionContext} from '../../hooks/collection-context'
import {SEGMENT_SM, SEGMENT_TRACK_SM} from '../segment-form'
import {useLabels} from '../../i18n/context'
import {cn} from '../../lib/cn'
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

export function GroupingControl<Row>({className, compact = false}: {className?: string; compact?: boolean}) {
  const collection = useCollectionContext<Row>()
  const l = useLabels('toolbar', defaultToolbarLabels)
  const fields = groupingSegmentFields(collection.fields)
  if (fields === null) return null
  const options = [
    {value: FLAT, label: l.groupFlat, ariaLabel: l.groupFlat, icon: List},
    // The segment shows the field; its accessible name keeps the preposition ("By context") and contains what it shows.
    ...fields.map(field => ({value: field.id, label: field.label, ariaLabel: fillLabel(l.groupBy, {field: field.label}), icon: groupIconOf(field)})),
  ]
  const value = collection.state.grouping ?? FLAT
  const choose = (next: string) => collection.setGrouping(next === FLAT ? null : next)
  const move = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
    if (step === 0) return
    event.preventDefault()
    const next = (index + step + options.length) % options.length
    choose(options[next]!.value)
    const radios = event.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[role="radio"]')
    radios?.[next]?.focus()
  }
  return (
    <div data-slot="grouping" className={cn('flex items-center gap-2', className)}>
      {!compact && (
        <span aria-hidden data-slot="grouping-caption" className="body-sm text-muted-foreground">
          {l.groupingCaption}
        </span>
      )}
      {/* The segments are as wide as their labels, as the tabs of the views beside them. */}
      <div role="radiogroup" aria-label={l.grouping} className={cn('flex items-center gap-0.5', SEGMENT_TRACK_SM)}>
        {options.map((option, index) => {
          const Icon = option.icon
          const on = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={option.ariaLabel}
              title={compact ? option.ariaLabel : undefined}
              tabIndex={on ? 0 : -1}
              data-value={option.value}
              className={cn(SEGMENT_CLASS, compact && 'px-2.5')}
              onClick={() => choose(option.value)}
              onKeyDown={event => move(event, index)}
            >
              {compact ? <Icon aria-hidden className="size-3.5" /> : option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const SEGMENT_CLASS = cn(
  'inline-flex h-8 shrink-0 cursor-pointer items-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
  SEGMENT_SM,
  'aria-checked:bg-card aria-checked:font-semibold aria-checked:text-foreground aria-checked:shadow-[var(--elev-card)]',
)
