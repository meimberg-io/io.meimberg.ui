// About 60 invented orders. A seeded generator builds them, so every run
// shows the same list; all dates are relative to `TODAY`.

import {CUSTOMERS, PEOPLE, customerReference} from '../directory'
import {createRandom} from '../random'
import {dayFromToday} from '../today'
import type {Order, OrderBillingCycle, OrderContract, OrderProof, OrderStatus, OrderType} from './fields'

const TITLES: Record<OrderType, string[]> = {
  project: ['Neubau', 'Ausbaustufe 2', 'Anbindung Buchhaltung', 'Umstellung auf neue Oberfläche', 'Pilotbetrieb', 'Migration der Altdaten'],
  maintenance: ['Wartung 2026', 'Wartung und Betrieb', 'Sicherheitsaktualisierungen 2026'],
  support: ['Anwenderbetreuung 2026', 'Bereitschaft 2026', 'Supportkontingent'],
  consulting: ['Fachkonzept', 'Workshop Anforderungen', 'Architekturprüfung', 'Schulung Fachabteilung'],
  licence: ['Lizenzen 2026', 'Zusatzmodul Auswertungen'],
}

const TYPES: OrderType[] = ['project', 'project', 'project', 'maintenance', 'maintenance', 'support', 'consulting', 'consulting', 'licence']
const CONTRACTS: Record<OrderType, OrderContract[]> = {
  project: ['fixed', 'fixed', 'effort'],
  maintenance: ['quota', 'fixed'],
  support: ['quota', 'effort'],
  consulting: ['effort', 'fixed'],
  licence: ['fixed'],
}
const STATUSES: OrderStatus[] = ['offer', 'ordered', 'active', 'active', 'active', 'active', 'active', 'closed', 'closed']
const SOLD_HOURS: Record<OrderType, number[]> = {
  project: [160, 240, 320, 480, 640, 960],
  maintenance: [60, 96, 120, 180],
  support: [40, 80, 120],
  consulting: [16, 24, 40, 80],
  licence: [0],
}
const RATES = [105, 115, 125, 135, 150]
const LICENCE_VALUES = [4800, 9600, 14400, 24000]
const TARGETS = [0.9, 0.95, 1, 1, 1]
const CYCLES: OrderBillingCycle[] = ['monthly', 'monthly', 'quarterly', 'milestone']
const PROOFS: OrderProof[] = ['timesheet', 'timesheet', 'flat', 'none']

const ORDER_COUNT = 60
const FIRST_NUMBER = 2601

function makeOrder(index: number, random: ReturnType<typeof createRandom>): Order {
  const type = random.pick(TYPES)
  const status = random.pick(STATUSES)
  const customer = random.pick(CUSTOMERS)
  const project = random.pick(customer.projects)
  const hoursSold = random.pick(SOLD_HOURS[type]) * 60
  const rate = random.pick(RATES)
  const value = type === 'licence' ? random.pick(LICENCE_VALUES) : (hoursSold / 60) * rate

  // How far the order has come: nothing for an offer, everything for a closed one, and a running one may be past its volume.
  const reached = status === 'offer' ? 0 : status === 'closed' ? 1 : status === 'ordered' ? random.int(0, 2) / 10 : random.int(4, 11) / 10
  // Booked hours run ahead of or behind the delivered value.
  const pace = random.pick([0.8, 0.9, 1, 1, 1.1, 1.2, 1.35])
  const hoursBooked = Math.round((hoursSold * reached * pace) / 30) * 30
  const delivered = type === 'licence' ? Math.round(value * reached) : Math.round(Math.min(value * reached, value * 1.05))
  const billedShare = status === 'closed' ? 1 : random.pick([0, 0.4, 0.6, 0.8, 0.9])
  const hoursPlanned = status === 'offer' ? 0 : Math.round((hoursSold * random.pick([0.8, 0.9, 1, 1, 1.1])) / 30) * 30

  const contract = random.pick(CONTRACTS[type])
  // A quota has a part of its hours left for the running period, or is overdrawn.
  const balance = contract === 'quota' && status !== 'offer' ? random.pick([-240, -60, 90, 180, 300, 480]) : null

  return {
    id: `AU-${FIRST_NUMBER + index}`,
    title: `${project.label}: ${random.pick(TITLES[type])}`,
    type,
    contract,
    status,
    billingCycle: type === 'project' ? random.pick(CYCLES) : random.pick(['monthly', 'quarterly'] as const),
    proof: contract === 'fixed' ? random.pick(['flat', 'none'] as const) : random.pick(PROOFS),
    customer: customerReference(customer),
    project,
    // The first person is the signed-in user and is responsible for more orders than the others.
    owner: random.chance(0.4) ? PEOPLE[0]! : random.pick(PEOPLE.slice(1, 6)),
    start: dayFromToday(-random.int(20, 400)),
    end: type === 'maintenance' || type === 'support' ? dayFromToday(random.int(30, 220)) : status === 'closed' ? dayFromToday(-random.int(1, 60)) : random.chance(0.2) ? null : dayFromToday(random.int(10, 300)),
    hoursSold,
    hoursPlanned,
    hoursBooked,
    hoursBilled: Math.round((hoursBooked * billedShare) / 30) * 30,
    balance,
    target: random.pick(TARGETS),
    value,
    delivered,
    billed: Math.round((delivered * billedShare) / 100) * 100,
    contracts: random.pick([1, 1, 1, 2, 3]),
  }
}

function makeOrders(): Order[] {
  const random = createRandom(26010520)
  return Array.from({length: ORDER_COUNT}, (_, index) => makeOrder(index, random))
}

export const orders: Order[] = makeOrders()
