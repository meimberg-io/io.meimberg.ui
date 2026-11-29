// The views the order list ships (R-08) and the state under all of them.

import {ME_TOKEN, type CollectionDefaults, type CollectionView, type FilterCondition} from '../../collection'
import {RUNNING_STATUSES} from './fields'

const PINNED = ['owner', 'customer', 'status', 'type', 'contract', 'billingCycle', 'proof']

/**
 * Every view is a wide evaluation: compact, grouped by order type, the figures right after the title and the contract
 * type behind them, with the same quick filters.
 */
export const orderDefaults: CollectionDefaults = {
  pinnedFilters: PINNED,
  density: 'compact',
  grouping: 'type',
  sort: [{field: 'id', direction: 'asc'}],
  columns: [
    'id',
    'customer',
    'project',
    'title',
    'hoursSold',
    'hoursPlanned',
    'hoursLeft',
    'hoursBooked',
    'hoursOpen',
    'hoursUnplanned',
    'hoursBilled',
    'productivity',
    'target',
    'targetRatio',
    'effectiveRate',
    'balance',
    'value',
    'open',
    'delivered',
    'billed',
    'unbilled',
    'contract',
  ],
}

const running = (): FilterCondition => ({field: 'status', operator: 'in', values: [...RUNNING_STATUSES]})

export const orderViews: CollectionView[] = [
  {
    id: 'mine',
    label: 'Meine laufenden',
    readonly: true,
    // `@me` stands for the signed-in user, so the view carries no user id.
    state: {filters: [{field: 'owner', operator: 'in', values: [ME_TOKEN]}, running()]},
  },
  {
    id: 'running',
    label: 'Alle laufenden',
    readonly: true,
    state: {filters: [running()]},
  },
  {
    id: 'all',
    label: 'Alle Aufträge',
    readonly: true,
    state: {},
  },
  {
    id: 'recurring',
    label: 'Wartung und Support',
    readonly: true,
    state: {
      filters: [{field: 'type', operator: 'in', values: ['maintenance', 'support']}, running()],
      grouping: 'customer',
      sort: [{field: 'end', direction: 'asc'}],
    },
  },
  {
    id: 'unbilled',
    label: 'Nicht abgerechnet',
    readonly: true,
    state: {
      filters: [{field: 'unbilled', operator: 'gt', values: ['0']}],
      grouping: 'customer',
      sort: [{field: 'unbilled', direction: 'desc'}],
    },
  },
]
