'use client'

// Date-range picker via Popover: a preset list next to a two-month range
// calendar (one month, presets above, on narrow screens). ESLint blocks
// `from '../ui/calendar'` imports outside the date atoms.
//
// - Value: `FieldDateRange` (ISO dates `YYYY-MM-DD`, `null` while open-ended).
// - A preset sets both dates and closes. In the calendar the first click sets
//   `from` (and clears `to`), the second sets `to` and closes; a second click
//   before `from` starts the range again.
// - The trigger shows `from – to` like `DatePicker`, or the label of the preset
//   the range equals.
// - "Today" is `referenceDate` (default `new Date()`); it feeds the presets and
//   the today marker. The week starts where the date locale says.

import {useMemo, useState} from 'react'
import type {ButtonHTMLAttributes, ReactNode} from 'react'
import {
  endOfMonth, endOfQuarter, endOfWeek, endOfYear, format, parseISO, startOfDay, startOfMonth, startOfQuarter,
  startOfWeek, startOfYear, subDays, subMonths, subWeeks,
} from 'date-fns'
import type {Day} from 'date-fns'
import {CalendarDays, X} from '../particles/icons'
import {Calendar} from '../ui/calendar'
import {Popover, PopoverContent, PopoverTrigger} from '../ui/popover'
import {cn} from '../lib/cn'
import {formatAbsoluteDate} from '../lib/datetime'
import type {FieldDateRange} from '../lib/fields'
import {useIsMobile} from '../hooks/use-mobile'
import {useFormFieldId} from '../molecules/FormField'
import {useDateLocale, useLabels, useUiLocale} from '../i18n/context'
import {pickerTriggerClass, type PickerSize} from './internal/pickerTrigger'

export type DateRangePickerSize = PickerSize

export interface DateRangePresetLabels {
  today: string
  thisWeek: string
  lastWeek: string
  thisMonth: string
  lastMonth: string
  thisQuarter: string
  thisYear: string
  last30Days: string
}

export interface DateRangePickerLabels extends DateRangePresetLabels {
  placeholder: string
  /** Accessible name of the clear button. */
  clear: string
  /** Accessible name of the preset list. */
  presets: string
  /** Accessible name of the popover. */
  dialog: string
  /** Added to the accessible name of the selected day buttons. */
  selected: string
}

const defaultLabels: DateRangePickerLabels = {
  placeholder: 'Pick a date range…',
  clear: 'Clear range',
  presets: 'Quick ranges',
  dialog: 'Date range',
  selected: 'selected',
  today: 'Today',
  thisWeek: 'This week',
  lastWeek: 'Last week',
  thisMonth: 'This month',
  lastMonth: 'Last month',
  thisQuarter: 'This quarter',
  thisYear: 'This year',
  last30Days: 'Last 30 days',
}

export interface DateRangePreset {
  id: string
  label: string
  /** The range this preset stands for, relative to `today` (start of the day). */
  range: (today: Date) => FieldDateRange
}

const ISO_DAY = 'yyyy-MM-dd'

function span(from: Date, to: Date): FieldDateRange {
  return {from: format(from, ISO_DAY), to: format(to, ISO_DAY)}
}

/**
 * The default presets: today, this week, last week, this month, last month,
 * this quarter, this year and the last 30 days (today and the 29 days before).
 * `weekStartsOn` sets the first day of the week (0 Sunday … 6 Saturday); default Monday.
 */
export function defaultDateRangePresets(labels: DateRangePresetLabels, weekStartsOn: Day = 1): DateRangePreset[] {
  const week = {weekStartsOn}
  return [
    {id: 'today', label: labels.today, range: today => span(today, today)},
    {id: 'thisWeek', label: labels.thisWeek, range: today => span(startOfWeek(today, week), endOfWeek(today, week))},
    {
      id: 'lastWeek',
      label: labels.lastWeek,
      range: today => {
        const previous = subWeeks(today, 1)
        return span(startOfWeek(previous, week), endOfWeek(previous, week))
      },
    },
    {id: 'thisMonth', label: labels.thisMonth, range: today => span(startOfMonth(today), endOfMonth(today))},
    {
      id: 'lastMonth',
      label: labels.lastMonth,
      range: today => {
        const previous = subMonths(today, 1)
        return span(startOfMonth(previous), endOfMonth(previous))
      },
    },
    {id: 'thisQuarter', label: labels.thisQuarter, range: today => span(startOfQuarter(today), endOfQuarter(today))},
    {id: 'thisYear', label: labels.thisYear, range: today => span(startOfYear(today), endOfYear(today))},
    {id: 'last30Days', label: labels.last30Days, range: today => span(subDays(today, 29), today)},
  ]
}

export interface DateRangePickerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'defaultValue' | 'onChange' | 'children' | 'type' | 'placeholder'> {
  value: FieldDateRange
  onChange: (next: FieldDateRange) => void
  /** Replaces the default presets; an empty list hides the preset column. */
  presets?: DateRangePreset[]
  /** The day that counts as today. Default `new Date()`. */
  referenceDate?: Date
  /** Lower bound (YYYY-MM-DD), inclusive. */
  min?: string
  /** Upper bound (YYYY-MM-DD), inclusive. */
  max?: string
  /** X button in the trigger that empties the range. Default true. */
  clearable?: boolean
  placeholder?: ReactNode
  disabled?: boolean
  /** Without `size` the trigger is full width and its height follows the density tier. `lg` 40 px, `sm` 32 px. */
  size?: DateRangePickerSize
  /** Opens the popover on mount. */
  defaultOpen?: boolean
  labels?: Partial<DateRangePickerLabels>
}

function parseDay(value: string | null | undefined): Date | undefined {
  if (!value) return undefined
  const parsed = parseISO(value)
  return Number.isNaN(parsed.getTime()) ? undefined : parsed
}

function noop() {}

function sameRange(a: FieldDateRange, b: FieldDateRange): boolean {
  return a.from === b.from && a.to === b.to
}

export function DateRangePicker({
  value,
  onChange,
  presets,
  referenceDate,
  min,
  max,
  clearable = true,
  placeholder,
  disabled,
  size,
  defaultOpen = false,
  labels,
  className,
  id: ownId,
  ...rest
}: DateRangePickerProps) {
  const contextId = useFormFieldId()
  const l = useLabels('dateRangePicker', defaultLabels, labels)
  const uiLocale = useUiLocale()
  const dateLocale = useDateLocale()
  const isMobile = useIsMobile()
  const [open, setOpen] = useState(defaultOpen)

  const today = startOfDay(referenceDate ?? new Date())
  const weekStartsOn = dateLocale.options?.weekStartsOn ?? 0
  const list = useMemo(() => presets ?? defaultDateRangePresets(l, weekStartsOn), [presets, l, weekStartsOn])
  const minDate = parseDay(min)
  const maxDate = parseDay(max)

  const from = parseDay(value.from)
  const to = parseDay(value.to)
  const hasValue = value.from !== null || value.to !== null
  const matching = hasValue ? list.find(preset => sameRange(preset.range(today), value)) : undefined

  const outOfBounds = (range: FieldDateRange) =>
    Boolean((minDate && range.from && parseISO(range.from) < minDate) || (maxDate && range.to && parseISO(range.to) > maxDate))

  const handleOpenChange = (next: boolean) => {
    if (next && disabled) return
    setOpen(next)
  }

  const choosePreset = (preset: DateRangePreset) => {
    const range = preset.range(today)
    if (outOfBounds(range)) return
    onChange(range)
    setOpen(false)
  }

  const handleDayClick = (day: Date) => {
    const iso = format(day, ISO_DAY)
    if (from && !to && day >= from) {
      onChange({from: value.from, to: iso})
      setOpen(false)
    } else {
      onChange({from: iso, to: null})
    }
  }

  const showClear = clearable && hasValue && !disabled
  const formatDay = (day: Date) => formatAbsoluteDate(day, 'list', uiLocale)
  const triggerText = !hasValue
    ? (placeholder ?? l.placeholder)
    : matching
      ? matching.label
      : `${from ? formatDay(from) : '…'} – ${to ? formatDay(to) : '…'}`

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      {/* The clear button is a sibling of the trigger: a button inside a button is not valid. */}
      <div className={cn('relative', size === 'sm' ? 'inline-flex' : 'flex')}>
        <PopoverTrigger
          {...rest}
          id={ownId ?? contextId}
          type="button"
          disabled={disabled}
          className={pickerTriggerClass(size, cn(showClear && 'pr-8', className))}
        >
          <CalendarDays width={14} height={14} className="text-muted-foreground shrink-0" aria-hidden="true" />
          <span className={cn('flex-1 truncate', !hasValue && 'text-muted-foreground')}>{triggerText}</span>
        </PopoverTrigger>
        {showClear && (
          <button
            type="button"
            aria-label={l.clear}
            onClick={() => onChange({from: null, to: null})}
            className="absolute right-2 top-1/2 inline-flex -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X width={14} height={14} aria-hidden="true" />
          </button>
        )}
      </div>
      <PopoverContent
        align="start"
        aria-label={l.dialog}
        className={cn('w-auto p-0 flex', isMobile ? 'flex-col' : 'flex-row')}
      >
        {list.length > 0 && (
          <div
            role="group"
            aria-label={l.presets}
            className={cn(
              'gap-1 p-2',
              isMobile ? 'grid grid-cols-2 border-b border-border' : 'flex w-44 shrink-0 flex-col border-r border-border',
            )}
          >
            {list.map(preset => {
              const range = preset.range(today)
              const presetDisabled = outOfBounds(range)
              const active = matching?.id === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={presetDisabled}
                  aria-pressed={active}
                  onClick={() => choosePreset(preset)}
                  className={cn(
                    'rounded-md px-2 py-1.5 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    'hover:bg-accent disabled:pointer-events-none disabled:opacity-40',
                    !presetDisabled && 'cursor-pointer',
                    active && 'bg-accent font-medium',
                  )}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>
        )}
        <Calendar
          mode="range"
          selected={from ? {from, to} : undefined}
          // The value alone decides what is highlighted: with an `onSelect` the calendar keeps no range of its own.
          // The click handler below turns the click into the next value.
          onSelect={noop}
          dayWords={{today: l.today, selected: l.selected}}
          defaultMonth={from ?? today}
          numberOfMonths={isMobile ? 1 : 2}
          today={today}
          onDayClick={handleDayClick}
          locale={dateLocale}
          disabled={[...(minDate ? [{before: minDate}] : []), ...(maxDate ? [{after: maxDate}] : [])]}
        />
      </PopoverContent>
    </Popover>
  )
}
