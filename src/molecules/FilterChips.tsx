'use client'

// A pinned filter as a row of toggle chips (R-03): one chip per option of a
// choice, per record of a person or reference field, per date preset, or a yes
// and a no chip for a yes/no field, which exclude each other. A field asks for
// it with `filterAs: 'chips'`; the toolbar then shows the chips where it would
// show the pill of `FilterControl`. A yes/no field without `filterAs: 'chips'`
// is one toggle named by the field (`filterAs: 'toggle'`, its default), and so
// is a yes/no field whose `filterValues` offer one value. With `filterAs: 'icon'` that toggle shows the field's icon
// alone; the name is its tooltip and accessible name.
//
// Every chip is a filter chip of the one chip form (`internal/chip-form.ts`),
// the form of the pills beside it. An option's icon stands before its label.
//
// A chip writes an ordinary condition (`in`, `is`, `between`, `lt`, `empty`)
// to the collection and keeps no state of its own (R-02): the filter row, the
// filter menu, a saved view and the address read it like any other filter.
//
// The chips of a priority (`role: 'priority'`) stand as their mark, the dot, and the number of rows: one click per
// level, the word as the tooltip and the accessible name (E-12). Where the chips wrap (`wrap`: a sheet, the menu of
// further filters) they keep their words. The chips of a due date (`role: 'due'`) show no number.
//
// A yes/no switch is tinted neutral while it is on; a priority and a due date take the tint of their pressure.
//
// A chip can show the number of rows behind it. The rows are counted without
// the filter on the chip's own field, so the chips beside a pressed one keep
// their numbers. In client mode the collection counts when it is asked to
// (`filterCounts` of `useCollection`); in server mode the app passes the
// numbers there or as `counts`.
//
// A field that is locked by a dependency, that has no value to offer or more
// than `MAX_FILTER_CHIPS`, renders the pill of `FilterControl` instead.
//
// The chips keep to the field: only the values of `filterValues`, and with
// `maxValues` above 1 a chip that would exceed it is disabled; with 1 a chip
// takes the place of the one that is pressed. With `filterWhen: 'matches'` a
// chip without rows is left out instead of showing 0, and without any chip
// left the filter renders nothing; a pressed chip always stays.

import {useId, useMemo} from 'react'
import {Chip} from '../atoms/Chip'
import {useCollectionContext} from '../hooks/collection-context'
import {useLabels, useUiLocale} from '../i18n/context'
import {filterChipSet, isChipActive, isChipBlocked, toggleChip} from '../internal/collection/filter-chips'
import {countChips, isFixedByView} from '../internal/collection/filter-when'
import {filterWriter, lockingField} from '../internal/collection/filters'
import {fieldIconOf} from '../internal/collection/field-icon'
import {defaultDatePresetLabels, defaultFilterMenuLabels, fillLabel, type FilterMenuLabels} from '../internal/collection/labels'
import {OptionMark} from '../internal/collection/option-mark'
import {PressureChip} from '../internal/pressure-chip'
import {cn} from '../lib/cn'
import {defaultFilterOperatorLabels} from '../lib/collection'
import {fieldRoleOf, filterPresentationOf} from '../lib/fields'
import {formatNumber} from '../lib/format'
import {FilterControl} from './FilterMenu'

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
  /**
   * Shows the label of the field above the chips. Default false: the chips name their values, the group carries the
   * label for assistive technology. A toggle, and the one chip of a yes/no field that offers one value, names the
   * field itself and shows no label above it.
   */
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
  const {fields, allRows, referenceLabel} = collection
  const me = collection.currentUser?.id
  const field = fields.find(candidate => candidate.id === fieldId)
  const {filters} = collection.state
  const hintId = useId()
  // The base filters of the view select like any other condition for a field that depends on another (R-04).
  const dependencyFilters = useMemo(() => [...collection.baseFilters, ...filters], [collection.baseFilters, filters])

  const fromCollection = collection.filterCounts === true ? true : collection.filterCounts?.[fieldId]
  const wanted = givenCounts ?? fromCollection ?? false
  const given = typeof wanted === 'object' ? wanted : undefined

  const set = useMemo(() => {
    if (field === undefined) return null
    return filterChipSet(field, {
      filters,
      dependencyFilters,
      rows: allRows,
      locale,
      labels: {overdue: l.chipOverdue, noDate: l.chipNoDate, done: l.chipDone, yes: operatorLabels.true, no: operatorLabels.false, presets: {...presetLabels}},
      countedIds: given === undefined ? undefined : Object.keys(given),
      referenceLabel: id => referenceLabel(fieldId, id),
    })
  }, [field, filters, dependencyFilters, allRows, locale, l.chipOverdue, l.chipNoDate, l.chipDone, operatorLabels.true, operatorLabels.false, presetLabels, given, referenceLabel, fieldId])

  const matchesOnly = field?.filterWhen === 'matches'
  // The chips that keep a row decide under `filterWhen: 'matches'`, also when no number is shown.
  const known = useMemo<Record<string, number> | undefined>(() => {
    if (given !== undefined) return given
    if (set === null || collection.mode === 'server') return collection.mode === 'server' && typeof collection.filterCounts === 'object' ? collection.filterCounts[fieldId] : undefined
    return wanted === true || matchesOnly ? countChips(set, fieldId, collection) : undefined
  }, [given, set, collection, fieldId, wanted, matchesOnly])
  const counts = wanted === false ? undefined : known

  if (field === undefined || isFixedByView(field, collection)) return null
  if (set === null || lockingField(field, fields, dependencyFilters) !== null) {
    return <FilterControl field={fieldId} className={className} labels={labels} />
  }

  const presentation = filterPresentationOf(field)
  const dated = fieldRoleOf(field) === 'due'
  const iconOnly = presentation === 'icon'
  const marksOnly = iconOnly || (fieldRoleOf(field) === 'priority' && !wrap)
  // One chip of a yes/no field is named by the field itself.
  const single = set.kind === 'either' && set.chips.length === 1
  const labelled = presentation === 'toggle' || iconOnly || single ? false : showLabel || set.kind === 'either'
  const writer = filterWriter(collection)
  const offered = set.chips.filter(chip => !matchesOnly || known?.[chip.key] !== 0 || isChipActive(set, chip, filters, me))
  if (offered.length === 0) return null
  const limited = set.max !== undefined && set.max > 1
  const chips = offered.map(chip => {
    const count = dated ? undefined : counts?.[chip.key]
    const number = count === undefined ? undefined : formatNumber(count, {locale})
    const active = isChipActive(set, chip, filters, me)
    // A chip that leads to no row dims its mark; its words keep their contrast.
    const empty = count === 0 && !active
    const {pressure} = chip
    const countLabel = number === undefined ? undefined : fillLabel(count === 1 ? l.chipCountOne : l.chipCount, {count: number})
    const common = {
      'data-slot': 'filter-choice',
      'data-value': chip.key,
      disabled: isChipBlocked(set, chip, filters, me),
      count,
      countLabel,
      onClick: () => toggleChip(set, chip, {filters, me}, writer),
    }
    if (pressure !== undefined) {
      return (
        <PressureChip
          key={chip.key}
          {...common}
          pressure={pressure}
          markIcon={chip.icon}
          label={chip.label}
          pressed={active}
          empty={empty}
          marksOnly={marksOnly}
          nameWithCount={countLabel === undefined ? undefined : `${chip.label}, ${countLabel}`}
        />
      )
    }
    return (
      <Chip
        key={chip.key}
        {...common}
        data-empty={empty || undefined}
        className={cn(empty && '[&_[data-slot=option-icon]]:opacity-40')}
        tone={set.kind === 'either' ? 'neutral' : undefined}
        active={active}
        leading={<OptionMark icon={iconOnly ? fieldIconOf(field) : chip.icon} tone={chip.tone} tint={chip.tint} color={chip.color} className="size-3" />}
        title={marksOnly ? chip.label : undefined}
        aria-label={marksOnly ? (countLabel === undefined ? chip.label : `${chip.label}, ${countLabel}`) : undefined}
      >
        {marksOnly ? undefined : chip.label}
      </Chip>
    )
  })

  return (
    <div data-slot="filter-chips" data-field={fieldId} className={cn('flex min-w-0 gap-1.5', showLabel && labelled ? 'flex-col' : 'items-center', className)}>
      {/* "Yes" and "No" say nothing without the field: their label stands before them also in a row. A toggle names the field itself. */}
      {labelled && (
        <span aria-hidden data-slot="filter-chips-label" className="caption shrink-0 font-medium text-muted-foreground">
          {field.label}
        </span>
      )}
      <div
        role="group"
        aria-label={field.label}
        aria-describedby={limited ? hintId : undefined}
        data-overflow-parts
        className={cn('flex items-center gap-1.5', wrap && 'flex-wrap')}
      >
        {chips}
      </div>
      {limited && (
        <span id={hintId} className="sr-only">
          {fillLabel(l.maxValues, {count: set.max!})}
        </span>
      )}
    </div>
  )
}
