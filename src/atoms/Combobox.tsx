'use client'

// Combobox — Einzelauswahl mit reichen Einträgen (Label + Sub-Zeile, eigene
// Render-Slots) und optionaler Suche. Trigger im Formularfeld-Look
// (`field-shell`, height follows the density tier); with `size="xs"` the chip
// of a record's head row.
//
// Aufbau: Radix Popover (Portal, Positionierung/Flip, Outside-Click, Escape,
// Fokus-Rückgabe) plus eigene Listbox. Der Fokus bleibt im Such-Input bzw.
// auf der Listbox; die aktive Option läuft über `aria-activedescendant`
// (kein Roving Tabindex). Die Such-Query setzt sich beim Schließen zurück.
//
// With `groups` the items stand in groups (`role="group"`), each under its
// head with its icon; the arrow keys run through all items across the groups.

import {Fragment, useEffect, useId, useMemo, useRef, useState} from 'react'
import type {ComponentPropsWithoutRef, KeyboardEvent, ReactNode} from 'react'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import {ChevronDown, Search, X} from '../particles/icons'
import {Skeleton} from '../ui/skeleton'
import {useFormFieldId} from '../hooks/form-field-context'
import {useLabels} from '../i18n/context'
import {cn} from '../lib/cn'
import {CHIP_EDITABLE, CHIP_SHAPE} from '../internal/field-chip'
import {FIELD_INVALID_CLASS} from './internal/fieldInvalid'
import {filterItems, findEnabled, groupItems} from './internal/itemList'
import type {IconComponent} from '../lib/variants'
import {DEFAULT_LOAD_DELAY, DEFAULT_PAGE_SIZE, useAsyncItems, type AsyncItemsLoader} from './internal/useAsyncItems'

export type {AsyncItemsLoader}

export interface ComboboxLabels {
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
  /** Accessible name of the popover and its list. */
  options: string
  /** Accessible name of the button that clears the choice (`onClear`). */
  clear: string
}

const defaultLabels: ComboboxLabels = {
  placeholder: 'Select…',
  searchPlaceholder: 'Search…',
  noResults: 'No results',
  noOptions: 'No options',
  loading: 'Loading…',
  loadError: 'Could not load the list',
  retry: 'Retry',
  narrow: 'Type to narrow the results',
  options: 'Options',
  clear: 'Clear',
}

export interface ComboboxItem {
  /** Stabile ID für Key und Auswahl. */
  id: string
  label: ReactNode
  /** Caption-Zeile unter dem Label (Default-Render). */
  sub?: ReactNode
  /** Icon before the label (default render). */
  icon?: IconComponent
  /** Id of the item's group among `groups`. */
  group?: string
  disabled?: boolean
}

/** A group of items in the list: its head, with an optional icon. */
export interface ComboboxGroup {
  id: string
  label: ReactNode
  icon?: IconComponent
}

export interface ComboboxProps<T extends ComboboxItem>
  extends Omit<ComponentPropsWithoutRef<'button'>, 'value' | 'onChange' | 'children'> {
  items: ReadonlyArray<T>
  value: string | null
  onChange: (id: string, item: T) => void
  /** Suchfeld über der Liste. Default-Filter: Substring auf `label` + `sub`. */
  searchable?: boolean
  /**
   * The items in groups, in this order, each under its head; an item names its group in `group`. Items of no listed
   * group stand first without a head; a group without a (matching) item is left out.
   */
  groups?: ReadonlyArray<ComboboxGroup>
  filterItem?: (item: T, query: string) => boolean
  /**
   * Loads the list from the server instead of filtering `items` locally
   * (implies the search). Runs when the popover opens (empty query) and on
   * every query change (debounced); a newer request aborts the previous one
   * through its signal. Until the list answers the current query, no item is
   * active and Enter selects nothing. `items` serves as the initial list and
   * resolves the selected item.
   */
  loadItems?: AsyncItemsLoader<T>
  /** Debounce for `loadItems` in ms. Default 250. */
  loadDelay?: number
  /** Size of one server page; exactly that many hits show the narrowing hint. Default 50. */
  pageSize?: number
  /** The selected item, if it is not in `items` or the loaded list. */
  selectedItem?: T | null
  /** Trigger-Inhalt bei Auswahl (Default: Label). */
  renderSelected?: (item: T) => ReactNode
  /** Zeilen-Inhalt (Default: Label + Sub). */
  renderItem?: (item: T) => ReactNode
  /** Führendes Visual im Trigger, solange nichts gewählt ist. */
  leading?: ReactNode
  /** Hat Vorrang vor `labels.placeholder`. */
  placeholder?: ReactNode
  /** Hat Vorrang vor `labels.searchPlaceholder`. */
  searchPlaceholder?: string
  /** An X button beside the trigger clears the choice while one is selected. */
  onClear?: () => void
  /** Content below the list, e.g. the actions of a field; `close` closes the popover. Tab from the list reaches it. */
  footer?: (close: () => void) => ReactNode
  disabled?: boolean
  /** Default: ID aus dem umgebenden `FormField`. */
  id?: string
  /** Without it the trigger is a field. `xs`: 26 px, the chip of a record's head row, as wide as its content. */
  size?: 'xs'
  className?: string
  labels?: Partial<ComboboxLabels>
}

export function Combobox<T extends ComboboxItem>({
  items,
  value,
  onChange,
  searchable = false,
  groups,
  filterItem,
  loadItems,
  loadDelay = DEFAULT_LOAD_DELAY,
  pageSize = DEFAULT_PAGE_SIZE,
  selectedItem,
  renderSelected,
  renderItem,
  leading,
  placeholder,
  searchPlaceholder,
  disabled,
  id,
  size,
  className,
  labels,
  onClear,
  footer,
  onKeyDown: onTriggerKeyDown,
  ...rest
}: ComboboxProps<T>) {
  const l = useLabels('combobox', defaultLabels, labels)
  const chip = size === 'xs'
  const contextId = useFormFieldId()
  const listId = useId()
  const optionId = (index: number) => `${listId}-${index}`

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeState, setActiveIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLDivElement>(null)

  const remote = loadItems !== undefined
  const isSearchable = searchable || remote
  const remoteList = useAsyncItems({loadItems, active: open, query, delay: loadDelay, initialItems: items})
  const grouped = useMemo(
    () => groupItems(remote ? remoteList.items : filterItems(items, query, isSearchable, filterItem), groups),
    [remote, remoteList.items, items, query, isSearchable, filterItem, groups],
  )
  const filtered = grouped.items
  // A list that does not answer the current query (debouncing, loading, failed) has no active item and
  // nothing in it can be picked with the keyboard.
  const ready = !remote || remoteList.settled
  const activeIndex = ready ? activeState : -1
  const selected = value != null
    ? [selectedItem, ...items, ...(remote ? remoteList.items : [])].find(item => item != null && item.id === value) ?? null
    : null

  const handleOpenChange = (next: boolean) => {
    if (disabled && next) return
    setOpen(next)
    if (next) {
      // Beim Öffnen: gewählter Eintrag, sonst erster aktivierbarer.
      const selectedIndex = filtered.findIndex(item => item.id === value && !item.disabled)
      setActiveIndex(selectedIndex >= 0 ? selectedIndex : findEnabled(filtered, 0, 1))
    } else {
      setQuery('')
    }
  }

  const choose = (item: T) => {
    if (item.disabled) return
    onChange(item.id, item)
    handleOpenChange(false)
  }

  // A new server list starts on its first enabled item.
  useEffect(() => {
    if (open && remote) setActiveIndex(findEnabled(groupItems(remoteList.items, groups).items, 0, 1))
  }, [open, remote, remoteList.items, groups])

  useEffect(() => {
    if (!open || activeIndex < 0) return
    document.getElementById(optionId(activeIndex))?.scrollIntoView({block: 'nearest'})
    // optionId leitet sich nur aus listId ab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeIndex, listId])

  const handleListKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!ready && ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter'].includes(event.key)) {
      event.preventDefault()
      return
    }
    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault()
        const next = findEnabled(filtered, activeIndex + 1, 1)
        if (next >= 0) setActiveIndex(next)
        break
      }
      case 'ArrowUp': {
        event.preventDefault()
        const prev = findEnabled(filtered, activeIndex < 0 ? filtered.length - 1 : activeIndex - 1, -1)
        if (prev >= 0) setActiveIndex(prev)
        break
      }
      case 'Home':
        event.preventDefault()
        setActiveIndex(findEnabled(filtered, 0, 1))
        break
      case 'End':
        event.preventDefault()
        setActiveIndex(findEnabled(filtered, filtered.length - 1, -1))
        break
      case 'Enter': {
        event.preventDefault()
        const item = filtered[activeIndex]
        if (item) choose(item)
        break
      }
      case 'Tab': {
        event.preventDefault()
        const first = event.shiftKey ? null : footerRef.current?.querySelector<HTMLElement>('button:not([disabled]), [href], [tabindex="0"]')
        // Into the footer, else closing; Radix hands the focus back to the trigger.
        if (first) first.focus()
        else handleOpenChange(false)
        break
      }
    }
  }

  const handleQueryChange = (next: string) => {
    setQuery(next)
    if (!remote) setActiveIndex(findEnabled(groupItems(filterItems(items, next, isSearchable, filterItem), groups).items, 0, 1))
  }

  const activeDescendant = open && activeIndex >= 0 && activeIndex < filtered.length ? optionId(activeIndex) : undefined
  const emptyText = isSearchable && query.trim() !== '' ? l.noResults : l.noOptions
  const showLoading = remote && remoteList.status === 'loading' && filtered.length === 0
  const showError = remote && remoteList.status === 'error'
  // The listbox holds options only; a loading, error or empty state takes its place (and its id, which
  // `aria-controls` points at).
  const showList = !showError && !showLoading && filtered.length > 0
  const showNarrow = remote && remoteList.status === 'success' && filtered.length > 0 && filtered.length >= pageSize

  return (
    // modal: eigener Scroll-Lock am Popup. Ohne ihn blockiert der Scroll-Lock
    // eines umgebenden Dialogs das Mausrad in der (portalisierten) Liste.
    <PopoverPrimitive.Root open={open} onOpenChange={handleOpenChange} modal>
      {/* The clear button is a sibling of the trigger: a button inside a button is not valid. */}
      <ClearFrame onClear={onClear} visible={selected !== null && !disabled} label={l.clear} chip={chip}>
        <PopoverPrimitive.Trigger asChild>
          <button
            type="button"
            id={id ?? contextId}
            disabled={disabled}
            role="combobox"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listId}
            data-slot="combobox-trigger"
            className={cn(
              chip
                ? cn(CHIP_SHAPE, CHIP_EDITABLE, onClear && selected !== null && !disabled && 'pr-6')
                : cn(
                    'field-shell focus-ring cursor-pointer hover:bg-accent/40 disabled:cursor-not-allowed disabled:opacity-50',
                    FIELD_INVALID_CLASS,
                    onClear && selected !== null && !disabled && 'pr-9',
                  ),
              className,
            )}
            onKeyDown={event => {
              onTriggerKeyDown?.(event)
              if (event.defaultPrevented) return
              if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
                event.preventDefault()
                handleOpenChange(true)
              }
            }}
            {...rest}
          >
            {selected ? (
              // Whatever `renderSelected` returns fills the trigger, so the chevron stands at its right edge.
              <span data-slot="combobox-value" className="flex min-w-0 flex-1 items-center">
                {(renderSelected ?? (chip ? chipRenderSelected : defaultRenderSelected))(selected)}
              </span>
            ) : (
              <>
                {leading}
                <span className={cn(!chip && 'body-sm', 'text-muted-foreground flex-1 truncate')}>{placeholder ?? l.placeholder}</span>
              </>
            )}
            {!(onClear && selected !== null && !disabled) && <ChevronDown className={cn('text-muted-foreground shrink-0', chip ? 'size-[11px]!' : 'size-[13px]')} />}
          </button>
        </PopoverPrimitive.Trigger>
      </ClearFrame>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          ref={contentRef}
          aria-label={l.options}
          align="start"
          sideOffset={6}
          data-slot="combobox-content"
          onOpenAutoFocus={event => {
            event.preventDefault()
            if (isSearchable) inputRef.current?.focus()
            else (listRef.current ?? contentRef.current)?.focus()
          }}
          // `z-60` liegt über Dialog-Overlay und -Content (beide z-50).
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
                onChange={event => handleQueryChange(event.target.value)}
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
                className="caption cursor-pointer rounded-md px-2 py-1 text-foreground hover:bg-accent focus-ring"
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
          ) : !showList ? (
            <div id={listId} className="px-3 py-3 caption text-muted-foreground">{emptyText}</div>
          ) : (
            <div
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label={l.options}
              tabIndex={isSearchable ? undefined : 0}
              aria-activedescendant={isSearchable ? undefined : activeDescendant}
              onKeyDown={isSearchable ? undefined : handleListKeyDown}
              aria-busy={(remote && remoteList.status === 'loading') || undefined}
              className="min-h-0 flex-1 overflow-y-auto outline-none"
            >
              {grouped.runs.map(run => {
                const options = run.items.map(({item, index}) => (
                  <div
                    key={item.id}
                    id={optionId(index)}
                    role="option"
                    aria-selected={item.id === value}
                    aria-disabled={item.disabled || undefined}
                    data-active={index === activeIndex || undefined}
                    data-disabled={item.disabled || undefined}
                    className={cn(
                      'flex cursor-pointer items-center gap-2.5 px-3 py-2 transition-colors',
                      'data-active:bg-accent aria-selected:not-data-active:bg-accent/60',
                      'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50',
                    )}
                    // Fokus bleibt im Input bzw. auf der Listbox.
                    onMouseDown={event => event.preventDefault()}
                    onMouseMove={() => {
                      if (!item.disabled && index !== activeIndex) setActiveIndex(index)
                    }}
                    onClick={() => choose(item)}
                  >
                    {(renderItem ?? defaultRenderItem)(item)}
                  </div>
                ))
                if (run.group === null) return <Fragment key="">{options}</Fragment>
                const headId = `${listId}-group-${run.group.id}`
                const GroupIcon = run.group.icon
                return (
                  <div key={run.group.id} role="group" aria-labelledby={headId} data-slot="combobox-group">
                    <div
                      id={headId}
                      role="presentation"
                      data-slot="combobox-group-label"
                      className="caption flex items-center gap-1.5 px-3 pt-2.5 pb-1 font-medium text-muted-foreground [&_svg]:size-3.5"
                    >
                      {GroupIcon && <GroupIcon aria-hidden />}
                      {run.group.label}
                    </div>
                    {options}
                  </div>
                )
              })}
            </div>
          )}
          {showNarrow && <div className="shrink-0 border-t border-border px-3 py-2 caption text-muted-foreground">{l.narrow}</div>}
          {footer && (
            <div ref={footerRef} data-slot="combobox-footer" className="shrink-0 border-t border-border p-1.5">
              {footer(() => handleOpenChange(false))}
            </div>
          )}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

/** With `onClear`, a frame that holds the trigger and the clear button beside it; without, the trigger alone. */
function ClearFrame({onClear, visible, label, chip, children}: {onClear: (() => void) | undefined; visible: boolean; label: string; chip: boolean; children: ReactNode}) {
  if (onClear === undefined) return <>{children}</>
  return (
    <div data-slot="combobox-frame" className={cn('relative min-w-0 max-w-full', chip ? 'inline-flex' : 'flex')}>
      {children}
      {visible && (
        <button
          type="button"
          aria-label={label}
          onClick={onClear}
          className={cn(
            'absolute top-1/2 inline-flex -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            chip ? 'right-1.5 [&_svg]:size-3' : 'right-[11px]',
          )}
        >
          <X width={14} height={14} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

function defaultRenderSelected<T extends ComboboxItem>(item: T): ReactNode {
  return <span className="body-sm text-foreground flex-1 truncate font-medium">{item.label}</span>
}

function chipRenderSelected<T extends ComboboxItem>(item: T): ReactNode {
  return <span className="flex-1 truncate">{item.label}</span>
}

function defaultRenderItem<T extends ComboboxItem>(item: T): ReactNode {
  const ItemIcon = item.icon
  return (
    <>
      {ItemIcon && <ItemIcon aria-hidden data-slot="option-icon" className="size-4 shrink-0 text-muted-foreground" />}
      <div className="flex-1 min-w-0">
        <div className="body-sm text-foreground truncate">{item.label}</div>
        {item.sub && <div className="caption text-muted-foreground truncate">{item.sub}</div>}
      </div>
    </>
  )
}
