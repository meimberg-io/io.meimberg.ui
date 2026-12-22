'use client'

// The filter group of the toolbar (R-03, R-04, R-05).
//
// `FilterMenu` is the "Filter" button: a popover that lists the filterable
// fields and, after a choice, shows the operator and the value editor of the
// field type. The button counts the active conditions.
//
// `FilterControl` is the quick filter of one field as a pill that sits in the
// toolbar for a filter the view pins. It offers no choice of operator. A
// choice field that takes one value (`maxValues: 1`) opens a menu with the
// icon of each option, a check mark at the chosen one and "All" first; its
// pill shows the chosen value with its icon, else the label of the field. A
// choice field that takes several opens its values with a check box each and
// their numbers where the collection knows them. Any other field opens the
// value editor of its first operator. The pill names the field while it
// carries no condition and the field with its values once it does, never the
// operator. A condition the pill cannot edit, such as "is none of" or two
// conditions on the field, stands as a pill that names it in full and opens
// the filter menu at the field, where the operators are. Every
// pill takes the form of the toolbar's quick filters, the chips beside it
// included.
//
// In a toolbar the pill of a field of tags names the field and the chosen
// tags stand beside it, in the colour of their vocabulary, each with a cross
// that drops it; past `INLINE_TAGS` a "+n" opens the choice.
//
// A choice of one context (`role: 'context'`) leads its pill with the tile of
// the chosen context, flush with the pill's edge, or with a neutral square of
// the grid of all of them while none is chosen; its menu leads every context
// with its tile.
//
// Both read and write the collection of the nearest `CollectionProvider`. A
// field with `dependsOn` is locked until the field it depends on carries a
// filter; when that filter changes, the dependent filter is removed.

import {useState, type ReactNode} from 'react'
import {Button} from '../atoms/Button'
import {Tag} from '../atoms/Tag'
import {useCollectionContext} from '../hooks/collection-context'
import {useLabels, useUiLocale} from '../i18n/context'
import {FilterEditor} from '../internal/collection/FilterEditor'
import {FilterPanel} from '../internal/collection/FilterPanel'
import {filterDescriber, filterWriter, lockingField, referencesInRows} from '../internal/collection/filters'
import {defaultDatePresetLabels, defaultFilterMenuLabels, fillLabel, type FilterMenuLabels} from '../internal/collection/labels'
import {OptionMark} from '../internal/collection/option-mark'
import {CHIP_ACTION, CHIP_CHEVRON, CHIP_CHOICE, CHIP_FORM, CHIP_FORM_QUIET, CHIP_ON, CHIP_WELL, CHIP_WELL_TILE} from '../internal/chip-form'
import {useChipOff, useQuietChips} from '../internal/chip-surface'
import {useInToolbar} from '../internal/collection/shown-filters'
import {expressesConditions, quickFilterOf} from '../internal/collection/quick-filter'
import {isTagField} from '../internal/record-tags'
import {contextMarkOf, roleLeadingOf, type ContextMark} from '../internal/role-value'
import {cn} from '../lib/cn'
import {defaultFilterOperatorLabels} from '../lib/collection'
import {findFieldOption} from '../lib/field-format'
import {fieldRoleOf, type FieldDefinition} from '../lib/fields'
import {ContextTile} from '../particles/ContextTile'
import {Count} from '../particles/Count'
import {ChevronDown, ListFilter} from '../particles/icons'
import {FieldIcon} from '../internal/collection/field-icon'
import {Popover, PopoverContent, PopoverTrigger} from '../ui/popover'
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from '../ui/tooltip'

export type {FilterMenuLabels}

/** The most chosen tags that stand beside the pill of a field of tags; the rest reads as "+n". */
const INLINE_TAGS = 3

export interface FilterMenuProps {
  /** Opens the popover on mount. */
  defaultOpen?: boolean
  className?: string
  labels?: Partial<FilterMenuLabels>
}

export function FilterMenu({defaultOpen = false, className, labels}: FilterMenuProps) {
  const collection = useCollectionContext()
  const l = useLabels('filterMenu', defaultFilterMenuLabels, labels)
  const count = collection.state.filters.length
  const quiet = useQuietChips()
  return (
    <Popover defaultOpen={defaultOpen}>
      <PopoverTrigger asChild>
        <Button variant={quiet ? 'ghost' : 'outline'} size="sm" icon={ListFilter} data-slot="filter-menu" className={className}>
          {l.trigger}
          {count > 0 && <CountBadge count={count} text={fillLabel(l.activeCount, {count})} plain={quiet} />}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={l.trigger} className="w-80 p-3">
        <FilterPanel labels={labels} />
      </PopoverContent>
    </Popover>
  )
}

/** A count as a compartment of the button; a screen reader hears what it counts instead of the bare number. */
function CountBadge({count, text, plain = false}: {count: number; text: string; plain?: boolean}) {
  return (
    <>
      <Count form={plain ? 'plain' : 'flush'} value={count} aria-hidden />
      <span className="sr-only">{text}</span>
    </>
  )
}

const PILL_CLASS = cn(CHIP_FORM, CHIP_ACTION, 'max-w-60')
const QUIET_PILL_CLASS = cn(CHIP_FORM_QUIET, CHIP_ACTION, 'max-w-60')

export interface FilterControlProps {
  /** Id of the field the control filters. */
  field: string
  className?: string
  labels?: Partial<FilterMenuLabels>
}

/** The icon or dot of the option a value names, the mark of its role first; nothing for a value of a field without options. */
function valueMark<Row>(field: FieldDefinition<Row>, value: string | undefined) {
  if (value === undefined || (field.type !== 'select' && field.type !== 'multiSelect')) return null
  const option = field.options.find(candidate => candidate.value === value)
  return option === undefined ? null : (roleLeadingOf(field, option) ?? <OptionMark icon={option.icon} tone={option.tone} tint={option.tint} color={option.color} className="size-3.5" />)
}

/** Whether the options of a choice carry icons, so its pill shows an icon in a well. */
function hasOptionIcons<Row>(field: FieldDefinition<Row>): boolean {
  return (field.type === 'select' || field.type === 'multiSelect') && field.options.some(option => option.icon !== undefined)
}

/** The context a value of a field with `role: 'context'` names: its option, or its record among `options` and the rows. */
function contextOfValue<Row>(field: FieldDefinition<Row>, value: string | undefined, rows: readonly Row[]): ContextMark | undefined {
  if (value === undefined) return undefined
  if (field.type === 'select') return contextMarkOf(field, findFieldOption(field, value))
  if (field.type !== 'reference') return undefined
  const reference = (field.options ?? []).find(candidate => candidate.id === value) ?? referencesInRows(field, rows).find(candidate => candidate.id === value)
  return contextMarkOf(field, reference)
}

/** The well of a quiet choice trigger: the bare icon before the value, without a ground of its own. */
const QUIET_WELL = 'inline-flex shrink-0 items-center text-muted-foreground [&_svg]:size-3.5'

/**
 * What leads the pill of a choice of one context, in its well: the chosen context's tile, else the grid of all. Quiet,
 * the tile stands before the value instead of flush with the edge.
 */
function ContextLead<Row>({field, mark, quiet}: {field: FieldDefinition<Row>; mark: ContextMark | undefined; quiet: boolean}) {
  if (mark !== undefined) {
    if (quiet) return <ContextTile tint={mark.tint} label={mark.label} initials={mark.initials} imageUrl={mark.imageUrl} size={24} decorative className="shrink-0 rounded-full" />
    return <ContextTile tint={mark.tint} label={mark.label} initials={mark.initials} imageUrl={mark.imageUrl} size={24} flush decorative className={CHIP_WELL_TILE} />
  }
  return (
    <span aria-hidden data-slot="all-contexts" className={quiet ? QUIET_WELL : CHIP_WELL}>
      <FieldIcon field={field} />
    </span>
  )
}

/** The well of a choice trigger that shows the icon or dot of the chosen option. */
function OptionWell({children, quiet}: {children: ReactNode; quiet: boolean}) {
  return (
    <span aria-hidden data-slot="choice-well" className={quiet ? QUIET_WELL : CHIP_WELL}>
      {children}
    </span>
  )
}

export function FilterControl<Row>({field: fieldId, className, labels}: FilterControlProps) {
  const collection = useCollectionContext<Row>()
  const l = useLabels('filterMenu', defaultFilterMenuLabels, labels)
  const operatorLabels = useLabels('filterOperators', defaultFilterOperatorLabels)
  const presetLabels = useLabels('dateRangePicker', defaultDatePresetLabels)
  const locale = useUiLocale()
  const [open, setOpen] = useState(false)
  const inToolbar = useInToolbar()
  const quiet = useQuietChips()
  const chipOff = useChipOff()

  const field = collection.fields.find(candidate => candidate.id === fieldId)
  const quick = field === undefined ? null : quickFilterOf(field)
  if (field === undefined || quick === null) return null

  const conditions = collection.state.filters.filter(condition => condition.field === fieldId)
  const waitsFor = lockingField(field, collection.fields, [...collection.baseFilters, ...collection.state.filters])
  const editable = expressesConditions(quick, conditions)
  // In a toolbar the chosen tags stand beside the pill, which names the field.
  const chosenTags =
    inToolbar && editable && isTagField(field)
      ? conditions.flatMap(condition => (condition.operator === 'in' ? condition.values.map(value => ({condition, value})) : []))
      : []
  const describe = filterDescriber({
    collectionId: collection.id,
    fields: collection.fields,
    rows: collection.allRows,
    locale,
    labels: operatorLabels,
    presetLabels,
    referenceLabel: collection.referenceLabel,
  })

  let summary: string | null = null
  if (chosenTags.length > 0) summary = null
  else if (conditions.length > 1) summary = fillLabel(l.conditions, {count: conditions.length})
  else if (conditions.length === 1) {
    const description = describe(conditions[0])
    if (description !== null) {
      // A quick filter names the field and its values, never its operator: "Status: Open, In progress", "Due: This week".
      // A field without values names its choice ("Files: has none"); a condition of another operator names it in full.
      const full = [description.operator, description.value].filter(Boolean).join(' ')
      summary = editable && description.value !== '' ? description.value : full
    }
  }

  // A choice of one shows the chosen value with its icon instead of the field; its name keeps the field.
  const chosen = editable && quick.form === 'choice' && summary !== null
  const name = summary === null ? field.label : `${field.label}: ${summary}`
  const form = editable ? quick.form : 'condition'
  const contextChoice = editable && quick.form === 'choice' && fieldRoleOf(field) === 'context'
  // A choice of one among options with icons keeps its well while nothing is chosen: the icon of the field, as in the grouping.
  const optionMark = contextChoice
    ? null
    : chosen
      ? valueMark(field, conditions[0]?.values[0])
      : editable && quick.form === 'choice' && conditions.length === 0 && hasOptionIcons(field)
        ? <FieldIcon field={field} />
        : null
  const well = contextChoice || optionMark !== null
  const content = (
    <>
      {contextChoice ? (
        <ContextLead field={field} quiet={quiet} mark={chosen ? contextOfValue(field, conditions[0]?.values[0], collection.allRows) : undefined} />
      ) : (
        optionMark !== null && <OptionWell quiet={quiet}>{optionMark}</OptionWell>
      )}
      <span className="truncate">
        {chosen ? (
          summary
        ) : (
          <>
            {field.label}
            {summary !== null && (
              <>
                {': '}
                <span className="text-foreground">{summary}</span>
              </>
            )}
          </>
        )}
      </span>
      {/* Beside the chosen tags the pill is their caption: they follow it instead of a chevron. */}
      {chosenTags.length === 0 && <ChevronDown aria-hidden className={CHIP_CHEVRON} />}
    </>
  )
  const trigger = (props: object) => (
    <button
      type="button"
      data-slot="filter-control"
      data-form={form}
      data-active={conditions.length > 0}
      aria-label={chosen ? name : undefined}
      className={cn(
        quiet ? QUIET_PILL_CLASS : PILL_CLASS,
        // The well speaks for the chosen value and the tags beside the pill for the chosen tags: the pill stays neutral.
        conditions.length > 0 && !well && chosenTags.length === 0 ? CHIP_ON : chipOff,
        well && !quiet && CHIP_CHOICE,
        well && chosen && 'text-foreground',
        // Among quiet chips a chosen value is set in semibold.
        quiet && chosen && 'font-semibold',
        className,
      )}
      {...props}
    >
      {content}
    </button>
  )

  if (waitsFor !== null) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>{trigger({'aria-disabled': true})}</TooltipTrigger>
          <TooltipContent>{fillLabel(l.dependsOn, {field: waitsFor.label})}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  const writer = filterWriter(collection)
  const inlineTags = chosenTags.slice(0, INLINE_TAGS)
  const moreTags = chosenTags.length - inlineTags.length
  return (
    <Popover open={open} onOpenChange={setOpen}>
      {chosenTags.length === 0 ? (
        <PopoverTrigger asChild>{trigger({})}</PopoverTrigger>
      ) : (
        <span data-slot="filter-tags" className="inline-flex min-w-0 items-center gap-1.5">
          <PopoverTrigger asChild>{trigger({})}</PopoverTrigger>
          {inlineTags.map(({condition, value}) => {
            const option = findFieldOption(field, value)
            return (
              <Tag
                key={value}
                label={option?.label ?? value}
                tint={option?.tint}
                data-field={field.id}
                // Among quiet chips a tag takes 24 px, the height of the text beside it.
                className={cn('shrink-0', quiet && 'h-7 px-3 caption')}
                onRemove={() => writer.toggle(field.id, value, condition.operator)}
              />
            )
          })}
          {moreTags > 0 && (
            <button
              type="button"
              data-slot="more-tags"
              aria-label={fillLabel(l.activeCount, {count: chosenTags.length})}
              className="shrink-0 cursor-pointer rounded-sm px-1 caption font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => setOpen(true)}
            >
              +{moreTags}
            </button>
          )}
        </span>
      )}
      <PopoverContent align="start" aria-label={field.label} className={cn('p-3', quick.form === 'choice' && editable ? 'w-64 p-2' : 'w-80')}>
        {editable ? (
          <FilterEditor fieldId={fieldId} operator={quick.operator} quick onChosen={() => setOpen(false)} />
        ) : (
          // The operators stand in the filter menu: its panel opens at the field.
          <FilterPanel initialField={fieldId} labels={labels} />
        )}
      </PopoverContent>
    </Popover>
  )
}
