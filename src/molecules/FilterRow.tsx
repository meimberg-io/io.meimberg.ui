'use client'

// The filter row (R-02, R-21): what is set and not shown elsewhere, in words.
// The `Toolbar` shows this content itself, in the secondary area of its card;
// a `FilterRow` of a collection with such a toolbar renders nothing, so no
// condition stands twice. On its own, beside controls of the app, it is the
// row of chips below them. One removable chip per filter condition ("Status is one
// of Open, In progress"; its text reopens the editor), or in the form `values`
// one per chosen value of a field with options, its mark and its label alone
// ("● Open", "● In progress"), the field named for assistive technology only;
// a condition of another kind there shows the field's icon in place of its name, one for a sorting that
// deviates from the view's (R-09), one for the search term, and "Clear all".
// The row shows the collection's state and keeps none of its own.
//
// A condition on a field whose pinned control stands visible in the toolbar is
// not repeated: the pill shows it, and so do chips as long as one of them is
// pressed. A condition the chips cannot show, such as a period of its own on a
// field with date chips, stays in the row. A quick filter that has moved into
// "More filters" counts as shown too: the count on that menu stands for it.
//
// Resting state: with nothing left to show the row renders nothing.
//
// `useFilterRowContent` gives the toolbar the same content; with `inToolbar`
// the search, which the toolbar shows in a field of its own, gets no chip, and
// neither do the tags of a pinned field of tags, which stand beside its pill.

import {useState, type ReactNode} from 'react'
import {AnimatePresence} from 'motion/react'
import * as m from 'motion/react-m'
import {Button} from '../atoms/Button'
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
import {ENTER, EXIT, MotionScope, SETTLE} from '../internal/motion'
import {useSortShown} from '../internal/collection/sort-shown'
import {defaultFilterOperatorLabels, diffState, type FilterCondition, type FilterDescription} from '../lib/collection'
import {CloseIcon} from '../particles/icons'
import {OptionMark} from '../internal/collection/option-mark'
import {FieldIcon} from '../internal/collection/field-icon'
import type {FieldOption} from '../lib/fields'
import {Popover, PopoverContent, PopoverTrigger} from '../ui/popover'

export type {FilterRowLabels}

export interface FilterRowProps {
  className?: string
  labels?: Partial<FilterRowLabels>
  /** How a chip reads: the condition in words (default) or the chosen values alone (`FilterRowOptions.chipForm`). */
  chipForm?: FilterChipForm
}

/** A condition the row shows, as a chip in words. */
interface RowEntry {
  condition: FilterCondition
  description: FilterDescription
}

/** What the filter row shows for the state of the collection, and the name of the group it stands in. */
export interface FilterRowContent {
  /** The chips and the button that clears them; `null` with nothing to show. */
  content: ReactNode
  /** Accessible name of the group. */
  region: string
}

export interface FilterRowOptions {
  labels?: Partial<FilterRowLabels>
  /**
   * The content stands in the secondary area of a toolbar's card (E-12): the values of a pinned field with `input:
   * 'tags'` stay beside its pill, and the search, which the toolbar shows in its own field, gets no chip. Default
   * false.
   */
  inToolbar?: boolean
  /**
   * The fields whose pinned control stands in the toolbar, when the caller knows them while it renders; the toolbar
   * does, so the server and the first render of the client agree. Default: what a toolbar reported to the collection.
   */
  shown?: ReadonlySet<string>
  /**
   * `sentence` (default): a chip per condition in words, "Tags contains Urgent, Paid". `values`: a chip per chosen
   * value of a field with options, its mark (the option's icon or dot, else the field's icon) and its label; where
   * the app marks its fields apart, e.g. by colour (`data-field`), the name of the field need not stand.
   */
  chipForm?: FilterChipForm
}

/** How a chip of the filter row reads: the condition in words, or the chosen values alone. */
export type FilterChipForm = 'sentence' | 'values'

/** The operators whose chosen values the form `values` shows one by one. */
const VALUE_OPERATORS: ReadonlySet<string> = new Set(['in', 'all'])

/** The content of the filter row. The toolbar takes it for its secondary area; `FilterRow` stands it on its own. */
export function useFilterRowContent<Row>({labels, inToolbar = false, shown, chipForm = 'sentence'}: FilterRowOptions = {}): FilterRowContent {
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
  const sortShown = useSortShown()

  const isShownTags = (condition: FilterCondition) =>
    inToolbar && condition.operator === 'in' && shownFields.has(condition.field) && isTagField(fields.find(candidate => candidate.id === condition.field))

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
  const entries = state.filters.flatMap((condition): RowEntry[] => {
    if (isShownTags(condition)) return []
    const description = shownInToolbar(condition) ? null : describe(condition)
    return description === null ? [] : [{condition, description}]
  })
  // The view's own sorting is no deviation worth a chip, and neither is one that a sorting menu above the list names.
  const sortDeviates = !sortShown && state.sort.length > 0 && diffState(state, baseState).sort !== undefined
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

  if (entries.length === 0 && !sortDeviates && search === '') return {content: null, region: l.region}

  const clears = state.filters.length > 0 || (!inToolbar && search !== '')
  const seen = new Map<string, number>()
  const chips = entries.flatMap(entry => {
    // By field and its place among the chips of that field: the chip and its open editor stay while the editor
    // changes the operator, and a chip that goes leaves as itself.
    const occurrence = seen.get(entry.condition.field) ?? 0
    seen.set(entry.condition.field, occurrence + 1)
    const field = fields.find(candidate => candidate.id === entry.condition.field)
    const editor = <FilterEditor fieldId={entry.condition.field} operator={entry.condition.operator} />
    if (chipForm === 'values' && field !== undefined) {
      const options = 'options' in field && Array.isArray(field.options) ? (field.options as readonly FieldOption[]) : undefined
      if (options !== undefined && VALUE_OPERATORS.has(entry.condition.operator) && entry.condition.values.length > 0) {
        return entry.condition.values.map(value => {
          const option = options.find(candidate => candidate.value === value)
          const label = option?.label ?? collection.referenceLabel(field.id, value) ?? value
          const marked = option !== undefined && (option.icon ?? option.color ?? option.tint ?? option.tone) !== undefined
          return (
            <RowChip
              key={`${entry.condition.field}:${entry.condition.operator}:${value}`}
              slot="filter-chip"
              field={entry.condition.field}
              removeLabel={fillLabel(l.remove, {filter: `${entry.description.field}: ${label}`})}
              onRemove={() => writer.toggle(entry.condition.field, value, entry.condition.operator)}
              editor={editor}
              editorLabel={entry.description.field}
              leading={
                marked ? (
                  <OptionMark icon={option.icon} tone={option.tone} tint={option.tint} color={option.color} />
                ) : (
                  <FieldIcon field={field} className="size-3.5 shrink-0 text-muted-foreground" />
                )
              }
            >
              <span className="sr-only">{entry.description.field}: </span>
              <span className="font-medium">{label}</span>
            </RowChip>
          )
        })
      }
      return [
        <RowChip
          key={`${entry.condition.field}:${occurrence}`}
          slot="filter-chip"
          field={entry.condition.field}
          removeLabel={fillLabel(l.remove, {filter: descriptionText(entry.description)})}
          onRemove={() => writer.remove(entry.condition)}
          editor={editor}
          editorLabel={entry.description.field}
          leading={<FieldIcon field={field} className="size-3.5 shrink-0 text-muted-foreground" />}
        >
          <span className="sr-only">{entry.description.field} </span>
          {entry.description.operator}
          {entry.description.value !== '' && (
            <>
              {' '}
              <span className="font-medium">{entry.description.value}</span>
            </>
          )}
        </RowChip>,
      ]
    }
    return [
      <RowChip
        key={`${entry.condition.field}:${occurrence}`}
        slot="filter-chip"
        field={entry.condition.field}
        removeLabel={fillLabel(l.remove, {filter: descriptionText(entry.description)})}
        onRemove={() => writer.remove(entry.condition)}
        editor={editor}
        editorLabel={entry.description.field}
      >
        <span className="text-muted-foreground">{entry.description.field}</span> {entry.description.operator}
        {entry.description.value !== '' && (
          <>
            {' '}
            <span className="font-medium">{entry.description.value}</span>
          </>
        )}
      </RowChip>,
    ]
  })
  // Chips come and go; the ones beside them and the button after them slide into place.
  const content = (
    <MotionScope>
      <AnimatePresence initial={false}>
        {chips}
        {sortDeviates && (
          <RowChip key="sort" slot="sort-chip" removeLabel={l.removeSort} onRemove={() => collection.setSort(baseState.sort)}>
            <span className="text-muted-foreground">{l.sort}</span> <span className="font-medium">{sortText}</span>
          </RowChip>
        )}
        {search !== '' && (
          <RowChip key="search" slot="search-chip" removeLabel={l.removeSearch} onRemove={() => collection.setSearch('')}>
            <span className="text-muted-foreground">{l.search}:</span> <span className="font-medium">{search}</span>
          </RowChip>
        )}
        {clears && (
          <m.span key="clear-all" layout="position" transition={{layout: SETTLE}} className="inline-flex">
            <Button variant="ghost" size="sm" onClick={clearAll}>
              {l.clearAll}
            </Button>
          </m.span>
        )}
      </AnimatePresence>
    </MotionScope>
  )
  return {content, region: l.region}
}

export function FilterRow<Row>({className, labels, chipForm}: FilterRowProps) {
  const inToolbar = useConditionsInToolbar()
  const {content, region} = useFilterRowContent<Row>({labels, chipForm})
  if (inToolbar || content === null) return null
  return (
    <div
      role="group"
      aria-label={region}
      data-slot="filter-row"
      className={cn('flex flex-wrap items-center gap-2', className)}
    >
      {content}
    </div>
  )
}

interface RowChipProps {
  slot: string
  /** The field of a filter chip, as `data-field`, so an app can mark its chips by field, e.g. in a colour of its own. */
  field?: string
  removeLabel: string
  onRemove: () => void
  /** With an editor the text of the chip is a button that opens it. */
  editor?: ReactNode
  /** Accessible name of the editor's popover. */
  editorLabel?: string
  /** A mark before the text, e.g. the icon or dot of a value; decorative. */
  leading?: ReactNode
  /** The text of the chip: one sentence, its parts separated by real spaces so that it reads as shown. */
  children: ReactNode
}

const CHIP_TEXT_CLASS = 'inline-flex min-w-0 items-center gap-1.5 rounded-sm'

/** One thing that is set, in words, with a cross that removes it. */
function RowChip({slot, field, removeLabel, onRemove, editor, editorLabel, leading, children}: RowChipProps) {
  const [open, setOpen] = useState(false)
  const text = (
    <>
      {leading}
      <span className="truncate">{children}</span>
    </>
  )
  return (
    <m.span
      data-slot={slot}
      data-field={field}
      layout="position"
      initial={{opacity: 0, scale: 0.92}}
      animate={{opacity: 1, scale: 1, transition: ENTER}}
      exit={{opacity: 0, scale: 0.92, transition: EXIT}}
      transition={{layout: SETTLE}}
      className={cn(CHIP_FORM, 'surface-control max-w-full pr-1 text-foreground')}
    >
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
    </m.span>
  )
}
