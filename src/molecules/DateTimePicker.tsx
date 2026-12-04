'use client'

// DateTimePicker — an instant as a day and a time of day: a `DatePicker` and a
// `TimeField` side by side. The value is ISO 8601 (`2026-05-20T14:30:00Z`); the
// day and the time are shown and entered in `timeZone`, else in the user's zone
// from `UiI18nProvider`, else in the runtime's.
//
// A change of either part reports the whole instant once: a day keeps the time
// (a day without a time gets `defaultTime`), a time keeps the day (a time without
// a day falls on today). Clearing the day clears the value.
//
// Server and browser may stand in different zones: an app that renders on the
// server passes `timeZone` here or to `UiI18nProvider`.

import type {ReactNode} from 'react'
import {useLabels, useUiTimeZone} from '../i18n/context'
import {cn} from '../lib/cn'
import {isoDay, startOfIsoDay} from '../lib/date-presets'
import {zonedDayOf, zonedInstantOf, zonedTimeOf} from '../lib/datetime'
import {CONTROL_SIZE} from '../lib/variants'
import {DatePicker, type DatePickerSize} from '../atoms/DatePicker'
import {TimeField} from '../atoms/TimeField'

export interface DateTimePickerLabels {
  /** Accessible name of the time input; with an `aria-label` it follows that name. */
  time: string
  /** Accessible name of the clear button in the day's trigger. */
  clear: string
}

const defaultLabels: DateTimePickerLabels = {
  time: 'Time',
  clear: 'Clear date',
}

export interface DateTimePickerProps {
  /** An instant in ISO 8601, e.g. `2026-05-20T14:30:00Z`, or `null`. */
  value: string | null
  /** Receives the instant in UTC to the minute (`2026-05-20T14:30:00Z`), or `null` when the day is cleared. */
  onChange: (value: string | null) => void
  /** IANA name of the zone the day and the time are shown and entered in. Default: the user's. */
  timeZone?: string
  /** The day that counts as today: the today marker, the month of an empty calendar, the day of a time without a day. */
  referenceDate?: Date
  /** The time a day chosen without a time gets, as `HH:mm`. Default `00:00`. */
  defaultTime?: string
  /** Minutes the time changes by with ArrowUp and ArrowDown. Default 15. */
  step?: number
  /** A clear button in the day's trigger. */
  allowClear?: boolean
  /** No `size`: the width of the place, the height of a field. `lg`: 40 px. `md`: 30 px and `sm`: 26 px, both as wide as the content. */
  size?: DatePickerSize
  /** Content below the calendar, e.g. the actions of a field; `close` closes the popover. */
  footer?: (close: () => void) => ReactNode
  /** Shown in the day's trigger without a value. */
  placeholder?: ReactNode
  /** The day is due, today or late: the day's trigger takes the amber of a due field. */
  due?: boolean
  /** A short word after the day in its trigger, such as how far it is from today. */
  note?: ReactNode
  disabled?: boolean
  /** Id of the day's trigger, which a label points at. Default: the id of the surrounding `FormField`. */
  id?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean | 'true' | 'false'
  className?: string
  labels?: Partial<DateTimePickerLabels>
}

// Wide enough for `hh:mm` and `00:00` with the padding of the size.
const TIME_WIDTH = {default: 'w-[5.5rem]', sm: 'w-16'}

export function DateTimePicker({
  value,
  onChange,
  timeZone: givenTimeZone,
  referenceDate,
  defaultTime = '00:00',
  step,
  allowClear,
  size,
  footer,
  placeholder,
  due,
  note,
  disabled,
  id,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  className,
  labels,
}: DateTimePickerProps) {
  const l = useLabels('dateTimePicker', defaultLabels, labels)
  const providerTimeZone = useUiTimeZone()
  const timeZone = givenTimeZone ?? providerTimeZone
  const day = zonedDayOf(value, timeZone)
  const time = zonedTimeOf(value, timeZone)
  const invalid = ariaInvalid === true || ariaInvalid === 'true'

  const todayIn = () => (referenceDate !== undefined ? isoDay(referenceDate) : (zonedDayOf(new Date(), timeZone) ?? isoDay(new Date())))

  const changeDay = (next: string | null) => {
    if (next === null) {
      onChange(null)
      return
    }
    onChange(zonedInstantOf(next, time ?? defaultTime, timeZone))
  }

  const changeTime = (next: string | null) => {
    if (next === null && day === null) return
    onChange(zonedInstantOf(day ?? todayIn(), next ?? defaultTime, timeZone))
  }

  const small = size === 'sm' || size === 'md'
  return (
    <div
      data-slot="date-time-picker"
      role="group"
      aria-label={ariaLabel}
      className={cn('flex min-w-0 max-w-full items-center', small ? 'inline-flex gap-1.5' : 'w-full gap-2', className)}
    >
      <div className={cn('min-w-0', !small && 'flex-1')}>
        <DatePicker
          data-slot="date-time-day"
          id={id}
          aria-label={ariaLabel}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
          size={size}
          className="min-w-0 max-w-full"
          value={day}
          referenceDate={referenceDate ?? startOfIsoDay(todayIn())}
          allowClear={allowClear}
          placeholder={placeholder}
          due={due}
          note={note}
          disabled={disabled}
          footer={footer}
          labels={{clear: l.clear}}
          onChange={changeDay}
        />
      </div>
      <TimeField
        aria-label={ariaLabel === undefined ? l.time : `${ariaLabel}, ${l.time}`}
        className={cn('shrink-0', small ? TIME_WIDTH.sm : TIME_WIDTH.default, size !== undefined && CONTROL_SIZE[size].height)}
        value={time}
        step={step}
        disabled={disabled}
        invalid={invalid}
        onChange={changeTime}
      />
    </div>
  )
}
