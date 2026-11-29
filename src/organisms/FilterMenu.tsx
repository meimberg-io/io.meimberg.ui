'use client'

// The filter group of the toolbar (R-03, R-04, R-05).
//
// `FilterMenu` is the "Filter" button: a popover that lists the filterable
// fields and, after a choice, shows the operator and the value editor of the
// field type. `FilterControl` is the editor of one field as a pill that sits
// in the toolbar for a filter the view pins. The button counts the active
// conditions and, as "+n", the pinned controls the toolbar has no room for.
//
// Both read and write the collection of the nearest `CollectionProvider`. A
// field with `dependsOn` is locked until the field it depends on carries a
// filter; when that filter changes, the dependent filter is removed.

import {useState} from 'react'
import {Badge} from '../atoms/Badge'
import {Button} from '../atoms/Button'
import {useCollectionContext} from '../hooks/collection-context'
import {useLabels, useUiLocale} from '../i18n/context'
import {FilterEditor} from '../internal/collection/FilterEditor'
import {FilterPanel} from '../internal/collection/FilterPanel'
import {filterDescriber, lockingField} from '../internal/collection/filters'
import {defaultDatePresetLabels, defaultFilterMenuLabels, fillLabel, type FilterMenuLabels} from '../internal/collection/labels'
import {cn} from '../lib/cn'
import {defaultFilterOperatorLabels, filterOperators} from '../lib/collection'
import {ChevronDown, ListFilter} from '../particles/icons'
import {Popover, PopoverContent, PopoverTrigger} from '../ui/popover'
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from '../ui/tooltip'

export type {FilterMenuLabels}

export interface FilterMenuProps {
  /** Opens the popover on mount. */
  defaultOpen?: boolean
  /** Number of pinned filter controls that are left out for lack of room; the button shows it. Default 0. */
  hiddenPinned?: number
  className?: string
  labels?: Partial<FilterMenuLabels>
}

export function FilterMenu({defaultOpen = false, hiddenPinned = 0, className, labels}: FilterMenuProps) {
  const collection = useCollectionContext()
  const l = useLabels('filterMenu', defaultFilterMenuLabels, labels)
  const count = collection.state.filters.length
  return (
    <Popover defaultOpen={defaultOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="xs" icon={ListFilter} data-slot="filter-menu" className={className}>
          {l.trigger}
          {count > 0 && <CountBadge count={count} text={fillLabel(l.activeCount, {count})} />}
          {hiddenPinned > 0 && (
            <span data-slot="hidden-pinned" className="inline-flex" title={fillLabel(l.hiddenCount, {count: hiddenPinned})}>
              <Badge variant="outline" compact aria-hidden>
                +{hiddenPinned}
              </Badge>
              <span className="sr-only">{fillLabel(l.hiddenCount, {count: hiddenPinned})}</span>
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={l.trigger} className="w-80 p-3">
        <FilterPanel labels={labels} />
      </PopoverContent>
    </Popover>
  )
}

/** A count as a badge; a screen reader hears what it counts instead of the bare number. */
function CountBadge({count, text}: {count: number; text: string}) {
  return (
    <>
      <Badge tone="primary" compact aria-hidden>
        {count}
      </Badge>
      <span className="sr-only">{text}</span>
    </>
  )
}

const PILL_CLASS =
  'pill-hover inline-flex h-6.5 max-w-60 shrink-0 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 caption font-medium text-muted-foreground cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 data-[state=open]:bg-accent/40 data-[active=true]:border-foreground/20 aria-disabled:cursor-not-allowed aria-disabled:opacity-50'

export interface FilterControlProps {
  /** Id of the field the control filters. */
  field: string
  className?: string
  labels?: Partial<FilterMenuLabels>
}

export function FilterControl<Row>({field: fieldId, className, labels}: FilterControlProps) {
  const collection = useCollectionContext<Row>()
  const l = useLabels('filterMenu', defaultFilterMenuLabels, labels)
  const operatorLabels = useLabels('filterOperators', defaultFilterOperatorLabels)
  const presetLabels = useLabels('dateRangePicker', defaultDatePresetLabels)
  const locale = useUiLocale()
  const [open, setOpen] = useState(false)

  const field = collection.fields.find(candidate => candidate.id === fieldId)
  if (field === undefined || filterOperators(field).length === 0) return null

  const conditions = collection.state.filters.filter(condition => condition.field === fieldId)
  const waitsFor = lockingField(field, collection.fields, [...collection.baseFilters, ...collection.state.filters])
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
  if (conditions.length > 1) summary = fillLabel(l.conditions, {count: conditions.length})
  else if (conditions.length === 1) {
    const description = describe(conditions[0])
    if (description !== null) {
      // A plain choice of values reads without its operator: "Status: Open, In progress".
      summary = conditions[0].operator === 'in' ? description.value : [description.operator, description.value].filter(Boolean).join(' ')
    }
  }

  const content = (
    <>
      <span className="truncate">
        {field.label}
        {summary !== null && (
          <>
            {': '}
            <span className="text-foreground">{summary}</span>
          </>
        )}
      </span>
      <ChevronDown aria-hidden className="size-[11px] shrink-0" />
    </>
  )

  if (waitsFor !== null) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" aria-disabled data-slot="filter-control" className={cn(PILL_CLASS, className)}>
              {content}
            </button>
          </TooltipTrigger>
          <TooltipContent>{fillLabel(l.dependsOn, {field: waitsFor.label})}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" data-slot="filter-control" data-active={conditions.length > 0} className={cn(PILL_CLASS, className)}>
          {content}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={field.label} className="w-80 p-3">
        <FilterEditor fieldId={fieldId} />
      </PopoverContent>
    </Popover>
  )
}
