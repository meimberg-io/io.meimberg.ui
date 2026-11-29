'use client'

// The footer of a list page: the number of rows ("12 of 60 rows" when filters
// or the search reduce it), the aggregates of the visible fields that declare
// one, and paging when a page size is given. Without the count, which a list
// page may show in its toolbar instead, and with nothing else to show, there
// is no footer.
//
// The sums stand in one place: while a content component shows them itself
// (the summary row of the table), the footer leaves them out and shows the
// count and the paging.
//
// In client mode the aggregates are computed over the filtered rows of every
// page. In server mode the rows are one page of the answer, so the server's
// `totals` are shown and `collection.total` counts the rows.
//
// The page size belongs to the collection (`useCollection({pageSize})`): it
// cuts the rows the content shows in client mode, so footer and content agree.
// The `pageSize` prop stands in for a server-mode collection without one.
//
// Cursor paging (`nextCursor` of `useCollection`) has no pages: the footer
// offers "Load more" while a next cursor exists, and "Show from the start"
// while the rows start after a cursor, e.g. when the address named one. Without
// a total the count says how many rows are loaded while more follow.
//
// In the compact density of the collection's state the gaps are narrower and
// the paging buttons one step smaller.

import {Button} from '../atoms/Button'
import {IconButton} from '../atoms/IconButton'
import {useCollectionContext} from '../hooks/collection-context'
import {useListPageContext} from '../hooks/list-page-context'
import {useLabels, useUiLocale} from '../i18n/context'
import {defaultListFooterLabels, fillLabel, type ListFooterLabels} from '../internal/collection/labels'
import {durationDisplayOf} from '../internal/record-list/use-collection-records'
import {cn} from '../lib/cn'
import {formatFieldAggregate} from '../lib/field-format'
import {aggregateField, getAggregateTone, hasAggregate, isColumnField} from '../lib/fields'
import {formatNumber, type DurationDisplay} from '../lib/format'
import type {Tone} from '../lib/variants'
import {ChevronLeft, ChevronRight} from '../particles/icons'

export type {ListFooterLabels}

export interface ListFooterProps {
  /**
   * Server mode: rows per page for a collection that has no `pageSize` of its own. The page size of the
   * collection wins, and in client mode only that one pages: it also cuts the rows of the content.
   */
  pageSize?: number
  /** Server mode: the aggregate per field id over all rows that match. */
  totals?: Record<string, number | null>
  /** Shows the aggregates. Default: shown unless the content of the page shows them itself. */
  showAggregates?: boolean
  /** Shows the number of rows. Default true; a list page that shows it in its toolbar sets false. */
  showCount?: boolean
  /** Format of durations. Default: the display option `duration` of the view, else the field's own. */
  durationDisplay?: DurationDisplay
  className?: string
  labels?: Partial<ListFooterLabels>
}

const TONE_TEXT: Record<Tone, string> = {
  neutral: 'text-foreground',
  primary: 'text-primary-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  info: 'text-info-text',
  destructive: 'text-destructive-text',
}

export function ListFooter<Row>({pageSize, totals, showAggregates, showCount = true, durationDisplay: givenDurationDisplay, className, labels}: ListFooterProps) {
  const collection = useCollectionContext<Row>()
  const listPage = useListPageContext<Row>()
  const l = useLabels('listFooter', defaultListFooterLabels, labels)
  const locale = useUiLocale()
  const {mode, total, filteredRows, allRows, state, nextCursor} = collection
  const cursorPaging = nextCursor !== undefined
  const withAggregates = showAggregates ?? !listPage.sumsInContent
  const durationDisplay = givenDurationDisplay ?? durationDisplayOf(state.display)

  const count = (value: number) => formatNumber(value, {locale})
  const reduced = mode === 'client' && total < allRows.length
  // Cursor paging without a total counts what is loaded; more follows while there is a next cursor.
  const loadedOnly = cursorPaging && nextCursor !== null && total === allRows.length
  const countText = reduced
    ? fillLabel(l.rowCountOf, {count: count(total), total: count(allRows.length)})
    : loadedOnly
      ? fillLabel(l.rowCountLoaded, {count: count(total)})
      : fillLabel(total === 1 ? l.rowCountOne : l.rowCount, {count: count(total)})

  const visible = state.columns === null ? null : new Set(state.columns)
  const aggregates = !withAggregates
    ? []
    : collection.fields.flatMap(field => {
        if (!hasAggregate(field) || !isColumnField(field) || (visible !== null && !visible.has(field.id))) return []
        const value = mode === 'server' ? totals?.[field.id] : aggregateField(field, filteredRows)
        if (value == null) return []
        return [
          {
            id: field.id,
            label: field.label,
            // An aggregate function of the app has no name of its own; the label of the field says what it is.
            kind: typeof field.aggregate === 'string' ? l[field.aggregate] : undefined,
            text: formatFieldAggregate(field, value, {locale, durationDisplay}),
            tone: getAggregateTone(field, value),
          },
        ]
      })

  const ownSize = mode === 'server' && pageSize !== undefined && pageSize >= 1 ? Math.floor(pageSize) : undefined
  const size = collection.pageSize ?? ownSize
  const paged = size !== undefined && !cursorPaging
  const pages = collection.pageSize !== undefined ? collection.pageCount : size !== undefined ? Math.max(1, Math.ceil(total / size)) : 1
  const page = Math.min(collection.snapshot.page, pages)
  const compact = state.density === 'compact'
  const fromStart = cursorPaging && collection.startsAfter !== null
  const more = cursorPaging && nextCursor !== null
  if (!showCount && aggregates.length === 0 && !paged && !more && !fromStart) return null

  return (
    <div
      data-slot="list-footer"
      data-density={state.density}
      className={cn('flex flex-wrap items-center body-sm text-muted-foreground', compact ? 'gap-x-4 gap-y-1' : 'gap-x-6 gap-y-2', className)}
    >
      {showCount && (
        <span data-slot="count" className="tabular-nums">
          {countText}
        </span>
      )}
      {aggregates.length > 0 && (
        <ul aria-label={l.aggregates} data-slot="aggregates" className={cn('flex flex-wrap items-center gap-y-1', compact ? 'gap-x-4' : 'gap-x-6')}>
          {aggregates.map(aggregate => (
            <li key={aggregate.id} className="flex items-baseline gap-1.5" title={aggregate.kind}>
              <span>
                {aggregate.label}
                {aggregate.kind !== undefined && <span className="sr-only"> ({aggregate.kind})</span>}
              </span>
              <span data-tone={aggregate.tone} className={cn('font-medium tabular-nums', TONE_TEXT[aggregate.tone ?? 'neutral'])}>
                {aggregate.text}
              </span>
            </li>
          ))}
        </ul>
      )}
      {(more || fromStart) && (
        <div data-slot="cursor-paging" className="ml-auto flex items-center gap-1">
          {fromStart && (
            <Button variant="ghost" size="xs" disabled={collection.loading} onClick={collection.loadFromStart}>
              {l.loadFromStart}
            </Button>
          )}
          {more && (
            <Button variant="outline" size="xs" busy={collection.loading} onClick={collection.loadMore}>
              {l.loadMore}
            </Button>
          )}
        </div>
      )}
      {paged && (
        <nav aria-label={l.paging} data-slot="paging" className="ml-auto flex items-center gap-1">
          <IconButton size={compact ? 'xs' : 'sm'} aria-label={l.previousPage} disabled={page <= 1} onClick={() => collection.setPage(page - 1)}>
            <ChevronLeft />
          </IconButton>
          <span aria-live="polite" className="px-1 tabular-nums">
            {fillLabel(l.page, {page: count(page), pages: count(pages)})}
          </span>
          <IconButton size={compact ? 'xs' : 'sm'} aria-label={l.nextPage} disabled={page >= pages} onClick={() => collection.setPage(page + 1)}>
            <ChevronRight />
          </IconButton>
        </nav>
      )}
    </div>
  )
}
