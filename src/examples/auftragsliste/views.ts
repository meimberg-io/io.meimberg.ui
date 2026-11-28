// The views the order list ships (R-08) and the state under all of them.

import type {CollectionState, CollectionView} from '../../collection'
import {RUNNING_STATUSES} from './fields'

/** Every view is a wide evaluation: compact, grouped by order type. */
export const orderDefaults: Partial<CollectionState> = {
  density: 'compact',
  grouping: 'type',
  sort: [{field: 'customer', direction: 'asc'}],
  columns: [
    'id',
    'title',
    'customer',
    'owner',
    'hoursSold',
    'hoursBooked',
    'hoursLeft',
    'hoursUnplanned',
    'hoursBilled',
    'productivity',
    'target',
    'targetRatio',
    'effectiveRate',
    'value',
    'delivered',
    'open',
    'billed',
    'unbilled',
  ],
}

export const orderViews: CollectionView[] = [
  {
    id: 'running',
    label: 'Laufende Aufträge',
    state: {filters: [{field: 'status', operator: 'in', values: [...RUNNING_STATUSES]}]},
    pinnedFilters: ['type', 'customer', 'owner'],
  },
  {
    id: 'all',
    label: 'Alle Aufträge',
    state: {},
    pinnedFilters: ['status', 'type', 'customer'],
  },
  {
    id: 'recurring',
    label: 'Wartung und Support',
    state: {
      filters: [
        {field: 'type', operator: 'in', values: ['maintenance', 'support']},
        {field: 'status', operator: 'in', values: [...RUNNING_STATUSES]},
      ],
      grouping: 'customer',
      sort: [{field: 'end', direction: 'asc'}],
    },
    pinnedFilters: ['customer', 'contract'],
  },
  {
    id: 'unbilled',
    label: 'Nicht abgerechnet',
    state: {
      filters: [{field: 'unbilled', operator: 'gt', values: ['0']}],
      grouping: 'customer',
      sort: [{field: 'unbilled', direction: 'desc'}],
    },
    pinnedFilters: ['customer', 'owner'],
  },
]
