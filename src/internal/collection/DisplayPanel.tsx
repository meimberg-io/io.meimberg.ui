'use client'

// The content of the display menu (R-09, R-13, R-22): view type, grouping,
// sorting, columns, density and the display options an app adds. The popover
// of the toolbar and the sheet of a narrow screen show the same panel.

import type {ReactNode} from 'react'
import {Button} from '../../atoms/Button'
import {SegmentedControl} from '../../atoms/SegmentedControl'
import {Select} from '../../atoms/Select'
import {useCollectionContext} from '../../hooks/collection-context'
import {useLabels} from '../../i18n/context'
import {cn} from '../../lib/cn'
import type {CollectionDensity, CollectionSort} from '../../lib/collection'
import {isGroupableField} from '../../lib/fields'
import type {IconComponent} from '../../lib/variants'
import {AddIcon, ArrowDown, ArrowUp} from '../../particles/icons'
import {Checkbox} from '../../ui/checkbox'
import {defaultDisplayMenuLabels, fillLabel, type DisplayMenuLabels} from './labels'

/** A view type as the display menu names it. */
export interface DisplayViewType {
  /** Key of the view type as the collection lists it in `viewTypes`. */
  key: string
  label: string
  icon?: IconComponent
}

/** A display option an app adds; the choice is stored with the view under `state.display[key]`. */
export interface DisplayOption {
  key: string
  label: string
  /** The first choice applies while the view stores none. */
  choices: {value: string; label: string}[]
}

const MAX_SORT_LEVELS = 2
const SEGMENTED_UP_TO = 3

export interface DisplayPanelProps {
  viewTypes?: DisplayViewType[]
  options?: DisplayOption[]
  labels?: Partial<DisplayMenuLabels>
  className?: string
}

export function DisplayPanel<Row>({viewTypes, options, labels, className}: DisplayPanelProps) {
  const collection = useCollectionContext<Row>()
  const l = useLabels('displayMenu', defaultDisplayMenuLabels, labels)
  const {fields, state} = collection

  const typeChoices = collection.viewTypes.map(key => {
    const named = viewTypes?.find(entry => entry.key === key)
    return {value: key, label: named?.label ?? key, icon: named?.icon}
  })
  const groupable = fields.filter(isGroupableField)
  const sortable = fields.filter(field => field.sortable !== false)

  const setSortLevel = (level: number, next: CollectionSort | null) => {
    const sort = state.sort.slice(0, MAX_SORT_LEVELS)
    if (next === null) sort.splice(level, 1)
    else sort[level] = next
    collection.setSort(sort)
  }
  const sortLevels = state.sort.slice(0, MAX_SORT_LEVELS)
  const unsorted = sortable.filter(field => !sortLevels.some(entry => entry.field === field.id))

  const allIds = fields.map(field => field.id)
  const visibleIds = state.columns ?? allIds
  const toggleColumn = (id: string) => {
    const shown = visibleIds.includes(id)
    if (shown && visibleIds.length === 1) return
    let next: string[]
    if (shown) next = visibleIds.filter(entry => entry !== id)
    else {
      // A view that keeps the order of the definition takes the column back at its place; a custom order appends it.
      const inDefinitionOrder = allIds.filter(entry => visibleIds.includes(entry)).every((entry, index) => entry === visibleIds[index])
      next = inDefinitionOrder ? allIds.filter(entry => entry === id || visibleIds.includes(entry)) : [...visibleIds, id]
    }
    collection.setColumns(next.length === allIds.length && next.every((entry, index) => entry === allIds[index]) ? null : next)
  }
  const listedColumns = [...visibleIds.filter(id => allIds.includes(id)), ...allIds.filter(id => !visibleIds.includes(id))]

  return (
    <div data-slot="display-panel" className={cn('flex flex-col gap-4', className)}>
      {typeChoices.length > 1 && (
        <Section title={l.viewType}>
          <SegmentedControl
            size="xs"
            className="w-full"
            aria-label={l.viewType}
            value={state.viewType}
            options={typeChoices}
            onChange={collection.setViewType}
          />
        </Section>
      )}

      <Section title={l.grouping}>
        <Select
          size="sm"
          aria-label={l.grouping}
          value={state.grouping}
          clearLabel={l.none}
          options={groupable.map(field => ({value: field.id, label: field.label}))}
          onChange={collection.setGrouping}
        />
      </Section>

      <Section title={l.sorting}>
        <div className="flex flex-col gap-2">
          {(sortLevels.length === 0 ? [null] : sortLevels).map((entry, level) => {
            const ownField = entry === null ? undefined : sortable.find(field => field.id === entry.field)
            const choices = [...(ownField ? [ownField] : []), ...unsorted]
            return (
              <div key={level} className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <Select
                    size="sm"
                    aria-label={fillLabel(l.sortField, {level: level + 1})}
                    value={entry?.field ?? null}
                    clearLabel={l.none}
                    options={choices.map(field => ({value: field.id, label: field.label}))}
                    onChange={next => setSortLevel(level, next === null ? null : {field: next, direction: entry?.direction ?? 'asc'})}
                  />
                </div>
                {entry !== null && (
                  <SegmentedControl
                    size="xs"
                    aria-label={fillLabel(l.sortDirection, {level: level + 1})}
                    value={entry.direction}
                    options={[
                      {value: 'asc', icon: ArrowUp, ariaLabel: l.ascending},
                      {value: 'desc', icon: ArrowDown, ariaLabel: l.descending},
                    ]}
                    onChange={direction => setSortLevel(level, {field: entry.field, direction})}
                  />
                )}
              </div>
            )
          })}
          {sortLevels.length === 1 && unsorted.length > 0 && (
            <Button
              variant="ghost"
              size="xs"
              icon={AddIcon}
              className="self-start"
              onClick={() => setSortLevel(1, {field: unsorted[0].id, direction: 'asc'})}
            >
              {l.addSort}
            </Button>
          )}
        </div>
      </Section>

      <Section
        title={l.columns}
        action={
          <Button variant="ghost" size="xs" disabled={state.columns === null} onClick={() => collection.setColumns(null)}>
            {l.showAllColumns}
          </Button>
        }
      >
        <div role="group" aria-label={l.columns} className="-mx-1 flex max-h-56 flex-col overflow-y-auto">
          {listedColumns.map(id => {
            const field = fields.find(candidate => candidate.id === id)
            if (field === undefined) return null
            const shown = visibleIds.includes(id)
            return (
              <label key={id} className="flex cursor-pointer items-center gap-2.5 rounded-sm px-1 py-1.5 body-sm text-foreground hover:bg-accent/40">
                <Checkbox checked={shown} disabled={shown && visibleIds.length === 1} onCheckedChange={() => toggleColumn(id)} />
                <span className="min-w-0 flex-1 truncate">{field.label}</span>
              </label>
            )
          })}
        </div>
      </Section>

      <Section title={l.density}>
        <SegmentedControl<CollectionDensity>
          size="xs"
          className="w-full"
          aria-label={l.density}
          value={state.density}
          options={[
            {value: 'comfortable', label: l.comfortable},
            {value: 'compact', label: l.compact},
          ]}
          onChange={collection.setDensity}
        />
      </Section>

      {options?.map(option => {
        const value = state.display[option.key] ?? option.choices[0]?.value
        if (value === undefined) return null
        const change = (next: string) => collection.setDisplay(option.key, next)
        return (
          <Section key={option.key} title={option.label}>
            {option.choices.length <= SEGMENTED_UP_TO ? (
              <SegmentedControl size="xs" className="w-full" aria-label={option.label} value={value} options={option.choices} onChange={change} />
            ) : (
              <Select size="sm" aria-label={option.label} value={value} options={option.choices} onChange={change} />
            )}
          </Section>
        )
      })}
    </div>
  )
}

interface SectionProps {
  title: string
  /** Sits at the end of the title line. */
  action?: ReactNode
  children: ReactNode
}

function Section({title, action, children}: SectionProps) {
  return (
    <section className="flex flex-col gap-1.5">
      <div className="flex min-h-6.5 items-center justify-between gap-2">
        <h3 className="caption font-medium text-muted-foreground">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  )
}
