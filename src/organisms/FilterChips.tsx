'use client'

// A pinned filter as a row of toggle chips (R-03): one chip per option of a
// choice, per record of a person or reference field, per date preset, or a yes
// and a no chip for a yes/no field, which exclude each other. A field asks for it with `filterAs: 'chips'`; the
// toolbar then shows the chips where it would show the pill of `FilterControl`.
//
// A chip writes an ordinary condition (`in`, `is`, `between`, `lt`, `empty`)
// to the collection and keeps no state of its own (R-02): the filter row, the
// filter menu, a saved view and the address read it like any other filter.
//
// A chip can show the number of rows behind it. The rows are counted without
// the filter on the chip's own field, so the chips beside a pressed one keep
// their numbers. In client mode the collection counts when it is asked to
// (`filterCounts` of `useCollection`); in server mode the app passes the
// numbers there or as `counts`.
//
// A field that is locked by a dependency, that has no value to offer or more
// than `MAX_FILTER_CHIPS`, renders the pill of `FilterControl` instead.

import {useMemo} from 'react'
import {BadgeDot} from '../atoms/Badge'
import {Chip} from '../atoms/Chip'
import {useCollectionContext} from '../hooks/collection-context'
import {useLabels, useUiLocale} from '../i18n/context'
import {filterChipSet, isChipActive, toggleChip} from '../internal/collection/filter-chips'
import {filterWriter, lockingField} from '../internal/collection/filters'
import {defaultDatePresetLabels, defaultFilterMenuLabels, fillLabel, type FilterMenuLabels} from '../internal/collection/labels'
import {cn} from '../lib/cn'
import {applyFilters, defaultFilterOperatorLabels} from '../lib/collection'
import {formatNumber} from '../lib/format'
import type {Tone} from '../lib/variants'
import {FilterControl} from './FilterMenu'

const TONE_DOT: Record<Tone, string> = {
  neutral: 'text-muted-foreground',
  primary: 'text-primary-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  info: 'text-info-text',
  destructive: 'text-destructive-text',
}

export interface FilterChipsProps {
  /** Id of the field the chips filter. */
  field: string
  /**
   * The number of rows per chip. `true`: counted in the client. A record: the numbers of the app by filter value
   * (option value, record id, `true` or `false`, or the key of a date chip such as `overdue`). `false`: no numbers. Default:
   * what the collection carries for the field (`filterCounts` of `useCollection`).
   */
  counts?: boolean | Record<string, number>
  /** Lets the chips break into several lines, for a place without a fixed height such as a sheet. Default false. */
  wrap?: boolean
  /** Shows the label of the field above the chips. Default false: the chips name their values, the group carries the label for assistive technology. */
  showLabel?: boolean
  className?: string
  labels?: Partial<FilterMenuLabels>
}

export function FilterChips<Row>({field: fieldId, counts: givenCounts, wrap = false, showLabel = false, className, labels}: FilterChipsProps) {
  const collection = useCollectionContext<Row>()
  const l = useLabels('filterMenu', defaultFilterMenuLabels, labels)
  const presetLabels = useLabels('dateRangePicker', defaultDatePresetLabels)
  const operatorLabels = useLabels('filterOperators', defaultFilterOperatorLabels)
  const locale = useUiLocale()
  const {fields, allRows, rowsIgnoringFilter, today, weekStartsOn, referenceLabel} = collection
  const me = collection.currentUser?.id
  const field = fields.find(candidate => candidate.id === fieldId)
  const {filters} = collection.state

  const fromCollection = collection.filterCounts === true ? true : collection.filterCounts?.[fieldId]
  const wanted = givenCounts ?? fromCollection ?? false
  const given = typeof wanted === 'object' ? wanted : undefined

  const set = useMemo(() => {
    if (field === undefined) return null
    return filterChipSet(field, {
      filters,
      rows: allRows,
      locale,
      labels: {overdue: l.chipOverdue, noDate: l.chipNoDate, yes: operatorLabels.true, no: operatorLabels.false, presets: {...presetLabels}},
      countedIds: given === undefined ? undefined : Object.keys(given),
      referenceLabel: id => referenceLabel(fieldId, id),
    })
  }, [field, filters, allRows, locale, l.chipOverdue, l.chipNoDate, operatorLabels.true, operatorLabels.false, presetLabels, given, referenceLabel, fieldId])

  const counts = useMemo<Record<string, number> | undefined>(() => {
    if (given !== undefined) return given
    if (wanted !== true || set === null || collection.mode === 'server') return undefined
    const rows = rowsIgnoringFilter(fieldId)
    return Object.fromEntries(set.chips.map(chip => [chip.key, applyFilters(rows, fields, [chip.condition], {today, weekStartsOn, me}).length]))
  }, [given, wanted, set, collection.mode, rowsIgnoringFilter, fieldId, fields, today, weekStartsOn, me])

  if (field === undefined) return null
  if (set === null || lockingField(field, fields, filters) !== null) {
    return <FilterControl field={fieldId} className={className} labels={labels} />
  }

  const writer = filterWriter(collection)
  const chips = set.chips.map(chip => {
    const count = counts?.[chip.key]
    const number = count === undefined ? undefined : formatNumber(count, {locale})
    return (
      <Chip
        key={chip.key}
        data-slot="filter-choice"
        data-value={chip.key}
        // A chip is a tap target of its own: with a coarse pointer it is as high as a button is.
        className="pointer-coarse:min-h-tap"
        active={isChipActive(set, chip, filters, me)}
        leading={chip.tone ? <BadgeDot className={TONE_DOT[chip.tone]} /> : undefined}
        onClick={() => toggleChip(set, chip, {filters, viewFilters: collection.baseState.filters, me}, writer)}
      >
        {chip.label}
        {number !== undefined && (
          <>
            <span aria-hidden data-slot="count" className="ml-1.5 tabular-nums">
              {number}
            </span>
            <span className="sr-only">, {fillLabel(count === 1 ? l.chipCountOne : l.chipCount, {count: number})}</span>
          </>
        )}
      </Chip>
    )
  })

  return (
    <div data-slot="filter-chips" data-field={fieldId} className={cn('flex min-w-0 gap-1.5', showLabel ? 'flex-col' : 'items-center', className)}>
      {/* "Yes" and "No" say nothing without the field: their label stands before them also in a row. */}
      {(showLabel || set.kind === 'either') && (
        <span aria-hidden data-slot="filter-chips-label" className="caption shrink-0 font-medium text-muted-foreground">
          {field.label}
        </span>
      )}
      <div role="group" aria-label={field.label} data-overflow-parts className={cn('flex items-center gap-1.5', wrap && 'flex-wrap')}>
        {chips}
      </div>
    </div>
  )
}
