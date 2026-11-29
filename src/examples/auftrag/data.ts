// One invented order as its record page shows it: the order AU-2609 of the
// order list, with what only the record holds. Its positions add up to the
// value and the sold hours the list shows; its history lies around `TODAY`.

import type {RecordHistoryEntry} from '../../collection'
import {orders} from '../auftragsliste/data'
import {RUNNING_STATUSES, TYPE_OPTIONS, type Order} from '../auftragsliste/fields'
import {CURRENT_USER, PEOPLE} from '../directory'
import type {OrderPosition, OrderRecord} from './fields'

export const ORDER_ID = 'AU-2609'

const listed: Order = orders.find(order => order.id === ORDER_ID)!

/** The price of an hour agreed for the order, in EUR. */
export const HOURLY_RATE = 135

export const orderPositions: OrderPosition[] = [
  {id: 'pos-1', title: 'Konzeption und Abstimmung der neuen Oberfläche', unit: 'hours', quantity: 32, price: HOURLY_RATE},
  {id: 'pos-2', title: 'Umsetzung Händlerbereich und Bestellstrecke', unit: 'hours', quantity: 152, price: HOURLY_RATE},
  {id: 'pos-3', title: 'Test, Abnahme und Einführung', unit: 'hours', quantity: 32, price: HOURLY_RATE},
  {id: 'pos-4', title: 'Projektleitung', unit: 'hours', quantity: 24, price: HOURLY_RATE},
]

export const order: OrderRecord = {
  ...listed,
  orderedOn: '2025-11-03',
  contact: 'Anke Vollmer, Leitung Vertrieb',
  customerOrderNumber: 'B-77140',
  paymentTerms: 'days30',
  positions: orderPositions,
}

/**
 * The same order with three positions the form refuses: a quantity of zero, a negative price and a position
 * without a name.
 */
export const orderWithFaultyPositions: OrderRecord = {
  ...order,
  positions: [
    orderPositions[0]!,
    {...orderPositions[1]!, quantity: 0},
    {...orderPositions[2]!, price: -135},
    {...orderPositions[3]!, title: ''},
  ],
}

/** The moment the history reads as now: late morning of `TODAY`. */
export const NOW = new Date('2026-05-20T11:30:00+02:00')

const [, tobias, miriam] = PEOPLE

export const orderHistory: RecordHistoryEntry[] = [
  {
    id: 'h-6',
    kind: 'message',
    at: '2026-05-20T09:12:00+02:00',
    author: tobias,
    text: 'Die Bestellstrecke ist auf der Testumgebung. Der Kunde wünscht sich zusätzlich eine **Merkliste**; das ist nicht Teil des Angebots.',
  },
  {
    id: 'h-5',
    kind: 'change',
    at: '2026-05-19T16:40:00+02:00',
    author: CURRENT_USER,
    changes: [{field: 'end', from: '2026-07-31', to: listed.end}],
  },
  {id: 'h-4', kind: 'event', at: '2026-05-19T16:38:00+02:00', author: CURRENT_USER, text: 'Neue Planung mit 264 Stunden aus den Tickets übernommen.'},
  {
    id: 'h-3',
    kind: 'change',
    at: '2026-04-02T10:05:00+02:00',
    author: miriam,
    changes: [
      {field: 'status', from: 'ordered', to: 'active'},
      {field: 'billingCycle', from: 'monthly', to: 'milestone'},
    ],
  },
  {id: 'h-2', kind: 'message', at: '2025-11-03T14:20:00+01:00', author: CURRENT_USER, text: 'Bestellung des Kunden liegt vor, Abrechnung nach Abnahme der Meilensteine.'},
  {id: 'h-1', kind: 'event', at: '2025-10-28T08:55:00+01:00', text: 'Aus dem Angebot angelegt'},
]

const typeOrder = TYPE_OPTIONS.map(option => option.value)

/**
 * The ids of the list the order was opened from, the view "Meine laufenden" of the order list: the running orders
 * of the signed-in user, grouped by order type and by number within a group.
 */
export const listIds: string[] = orders
  .filter(entry => entry.owner.id === CURRENT_USER.id && RUNNING_STATUSES.includes(entry.status))
  .sort((a, b) => typeOrder.indexOf(a.type) - typeOrder.indexOf(b.type) || a.id.localeCompare(b.id))
  .map(entry => entry.id)
