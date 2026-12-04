'use client'

// Single-Date-Picker via Popover + Calendar. Ersetzt `<input type="date">`.
// ESLint blockt `from '../ui/calendar'`-Imports außerhalb dieser Datei
// (die übrigen Vendor-Primitives kapseln die Atoms genauso).
//
// API-Entscheidungen:
// - Value-Typ: `string | null` als ISO-Date (YYYY-MM-DD), kein `Date`-Objekt —
//   date-only ohne TZ-Probleme, drop-in für `<input type="date">`.
// - Locale: Kalender aus `useDateLocale()`, Trigger-Text und Hints aus
//   `useUiLocale()`. Override der Kalender-Locale via `locale`-Prop.
// - Clear: optionaler X-Button im Trigger (`allowClear`).
// - Quick-Actions über dem Kalender (`showShortcuts`, Default an): Heute,
//   Morgen, Nächstes Wochenende (Sa), Nächste Woche (Mo) und — bei
//   `allowClear` — Kein Datum.
// - "Today" is `referenceDate` (default `new Date()`): it feeds the shortcuts,
//   the today marker and the month shown when there is no value.

import {useState} from 'react'
import type {ButtonHTMLAttributes, ReactNode} from 'react'
import {format, parseISO, startOfDay, addDays, nextSaturday, nextMonday} from 'date-fns'
import type {Locale} from 'date-fns'
import {CalendarDays, ChevronDown, X, Sun, Armchair, CalendarClock, Ban} from '../particles/icons'
import {Calendar} from '../ui/calendar'
import {Popover, PopoverContent, PopoverTrigger} from '../ui/popover'
import {cn} from '../lib/cn'
import {isCompactPicker, pickerTriggerClass} from './internal/pickerTrigger'
import {usePickerTriggerName} from './internal/pickerTriggerName'
import type {IconComponent} from '../lib/variants'
import {formatAbsoluteDate} from '../lib/datetime'
import {useFormFieldId} from '../hooks/form-field-context'
import {useDateLocale, useLabels, useUiLocale} from '../i18n/context'

/**
 * Trigger-Größe auf der Control-Skala:
 *   - no `size` (default): `w-full`, the height of a field (40 px) — form fields with a label above.
 *   - `lg`: fixed 40 px, `w-full`.
 *   - `md`: 30 px, `w-auto` — Property-Bars in Dialogen neben
 *     `<Chip size="md">` / `<Select size="md">`.
 *   - `sm`: 26 px, `w-auto` — the chip of a record's head row, with a chevron.
 */
export type DatePickerSize = 'sm' | 'md' | 'lg'

export interface DatePickerLabels {
  placeholder: string
  clear: string
  today: string
  tomorrow: string
  nextWeekend: string
  nextWeek: string
  noDate: string
  /** Added to the accessible name of the selected day button. */
  selected: string
  /** Accessible name of the popover. */
  dialog: string
}

const defaultLabels: DatePickerLabels = {
  placeholder: 'Pick a date…',
  clear: 'Clear date',
  today: 'Today',
  tomorrow: 'Tomorrow',
  nextWeekend: 'Next weekend',
  nextWeek: 'Next week',
  noDate: 'No date',
  selected: 'selected',
  dialog: 'Date',
}

export interface DatePickerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'defaultValue' | 'onChange' | 'children' | 'type' | 'placeholder'> {
  /** YYYY-MM-DD oder null. Date-only — keine TZ-Probleme, drop-in für `<input type="date">`. */
  value: string | null
  onChange: (value: string | null) => void
  placeholder?: ReactNode
  disabled?: boolean
  /** Untere Grenze (YYYY-MM-DD), inklusiv. */
  min?: string
  /** Obere Grenze (YYYY-MM-DD), inklusiv. */
  max?: string
  /** Default-Monat bei `value === null`. Default: heute. */
  defaultMonth?: Date
  /** The day that counts as today. Default `new Date()`. */
  referenceDate?: Date
  /** Override für die Calendar-Locale. Default: `useDateLocale()`. */
  locale?: Locale
  /** X-Button im Trigger, der `onChange(null)` feuert. */
  allowClear?: boolean
  /** Quick-Actions über dem Kalender. Default `true`. */
  showShortcuts?: boolean
  /** Trigger-Größe. Default `lg` (40 px). `md` (30 px) für Property-Bars, `sm` (26 px) as a chip.
   *  Weitere Größen hier ergänzen, **nicht** per className-Override. */
  size?: DatePickerSize
  /** Content below the picker, e.g. the actions of a field; `close` closes the popover. */
  footer?: (close: () => void) => ReactNode
  /** The day is due, today or late: the trigger takes the amber of a due field. Not on `sm`, a chip. */
  due?: boolean
  /** A short word after the day in the trigger, such as how far it is from today. Shown only with a value. */
  note?: ReactNode
  labels?: Partial<DatePickerLabels>
}

interface DateShortcut {
  label: string
  icon: IconComponent
  /** Zieldatum, oder `null` um den Wert zu leeren. */
  date: Date | null
  /** Kurz-Hint rechts (z. B. "Sat, Jun 6"). */
  hint?: string
}

/** Baut die Quick-Action-Shortcuts relativ zu heute. */
function buildShortcuts(
  today: Date,
  uiLocale: string,
  labels: DatePickerLabels,
  allowClear: boolean,
): DateShortcut[] {
  const weekday = new Intl.DateTimeFormat(uiLocale, {weekday: 'short'})
  const weekdayDate = new Intl.DateTimeFormat(uiLocale, {weekday: 'short', day: 'numeric', month: 'short'})

  const tomorrow = addDays(today, 1)
  const weekend = nextSaturday(today)
  const nextWeek = nextMonday(today)

  const shortcuts: DateShortcut[] = [
    {label: labels.today, icon: CalendarDays, date: today, hint: weekday.format(today)},
    {label: labels.tomorrow, icon: Sun, date: tomorrow, hint: weekday.format(tomorrow)},
    {label: labels.nextWeekend, icon: Armchair, date: weekend, hint: weekdayDate.format(weekend)},
    {label: labels.nextWeek, icon: CalendarClock, date: nextWeek, hint: weekdayDate.format(nextWeek)},
  ]

  if (allowClear) shortcuts.push({label: labels.noDate, icon: Ban, date: null})

  return shortcuts
}

function parseValue(value: string | null): Date | null {
  if (!value) return null
  try {
    return parseISO(value)
  } catch {
    return null
  }
}

export function DatePicker({
  value,
  onChange,
  placeholder,
  disabled,
  min,
  max,
  defaultMonth,
  referenceDate,
  locale,
  allowClear,
  showShortcuts = true,
  size,
  footer,
  due,
  note,
  labels,
  className,
  id: ownId,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...rest
}: DatePickerProps) {
  const contextId = useFormFieldId()
  const l = useLabels('datePicker', defaultLabels, labels)
  const uiLocale = useUiLocale()
  const contextDateLocale = useDateLocale()
  const calendarLocale = locale ?? contextDateLocale
  const [open, setOpen] = useState(false)
  const parsed = parseValue(value)
  const minDate = parseValue(min ?? null)
  const maxDate = parseValue(max ?? null)
  const today = startOfDay(referenceDate ?? new Date())
  const month = parsed ?? defaultMonth ?? today

  const shortcuts = buildShortcuts(today, uiLocale, l, Boolean(allowClear))
  const isShortcutDisabled = (date: Date) =>
    Boolean((minDate && date < minDate) || (maxDate && date > maxDate))

  const handleSelect = (date: Date | undefined) => {
    if (!date) {
      onChange(null)
    } else {
      onChange(format(date, 'yyyy-MM-dd'))
    }
    setOpen(false)
  }

  const showClear = Boolean(allowClear && parsed)
  const triggerText = parsed ? formatAbsoluteDate(parsed, 'list', uiLocale) : (placeholder ?? l.placeholder)
  const name = usePickerTriggerName(ariaLabel, ariaLabelledBy, triggerText)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      {/* The clear button is a sibling of the trigger: a button inside a button is not valid.
          `focus-ring` also applies to `[data-state="open"]` (Radix trigger) and
          replaces `focus:ring-*`. */}
      <div className={cn('relative', isCompactPicker(size) ? 'inline-flex max-w-full' : 'flex')}>
        <PopoverTrigger
          {...rest}
          {...name.triggerProps}
          id={ownId ?? contextId}
          type="button"
          disabled={disabled}
          data-due={due === true && size !== 'sm' ? true : undefined}
          className={pickerTriggerClass(size, cn(showClear && (size === 'sm' ? 'pr-6' : size === 'md' ? 'pr-[30px]' : 'pr-[34px]'), className))}
        >
          <CalendarDays
            width={14}
            height={14}
            className="text-muted-foreground shrink-0"
            aria-hidden="true"
          />
          <span id={name.textId} className={cn('flex-1 truncate', !parsed && 'text-muted-foreground')}>
            {triggerText}
          </span>
          {parsed && note !== undefined && note !== null && (
            <span data-slot="picker-note" className="shrink-0 caption font-normal">
              {note}
            </span>
          )}
          {size === 'sm' && !showClear && <ChevronDown aria-hidden className="size-[11px]! text-muted-foreground" />}
        </PopoverTrigger>
        {name.labelElement}
        {showClear && (
          <button
            type="button"
            aria-label={l.clear}
            disabled={disabled}
            onClick={() => onChange(null)}
            className={cn(
              'absolute top-1/2 inline-flex -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
              size === 'sm' ? 'right-1.5' : size === 'md' ? 'right-[11px]' : 'right-[13px]',
            )}
          >
            <X width={14} height={14} aria-hidden="true" className={size === 'sm' ? 'size-3' : undefined} />
          </button>
        )}
      </div>
      <PopoverContent className="w-auto p-0" align="start" aria-label={l.dialog}>
        {showShortcuts && (
          <div className="flex flex-col border-b border-border p-2">
            {shortcuts.map((shortcut) => {
              const Icon = shortcut.icon
              const itemDisabled = shortcut.date
                ? isShortcutDisabled(shortcut.date)
                : false
              const active = shortcut.date
                ? value === format(shortcut.date, 'yyyy-MM-dd')
                : value == null
              return (
                <button
                  key={shortcut.label}
                  type="button"
                  disabled={itemDisabled}
                  onClick={() => handleSelect(shortcut.date ?? undefined)}
                  className={cn(
                    'flex items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors',
                    'hover:bg-surface-hover disabled:pointer-events-none disabled:opacity-40',
                    !itemDisabled && 'cursor-pointer',
                    active && 'bg-surface-hover font-medium',
                  )}
                >
                  <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="flex-1">{shortcut.label}</span>
                  {shortcut.hint && (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {shortcut.hint}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        )}
        <Calendar
          mode="single"
          dayWords={{today: l.today, selected: l.selected}}
          selected={parsed ?? undefined}
          defaultMonth={month}
          today={today}
          onSelect={handleSelect}
          locale={calendarLocale}
          disabled={(date: Date) => {
            if (minDate && date < minDate) return true
            if (maxDate && date > maxDate) return true
            return false
          }}
        />
        {footer && (
          <div data-slot="picker-footer" className="border-t border-border p-1.5">
            {footer(() => setOpen(false))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
