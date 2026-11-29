'use client'

// EventMarker — who an event of a history or an activity comes from, as a
// circle of one size: a person with their picture or initials, coloured as
// `Avatar` colours them; the system with the glyph of its origin on a quiet
// surface, e.g. the mail a task was created from. A system actor is never a
// lone letter.
//
// The initials are drawn rather than written, so they are no text of a control
// the marker sits in (WCAG 2.5.3, label in name).

import {Avatar as AvatarRoot, AvatarFallback, AvatarImage} from '../ui/avatar'
import {avatarColorsOf} from '../lib/avatar-colors'
import {cn} from '../lib/cn'
import type {FieldReference} from '../lib/fields'
import type {IconComponent} from '../lib/variants'
import {initialsOf} from '../internal/data-table/cell-format'

/** 24 beside an event, 20 in running text. */
export type EventMarkerSize = 20 | 24

/** The person an event comes from; a `reference` or `person` value fits. `id` keeps the colour the person has elsewhere. */
export type EventMarkerPerson = Pick<FieldReference, 'label' | 'imageUrl'> & {id?: string}

export interface EventMarkerProps {
  /** The person the event comes from. Wins over `icon`. */
  person?: EventMarkerPerson
  /** The glyph of the origin of an event without a person, e.g. a mail. */
  icon?: IconComponent
  /** Who or what the event comes from: the accessible name and tooltip. */
  label: string
  /** Default 24. */
  size?: EventMarkerSize
  /** The marker stands beside the name it stands for: hidden from assistive technology, no tooltip. */
  decorative?: boolean
  className?: string
}

const SIZE_CLASS: Record<EventMarkerSize, string> = {
  20: 'size-5 text-[9px]',
  24: 'size-6 text-[10px]',
}

export function EventMarker({person, icon: Glyph, label, size = 24, decorative = false, className}: EventMarkerProps) {
  const a11y = {
    role: decorative ? undefined : 'img',
    'aria-label': decorative ? undefined : label,
    'aria-hidden': decorative || undefined,
    title: decorative ? undefined : label,
  }
  if (person !== undefined) {
    const initials = initialsOf(person.label)
    return (
      <AvatarRoot {...a11y} data-slot="event-marker" data-kind="person" className={cn('inline-flex rounded-full font-semibold select-none', SIZE_CLASS[size], className)}>
        {person.imageUrl ? <AvatarImage src={person.imageUrl} alt="" className="object-cover" /> : null}
        <AvatarFallback style={avatarColorsOf(person.id ?? person.label)}>
          <span data-initials={initials} aria-hidden className="before:content-[attr(data-initials)]" />
        </AvatarFallback>
      </AvatarRoot>
    )
  }
  return (
    <span
      {...a11y}
      data-slot="event-marker"
      data-kind="system"
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full border border-border bg-surface-2 text-muted-foreground', SIZE_CLASS[size], className)}
    >
      {Glyph !== undefined && <Glyph aria-hidden className="size-3" />}
    </span>
  )
}
