'use client'

// The content of the filter menu: the list of filterable fields, and after a
// choice the editor of that field's filter. The popover of the toolbar and the
// sheet of a narrow screen show the same panel.

import {useState} from 'react'
import {Badge} from '../../atoms/Badge'
import {IconButton} from '../../atoms/IconButton'
import {TextField} from '../../atoms/TextField'
import {useCollectionContext} from '../../hooks/collection-context'
import {useLabels} from '../../i18n/context'
import {cn} from '../../lib/cn'
import {ChevronLeft, ChevronRight} from '../../particles/icons'
import {FilterEditor} from './FilterEditor'
import {filterableFields, lockingField} from './filters'
import {defaultFilterMenuLabels, fillLabel, type FilterMenuLabels} from './labels'

const SEARCHABLE_FROM = 9

export interface FilterPanelProps {
  labels?: Partial<FilterMenuLabels>
  className?: string
}

export function FilterPanel<Row>({labels, className}: FilterPanelProps) {
  const collection = useCollectionContext<Row>()
  const l = useLabels('filterMenu', defaultFilterMenuLabels, labels)
  const [fieldId, setFieldId] = useState<string | null>(null)
  // The field the editor was left from: its row takes the focus back.
  const [leftFieldId, setLeftFieldId] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  const fields = filterableFields(collection.fields)
  const {filters} = collection.state
  const chosen = fields.find(field => field.id === fieldId)

  if (chosen !== undefined) {
    return (
      <div data-slot="filter-panel" className={cn('flex flex-col gap-3', className)}>
        <div className="flex items-center gap-1">
          <IconButton
            size="xs"
            aria-label={l.back}
            autoFocus
            onClick={() => {
              setLeftFieldId(chosen.id)
              setFieldId(null)
            }}
          >
            <ChevronLeft />
          </IconButton>
          <span className="body-sm font-medium text-foreground">{chosen.label}</span>
        </div>
        <FilterEditor fieldId={chosen.id} />
      </div>
    )
  }

  const needle = query.trim().toLowerCase()
  const listed = fields.filter(field => field.label.toLowerCase().includes(needle))
  return (
    <div data-slot="filter-panel" className={cn('flex flex-col gap-2', className)}>
      {fields.length >= SEARCHABLE_FROM && (
        <TextField
          className="h-8 body-sm"
          aria-label={l.searchFields}
          placeholder={l.searchFields}
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
      )}
      <ul aria-label={l.fields} className="-mx-1 flex max-h-80 flex-col overflow-y-auto">
        {listed.map(field => {
          const waitsFor = lockingField(field, collection.fields, filters)
          const active = filters.filter(condition => condition.field === field.id).length
          const hint = waitsFor === null ? null : fillLabel(l.dependsOn, {field: waitsFor.label})
          return (
            <li key={field.id}>
              <button
                type="button"
                aria-disabled={waitsFor !== null || undefined}
                autoFocus={field.id === leftFieldId}
                onClick={() => {
                  if (waitsFor === null) setFieldId(field.id)
                }}
                className={cn(
                  'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left body-sm text-foreground transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  waitsFor === null ? 'cursor-pointer hover:bg-accent/50' : 'cursor-not-allowed',
                )}
              >
                <span className={cn('flex min-w-0 flex-1 flex-col', waitsFor !== null && 'text-muted-foreground')}>
                  <span className="truncate">{field.label}</span>
                  {hint !== null && <span className="caption">{hint}</span>}
                </span>
                {active > 0 && (
                  <>
                    <Badge tone="primary" compact aria-hidden>
                      {active}
                    </Badge>
                    <span className="sr-only">{fillLabel(l.activeCount, {count: active})}</span>
                  </>
                )}
                {waitsFor === null && <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />}
              </button>
            </li>
          )
        })}
      </ul>
      {listed.length === 0 && <p className="body-sm text-muted-foreground">{l.noFields}</p>}
    </div>
  )
}
