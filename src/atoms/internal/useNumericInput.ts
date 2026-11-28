'use client'

// Shared editing behaviour of the numeric input atoms (NumberField,
// CurrencyField, PercentField, DurationField, TimeField). The user edits free
// text while the field has focus; blur or Enter parses it. A valid parse is
// normalised (rounded, clamped) and reported when it differs from `value`;
// empty text commits `null`; unparsable text stays in the field and marks it
// invalid. Escape restores the last committed value. Only typed text is
// committed: a field that was focused but not typed in just shows the value
// (also when `value` changes meanwhile) and reports nothing on blur. A `NaN`
// value counts as no value.

import {useState} from 'react'
import type {ChangeEvent, FocusEvent, KeyboardEvent} from 'react'

export interface NumericInputOptions<V> {
  value: V | null
  onChange: (next: V | null) => void
  /** Text of a value as shown in the field. */
  format: (value: V) => string
  /** The value of a text, `null` for empty text, `undefined` when the text is not a value. */
  parse: (text: string) => V | null | undefined
  /** Rounds and clamps a parsed value. */
  normalise: (value: V) => V
  /** The value one step from `current`; without it the arrow keys do nothing. */
  step?: (current: V | null, direction: 1 | -1) => V
  /** Keypad of touch devices. Default `decimal`; `text` where the text holds more than digits and a separator. */
  inputMode?: 'decimal' | 'text'
  invalid?: boolean
  disabled?: boolean
  readOnly?: boolean
  onFocus?: (event: FocusEvent<HTMLInputElement>) => void
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void
}

export interface NumericInputProps {
  value: string
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
  onFocus: (event: FocusEvent<HTMLInputElement>) => void
  onBlur: (event: FocusEvent<HTMLInputElement>) => void
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void
  inputMode: 'decimal' | 'text'
  autoComplete: 'off'
  'aria-invalid'?: true
  'data-invalid'?: ''
}

export function useNumericInput<V extends number | string>({
  value: rawValue,
  onChange,
  format,
  parse,
  normalise,
  step,
  inputMode = 'decimal',
  invalid,
  disabled,
  readOnly,
  onFocus,
  onBlur,
  onKeyDown,
}: NumericInputOptions<V>): NumericInputProps {
  // `draft` is the text shown instead of the formatted value: the text being
  // edited, or the rejected text of an unparsable entry after blur.
  const value = typeof rawValue === 'number' && Number.isNaN(rawValue) ? null : rawValue
  const [draft, setDraft] = useState<string | null>(null)
  // Whether the user typed since the draft was last taken from the value.
  const [dirty, setDirty] = useState(false)
  const [unparsable, setUnparsable] = useState(false)
  const [focused, setFocused] = useState(false)
  const [prevValue, setPrevValue] = useState(value)

  const show = (v: V | null) => (v === null ? '' : format(v))

  if (!Object.is(value, prevValue)) {
    setPrevValue(value)
    if (!dirty) {
      setDraft(focused ? show(value) : null)
      setUnparsable(false)
    }
  }

  const editable = !disabled && !readOnly

  const commit = (leave: boolean) => {
    const text = draft ?? show(value)
    if (!editable || !dirty || text === show(value)) {
      setDraft(leave ? null : show(value))
      setDirty(false)
      setUnparsable(false)
      return
    }
    const parsed = parse(text)
    if (parsed === undefined) {
      setUnparsable(true)
      return
    }
    const next = parsed === null ? null : normalise(parsed)
    if (!Object.is(next, value)) onChange(next)
    setUnparsable(false)
    setDirty(false)
    setDraft(leave ? null : show(next))
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || !editable) return
    if (event.key === 'Enter') {
      commit(false)
    } else if (event.key === 'Escape') {
      setDraft(show(value))
      setDirty(false)
      setUnparsable(false)
    } else if ((event.key === 'ArrowUp' || event.key === 'ArrowDown') && step) {
      event.preventDefault()
      const typed = draft === null ? value : parse(draft)
      const base = typed === undefined ? value : typed
      const next = normalise(step(base, event.key === 'ArrowUp' ? 1 : -1))
      if (!Object.is(next, value)) onChange(next)
      setDraft(show(next))
      setDirty(false)
      setUnparsable(false)
    }
  }

  const isInvalid = Boolean(invalid) || unparsable

  return {
    value: draft ?? show(value),
    onChange: event => {
      setDraft(event.target.value)
      setDirty(true)
      setUnparsable(false)
    },
    onFocus: event => {
      onFocus?.(event)
      setFocused(true)
      if (draft === null) setDraft(show(value))
    },
    onBlur: event => {
      onBlur?.(event)
      setFocused(false)
      commit(true)
    },
    onKeyDown: handleKeyDown,
    inputMode,
    autoComplete: 'off',
    ...(isInvalid ? {'aria-invalid': true as const, 'data-invalid': '' as const} : {}),
  }
}
