'use client'

// The filter row below the toolbar (R-02, R-21): what is set, in words. One
// removable chip per filter condition ("Status is one of Open, In progress";
// its text reopens the editor), one for the active sorting (R-09), one for the
// search term, and "Clear all". The row shows the collection's state and keeps
// none of its own.
//
// Resting state: without a filter, a sorting and a search term the row renders
// nothing. The gaps follow the density of the collection's state.

import {useState, type ReactNode} from 'react'
import {Button} from '../atoms/Button'
import {useCollectionContext} from '../hooks/collection-context'
import {useLabels, useUiLocale} from '../i18n/context'
import {FilterEditor} from '../internal/collection/FilterEditor'
import {descriptionText, filterDescriber, filterWriter} from '../internal/collection/filters'
import {defaultDatePresetLabels, defaultFilterRowLabels, fillLabel, type FilterRowLabels} from '../internal/collection/labels'
import {cn} from '../lib/cn'
import {defaultFilterOperatorLabels, diffState} from '../lib/collection'
import {CloseIcon} from '../particles/icons'
import {Popover, PopoverContent, PopoverTrigger} from '../ui/popover'

export type {FilterRowLabels}

export interface FilterRowProps {
  className?: string
  labels?: Partial<FilterRowLabels>
}

export function FilterRow<Row>({className, labels}: FilterRowProps) {
  const collection = useCollectionContext<Row>()
  const l = useLabels('filterRow', defaultFilterRowLabels, labels)
  const operatorLabels = useLabels('filterOperators', defaultFilterOperatorLabels)
  const presetLabels = useLabels('dateRangePicker', defaultDatePresetLabels)
  const locale = useUiLocale()
  const {state, baseState, fields} = collection

  const describe = filterDescriber({
    collectionId: collection.id,
    fields,
    rows: collection.allRows,
    locale,
    labels: operatorLabels,
    presetLabels,
    referenceLabel: collection.referenceLabel,
  })
  const chips = state.filters.flatMap(condition => {
    const description = describe(condition)
    return description === null ? [] : [{condition, description}]
  })
  const sortText = state.sort
    .map(entry => {
      const field = fields.find(candidate => candidate.id === entry.field)
      return `${field?.label ?? entry.field} (${entry.direction === 'desc' ? l.descending : l.ascending})`
    })
    .join(', ')
  const search = state.search.trim()

  if (chips.length === 0 && state.sort.length === 0 && search === '') return null

  const writer = filterWriter(collection)
  const clearAll = () => {
    // A view may carry filters of its own: the first step goes back to them, the second removes them as well.
    const changed = diffState(state, baseState)
    const deviates = changed.filters !== undefined || changed.search !== undefined
    collection.setFilters(deviates ? baseState.filters : [])
    collection.setSearch(deviates ? baseState.search : '')
  }

  return (
    <div
      role="group"
      aria-label={l.region}
      data-slot="filter-row"
      data-density={state.density}
      className={cn('flex flex-wrap items-center', state.density === 'compact' ? 'gap-1.5' : 'gap-2', className)}
    >
      {chips.map(({condition, description}, index) => (
        <RowChip
          // By position: the chip and its open editor stay while the editor changes the operator.
          key={index}
          slot="filter-chip"
          removeLabel={fillLabel(l.remove, {filter: descriptionText(description)})}
          onRemove={() => writer.remove(condition)}
          editor={<FilterEditor fieldId={condition.field} operator={condition.operator} />}
          editorLabel={description.field}
        >
          <span className="text-muted-foreground">{description.field}</span> {description.operator}
          {description.value !== '' && (
            <>
              {' '}
              <span className="font-medium">{description.value}</span>
            </>
          )}
        </RowChip>
      ))}
      {state.sort.length > 0 && (
        <RowChip slot="sort-chip" removeLabel={l.removeSort} onRemove={() => collection.setSort([])}>
          <span className="text-muted-foreground">{l.sort}</span> <span className="font-medium">{sortText}</span>
        </RowChip>
      )}
      {search !== '' && (
        <RowChip slot="search-chip" removeLabel={l.removeSearch} onRemove={() => collection.setSearch('')}>
          <span className="text-muted-foreground">{l.search}:</span> <span className="font-medium">{search}</span>
        </RowChip>
      )}
      {(chips.length > 0 || search !== '') && (
        <Button variant="ghost" size="xs" onClick={clearAll}>
          {l.clearAll}
        </Button>
      )}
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

const CHIP_TEXT_CLASS = 'inline-flex h-full min-w-0 items-center rounded-l-full pl-2.5 pr-1'

/** One thing that is set, in words, with a cross that removes it. */
function RowChip({slot, removeLabel, onRemove, editor, editorLabel, children}: RowChipProps) {
  const [open, setOpen] = useState(false)
  const text = <span className="truncate">{children}</span>
  return (
    <span data-slot={slot} className="inline-flex h-6.5 max-w-full shrink-0 items-center rounded-full border border-border bg-card caption text-foreground">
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
        className="mr-1.5 inline-flex cursor-pointer items-center justify-center rounded-full p-0.5 hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <CloseIcon aria-hidden className="size-3" />
      </button>
    </span>
  )
}
