'use client'

// SearchInput — search input with magnifier, clear button and optional debounce.
//
// Sizes:
//   • `lg` (default, 40 px): bordered form field (`ui/input`).
//   • `sm` (26 px): borderless look for toolbars — fits the 26 px row of
//     pills and chips of a `Toolbar`, `w-full md:w-[200px]`. Below `md` its
//     content width is 9rem, so a flex row does not shrink it further while
//     space is left; a container that sets `min-w-0` on it still can.
// The accessible name is the placeholder unless an `aria-label` is given.

import {useEffect, useState, type ChangeEvent, type InputHTMLAttributes} from 'react'
import {Input} from '../ui/input'
import {IconButton} from './IconButton'
import {CloseIcon, Search} from '../particles/icons'
import {cn} from '../lib/cn'
import {useLabels} from '../i18n/context'

export interface SearchInputLabels {
  placeholder: string
  clear: string
}

const defaultLabels: SearchInputLabels = {
  placeholder: 'Search…',
  clear: 'Clear search',
}

export type SearchInputSize = 'sm' | 'lg'

export interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'size' | 'type' | 'placeholder'> {
  value: string
  onChange: (next: string) => void
  placeholder?: string
  /** `lg` (Default) = umrandetes 40-px-Feld · `sm` = randlose 26-px-Filterleisten-Optik. */
  size?: SearchInputSize
  /** `sm` with a border and the ground of a control, for a place on a grey ground such as the secondary area of a card. Default false. */
  bordered?: boolean
  /** Verzögert `onChange` um n ms nach dem letzten Tastendruck. Default 0 (sofort). */
  debounceMs?: number
  labels?: Partial<SearchInputLabels>
  /** Klassen des Wrappers (Breite, Position). */
  className?: string
}

const WRAPPER: Record<SearchInputSize, string> = {
  sm: 'relative w-full md:w-[200px]',
  lg: 'relative flex-1 min-w-[200px] max-w-sm',
}

const ICON: Record<SearchInputSize, string> = {
  sm: 'left-3 size-3.5',
  lg: 'left-3 size-4',
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  size = 'lg',
  bordered = false,
  debounceMs = 0,
  labels,
  className,
  'aria-label': ariaLabel,
  ...rest
}: SearchInputProps) {
  const l = useLabels('searchInput', defaultLabels, labels)
  const [inner, setInner] = useState(value)
  const [prevValue, setPrevValue] = useState(value)

  if (value !== prevValue) {
    setPrevValue(value)
    setInner(value)
  }

  useEffect(() => {
    if (debounceMs <= 0) return
    if (inner === value) return
    const t = setTimeout(() => onChange(inner), debounceMs)
    return () => clearTimeout(t)
  }, [inner, debounceMs]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = (next: string) => {
    setInner(next)
    if (debounceMs <= 0) onChange(next)
  }

  const placeholderText = placeholder ?? l.placeholder
  const inputProps = {
    ...rest,
    type: 'text',
    value: inner,
    onChange: (e: ChangeEvent<HTMLInputElement>) => handleChange(e.target.value),
    placeholder: placeholderText,
    'aria-label': ariaLabel ?? placeholderText,
  }

  return (
    <div className={cn(WRAPPER[size], className)} data-size={size}>
      <Search
        aria-hidden
        className={cn('absolute top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none', ICON[size])}
      />
      {size === 'sm' ? (
        <input
          {...inputProps}
          // `w-36` is what the input contributes to the width of its container: a
          // percentage width alone contributes nothing, and the wrapper would
          // shrink to the padding. `min-w-full max-w-full` make it fill the
          // wrapper whatever that width is.
          className={cn(
            'w-36 min-w-full max-w-full h-6.5 body-sm pl-9 pr-8 text-foreground placeholder:text-muted-foreground focus:outline-none transition-colors',
            bordered ? 'surface-control rounded-control border focus-visible:ring-2 ring-focus' : 'bg-transparent rounded-md focus:state-active',
          )}
        />
      ) : (
        <Input {...inputProps} className="pl-9 pr-9" />
      )}
      {inner && (
        <IconButton
          size="sm"
          className={cn('absolute top-1/2 -translate-y-1/2', size === 'sm' ? 'right-0' : 'right-1.5')}
          onClick={() => handleChange('')}
          aria-label={l.clear}
        >
          <CloseIcon />
        </IconButton>
      )}
    </div>
  )
}
