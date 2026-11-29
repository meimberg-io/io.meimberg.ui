'use client'

// TagInput — free tags with suggestions (gap 39). A text input among the chips
// of the chosen values; the list under it suggests the options that match the
// typed text and, with `onCreate`, offers to create a value from it.
//
// Keyboard: ↑/↓ move through the suggestions, Enter adds the active one (or
// the option whose label is the text, or creates one), Backspace in an empty
// input removes the last tag, Escape closes the list. A value `onCreate`
// cannot create keeps its text and says so below the input until the next
// keystroke.

import * as PopoverPrimitive from '@radix-ui/react-popover'
import {useId, useMemo, useRef, useState, type KeyboardEvent} from 'react'
import {useLabels} from '../i18n/context'
import {fillLabel} from '../internal/data-table/labels'
import {cn} from '../lib/cn'
import {FIELD_INVALID_FRAME_CLASS} from '../atoms/internal/fieldInvalid'
import type {FieldOption} from '../lib/fields'
import type {TagInputLabels, TagInputProps} from '../lib/record-components'
import {useFormFieldId, useFormFieldLabelId} from '../hooks/form-field-context'
import {AddIcon} from '../particles/icons'
import {Chip} from '../atoms/Chip'

export type {TagInputLabels, TagInputProps} from '../lib/record-components'

const defaultLabels: TagInputLabels = {
  placeholder: 'Add a tag…',
  create: 'Create "{label}"',
  remove: 'Remove {label}',
  noSuggestions: 'No suggestions',
  suggestions: 'Suggestions',
  createFailed: 'Could not create "{label}".',
}

/** The most suggestions the list shows at once; typing narrows it. */
const MAX_SUGGESTIONS = 50

type Entry = {kind: 'option'; option: FieldOption} | {kind: 'create'; label: string}

function sameText(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase()
}

export function TagInput({
  value,
  onChange,
  options,
  onCreate,
  disabled,
  invalid,
  placeholder,
  id,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  className,
  labels,
}: TagInputProps) {
  const l = useLabels('tagInput', defaultLabels, labels)
  const contextId = useFormFieldId()
  const contextLabelId = useFormFieldLabelId()
  const listId = useId()
  const messageId = useId()
  const optionId = (index: number) => `${listId}-${index}`
  const inputRef = useRef<HTMLInputElement>(null)
  const anchorRef = useRef<HTMLDivElement>(null)

  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [active, setActive] = useState(0)
  const [creating, setCreating] = useState(false)
  // The text whose creation failed; its message stands until the next keystroke.
  const [failed, setFailed] = useState<string | null>(null)
  // Options created here: they name their values until `options` hold them.
  const [created, setCreated] = useState<readonly FieldOption[]>([])

  const known = useMemo(() => {
    const byValue = new Map<string, FieldOption>()
    for (const option of created) byValue.set(option.value, option)
    for (const option of options) byValue.set(option.value, option)
    return byValue
  }, [options, created])

  const labelOf = (tag: string) => known.get(tag)?.label ?? tag

  const entries = useMemo<Entry[]>(() => {
    const text = query.trim().toLocaleLowerCase()
    const suggestions = [...known.values()]
      .filter(option => !value.includes(option.value))
      .filter(option => text === '' || option.label.toLocaleLowerCase().includes(text))
      .slice(0, MAX_SUGGESTIONS)
      .map(option => ({kind: 'option', option}) satisfies Entry)
    const exists = [...known.values()].some(option => sameText(option.label, query))
    const list: Entry[] = suggestions
    if (onCreate && text !== '' && !exists) list.push({kind: 'create', label: query.trim()})
    return list
  }, [known, value, query, onCreate])

  const open = focused && !dismissed && !disabled && (entries.length > 0 || query.trim() !== '')
  const activeIndex = entries.length === 0 ? -1 : Math.min(active, entries.length - 1)

  const add = (tag: string) => {
    if (!value.includes(tag)) onChange([...value, tag])
    setQuery('')
    setActive(0)
  }

  const create = async (label: string) => {
    if (!onCreate || creating) return
    setCreating(true)
    setFailed(null)
    try {
      const option = await onCreate(label)
      if (option === null || option === undefined) {
        setFailed(label)
      } else {
        setCreated(previous => [...previous.filter(entry => entry.value !== option.value), option])
        add(option.value)
      }
    } catch {
      setFailed(label)
    } finally {
      setCreating(false)
      inputRef.current?.focus()
    }
  }

  const choose = (entry: Entry) => {
    if (entry.kind === 'option') add(entry.option.value)
    else void create(entry.label)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setDismissed(false)
        if (open) setActive(activeIndex + 1 >= entries.length ? 0 : activeIndex + 1)
        break
      case 'ArrowUp':
        event.preventDefault()
        setDismissed(false)
        if (open) setActive(activeIndex <= 0 ? entries.length - 1 : activeIndex - 1)
        break
      case 'Enter': {
        if (query.trim() === '') break
        event.preventDefault()
        const match = [...known.values()].find(option => sameText(option.label, query))
        if (open && activeIndex >= 0) choose(entries[activeIndex])
        else if (match) add(match.value)
        else if (onCreate) void create(query.trim())
        break
      }
      case 'Backspace':
        if (query === '' && value.length > 0) {
          event.preventDefault()
          onChange(value.slice(0, -1))
        }
        break
      case 'Escape':
        if (open) {
          event.preventDefault()
          event.stopPropagation()
          setDismissed(true)
        }
        break
    }
  }

  const inputId = id ?? contextId
  const labelledBy = ariaLabel === undefined && (id === undefined || id === contextId) ? contextLabelId : undefined

  const describedBy = [ariaDescribedBy, failed !== null ? messageId : undefined].filter(Boolean).join(' ') || undefined

  return (
    <div data-slot="tag-input-field" className="flex min-w-0 flex-col gap-1">
      <PopoverPrimitive.Root open={open}>
        <PopoverPrimitive.Anchor asChild>
          <div
            ref={anchorRef}
            data-slot="tag-input"
            data-disabled={disabled || undefined}
            data-invalid={invalid || failed !== null || undefined}
            // `focus-ring` draws the ring of an open control; the input inside has the focus.
            data-open={focused || undefined}
            className={cn(
              'field-shell focus-ring h-auto min-h-field cursor-text flex-wrap gap-1 py-1',
              FIELD_INVALID_FRAME_CLASS,
              disabled && 'cursor-not-allowed opacity-50',
              className,
            )}
            onMouseDown={event => {
              if (event.target === event.currentTarget) {
                event.preventDefault()
                inputRef.current?.focus()
              }
            }}
          >
            {value.length > 0 && (
              <ul className="contents" inert={disabled || undefined}>
                {value.map(tag => (
                  <li key={tag} className="contents">
                    <Chip tone="neutral" className="min-w-0 max-w-48" onRemove={() => onChange(value.filter(entry => entry !== tag))} labels={{remove: fillLabel(l.remove, {label: labelOf(tag)})}}>
                      <span className="truncate">{labelOf(tag)}</span>
                    </Chip>
                  </li>
                ))}
              </ul>
            )}
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              role="combobox"
              aria-label={ariaLabel}
              aria-labelledby={labelledBy}
              aria-describedby={describedBy}
              aria-expanded={open}
              aria-controls={open ? listId : undefined}
              aria-autocomplete="list"
              aria-activedescendant={open && activeIndex >= 0 ? optionId(activeIndex) : undefined}
              aria-invalid={invalid || failed !== null || undefined}
              aria-busy={creating || undefined}
              autoComplete="off"
              disabled={disabled}
              value={query}
              placeholder={value.length === 0 ? (placeholder ?? l.placeholder) : undefined}
              onChange={event => {
                setFailed(null)
                setQuery(event.target.value)
                setActive(0)
                setDismissed(false)
              }}
              onFocus={() => {
                setFocused(true)
                setDismissed(false)
              }}
              onBlur={() => setFocused(false)}
              onKeyDown={handleKeyDown}
              className="body min-w-24 flex-1 border-0 bg-transparent p-0 text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
            />
          </div>
        </PopoverPrimitive.Anchor>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            align="start"
            sideOffset={6}
            data-slot="tag-input-content"
            aria-label={l.suggestions}
            onOpenAutoFocus={event => event.preventDefault()}
            onCloseAutoFocus={event => event.preventDefault()}
            onInteractOutside={event => {
              if (anchorRef.current?.contains(event.target as Node)) event.preventDefault()
            }}
            // `z-60` sits above dialog overlay and content (both z-50).
            className={cn(
              'z-60 flex flex-col overflow-hidden rounded-[calc(var(--radius)+2px)] border border-border bg-card shadow-floating outline-none',
              'w-(--radix-popover-trigger-width) max-h-[min(320px,var(--radix-popover-content-available-height))]',
              'motion-overlay data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
            )}
          >
            {entries.length === 0 ? (
              <div id={listId} role="status" className="caption px-3 py-3 text-muted-foreground">
                {l.noSuggestions}
              </div>
            ) : (
              <div id={listId} role="listbox" aria-label={ariaLabel} className="min-h-0 flex-1 overflow-y-auto py-1">
                {entries.map((entry, index) => (
                  <div
                    key={entry.kind === 'option' ? entry.option.value : `create:${entry.label}`}
                    id={optionId(index)}
                    role="option"
                    aria-selected={index === activeIndex}
                    data-active={index === activeIndex || undefined}
                    // The input keeps the focus; a click only chooses.
                    onMouseDown={event => event.preventDefault()}
                    onMouseMove={() => setActive(index)}
                    onClick={() => choose(entry)}
                    className="body-sm mx-1 flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-foreground data-active:bg-accent"
                  >
                    {entry.kind === 'create' ? (
                      <>
                        <AddIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <span className="truncate">{fillLabel(l.create, {label: entry.label})}</span>
                      </>
                    ) : (
                      <span className="truncate">{entry.option.label}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
      {failed !== null && (
        <p id={messageId} role="alert" className="caption text-destructive-text">
          {fillLabel(l.createFailed, {label: failed})}
        </p>
      )}
    </div>
  )
}
