// The fields of one order as its record page edits it: the order of the order
// list with what only the record holds (customer contact, payment terms,
// positions), the positions as child rows, and the key figures of the header.
// Data only, so the server action of the page validates with the same
// definitions.
//
// Hours of the order are minutes, as in the order list; the quantity of a
// position is in its unit, so an hour position counts hours.

import {defineFields, type FieldOption} from '../../collection'
import {
  BILLING_CYCLE_OPTIONS,
  CONTRACT_OPTIONS,
  PROOF_OPTIONS,
  STATUS_OPTIONS,
  TYPE_OPTIONS,
  hoursLeft,
  hoursUnplanned,
  type Order,
} from '../auftragsliste/fields'
import {CUSTOMERS, PEOPLE, customerReference, loadProjects} from '../directory'

export type PositionUnit = 'hours' | 'flat' | 'piece'
export type PaymentTerms = 'days14' | 'days30' | 'days45'

export interface OrderPosition {
  /** The id the server gave the position; a position added on the page has none until it is saved. */
  id?: string
  title: string
  unit: PositionUnit
  /** In the unit of the position. */
  quantity: number | null
  /** Price of one unit in EUR. */
  price: number | null
}

export interface OrderRecord extends Order {
  /** ISO date the customer ordered on. */
  orderedOn: string | null
  /** The person at the customer the order is agreed with. */
  contact: string
  /** The customer's own number for the order, printed on every invoice. */
  customerOrderNumber: string
  paymentTerms: PaymentTerms
  positions: OrderPosition[]
}

export const UNIT_OPTIONS: FieldOption[] = [
  {value: 'hours', label: 'Stunden'},
  {value: 'flat', label: 'Pauschal'},
  {value: 'piece', label: 'Stück'},
]

export const PAYMENT_TERMS_OPTIONS: FieldOption[] = [
  {value: 'days14', label: '14 Tage netto'},
  {value: 'days30', label: '30 Tage netto'},
  {value: 'days45', label: '45 Tage netto'},
]

/** The amount of a position: quantity times price; `null` while either is missing. */
export const positionAmount = (position: OrderPosition): number | null =>
  position.quantity === null || position.price === null ? null : position.quantity * position.price

/** The value of an order as the sum of its positions, in EUR. */
export const positionsValue = (positions: readonly OrderPosition[]): number => positions.reduce((sum, position) => sum + (positionAmount(position) ?? 0), 0)

/** The hours an order sells: the quantities of its hour positions, in minutes. */
export const positionsHours = (positions: readonly OrderPosition[]): number =>
  positions.reduce((sum, position) => sum + (position.unit === 'hours' ? (position.quantity ?? 0) * 60 : 0), 0)

/** Booked hours as a share of the sold ones; `null` without sold hours. */
export const utilisation = (order: Order): number | null => (order.hoursSold > 0 ? order.hoursBooked / order.hoursSold : null)

export const positionFields = defineFields<OrderPosition>([
  {id: 'title', label: 'Leistung', type: 'text', primary: true, editable: true, width: 272, wrap: true},
  {id: 'unit', label: 'Einheit', type: 'select', options: UNIT_OPTIONS, editable: true, width: 120},
  {id: 'quantity', label: 'Menge', type: 'number', decimals: 2, editable: true, width: 104},
  {id: 'price', label: 'Einzelpreis', type: 'currency', currency: 'EUR', decimals: 2, editable: true, width: 128},
  {
    id: 'amount',
    label: 'Betrag',
    description: 'Menge mal Einzelpreis.',
    type: 'currency',
    currency: 'EUR',
    decimals: 2,
    value: positionAmount,
    aggregate: 'sum',
    width: 136,
  },
])

/**
 * The fields the form of the record holds. The record page edits what is `editable`; the status changes through
 * an action, the number of contracts comes from the contracts themselves.
 */
export const orderRecordFields = defineFields<OrderRecord>([
  {id: 'title', label: 'Titel', type: 'text', editable: true},
  {id: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS},
  {id: 'type', label: 'Auftragsart', type: 'select', options: TYPE_OPTIONS, editable: true},
  {id: 'owner', label: 'Verantwortlich', type: 'person', options: PEOPLE, editable: true},
  {id: 'target', label: 'Zielwert', description: 'Die Produktivität, die der Auftrag erreichen soll.', type: 'percent', editable: true},
  {id: 'orderedOn', label: 'Beauftragt am', type: 'date', editable: true},
  {id: 'start', label: 'Beginn', type: 'date', editable: true},
  {id: 'end', label: 'Ende', type: 'date', editable: true},
  {id: 'customer', label: 'Kunde', type: 'reference', options: CUSTOMERS.map(customerReference), editable: true},
  {id: 'project', label: 'Projekt', type: 'reference', dependsOn: 'customer', loadOptions: loadProjects, editable: true},
  {id: 'contact', label: 'Ansprechpartner', type: 'text', editable: true},
  {id: 'customerOrderNumber', label: 'Bestellnummer des Kunden', type: 'text', editable: true},
  {id: 'contract', label: 'Vertragsart', type: 'select', options: CONTRACT_OPTIONS, editable: true},
  {id: 'billingCycle', label: 'Abrechnung', type: 'select', options: BILLING_CYCLE_OPTIONS, editable: true},
  {id: 'proof', label: 'Nachweis', type: 'select', options: PROOF_OPTIONS, editable: true},
  {id: 'paymentTerms', label: 'Zahlungsziel', type: 'select', options: PAYMENT_TERMS_OPTIONS, editable: true},
  {id: 'contracts', label: 'Verträge', type: 'number'},
])

/**
 * The key figures of the header, each formatted and coloured by its definition as the order list colours its
 * columns: more planned than sold is yellow, more booked than sold red.
 */
export const orderFigureFields = defineFields<OrderRecord>([
  {
    id: 'hoursPlanned',
    label: 'Stunden verplant',
    type: 'duration',
    // Measured against the sold hours: yellow once more is planned than sold.
    tone: (_, order) => (order !== undefined && hoursUnplanned(order) < 0 ? 'warning' : undefined),
  },
  {id: 'hoursBooked', label: 'Stunden gebucht', type: 'duration'},
  {id: 'hoursLeft', label: 'Stunden Rest', type: 'duration', value: hoursLeft, thresholds: [{to: 0, tone: 'destructive'}]},
  {id: 'value', label: 'Auftragswert', type: 'currency', currency: 'EUR', decimals: 0},
  {
    id: 'utilisation',
    label: 'Auslastung',
    description: 'Gebuchte Stunden im Verhältnis zu den verkauften. Gelb ab 90 %, rot ab 100 %.',
    type: 'percent',
    value: utilisation,
    thresholds: [
      {from: 0.9, to: 1, tone: 'warning'},
      {from: 1, tone: 'destructive'},
    ],
  },
  {id: 'hoursSold', label: 'Stunden verkauft', type: 'duration'},
  {id: 'delivered', label: 'Geleistet', type: 'currency', currency: 'EUR', decimals: 0},
])
