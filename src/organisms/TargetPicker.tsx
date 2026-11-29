'use client'

// TargetPicker — choose a target among records of several groups, e.g. where to
// move an entry: clusters, missions, folders. A search filters the targets,
// each group stands under its head with its icon and count, and every target is
// a `SelectableTile` whose glyph is the icon of its group. The candidates and
// groups are those of a `reference` field (`FieldReference`,
// `FieldReferenceGroup`), so the same data feeds the input of the field, where
// a candidate is chosen from a list, and this surface, where all targets stand
// in sight.
//
// `selection="single"` (default): choosing runs `onChoose` at once, e.g. the
// move; while its promise runs, the tile is busy and the others wait.
// `selection="multiple"`: the tiles toggle and `onValueChange` reports the
// ids; the surrounding dialog's footer acts on them.
//
// Keyboard: one tile is in the tab order; the arrow keys move between tiles,
// up and down by rows as they stand, Home and End to the first and last;
// Enter and Space choose. Arrow down in the search moves into the tiles,
// arrow up from the first row back into the search.
//
// The picker gives every tile its size and form; the app gives data and
// actions only (E-08). `actions` stand under the targets, e.g. "New folder".

import {useId, useMemo, useRef, useState, type KeyboardEvent} from 'react'
import {Badge} from '../atoms/Badge'
import {SearchInput} from '../atoms/SearchInput'
import {groupItems} from '../atoms/internal/itemList'
import {useLabels} from '../i18n/context'
import {fillLabel} from '../internal/collection/labels'
import type {Action} from '../lib/actions'
import {cn} from '../lib/cn'
import type {FieldReference, FieldReferenceGroup} from '../lib/fields'
import type {IconComponent} from '../lib/variants'
import {ActionButton} from '../molecules/ActionButton'
import {SelectableTile} from '../molecules/SelectableTile'
import {Grid} from '../particles/Grid'
import {CircleDot, Loader2} from '../particles/icons'
import {Skeleton} from '../ui/skeleton'

export interface TargetPickerLabels {
  /** Placeholder and accessible name of the search. */
  search: string
  /** No target matches the search; `{query}` is what was typed. */
  noResults: string
  /** There is no target at all. */
  empty: string
  /** Announced while searching; `{count}` is the number of targets that match, two or more. */
  results: string
  /** Announced while searching and one target matches. */
  oneResult: string
  /** Announced while the targets load. */
  loading: string
}

const defaultLabels: TargetPickerLabels = {
  search: 'Filter targets…',
  noResults: 'No target matches “{query}”',
  empty: 'No targets',
  results: '{count} targets',
  oneResult: 'One target',
  loading: 'Loading targets…',
}

/** A target: a candidate of a `reference` field with what its tile shows beyond it. */
export interface TargetPickerTarget extends FieldReference {
  /** The glyph of its tile; default the icon of its group. */
  icon?: IconComponent
  /** Locks the tile: `true`, or the reason, which stands as its second line, e.g. "Already here". */
  disabled?: boolean | string
}

interface TargetPickerBaseProps {
  targets: readonly TargetPickerTarget[]
  /** The groups in their order; a target names its own in `group`. Targets of no listed group stand first. */
  groups?: readonly FieldReferenceGroup[]
  /** The search above the groups. Default: on from seven targets. */
  searchable?: boolean
  /** The targets are loading: placeholder tiles stand in their place. */
  loading?: boolean
  /** Actions under the targets, e.g. "New folder". */
  actions?: readonly Action[]
  /** Accessible name of the whole picker, e.g. "Move to". */
  'aria-label'?: string
  className?: string
  labels?: Partial<TargetPickerLabels>
}

export interface TargetPickerSingleProps extends TargetPickerBaseProps {
  selection?: 'single'
  /** The current target, e.g. where the entry is now; its tile stands active. */
  value?: string | null
  /** Runs on choosing a target. A promise keeps its tile busy until it settles. */
  onChoose: (target: TargetPickerTarget) => void | Promise<unknown>
}

export interface TargetPickerMultipleProps extends TargetPickerBaseProps {
  selection: 'multiple'
  /** The ids of the chosen targets. */
  value: readonly string[]
  onValueChange: (ids: string[], targets: TargetPickerTarget[]) => void
}

export type TargetPickerProps = TargetPickerSingleProps | TargetPickerMultipleProps

/** From this many targets the search shows by default. */
const SEARCH_FROM = 7

function matches(target: TargetPickerTarget, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (needle === '') return true
  return `${target.label} ${target.description ?? ''}`.toLowerCase().includes(needle)
}

export function TargetPicker(props: TargetPickerProps) {
  const {targets, groups, searchable, loading = false, actions, 'aria-label': ariaLabel, className, labels} = props
  const l = useLabels('targetPicker', defaultLabels, labels)
  const baseId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [focusId, setFocusId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const multiple = props.selection === 'multiple'
  const chosen = useMemo(() => new Set(multiple ? props.value : props.value == null ? [] : [props.value]), [multiple, props.value])
  const withSearch = searchable ?? targets.length >= SEARCH_FROM
  const shown = useMemo(() => groupItems(targets.filter(target => matches(target, query)), groups), [targets, groups, query])
  const enabled = shown.items.filter(target => !target.disabled)
  // The tile in the tab order: the one last focused, else the chosen one, else the first.
  const tabbable = enabled.find(target => target.id === focusId) ?? enabled.find(target => chosen.has(target.id)) ?? enabled[0]

  const groupIcon = (target: TargetPickerTarget) => target.icon ?? groups?.find(group => group.id === target.group)?.icon ?? CircleDot

  const choose = (target: TargetPickerTarget) => {
    if (target.disabled || busyId !== null) return
    if (props.selection === 'multiple') {
      const next = chosen.has(target.id) ? props.value.filter(id => id !== target.id) : [...props.value, target.id]
      props.onValueChange(
        next,
        next.map(id => targets.find(candidate => candidate.id === id)).filter((candidate): candidate is TargetPickerTarget => candidate !== undefined),
      )
      return
    }
    const result = props.onChoose(target)
    if (result instanceof Promise) {
      setBusyId(target.id)
      void result.finally(() => setBusyId(null))
    }
  }

  const tiles = () => Array.from(rootRef.current?.querySelectorAll<HTMLButtonElement>('[data-slot="target-tile"]:not(:disabled)') ?? [])

  const move = (event: KeyboardEvent<HTMLButtonElement>) => {
    const all = tiles()
    const index = all.indexOf(event.currentTarget)
    if (index < 0) return
    const next = neighbourOf(all, index, event.key)
    if (next === 'search') {
      const search = searchRef.current?.querySelector('input')
      if (search == null) return
      event.preventDefault()
      search.focus()
      return
    }
    if (next === undefined) return
    event.preventDefault()
    all[next].focus()
  }

  const searchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'ArrowDown') return
    const first = rootRef.current?.querySelector<HTMLButtonElement>('[data-slot="target-tile"][tabindex="0"]') ?? tiles()[0]
    if (first === undefined) return
    event.preventDefault()
    first.focus()
  }

  const visibleActions = actions?.filter(action => !action.hidden) ?? []
  const count = shown.items.length

  return (
    <div ref={rootRef} role="group" aria-label={ariaLabel} aria-busy={loading || busyId !== null || undefined} data-slot="target-picker" className={cn('flex min-w-0 flex-col gap-3', className)}>
      {withSearch && (
        <div ref={searchRef} className="flex">
          <SearchInput value={query} onChange={setQuery} placeholder={l.search} onKeyDown={searchKeyDown} disabled={loading} className="max-w-none" />
        </div>
      )}
      <div role="status" className="sr-only">
        {loading ? l.loading : query.trim() === '' ? '' : count === 1 ? l.oneResult : fillLabel(l.results, {count})}
      </div>
      {loading ? (
        <Grid minItemWidth="13rem" gap="sm" aria-hidden>
          {Array.from({length: 6}, (_, index) => (
            <Skeleton key={index} className="h-[52px] rounded-[calc(var(--radius)+2px)]" />
          ))}
        </Grid>
      ) : count === 0 ? (
        <p data-slot="target-picker-empty" className="body-sm py-6 text-center text-muted-foreground">
          {targets.length === 0 ? l.empty : fillLabel(l.noResults, {query: query.trim()})}
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {shown.runs.map(run => {
            const headId = `${baseId}-${run.group?.id ?? 'none'}`
            const GroupIcon = run.group?.icon
            return (
              <div key={run.group?.id ?? ''} role="group" aria-labelledby={run.group === null ? undefined : headId} data-slot="target-group" className="flex flex-col gap-2">
                {run.group !== null && (
                  <div data-slot="target-group-head" className="flex min-h-7 items-center gap-2 border-b px-1 pb-1 font-medium [&_svg]:size-4 [&_svg]:text-muted-foreground">
                    {GroupIcon && <GroupIcon aria-hidden />}
                    <span id={headId} className="body-sm min-w-0 truncate">
                      {run.group.label}
                    </span>
                    <Badge compact>{run.items.length}</Badge>
                  </div>
                )}
                <Grid minItemWidth="13rem" gap="sm">
                  {run.items.map(({item: target}) => {
                    const Glyph = groupIcon(target)
                    const busy = busyId === target.id
                    const reason = typeof target.disabled === 'string' ? target.disabled : undefined
                    return (
                      <SelectableTile
                        key={target.id}
                        data-slot="target-tile"
                        data-target={target.id}
                        tabIndex={target.id === tabbable?.id ? 0 : -1}
                        label={target.label}
                        description={reason ?? target.description}
                        glyph={busy ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Glyph aria-hidden className="size-4 text-muted-foreground" />}
                        active={chosen.has(target.id)}
                        disabled={Boolean(target.disabled)}
                        aria-busy={busy || undefined}
                        onFocus={() => setFocusId(target.id)}
                        onKeyDown={move}
                        onClick={() => choose(target)}
                      />
                    )
                  })}
                </Grid>
              </div>
            )
          })}
        </div>
      )}
      {visibleActions.length > 0 && (
        <div data-slot="target-picker-actions" className="flex flex-wrap items-center gap-2">
          {visibleActions.map(action => (
            <ActionButton key={action.id} action={action} size="sm" variant="ghost" />
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * The index of the tile an arrow key leads to: left and right the previous and next, up and down the nearest tile
 * in the row above or below as the tiles stand, Home and End the first and last. `search` for up from the first row;
 * `undefined` for another key or no tile in that direction.
 */
function neighbourOf(tiles: HTMLElement[], index: number, key: string): number | 'search' | undefined {
  switch (key) {
    case 'ArrowRight':
      return index + 1 < tiles.length ? index + 1 : undefined
    case 'ArrowLeft':
      return index > 0 ? index - 1 : undefined
    case 'Home':
      return 0
    case 'End':
      return tiles.length - 1
    case 'ArrowDown':
    case 'ArrowUp': {
      const down = key === 'ArrowDown'
      const rects = tiles.map(tile => tile.getBoundingClientRect())
      const current = rects[index]
      // Without a layout (no sizes) the tiles count as one column.
      if (rects.every(rect => rect.height === 0)) {
        const next = index + (down ? 1 : -1)
        return next < 0 ? 'search' : next < tiles.length ? next : undefined
      }
      const centre = current.left + current.width / 2
      const candidates = rects
        .map((rect, candidate) => ({rect, candidate}))
        .filter(({rect}) => (down ? rect.top >= current.bottom - 1 : rect.bottom <= current.top + 1))
      if (candidates.length === 0) return down ? undefined : 'search'
      const row = down ? Math.min(...candidates.map(({rect}) => rect.top)) : Math.max(...candidates.map(({rect}) => rect.bottom))
      const inRow = candidates.filter(({rect}) => (down ? rect.top === row : rect.bottom === row))
      inRow.sort((a, b) => Math.abs(a.rect.left + a.rect.width / 2 - centre) - Math.abs(b.rect.left + b.rect.width / 2 - centre))
      return inRow[0].candidate
    }
    default:
      return undefined
  }
}
