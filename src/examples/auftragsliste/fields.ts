// The fields of an order: one definition for the table column, the filter,
// the group header and the sums. Data only, so a server reads the list state
// with it.
//
// Hours are minutes, amounts are EUR, quotas are fractions (1 is 100 %). A
// threshold colours a value with a tone of the design system (R-14).

import {defineFields, type FieldOption, type FieldReference} from '../../collection'
import {loadProjects} from '../directory'

export type OrderType = 'project' | 'maintenance' | 'support' | 'consulting' | 'licence'
export type OrderContract = 'fixed' | 'effort' | 'quota'
export type OrderStatus = 'offer' | 'ordered' | 'active' | 'closed'

export interface Order {
  id: string
  title: string
  type: OrderType
  contract: OrderContract
  status: OrderStatus
  customer: FieldReference
  project: FieldReference
  owner: FieldReference
  /** ISO date. */
  start: string
  /** ISO date, or `null` for an order without an end. */
  end: string | null
  /** Hours sold, in minutes. */
  hoursSold: number
  /** Hours planned on tickets, in minutes. */
  hoursPlanned: number
  /** Hours booked, in minutes. */
  hoursBooked: number
  /** Hours on invoices, in minutes. */
  hoursBilled: number
  /** The share of the sold rate the order is meant to earn, 0 to 1. */
  target: number
  /** Order value in EUR. */
  value: number
  /** Value of the work delivered, in EUR. */
  delivered: number
  /** Amount on invoices, in EUR. */
  billed: number
  /** Number of contracts behind the order. */
  contracts: number
}

export const TYPE_OPTIONS: FieldOption[] = [
  {value: 'project', label: 'Projekt', tone: 'primary'},
  {value: 'maintenance', label: 'Wartung', tone: 'info'},
  {value: 'support', label: 'Support', tone: 'neutral'},
  {value: 'consulting', label: 'Beratung', tone: 'neutral'},
  {value: 'licence', label: 'Lizenz', tone: 'neutral'},
]

export const CONTRACT_OPTIONS: FieldOption[] = [
  {value: 'fixed', label: 'Festpreis'},
  {value: 'effort', label: 'Nach Aufwand'},
  {value: 'quota', label: 'Kontingent'},
]

export const STATUS_OPTIONS: FieldOption[] = [
  {value: 'offer', label: 'Angebot', tone: 'neutral'},
  {value: 'ordered', label: 'Beauftragt', tone: 'info'},
  {value: 'active', label: 'In Arbeit', tone: 'primary'},
  {value: 'closed', label: 'Abgeschlossen', tone: 'success'},
]

/** The statuses of an order that is still running. */
export const RUNNING_STATUSES: OrderStatus[] = ['ordered', 'active']

const share = (part: number, whole: number): number | null => (whole > 0 ? part / whole : null)

/** Sold hours that are not booked yet, in minutes; negative when the order is overrun. */
export const hoursLeft = (order: Order): number => order.hoursSold - order.hoursBooked

/** Sold hours that are not planned on tickets yet, in minutes; negative when more is planned than sold. */
export const hoursUnplanned = (order: Order): number => order.hoursSold - order.hoursPlanned

/** Planned hours that are not booked yet, in minutes; never negative. */
export const hoursOpen = (order: Order): number => Math.max(order.hoursPlanned - order.hoursBooked, 0)

/** Value delivered per booked hour as a share of the sold rate; `null` before the first booking. */
export function productivity(order: Order): number | null {
  const soldRate = share(order.value, order.hoursSold)
  const earnedRate = share(order.delivered, order.hoursBooked)
  return soldRate === null || earnedRate === null ? null : earnedRate / soldRate
}

/** Productivity against the order's target: 1 means the target is met. */
export function targetRatio(order: Order): number | null {
  const reached = productivity(order)
  return reached === null ? null : reached / order.target
}

/** Value delivered per booked hour, in EUR; `null` before the first booking. */
export const effectiveRate = (order: Order): number | null => {
  const perMinute = share(order.delivered, order.hoursBooked)
  return perMinute === null ? null : perMinute * 60
}

export const orderFields = defineFields<Order>([
  {id: 'id', label: 'Nr.', type: 'text', width: 96},
  {id: 'title', label: 'Titel', type: 'text', primary: true, width: 260},
  {id: 'type', label: 'Auftragsart', type: 'select', options: TYPE_OPTIONS, width: 128},
  {id: 'contract', label: 'Vertragsart', type: 'select', options: CONTRACT_OPTIONS, width: 136},
  {id: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS, width: 136},
  {id: 'customer', label: 'Kunde', type: 'reference', width: 220},
  {id: 'project', label: 'Projekt', type: 'reference', dependsOn: 'customer', loadOptions: loadProjects, width: 180},
  {id: 'owner', label: 'Verantwortlich', type: 'person', width: 180},
  {id: 'start', label: 'Beginn', type: 'date', width: 112},
  {id: 'end', label: 'Ende', type: 'date', width: 112},

  {id: 'hoursSold', label: 'Std. verkauft', type: 'duration', aggregate: 'sum', width: 148},
  {id: 'hoursPlanned', label: 'Std. geplant', type: 'duration', aggregate: 'sum', width: 148},
  {id: 'hoursBooked', label: 'Std. gebucht', type: 'duration', aggregate: 'sum', width: 148},
  {
    id: 'hoursLeft',
    label: 'Std. Rest',
    type: 'duration',
    aggregate: 'sum',
    value: hoursLeft,
    thresholds: [{to: 0, tone: 'destructive'}],
    width: 124,
  },
  {
    id: 'hoursUnplanned',
    label: 'Std. unverplant',
    type: 'duration',
    aggregate: 'sum',
    value: hoursUnplanned,
    thresholds: [{to: 0, tone: 'warning'}],
    width: 164,
  },
  {id: 'hoursOpen', label: 'Aufwand offen', type: 'duration', aggregate: 'sum', value: hoursOpen, width: 152},
  {id: 'hoursBilled', label: 'Std. abgerechnet', type: 'duration', aggregate: 'sum', width: 176},

  {
    id: 'productivity',
    label: 'Produktivität',
    type: 'percent',
    aggregate: 'average',
    value: productivity,
    thresholds: [
      {to: 0.8, tone: 'destructive'},
      {from: 0.8, to: 0.95, tone: 'warning'},
      {from: 1, tone: 'success'},
    ],
    width: 144,
  },
  {id: 'target', label: 'Zielwert', type: 'percent', aggregate: 'average', width: 120},
  {
    id: 'targetRatio',
    label: 'Zielerreichung',
    type: 'number',
    decimals: 2,
    aggregate: 'average',
    value: targetRatio,
    thresholds: [
      {to: 0.9, tone: 'destructive'},
      {from: 0.9, to: 1, tone: 'warning'},
      {from: 1, tone: 'success'},
    ],
    width: 168,
  },
  {id: 'effectiveRate', label: 'Erlös je Stunde', type: 'currency', currency: 'EUR', decimals: 0, aggregate: 'average', value: effectiveRate, width: 172},

  {id: 'value', label: 'Auftragswert', type: 'currency', currency: 'EUR', decimals: 0, aggregate: 'sum', width: 148},
  {id: 'delivered', label: 'Geleistet', type: 'currency', currency: 'EUR', decimals: 0, aggregate: 'sum', width: 132},
  {
    id: 'open',
    label: 'Offen',
    type: 'currency',
    currency: 'EUR',
    decimals: 0,
    aggregate: 'sum',
    value: order => order.value - order.delivered,
    thresholds: [{to: 0, tone: 'destructive'}],
    width: 128,
  },
  {id: 'billed', label: 'Abgerechnet', type: 'currency', currency: 'EUR', decimals: 0, aggregate: 'sum', width: 148},
  {
    id: 'unbilled',
    label: 'Nicht abgerechnet',
    type: 'currency',
    currency: 'EUR',
    decimals: 0,
    aggregate: 'sum',
    value: order => order.delivered - order.billed,
    thresholds: [
      {from: 30000, tone: 'destructive'},
      {from: 15000, to: 30000, tone: 'warning'},
    ],
    width: 188,
  },
  {id: 'contracts', label: 'Verträge', type: 'number', aggregate: 'sum', width: 112},
])

export const getOrderId = (order: Order): string => order.id
