'use client'

// The filter row (R-02, R-21): what is set and not shown elsewhere, in words.
// The `Toolbar` shows this content itself, in the secondary area of its card;
// a `FilterRow` of a collection with such a toolbar renders nothing, so no
// condition stands twice. On its own, beside controls of the app, it is the
// row of chips below them. One removable chip per filter condition ("Status is one
// of Open, In progress"; its text reopens the editor), one for a sorting that
// deviates from the view's (R-09), one for the search term, and "Clear all".
// The row shows the collection's state and keeps none of its own.
//
// A condition on a field whose pinned control stands visible in the toolbar is
// not repeated: the pill shows it, and so do chips as long as one of them is
// pressed. A condition the chips cannot show, such as a period of its own on a
// field with date chips, stays in the row. A quick filter that has moved into
// "More filters" counts as shown too: the count on that menu stands for it.
//
// Resting state: with nothing left to show the row renders nothing. The gaps
// follow the density of the collection's state.
//
// `useFilterRowContent` gives the toolbar the same content; with `inToolbar`
// the values of a pinned field of tags show as removable tags in the colour of
// their vocabulary, and the search, which the toolbar shows in a field of its
// own, gets no chip.

import {useState, type ReactNode} from 'react'
import {Button} from '../atoms/Button'
import {Tag} from '../atoms/Tag'
import {useCollectionContext} from '../hooks/collection-context'
import {useLabels, useUiLocale} from '../i18n/context'
import {CHIP_FORM, CHIP_REMOVE} from '../internal/chip-form'
import {isTagField} from '../internal/record-tags'
import {FilterEditor} from '../internal/collection/FilterEditor'
import {expressesCondition, filterChipSet} from '../internal/collection/filter-chips'
import {descriptionText, filterDescriber, filterWriter} from '../internal/collection/filters'
import {useConditionsInToolbar, useShownFilterFields} from '../internal/collection/shown-filters'
import {defaultDatePresetLabels, defaultFilterMenuLabels, defaultFilterRowLabels, fillLabel, type FilterRowLabels} from '../internal/collection/labels'
import {cn} from '../lib/cn'
import {findFieldOption} from '../lib/field-format'
import {defaultFilterOperatorLabels, diffState, type FilterCondition, type FilterDescription} from '../lib/collection'
import type {FieldDefinition} from '../lib/fields'
import {CloseIcon} from '../particles/icons'
import {Popover, PopoverContent, PopoverTrigger} from '../ui/popover'

export type {FilterRowLabels}

export interface FilterRowProps {
  className?: string
  labels?: Partial<FilterRowLabels>
}

/** A condition the row shows: as a chip in words, or, for a pinned tag field in a toolbar, as its tags. */
type RowEntry<Row> =
  | {condition: FilterCondition; tagField: FieldDefinition<Row>; description?: undefined}
  | {condition: FilterCondition; tagField?: undefined; description: FilterDescription}

/** What the filter row shows for the state of the collection, and the name of the group it stands in. */
export interface FilterRowContent {
  /** The chips and the button that clears them; `null` with nothing to show. */
  content: ReactNode
  /** Accessible name of the group. */
  region: string
  /** The collection's density, which sets the gaps. */
  density: 'comfortable' | 'compact'
}

export interface FilterRowOptions {
  labels?: Partial<FilterRowLabels>
  /**
   * The content stands in the secondary area of a toolbar's card (E-12): the values of a pinned field with `input:
   * 'tags'` show as removable tags instead of staying with their pill, and the search, which the toolbar shows in
   * its own field, gets no chip. Default false.
   */
  inToolbar?: boolean
  /**
   * The fields whose pinned control stands in the toolbar, when the caller knows them while it renders; the toolbar
   * does, so the server and the first render of the client agree. Default: what a toolbar reported to the collection.
   */
  shown?: ReadonlySet<string>
}

/** The content of the filter row. The toolbar takes it for its secondary area; `FilterRow` stands it on its own. */
export function useFilterRowContent<Row>({labels, inToolbar = false, shown}: FilterRowOptions = {}): FilterRowContent {
  const collection = useCollectionContext<Row>()
  const l = useLabels('filterRow', defaultFilterRowLabels, labels)
  const operatorLabels = useLabels('filterOperators', defaultFilterOperatorLabels)
  const presetLabels = useLabels('dateRangePicker', defaultDatePresetLabels)
  const menuLabels = useLabels('filterMenu', defaultFilterMenuLabels)
  const locale = useUiLocale()
  const reportedFields = useShownFilterFields()
  const shownFields = shown ?? reportedFields
  const {state, baseState, fields} = collection
  const writer = filterWriter(collection)
  const density = state.density

  const tagFieldOf = (condition: FilterCondition) => {
    if (!inToolbar || condition.operator !== 'in' || !shownFields.has(condition.field)) return undefined
    const field = fields.find(candidate => candidate.id === condition.field)
    return isTagField(field) ? field : undefined
  }

  /** Whether the toolbar shows the condition: its field's pill, or one pressed chip of its field. */
  const shownInToolbar = (condition: FilterCondition) => {
    if (!shownFields.has(condition.field)) return false
    const field = fields.find(candidate => candidate.id === condition.field)
    if (field === undefined) return false
    const set = filterChipSet(field, {
      rows: collection.allRows,
      locale,
      labels: {overdue: menuLabels.chipOverdue, noDate: menuLabels.chipNoDate, done: menuLabels.chipDone, yes: operatorLabels.true, no: operatorLabels.false, presets: {...presetLabels}},
      referenceLabel: id => collection.referenceLabel(condition.field, id),
    })
    return set === null || expressesCondition(set, condition, state.filters, collection.currentUser?.id)
  }

  const describe = filterDescriber({
    collectionId: collection.id,
    fields,
    rows: collection.allRows,
    locale,
    labels: operatorLabels,
    presetLabels,
    referenceLabel: collection.referenceLabel,
  })
  const entries = state.filters.flatMap((condition): RowEntry<Row>[] => {
    const tagField = tagFieldOf(condition)
    if (tagField !== undefined) return condition.values.length === 0 ? [] : [{condition, tagField}]
    const description = shownInToolbar(condition) ? null : describe(condition)
    return description === null ? [] : [{condition, description}]
  })
  // The view's own sorting is no deviation worth a chip.
  const sortDeviates = state.sort.length > 0 && diffState(state, baseState).sort !== undefined
  const sortText = state.sort
    .map(entry => {
      const field = fields.find(candidate => candidate.id === entry.field)
      return `${field?.label ?? entry.field} (${entry.direction === 'desc' ? l.descending : l.ascending})`
    })
    .join(', ')
  const search = inToolbar ? '' : state.search.trim()

  const clearAll = () => {
    // A view may carry filters of its own: the first step goes back to them, the second removes them as well.
    const changed = diffState(state, baseState)
    const deviates = changed.filters !== undefined || changed.search !== undefined
    collection.setFilters(deviates ? baseState.filters : [])
    collection.setSearch(deviates ? baseState.search : '')
  }

  if (entries.length === 0 && !sortDeviates && search === '') return {content: null, region: l.region, density}

  const clears = state.filters.length > 0 || (!inToolbar && search !== '')
  const content = (
    <>
      {entries.map((entry, index) =>
        entry.tagField !== undefined ? (
          entry.condition.values.map(value => {
            const {condition, tagField} = entry
            const option = findFieldOption(tagField, value)
            return (
              <Tag
                key={`${index}:${value}`}
                label={option?.label ?? value}
                tint={option?.tint}
                data-field={condition.field}
                onRemove={() => writer.toggle(condition.field, value, condition.operator)}
              />
            )
          })
        ) : (
          <RowChip
            // By position: the chip and its open editor stay while the editor changes the operator.
            key={index}
            slot="filter-chip"
            removeLabel={fillLabel(l.remove, {filter: descriptionText(entry.description)})}
            onRemove={() => writer.remove(entry.condition)}
            editor={<FilterEditor fieldId={entry.condition.field} operator={entry.condition.operator} />}
            editorLabel={entry.description.field}
          >
            <span className="text-muted-foreground">{entry.description.field}</span> {entry.description.operator}
            {entry.description.value !== '' && (
              <>
                {' '}
                <span className="font-medium">{entry.description.value}</span>
              </>
            )}
          </RowChip>
        ),
      )}
      {sortDeviates && (
        <RowChip slot="sort-chip" removeLabel={l.removeSort} onRemove={() => collection.setSort(baseState.sort)}>
          <span className="text-muted-foreground">{l.sort}</span> <span className="font-medium">{sortText}</span>
        </RowChip>
      )}
      {search !== '' && (
        <RowChip slot="search-chip" removeLabel={l.removeSearch} onRemove={() => collection.setSearch('')}>
          <span className="text-muted-foreground">{l.search}:</span> <span className="font-medium">{search}</span>
        </RowChip>
      )}
      {clears && (
        <Button variant="ghost" size="xs" onClick={clearAll}>
          {l.clearAll}
        </Button>
      )}
    </>
  )
  return {content, region: l.region, density}
}

export function FilterRow<Row>({className, labels}: FilterRowProps) {
  const inToolbar = useConditionsInToolbar()
  const {content, region, density} = useFilterRowContent<Row>({labels})
  if (inToolbar || content === null) return null
  return (
    <div
      role="group"
      aria-label={region}
      data-slot="filter-row"
      data-density={density}
      className={cn('flex flex-wrap items-center', density === 'compact' ? 'gap-1.5' : 'gap-2', className)}
    >
      {content}
    </div>
  )
}

interface RowChipProps {
  slot: string
  removeLabel: string
  onRemove: () => void
  /** With an editor the text of the chip is a button that opens it. */
  editor?: ReactNode
  /** Accessible name of the editor's popover. */
  editorLabel?: string
  /** The text of the chip: one sentence, its parts separated by real spaces so that it reads as shown. */
  children: ReactNode
}

const CHIP_TEXT_CLASS = 'inline-flex min-w-0 items-center rounded-sm'

/** One thing that is set, in words, with a cross that removes it. */
function RowChip({slot, removeLabel, onRemove, editor, editorLabel, children}: RowChipProps) {
  const [open, setOpen] = useState(false)
  const text = <span className="truncate">{children}</span>
  return (
    <span data-slot={slot} className={cn(CHIP_FORM, 'surface-control max-w-full pr-1 text-foreground')}>
      {editor === undefined ? (
        <span className={CHIP_TEXT_CLASS}>{text}</span>
      ) : (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button type="button" className={cn(CHIP_TEXT_CLASS, 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring')}>
              {text}
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" aria-label={editorLabel} className="w-80 p-3">
            {editor}
          </PopoverContent>
        </Popover>
      )}
      <button
        type="button"
        aria-label={removeLabel}
        onClick={onRemove}
        className={CHIP_REMOVE}
      >
        <CloseIcon aria-hidden />
      </button>
    </span>
  )
}
