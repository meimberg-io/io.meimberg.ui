'use client'

// Month picker via Popover: a year header with previous/next buttons and a 4×3
// grid of month names from the date locale.
//
// - Value: `YYYY-MM` or null; `min`/`max` use the same format, inclusive.
// - The trigger shows month and year formatted with `useDateLocale()`.
// - Keyboard in the grid (roving tabindex): arrows move by month (left/right)
//   and by row (up/down), crossing into the neighbouring year; PageUp/PageDown
//   change the year; Enter and Space select.
// - "Today" is `referenceDate` (default `new Date()`): it marks the current
//   month and gives the year when there is no value.

import {useEffect, useRef, useState} from 'react'
import type {ButtonHTMLAttributes, KeyboardEvent, ReactNode} from 'react'
import {format} from 'date-fns'
import {CalendarDays, ChevronDown, ChevronLeft, ChevronRight, X} from '../particles/icons'
import {Popover, PopoverContent, PopoverTrigger} from '../ui/popover'
import {cn} from '../lib/cn'
import {useFormFieldId} from '../hooks/form-field-context'
import {useDateLocale, useLabels} from '../i18n/context'
import {isCompactPicker, pickerTriggerClass, type PickerSize} from './internal/pickerTrigger'
import {usePickerTriggerName} from './internal/pickerTriggerName'

export type MonthPickerSize = PickerSize

export interface MonthPickerLabels {
  placeholder: string
  /** Accessible name of the clear button. */
  clear: string
  previousYear: string
  nextYear: string
  /** Accessible name of the popover. */
  dialog: string
}

const defaultLabels: MonthPickerLabels = {
  placeholder: 'Pick a month…',
  clear: 'Clear month',
  previousYear: 'Previous year',
  nextYear: 'Next year',
  dialog: 'Month',
}

export interface MonthPickerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'defaultValue' | 'onChange' | 'children' | 'type' | 'placeholder'> {
  /** `YYYY-MM` or null. */
  value: string | null
  onChange: (next: string | null) => void
  /** Lower bound (`YYYY-MM`), inclusive. */
  min?: string
  /** Upper bound (`YYYY-MM`), inclusive. */
  max?: string
  /** X button in the trigger that calls `onChange(null)`. Default true. */
  clearable?: boolean
  placeholder?: ReactNode
  disabled?: boolean
  /** Without `size` the trigger is full width and has the height of a field. `lg` 40 px, `md` 30 px, `sm` 26 px as a chip. */
  size?: MonthPickerSize
  /** The day that counts as today. Default `new Date()`. */
  referenceDate?: Date
  /** Opens the popover on mount. */
  defaultOpen?: boolean
  /** Content below the picker, e.g. the actions of a field; `close` closes the popover. */
  footer?: (close: () => void) => ReactNode
  labels?: Partial<MonthPickerLabels>
}

interface YearMonth {
  year: number
  /** 0–11 */
  month: number
}

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/

function parseYearMonth(value: string | null | undefined): YearMonth | null {
  const match = value ? MONTH_PATTERN.exec(value) : null
  return match ? {year: Number(match[1]), month: Number(match[2]) - 1} : null
}

function toKey({year, month}: YearMonth): string {
  return `${String(year).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}`
}

/** Moves by `delta` months, carrying over into the neighbouring years. */
function shiftMonths({year, month}: YearMonth, delta: number): YearMonth {
  const index = year * 12 + month + delta
  return {year: Math.floor(index / 12), month: ((index % 12) + 12) % 12}
}

export function MonthPicker({
  value,
  onChange,
  min,
  max,
  clearable = true,
  placeholder,
  disabled,
  size,
  referenceDate,
  defaultOpen = false,
  footer,
  labels,
  className,
  id: ownId,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...rest
}: MonthPickerProps) {
  const contextId = useFormFieldId()
  const l = useLabels('monthPicker', defaultLabels, labels)
  const dateLocale = useDateLocale()
  const [open, setOpen] = useState(defaultOpen)
  const gridRef = useRef<HTMLDivElement>(null)
  const refocusRef = useRef(false)

  const reference = referenceDate ?? new Date()
  const todayKey = toKey({year: reference.getFullYear(), month: reference.getMonth()})
  const selected = parseYearMonth(value)
  const minKey = parseYearMonth(min) ? min : undefined
  const maxKey = parseYearMonth(max) ? max : undefined
  const start = (): YearMonth => selected ?? {year: reference.getFullYear(), month: reference.getMonth()}
  // The month that holds the roving tabindex; its year is the one on display.
  const [cursor, setCursor] = useState<YearMonth>(start)

  const isDisabled = (ym: YearMonth) => {
    const key = toKey(ym)
    return Boolean((minKey && key < minKey) || (maxKey && key > maxKey))
  }
  const monthName = (ym: YearMonth, pattern: string) => format(new Date(ym.year, ym.month, 1), pattern, {locale: dateLocale})

  const handleOpenChange = (next: boolean) => {
    if (next && disabled) return
    setOpen(next)
    if (next) setCursor(start())
  }

  const select = (ym: YearMonth) => {
    if (isDisabled(ym)) return
    onChange(toKey(ym))
    setOpen(false)
  }

  const moveCursor = (next: YearMonth) => {
    refocusRef.current = true
    setCursor(next)
  }

  // Focus follows the cursor after a keyboard move.
  useEffect(() => {
    if (!refocusRef.current) return
    refocusRef.current = false
    gridRef.current?.querySelector<HTMLElement>(`[data-month="${toKey(cursor)}"]`)?.focus()
  }, [cursor])

  const handleGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const deltas: Record<string, number> = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4, PageUp: -12, PageDown: 12}
    const delta = deltas[event.key]
    if (delta === undefined) return
    event.preventDefault()
    moveCursor(shiftMonths(cursor, delta))
  }

  const showClear = clearable && selected !== null && !disabled
  const triggerText = selected ? monthName(selected, 'LLLL yyyy') : (placeholder ?? l.placeholder)
  const name = usePickerTriggerName(ariaLabel, ariaLabelledBy, triggerText)
  const viewYear = cursor.year
  const minYear = parseYearMonth(minKey)?.year
  const maxYear = parseYearMonth(maxKey)?.year

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      {/* The clear button is a sibling of the trigger: a button inside a button is not valid. */}
      <div className={cn('relative', isCompactPicker(size) ? 'inline-flex max-w-full' : 'flex')}>
        <PopoverTrigger
          {...rest}
          {...name.triggerProps}
          id={ownId ?? contextId}
          type="button"
          disabled={disabled}
          className={pickerTriggerClass(size, cn(showClear && (size === 'sm' ? 'pr-6' : 'pr-8'), className))}
        >
          <CalendarDays width={14} height={14} className="text-muted-foreground shrink-0" aria-hidden="true" />
          <span id={name.textId} className={cn('flex-1 truncate', !selected && 'text-muted-foreground')}>
            {triggerText}
          </span>
          {size === 'sm' && !showClear && <ChevronDown aria-hidden className="size-[11px]! text-muted-foreground" />}
        </PopoverTrigger>
        {name.labelElement}
        {showClear && (
          <button
            type="button"
            aria-label={l.clear}
            onClick={() => onChange(null)}
            className={cn(size === 'sm' ? 'right-1.5 [&_svg]:size-3' : 'right-2', 'absolute top-1/2 inline-flex -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring')}
          >
            <X width={14} height={14} aria-hidden="true" />
          </button>
        )}
      </div>
      <PopoverContent
        align="start"
        aria-label={l.dialog}
        className="w-64 p-3"
        onOpenAutoFocus={event => {
          event.preventDefault()
          gridRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus()
        }}
      >
        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            aria-label={l.previousYear}
            disabled={minYear !== undefined && viewYear <= minYear}
            onClick={() => setCursor(shiftMonths(cursor, -12))}
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <span aria-live="polite" className="body font-medium tabular-nums">{viewYear}</span>
          <button
            type="button"
            aria-label={l.nextYear}
            disabled={maxYear !== undefined && viewYear >= maxYear}
            onClick={() => setCursor(shiftMonths(cursor, 12))}
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div ref={gridRef} role="grid" aria-label={String(viewYear)} onKeyDown={handleGridKeyDown}>
          {[0, 1, 2].map(row => (
            <div key={row} role="row" className="grid grid-cols-4 gap-1">
              {[0, 1, 2, 3].map(column => {
                const ym: YearMonth = {year: viewYear, month: row * 4 + column}
                const key = toKey(ym)
                const cellDisabled = isDisabled(ym)
                const isSelected = selected !== null && toKey(selected) === key
                return (
                  <button
                    key={key}
                    type="button"
                    role="gridcell"
                    data-month={key}
                    tabIndex={key === toKey(cursor) ? 0 : -1}
                    aria-label={`${monthName(ym, 'LLL')} ${ym.year}`}
                    aria-selected={isSelected}
                    aria-disabled={cellDisabled || undefined}
                    aria-current={key === todayKey ? 'date' : undefined}
                    onClick={() => select(ym)}
                    className={cn(
                      'body-sm h-9 cursor-pointer rounded-md px-1 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      'hover:bg-surface-hover aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-transparent',
                      key === todayKey && !isSelected && 'state-active text-surface-hover-foreground',
                      isSelected && 'bg-primary text-primary-foreground hover:bg-primary',
                    )}
                  >
                    {monthName(ym, 'LLL')}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        {footer && (
          <div data-slot="picker-footer" className="-mx-3 -mb-3 mt-3 border-t border-border p-1.5">
            {footer(() => setOpen(false))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
