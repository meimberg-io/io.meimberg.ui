// Answers a snapshot of the collection "Anfragen" the way a server does:
// filter, search, sort, group, sum, cut out one page. A real application runs
// the filter as a database query (`resolveFilterTokens` turns `@me` and the
// date presets into plain values for it); the starter runs it over the rows of
// its store. `orderRows` orders with the same functions the collection uses in
// the browser, so the server list and the record page show the client's order.

import { aggregateRows, groupRows, orderRows, pageRows, weekStartOf } from '@meimberg/ui/collection'
import type { CollectionSnapshot } from '@meimberg/ui/collection'
import { de } from '@meimberg/ui/i18n/de'
import { TODAY, requestFields, type ServiceRequest } from './requests'

export const PAGE_SIZE = 25

/** The locale, the day and the first day of the week the client reads from its locale, its clock and its date locale. */
export const ORDER_OPTIONS = { locale: de.locale, today: TODAY, weekStartsOn: weekStartOf(de.dateLocale) }

/** One group of the answer; the shape `CollectionTable` takes as `groups`. */
export interface RequestGroup {
  key: string
  label: string
  count: number
  aggregates: Record<string, number | null>
}

export interface RequestsAnswer {
  /** The rows of the requested page, in order. */
  rows: ServiceRequest[]
  /** Number of rows that match. */
  total: number
  /** The sums over all rows that match, by field id. */
  totals: Record<string, number | null>
  /** The groups of all rows that match, when the snapshot groups. */
  groups: RequestGroup[] | undefined
}

export function queryRequests(requests: readonly ServiceRequest[], snapshot: CollectionSnapshot): RequestsAnswer {
  const { state } = snapshot
  const ordered = orderRows(requests, requestFields, state, ORDER_OPTIONS)
  // The rows are ordered already: grouping keeps their order and only forms the groups with their labels and sums.
  const direction = state.sort.find(entry => entry.field === state.grouping)?.direction
  const groups = groupRows(ordered, requestFields, state.grouping, { ...ORDER_OPTIONS, direction, labels: de.messages.dataTable })
  return {
    rows: pageRows(ordered, snapshot.page, PAGE_SIZE),
    total: ordered.length,
    totals: aggregateRows(ordered, requestFields),
    groups: state.grouping === null ? undefined : groups.map(({ key, label, count, aggregates }) => ({ key, label, count, aggregates })),
  }
}
