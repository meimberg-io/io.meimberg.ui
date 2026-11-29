// Answers a snapshot of the collection "Anfragen" the way a server does:
// filter, search, sort, sum, cut out one page. A real application runs this
// as a database query; the starter runs it over the invented rows.

import { aggregateField, applyFilters, applySearch, getFieldValue, isNumericField, weekStartOf } from '@meimberg/ui/collection'
import type { CollectionSnapshot, CollectionSort, FieldDefinition, FieldReference } from '@meimberg/ui/collection'
import { de } from '@meimberg/ui/i18n/de'
import { TODAY, requestFields, requests, type ServiceRequest } from './requests'

export const PAGE_SIZE = 25

/** The day and the first day of the week the client reads from its clock and its date locale. */
const DAYS = { today: TODAY, weekStartsOn: weekStartOf(de.dateLocale) }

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

type Field = FieldDefinition<ServiceRequest>

const field = (id: string | null): Field | undefined => requestFields.find(candidate => candidate.id === id)

/** What a field orders by: the position of a choice, the label of a person, the value itself otherwise. */
function sortValue(of: Field, row: ServiceRequest): number | string | null {
  const value = getFieldValue(of, row)
  if (value == null || value === '') return null
  if (of.type === 'select') return of.options.findIndex(option => option.value === value)
  if (of.type === 'person' || of.type === 'reference') return (value as FieldReference).label
  return typeof value === 'number' ? value : String(value)
}

/** Orders by the sort entries in turn; rows without a value come last in both directions. */
function compareBy(sort: CollectionSort[]): (a: ServiceRequest, b: ServiceRequest) => number {
  const keys = sort.flatMap(entry => {
    const of = field(entry.field)
    return of === undefined ? [] : [{ of, sign: entry.direction === 'desc' ? -1 : 1 }]
  })
  return (a, b) => {
    for (const { of, sign } of keys) {
      const first = sortValue(of, a)
      const second = sortValue(of, b)
      if (first === second) continue
      if (first === null) return 1
      if (second === null) return -1
      const order = typeof first === 'number' && typeof second === 'number' ? first - second : String(first).localeCompare(String(second), 'de')
      if (order !== 0) return sign * order
    }
    return 0
  }
}

function sums(rows: ServiceRequest[]): Record<string, number | null> {
  return Object.fromEntries(requestFields.flatMap(of => (isNumericField(of) && of.aggregate ? [[of.id, aggregateField(of, rows)]] : [])))
}

/** The key the table groups a row under: the id of a person, the value as text otherwise. */
function groupKey(of: Field, row: ServiceRequest): string {
  const value = getFieldValue(of, row)
  if (value == null || value === '') return ''
  return of.type === 'person' || of.type === 'reference' ? (value as FieldReference).id : String(value)
}

function groupLabel(of: Field, row: ServiceRequest): string {
  const value = getFieldValue(of, row)
  if (value == null || value === '') return 'Ohne Wert'
  if (of.type === 'select') return of.options.find(option => option.value === value)?.label ?? String(value)
  if (of.type === 'person' || of.type === 'reference') return (value as FieldReference).label
  return String(value)
}

export function queryRequests(snapshot: CollectionSnapshot): RequestsAnswer {
  const { state } = snapshot
  const filtered = applySearch(applyFilters(requests, requestFields, state.filters, DAYS), requestFields, state.search, { locale: de.locale })

  // Rows of one group arrive together: the grouping field orders before the sort entries.
  const groupField = field(state.grouping)
  const order: CollectionSort[] = groupField
    ? [{ field: groupField.id, direction: state.sort.find(entry => entry.field === groupField.id)?.direction ?? 'asc' }, ...state.sort]
    : state.sort
  const sorted = [...filtered].sort(compareBy(order))

  let groups: RequestGroup[] | undefined
  if (groupField) {
    const byKey = new Map<string, ServiceRequest[]>()
    for (const row of sorted) byKey.set(groupKey(groupField, row), [...(byKey.get(groupKey(groupField, row)) ?? []), row])
    groups = [...byKey].map(([key, rows]) => ({ key, label: groupLabel(groupField, rows[0]), count: rows.length, aggregates: sums(rows) }))
  }

  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const page = Math.min(snapshot.page, pages)
  return {
    rows: sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: sorted.length,
    totals: sums(sorted),
    groups,
  }
}
