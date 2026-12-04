'use client'

// MultiSelect — several values from a list. Trigger in the form-field look
// (`field-shell`, the height of a field) showing the selected labels
// as small removable chips, then "+N" beyond `maxVisible`.
//
// Structure: Radix Popover (portal, positioning, outside click, Escape) anchored
// to the trigger plus an own listbox with `aria-multiselectable`. Focus stays in
// the search input or on the listbox; the active option runs through
// `aria-activedescendant`. The popover stays open while toggling. The selected
// items are listed first, in the order they had when the popover opened; the
// search query resets on close.
//
// The trigger is a `div role="combobox"` because it holds the chips' remove
// buttons. Inside a `FormField` it is named by the field's label through
// `aria-labelledby` and the label focuses it on click; outside, or with a
// different `id`, pass `aria-label` or `aria-labelledby`.

import {useEffect, useId, useMemo, useRef, useState} from 'react'
import type {ComponentPropsWithoutRef, KeyboardEvent, MouseEvent, ReactNode} from 'react'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import {Count} from '../particles/Count'
import {Check, ChevronDown, CloseIcon, Search} from '../particles/icons'
import {Skeleton} from '../ui/skeleton'
import {useFormFieldId, useFormFieldLabelId} from '../hooks/form-field-context'
import {useLabels} from '../i18n/context'
import {cn} from '../lib/cn'
import {Chip} from '../atoms/Chip'
import type {ComboboxItem} from '../atoms/Combobox'
import {filterItems, findEnabled} from '../atoms/internal/itemList'
import {FIELD_INVALID_CLASS} from '../atoms/internal/fieldInvalid'
import {DEFAULT_LOAD_DELAY, DEFAULT_PAGE_SIZE, useAsyncItems, type AsyncItemsLoader} from '../atoms/internal/useAsyncItems'

export interface MultiSelectLabels {
  /** Trigger without a selection. */
  placeholder: string
  searchPlaceholder: string
  /** Empty hit list during a search. */
  noResults: string
  /** Empty item list without a search. */
  noOptions: string
  /** Row while `loadItems` runs. */
  loading: string
  /** Row when `loadItems` fails. */
  loadError: string
  /** Button next to `loadError`. */
  retry: string
  /** Hint when `loadItems` returns exactly `pageSize` items. */
  narrow: string
  /** Accessible name of the button that clears the selection. */
  clearAll: string
  /** Accessible-name prefix of a chip's remove button, followed by the item label. */
  remove: string
  /** Accessible name of the popover and its list. */
  options: string
}

const defaultLabels: MultiSelectLabels = {
  placeholder: 'Select…',
  searchPlaceholder: 'Search…',
  noResults: 'No results',
  noOptions: 'No options',
  loading: 'Loading…',
  loadError: 'Could not load the list',
  retry: 'Retry',
  narrow: 'Type to narrow the results',
  clearAll: 'Clear all',
  remove: 'Remove',
  options: 'Options',
}

export interface MultiSelectProps<T extends ComboboxItem>
  extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange' | 'children' | 'placeholder'> {
  items: ReadonlyArray<T>
  /** Ids of the selected items, in selection order. */
  value: string[]
  onChange: (next: string[]) => void
  /** Loads the list from the server; same contract as `Combobox`. Implies the search. */
  loadItems?: AsyncItemsLoader<T>
  /** Debounce for `loadItems` in ms. Default 250. */
  loadDelay?: number
  /** Size of one server page; a list of exactly this length shows the narrowing hint. Default 50. */
  pageSize?: number
  /** The selected items, for values that are not part of `items` or the loaded list. */
  selectedItems?: ReadonlyArray<T>
  /** Search field above the list. Default true. */
  searchable?: boolean
  /** Row content (default: label + sub). */
  renderItem?: (item: T) => ReactNode
  /** Takes precedence over `labels.placeholder`. */
  placeholder?: ReactNode
  /** Takes precedence over `labels.searchPlaceholder`. */
  searchPlaceholder?: string
  /** Chips shown before "+N". Default 3. */
  maxVisible?: number
  disabled?: boolean
  /** Default: id from the surrounding `FormField`. */
  id?: string
  className?: string
  labels?: Partial<MultiSelectLabels>
}

export function MultiSelect<T extends ComboboxItem>({
  items,
  value,
  onChange,
  loadItems,
  loadDelay = DEFAULT_LOAD_DELAY,
  pageSize = DEFAULT_PAGE_SIZE,
  selectedItems,
  searchable = true,
  renderItem,
  placeholder,
  searchPlaceholder,
  maxVisible = 3,
  disabled,
  id,
  className,
  labels,
  onKeyDown: onTriggerKeyDown,
  onClick: onTriggerClick,
  ...rest
}: MultiSelectProps<T>) {
  const l = useLabels('multiSelect', defaultLabels, labels)
  const contextId = useFormFieldId()
  const contextLabelId = useFormFieldLabelId()
  const listId = useId()
  const optionId = (index: number) => `${listId}-${index}`

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeState, setActiveIndex] = useState(-1)
  // Values selected when the popover opened: they are listed first.
  const [pinned, setPinned] = useState<ReadonlyArray<string>>([])
  // Items toggled from a loaded list stay resolvable after the list changes.
  const [known, setKnown] = useState<Readonly<Record<string, T>>>({})
  const triggerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)

  const remote = loadItems !== undefined
  const isSearchable = searchable || remote
  const remoteList = useAsyncItems({loadItems, active: open, query, delay: loadDelay, initialItems: items})

  const list = useMemo(() => {
    const base = remote ? remoteList.items : filterItems(items, query, isSearchable)
    const rank = (item: T) => (pinned.includes(item.id) ? 0 : 1)
    const sorted = [...base].sort((a, b) => rank(a) - rank(b))
    if (!remote || query.trim() !== '') return sorted
    // The server list may not contain what is selected: keep it on top.
    const missing = pinned
      .filter(pinnedId => !base.some(item => item.id === pinnedId))
      .map(pinnedId => known[pinnedId] ?? selectedItems?.find(item => item.id === pinnedId))
      .filter((item): item is T => item !== undefined)
    return [...missing, ...sorted]
  }, [remote, remoteList.items, items, query, isSearchable, pinned, known, selectedItems])

  // A list that does not answer the current query (debouncing, loading, failed) has no active item and
  // nothing in it can be picked with the keyboard.
  const ready = !remote || remoteList.settled
  const activeIndex = ready ? activeState : -1

  const resolve = (valueId: string): ComboboxItem => {
    const found = known[valueId]
      ?? selectedItems?.find(item => item.id === valueId)
      ?? items.find(item => item.id === valueId)
      ?? remoteList.items.find(item => item.id === valueId)
    return found ?? {id: valueId, label: valueId}
  }

  const handleOpenChange = (next: boolean) => {
    if (disabled && next) return
    setOpen(next)
    if (next) {
      setPinned(value)
      setActiveIndex(-1)
    } else {
      setQuery('')
    }
  }

  // The list changes with the query or a server response: start on the first enabled item.
  useEffect(() => {
    if (open) setActiveIndex(findEnabled(list, 0, 1))
    // Only a change of the list content moves the active option.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, list.map(item => item.id).join('\u0000')])

  useEffect(() => {
    if (!open || activeIndex < 0) return
    document.getElementById(optionId(activeIndex))?.scrollIntoView({block: 'nearest'})
    // optionId derives from listId only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeIndex, listId])

  const toggle = (item: T) => {
    if (item.disabled) return
    setKnown(prev => ({...prev, [item.id]: item}))
    onChange(value.includes(item.id) ? value.filter(v => v !== item.id) : [...value, item.id])
  }

  const remove = (valueId: string) => onChange(value.filter(v => v !== valueId))

  const handleListKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!ready && ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter'].includes(event.key)) {
      event.preventDefault()
      return
    }
    if (!ready && event.key === ' ' && !(isSearchable && query !== '')) {
      event.preventDefault()
      return
    }
    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault()
        const next = findEnabled(list, activeIndex + 1, 1)
        if (next >= 0) setActiveIndex(next)
        break
      }
      case 'ArrowUp': {
        event.preventDefault()
        const prev = findEnabled(list, activeIndex < 0 ? list.length - 1 : activeIndex - 1, -1)
        if (prev >= 0) setActiveIndex(prev)
        break
      }
      case 'Home':
        event.preventDefault()
        setActiveIndex(findEnabled(list, 0, 1))
        break
      case 'End':
        event.preventDefault()
        setActiveIndex(findEnabled(list, list.length - 1, -1))
        break
      case 'Enter': {
        event.preventDefault()
        const item = list[activeIndex]
        if (item) toggle(item)
        break
      }
      case ' ': {
        // In the search field a space belongs to the query once one is typed.
        if (isSearchable && query !== '') break
        event.preventDefault()
        const item = list[activeIndex]
        if (item) toggle(item)
        break
      }
      case 'Backspace':
        if (isSearchable && query === '' && value.length > 0) {
          event.preventDefault()
          onChange(value.slice(0, -1))
        }
        break
      case 'Tab':
        // Closes; Radix-less focus return below puts the focus on the trigger.
        event.preventDefault()
        handleOpenChange(false)
        break
    }
  }

  const handleTriggerClick = (event: MouseEvent<HTMLDivElement>) => {
    onTriggerClick?.(event)
    if (event.defaultPrevented || disabled) return
    // Clicks on the chips' buttons and the clear button do their own work.
    if ((event.target as HTMLElement).closest('button')) return
    handleOpenChange(!open)
  }

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onTriggerKeyDown?.(event)
    if (event.defaultPrevented || disabled || event.target !== event.currentTarget) return
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
      event.preventDefault()
      handleOpenChange(!open || event.key === 'ArrowDown' || event.key === 'ArrowUp')
    }
  }

  const visible = value.slice(0, Math.max(0, maxVisible))
  const overflow = value.length - visible.length
  const activeDescendant = open && activeIndex >= 0 && activeIndex < list.length ? optionId(activeIndex) : undefined
  const emptyText = isSearchable && query.trim() !== '' ? l.noResults : l.noOptions
  const showLoading = remote && remoteList.status === 'loading' && remoteList.items.length === 0
  const showError = remote && remoteList.status === 'error'
  const showNarrow = remote && remoteList.status === 'success' && remoteList.items.length >= pageSize

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={handleOpenChange} modal>
      <PopoverPrimitive.Anchor asChild>
        <div
          ref={triggerRef}
          id={id ?? contextId}
          role="combobox"
          tabIndex={disabled ? -1 : 0}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-disabled={disabled || undefined}
          aria-labelledby={(id === undefined || id === contextId) && !rest['aria-label'] ? contextLabelId : undefined}
          data-slot="multiselect-trigger"
          data-open={open || undefined}
          className={cn(
            'field-shell focus-ring cursor-pointer aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
            FIELD_INVALID_CLASS,
            className,
          )}
          {...rest}
          onClick={handleTriggerClick}
          onKeyDown={handleTriggerKeyDown}
        >
          {value.length === 0 ? (
            <span className="body-sm text-muted-foreground flex-1 truncate">{placeholder ?? l.placeholder}</span>
          ) : (
            <span className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden" inert={disabled || undefined}>
              {visible.map(valueId => {
                const item = resolve(valueId)
                return (
                  <Chip
                    key={valueId}
                    tone="neutral"
                    className="min-w-0 max-w-40"
                    onRemove={() => remove(valueId)}
                    labels={{remove: typeof item.label === 'string' ? `${l.remove} ${item.label}` : l.remove}}
                  >
                    <span className="truncate">{item.label}</span>
                  </Chip>
                )
              })}
              {overflow > 0 && <Count value={overflow} sign />}
            </span>
          )}
          {value.length > 0 && !disabled && (
            <button
              type="button"
              aria-label={l.clearAll}
              onClick={() => onChange([])}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <CloseIcon className="size-3.5" aria-hidden="true" />
            </button>
          )}
          <ChevronDown className="size-[13px] text-muted-foreground shrink-0" aria-hidden="true" />
        </div>
      </PopoverPrimitive.Anchor>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          ref={contentRef}
          aria-label={l.options}
          align="start"
          sideOffset={6}
          data-slot="multiselect-content"
          onOpenAutoFocus={event => {
            event.preventDefault()
            if (isSearchable) inputRef.current?.focus()
            else (listRef.current ?? contentRef.current)?.focus()
          }}
          onCloseAutoFocus={event => {
            event.preventDefault()
            triggerRef.current?.focus()
          }}
          // `z-60` sits above dialog overlay and content (both z-50).
          className={cn(
            'z-60 flex flex-col overflow-hidden rounded-[calc(var(--radius)+2px)] border border-border bg-card shadow-floating outline-none',
            'w-(--radix-popover-trigger-width) max-h-[min(320px,var(--radix-popover-content-available-height))]',
            'motion-overlay data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
            'data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2',
          )}
        >
          {isSearchable && (
            <div className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2">
              <Search className="size-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-expanded={open}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={activeDescendant}
                value={query}
                onChange={event => setQuery(event.target.value)}
                onKeyDown={handleListKeyDown}
                placeholder={searchPlaceholder ?? l.searchPlaceholder}
                className="min-w-0 flex-1 border-0 bg-transparent body-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
            </div>
          )}
          {showError ? (
            <div id={listId} role="alert" className="flex items-center gap-2 px-3 py-3">
              <span className="caption flex-1 text-destructive-text">{l.loadError}</span>
              <button
                type="button"
                onMouseDown={event => event.preventDefault()}
                onClick={remoteList.retry}
                className="caption cursor-pointer rounded-md px-2 py-1 text-foreground hover:bg-surface-hover focus-ring"
              >
                {l.retry}
              </button>
            </div>
          ) : showLoading ? (
            <div id={listId} role="status" className="flex flex-col gap-2 px-3 py-3">
              <span className="caption text-muted-foreground">{l.loading}</span>
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : list.length === 0 ? (
            <div id={listId} className="px-3 py-3 caption text-muted-foreground">{emptyText}</div>
          ) : (
            <div
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label={l.options}
              aria-multiselectable="true"
              tabIndex={isSearchable ? undefined : 0}
              aria-activedescendant={isSearchable ? undefined : activeDescendant}
              aria-busy={(remote && remoteList.status === 'loading') || undefined}
              onKeyDown={isSearchable ? undefined : handleListKeyDown}
              className="min-h-0 flex-1 overflow-y-auto outline-none"
            >
              {list.map((item, index) => {
                const selected = value.includes(item.id)
                return (
                  <div
                    key={item.id}
                    id={optionId(index)}
                    role="option"
                    aria-selected={selected}
                    aria-disabled={item.disabled || undefined}
                    data-active={index === activeIndex || undefined}
                    data-disabled={item.disabled || undefined}
                    className={cn(
                      'flex cursor-pointer items-center gap-2.5 px-3 py-2 transition-colors',
                      'data-active:bg-surface-hover',
                      'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50',
                    )}
                    // Focus stays in the input or on the listbox.
                    onMouseDown={event => event.preventDefault()}
                    onMouseMove={() => {
                      if (!item.disabled && index !== activeIndex) setActiveIndex(index)
                    }}
                    onClick={() => toggle(item)}
                  >
                    <span
                      aria-hidden="true"
                      data-slot="checkbox"
                      data-checked={selected || undefined}
                      className={cn(
                        'grid size-4 shrink-0 place-items-center rounded-[4.5px] border-[1.5px] border-control-line bg-field',
                        'data-checked:border-control-checked data-checked:bg-control-checked data-checked:text-control-checked-foreground',
                      )}
                    >
                      {selected && <Check className="size-3" />}
                    </span>
                    {(renderItem ?? defaultRenderItem)(item)}
                  </div>
                )
              })}
            </div>
          )}
          {showNarrow && (
            <div className="shrink-0 border-t border-border px-3 py-2 caption text-muted-foreground">{l.narrow}</div>
          )}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

function defaultRenderItem<T extends ComboboxItem>(item: T): ReactNode {
  return (
    <div className="flex-1 min-w-0">
      <div className="body-sm text-foreground truncate">{item.label}</div>
      {item.sub && <div className="caption text-muted-foreground truncate">{item.sub}</div>}
    </div>
  )
}
