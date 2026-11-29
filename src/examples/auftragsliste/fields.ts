// The fields of an order: one definition for the table column, the filter,
// the group header and the sums. Data only, so a server reads the list state
// with it.
//
// Hours are minutes, amounts are EUR, quotas are fractions (1 is 100 %). The
// column header shows the short label; label and description stand in its
// tooltip. A quota sums up as the ratio of the sums behind it, never as the
// mean of the rows.

import {defineFields, type FieldOption, type FieldReference} from '../../collection'
import type {Tone} from '../../index'
import {loadProjects} from '../directory'

export type OrderType = 'project' | 'maintenance' | 'support' | 'consulting' | 'licence'
export type OrderContract = 'fixed' | 'effort' | 'quota'
export type OrderStatus = 'offer' | 'ordered' | 'active' | 'closed'
export type OrderBillingCycle = 'monthly' | 'quarterly' | 'milestone'
export type OrderProof = 'timesheet' | 'flat' | 'none'

export interface Order {
  id: string
  title: string
  type: OrderType
  contract: OrderContract
  status: OrderStatus
  billingCycle: OrderBillingCycle
  proof: OrderProof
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
  /** Hours of a quota that are left for the running period, in minutes; `null` for an order without a quota. */
  balance: number | null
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

export const BILLING_CYCLE_OPTIONS: FieldOption[] = [
  {value: 'monthly', label: 'Monatlich'},
  {value: 'quarterly', label: 'Quartalsweise'},
  {value: 'milestone', label: 'Nach Abnahme'},
]

export const PROOF_OPTIONS: FieldOption[] = [
  {value: 'timesheet', label: 'Leistungsnachweis'},
  {value: 'flat', label: 'Pauschal'},
  {value: 'none', label: 'Ohne Nachweis'},
]

/** The statuses of an order that is still running. */
export const RUNNING_STATUSES: OrderStatus[] = ['ordered', 'active']

const share = (part: number, whole: number): number | null => (whole > 0 ? part / whole : null)
const total = (orders: Order[], value: (order: Order) => number): number => orders.reduce((sum, order) => sum + value(order), 0)

/** Sold hours that are not booked yet, in minutes; negative when the order is overrun. */
export const hoursLeft = (order: Order): number => order.hoursSold - order.hoursBooked

/** Sold hours that are not planned on tickets yet, in minutes; negative when more is planned than sold. */
export const hoursUnplanned = (order: Order): number => order.hoursSold - order.hoursPlanned

/** Planned hours that are not booked yet, in minutes; never negative. */
export const hoursOpen = (order: Order): number => Math.max(order.hoursPlanned - order.hoursBooked, 0)

/**
 * Value delivered per booked hour as a share of the sold rate, over one order
 * or several; `null` before the first booking and without sold hours.
 */
export function productivityOf(orders: Order[]): number | null {
  const soldRate = share(total(orders, order => order.value), total(orders, order => order.hoursSold))
  const earnedRate = share(total(orders, order => order.delivered), total(orders, order => order.hoursBooked))
  return soldRate === null || earnedRate === null ? null : earnedRate / soldRate
}

export const productivity = (order: Order): number | null => productivityOf([order])

/** The target of several orders: each weighs as much as it has booked. */
export function targetOf(orders: Order[]): number | null {
  return share(total(orders, order => order.target * order.hoursBooked), total(orders, order => order.hoursBooked))
}

/** Productivity against the target: 1 means the target is met. */
export function targetRatioOf(orders: Order[]): number | null {
  const reached = productivityOf(orders)
  const wanted = targetOf(orders)
  return reached === null || wanted === null || wanted === 0 ? null : reached / wanted
}

/** Value delivered per booked hour, in EUR; `null` before the first booking. */
export function effectiveRateOf(orders: Order[]): number | null {
  const perMinute = share(total(orders, order => order.delivered), total(orders, order => order.hoursBooked))
  return perMinute === null ? null : perMinute * 60
}

/** A quota against what it should reach: red clearly below, yellow just below, green at or above. */
const againstTarget = (reached: number, wanted: number): Tone => (reached < wanted * 0.9 ? 'destructive' : reached < wanted ? 'warning' : 'success')

export const orderFields = defineFields<Order>([
  {id: 'id', label: 'Auftrag', type: 'text', width: 124, opensRow: true},
  {id: 'contract', label: 'Vertragsart', type: 'select', options: CONTRACT_OPTIONS, width: 140},
  {id: 'customer', label: 'Kunde', type: 'reference', width: 120},
  {id: 'project', label: 'Projekt', type: 'reference', dependsOn: 'customer', loadOptions: loadProjects, width: 104},
  {id: 'title', label: 'Titel', type: 'text', primary: true, width: 160, wrap: true},

  // Hours of 0, e.g. those of a licence or an offer, stay empty.
  {id: 'hoursSold', label: 'Stunden verkauft', shortLabel: 'Soll', description: 'Die Stunden, die der Auftrag umfasst.', type: 'duration', aggregate: 'sum', hideZero: true, width: 88},
  {id: 'hoursPlanned', label: 'Stunden verplant', shortLabel: 'Plan', description: 'Geplanter Aufwand aller Tickets des Auftrags.', type: 'duration', aggregate: 'sum', hideZero: true, width: 88},
  {
    id: 'hoursLeft',
    label: 'Stunden Rest',
    shortLabel: 'Rest',
    description: 'Verkaufte minus gebuchte Stunden. Rot, sobald mehr gebucht als verkauft ist.',
    type: 'duration',
    aggregate: 'sum',
    value: hoursLeft,
    thresholds: [{to: 0, tone: 'destructive'}],
    emphasis: true,
    width: 88,
  },
  {id: 'hoursBooked', label: 'Stunden gebucht', shortLabel: 'Ist', description: 'Auf den Auftrag gebuchte Zeit.', type: 'duration', aggregate: 'sum', hideZero: true, width: 88},
  {
    id: 'hoursOpen',
    label: 'Aufwand offen',
    shortLabel: 'Offen',
    description: 'Geplanter Aufwand, der noch nicht gebucht ist.',
    type: 'duration',
    aggregate: 'sum',
    value: hoursOpen,
    hideZero: true,
    width: 92,
  },
  {
    id: 'hoursUnplanned',
    label: 'Stunden unverplant',
    shortLabel: 'Unverplant',
    description: 'Verkaufte minus verplante Stunden. Gelb, sobald mehr verplant als verkauft ist.',
    type: 'duration',
    aggregate: 'sum',
    value: hoursUnplanned,
    thresholds: [{to: 0, tone: 'warning'}],
    width: 132,
  },
  {id: 'hoursBilled', label: 'Stunden fakturiert', shortLabel: 'Fakturiert', description: 'Stunden, die auf einer Rechnung stehen.', type: 'duration', aggregate: 'sum', hideZero: true, width: 120},

  {
    id: 'productivity',
    label: 'Produktivität',
    shortLabel: 'Produktiv.',
    description: 'Erlös je gebuchter Stunde im Verhältnis zum verkauften Stundensatz. Die Farbe misst sie am Zielwert der Zeile.',
    type: 'percent',
    value: productivity,
    aggregate: productivityOf,
    // A row is measured against its own target, a sum against 100 %.
    tone: (reached, order) => againstTarget(reached, order?.target ?? 1),
    width: 124,
  },
  {
    id: 'target',
    label: 'Zielwert',
    shortLabel: 'Ziel',
    description: 'Die Produktivität, die der Auftrag erreichen soll. Die Summe gewichtet nach gebuchten Stunden.',
    type: 'percent',
    aggregate: targetOf,
    width: 84,
  },
  {
    id: 'targetRatio',
    label: 'Zielerreichung',
    shortLabel: 'Zielerr.',
    description: 'Produktivität geteilt durch Zielwert. 1,00 heißt: Ziel erreicht.',
    type: 'number',
    decimals: 2,
    value: order => targetRatioOf([order]),
    aggregate: targetRatioOf,
    tone: reached => againstTarget(reached, 1),
    width: 100,
  },
  {
    id: 'effectiveRate',
    label: 'Erlös je Stunde',
    shortLabel: 'Erlös/h',
    description: 'Wert der erbrachten Leistung je gebuchter Stunde.',
    type: 'currency',
    currency: 'EUR',
    decimals: 0,
    value: order => effectiveRateOf([order]),
    aggregate: effectiveRateOf,
    width: 104,
  },
  {
    id: 'balance',
    label: 'Saldo Kontingent',
    shortLabel: 'Saldo',
    description: 'Stunden, die im laufenden Zeitraum eines Kontingents noch frei sind. Leer bei Aufträgen ohne Kontingent.',
    type: 'duration',
    aggregate: 'sum',
    thresholds: [{to: 0, tone: 'destructive'}],
    width: 92,
  },

  {id: 'value', label: 'Auftragswert', type: 'currency', currency: 'EUR', decimals: 0, aggregate: 'sum', width: 144},
  {
    id: 'open',
    label: 'Auftragswert offen',
    shortLabel: 'Offen €',
    description: 'Auftragswert minus Wert der erbrachten Leistung.',
    type: 'currency',
    currency: 'EUR',
    decimals: 0,
    aggregate: 'sum',
    value: order => order.value - order.delivered,
    thresholds: [{to: 0, tone: 'destructive'}],
    width: 104,
  },
  {id: 'delivered', label: 'Geleistet', description: 'Wert der erbrachten Leistung.', type: 'currency', currency: 'EUR', decimals: 0, aggregate: 'sum', width: 116},
  {id: 'billed', label: 'Abgerechnet', description: 'Betrag, der auf Rechnungen steht.', type: 'currency', currency: 'EUR', decimals: 0, aggregate: 'sum', width: 144},
  {
    id: 'unbilled',
    label: 'Nicht abgerechnet',
    shortLabel: 'Nicht abger.',
    description: 'Erbrachte Leistung, die noch auf keiner Rechnung steht. Gelb ab 15.000 €, rot ab 30.000 €.',
    type: 'currency',
    currency: 'EUR',
    decimals: 0,
    aggregate: 'sum',
    value: order => order.delivered - order.billed,
    // The limits hold for one order; a sum over many has none.
    tone: (amount, order) => (order === undefined ? undefined : amount >= 30000 ? 'destructive' : amount >= 15000 ? 'warning' : undefined),
    width: 140,
  },

  {id: 'type', label: 'Auftragsart', type: 'select', options: TYPE_OPTIONS, width: 132},
  {id: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS, width: 140},
  {id: 'owner', label: 'Verantwortlich', type: 'person', width: 184},
  {id: 'billingCycle', label: 'Abrechnung', type: 'select', options: BILLING_CYCLE_OPTIONS, width: 140},
  {id: 'proof', label: 'Nachweis', type: 'select', options: PROOF_OPTIONS, width: 164},
  {id: 'start', label: 'Beginn', type: 'date', groupBy: 'month', width: 120},
  {id: 'end', label: 'Ende', type: 'date', groupBy: 'month', width: 120},
  {id: 'contracts', label: 'Verträge', type: 'number', aggregate: 'sum', width: 104},
])

export const getOrderId = (order: Order): string => order.id
