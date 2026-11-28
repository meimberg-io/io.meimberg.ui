'use client'

// The footer of a list page: the number of rows ("12 of 60 rows" when filters
// or the search reduce it), the aggregates of the visible fields that declare
// one, and paging when a page size is given.
//
// In client mode the aggregates are computed over the filtered rows. In server
// mode the rows are one page of the answer, so the server's `totals` are shown
// and `collection.total` counts the rows.

import {IconButton} from '../atoms/IconButton'
import {useCollectionContext} from '../hooks/collection-context'
import {useLabels, useUiLocale} from '../i18n/context'
import {defaultListFooterLabels, fillLabel, type ListFooterLabels} from '../internal/collection/labels'
import {cn} from '../lib/cn'
import {aggregateField, isNumericField, type NumericFieldDefinition} from '../lib/fields'
import {formatCurrency, formatDuration, formatNumber, formatPercent, type DurationDisplay} from '../lib/format'
import {ChevronLeft, ChevronRight} from '../particles/icons'

export type {ListFooterLabels}

export interface ListFooterProps {
  /** Rows per page. With it the footer shows the paging and writes the page through `setPage`. */
  pageSize?: number
  /** Server mode: the aggregate per field id over all rows that match. */
  totals?: Record<string, number | null>
  /** Shows the aggregates. Default true. */
  showAggregates?: boolean
  /** Format of durations. Default: the field's own. */
  durationDisplay?: DurationDisplay
  className?: string
  labels?: Partial<ListFooterLabels>
}

function formatAggregate<Row>(field: NumericFieldDefinition<Row>, value: number, locale: string, durationDisplay: DurationDisplay | undefined): string {
  if (field.aggregate === 'count') return formatNumber(value, {locale})
  switch (field.type) {
    case 'currency':
      return formatCurrency(value, {locale, currency: field.currency, decimals: field.decimals})
    case 'percent':
      return formatPercent(value, {locale, decimals: field.decimals, basis: field.basis})
    case 'duration':
      return formatDuration(value, {locale, display: durationDisplay ?? field.display})
    case 'number': {
      const text = formatNumber(value, {locale, decimals: field.decimals})
      return field.unit ? `${text} ${field.unit}` : text
    }
  }
}

export function ListFooter<Row>({pageSize, totals, showAggregates = true, durationDisplay, className, labels}: ListFooterProps) {
  const collection = useCollectionContext<Row>()
  const l = useLabels('listFooter', defaultListFooterLabels, labels)
  const locale = useUiLocale()
  const {mode, total, rows, allRows, state} = collection

  const count = (value: number) => formatNumber(value, {locale})
  const reduced = mode === 'client' && total < allRows.length
  const countText = reduced
    ? fillLabel(l.rowCountOf, {count: count(total), total: count(allRows.length)})
    : fillLabel(total === 1 ? l.rowCountOne : l.rowCount, {count: count(total)})

  const visible = state.columns === null ? null : new Set(state.columns)
  const aggregates = !showAggregates
    ? []
    : collection.fields.flatMap(field => {
        if (!isNumericField(field) || field.aggregate === undefined || (visible !== null && !visible.has(field.id))) return []
        const value = mode === 'server' ? totals?.[field.id] : aggregateField(field, rows)
        if (value == null) return []
        return [{id: field.id, label: field.label, kind: l[field.aggregate], text: formatAggregate(field, value, locale, durationDisplay)}]
      })

  const paged = pageSize !== undefined && pageSize > 0
  const pages = paged ? Math.max(1, Math.ceil(total / pageSize)) : 1
  const page = Math.min(collection.snapshot.page, pages)

  return (
    <div data-slot="list-footer" className={cn('flex flex-wrap items-center gap-x-6 gap-y-2 body-sm text-muted-foreground', className)}>
      <span data-slot="count" className="tabular-nums">
        {countText}
      </span>
      {aggregates.length > 0 && (
        <ul aria-label={l.aggregates} data-slot="aggregates" className="flex flex-wrap items-center gap-x-6 gap-y-1">
          {aggregates.map(aggregate => (
            <li key={aggregate.id} className="flex items-baseline gap-1.5" title={aggregate.kind}>
              <span>
                {aggregate.label}
                <span className="sr-only"> ({aggregate.kind})</span>
              </span>
              <span className="font-medium tabular-nums text-foreground">{aggregate.text}</span>
            </li>
          ))}
        </ul>
      )}
      {paged && (
        <nav aria-label={l.paging} data-slot="paging" className="ml-auto flex items-center gap-1">
          <IconButton size="sm" aria-label={l.previousPage} disabled={page <= 1} onClick={() => collection.setPage(page - 1)}>
            <ChevronLeft />
          </IconButton>
          <span aria-live="polite" className="px-1 tabular-nums">
            {fillLabel(l.page, {page: count(page), pages: count(pages)})}
          </span>
          <IconButton size="sm" aria-label={l.nextPage} disabled={page >= pages} onClick={() => collection.setPage(page + 1)}>
            <ChevronRight />
          </IconButton>
        </nav>
      )}
    </div>
  )
}
