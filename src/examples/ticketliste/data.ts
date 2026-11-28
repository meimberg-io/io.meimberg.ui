// About 120 invented tickets. A seeded generator builds them, so every run
// shows the same list; all dates are relative to `TODAY`.

import {CUSTOMERS, PEOPLE, customerReference} from '../directory'
import {createRandom} from '../random'
import {dayFromToday} from '../today'
import type {Ticket, TicketBilling, TicketDiscipline, TicketPriority, TicketStatus, TicketType} from './fields'
import {RELEASE_OPTIONS, TAG_OPTIONS} from './fields'

const SUBJECTS = [
  'Anmeldung',
  'Rechnungsexport',
  'Suche',
  'Benachrichtigungen',
  'Stammdatenimport',
  'Rollenverwaltung',
  'Druckvorlage',
  'Schnittstelle zur Buchhaltung',
  'Startseite',
  'Passwortrichtlinie',
  'Terminübersicht',
  'Dokumentenablage',
  'Monatsbericht',
  'Mobilansicht',
  'Archivierung',
  'Adressprüfung',
]

const CONCERNS: Record<TicketType, string[]> = {
  bug: [
    'Zeitüberschreitung bei großen Datenmengen',
    'Umlaute werden falsch dargestellt',
    'Sortierung springt nach dem Speichern zurück',
    'Fehlermeldung ohne Text',
    'Doppelte Einträge nach erneutem Senden',
  ],
  feature: [
    'Filter nach Standort ergänzen',
    'Ausgabe als PDF anbieten',
    'Freigabe in zwei Stufen einführen',
    'Vorlagen je Mandant ermöglichen',
    'Verlauf der Änderungen anzeigen',
  ],
  task: ['Dokumentation nachziehen', 'Testfälle ergänzen', 'Übergabe an den Betrieb vorbereiten', 'Altbestand bereinigen'],
  support: ['Rückfrage aus der Fachabteilung klären', 'Zugang für neue Mitarbeitende einrichten', 'Schulungstermin abstimmen'],
  maintenance: ['Zertifikat erneuern', 'Bibliotheken aktualisieren', 'Sicherung prüfen', 'Protokolle auswerten'],
}

const TYPES: TicketType[] = ['bug', 'feature', 'feature', 'task', 'task', 'support', 'maintenance', 'bug']
const OPEN: TicketStatus[] = ['new', 'new', 'planned', 'planned', 'active', 'active', 'active', 'feedback', 'review']
const FINISHED: TicketStatus[] = ['done', 'done', 'closed']
const PRIORITIES: TicketPriority[] = ['normal', 'normal', 'normal', 'high', 'high', 'low', 'urgent']
const DISCIPLINES: Record<TicketType, TicketDiscipline[]> = {
  bug: ['development', 'development', 'operations'],
  feature: ['development', 'concept', 'design'],
  task: ['development', 'concept', 'operations'],
  support: ['operations', 'concept'],
  maintenance: ['operations'],
}
const BILLINGS: TicketBilling[] = ['effort', 'effort', 'effort', 'fixed', 'fixed', 'goodwill']
const PLANNED_HOURS = [1, 2, 2, 3, 4, 4, 6, 8, 8, 12, 16, 24, 40]
const RATES = [95, 110, 110, 125, 140]

const TICKET_COUNT = 120
const FIRST_NUMBER = 4101

const ticketNumber = (index: number) => `TK-${FIRST_NUMBER + index}`
const ticketReference = (index: number) => ({id: ticketNumber(index), label: ticketNumber(index)})

function makeTicket(index: number, random: ReturnType<typeof createRandom>): Ticket {
  const type = random.pick(TYPES)
  const finished = random.chance(0.27)
  const status = finished ? random.pick(FINISHED) : random.pick(OPEN)
  const customer = random.pick(CUSTOMERS)
  const planned = random.pick(PLANNED_HOURS) * 60

  let deadline: string | null
  if (finished) deadline = dayFromToday(-random.int(1, 40))
  else if (random.chance(0.12)) deadline = null
  else if (random.chance(0.22)) deadline = dayFromToday(-random.int(1, 18))
  else if (random.chance(0.4)) deadline = dayFromToday(random.int(0, 4))
  else if (random.chance(0.45)) deadline = dayFromToday(random.int(5, 11))
  else deadline = dayFromToday(random.int(12, 70))

  let progress: number
  if (finished) progress = 1
  else if (status === 'new' || status === 'planned') progress = 0
  else if (status === 'review') progress = 0.9
  else progress = random.int(1, 8) / 10

  // Booked effort follows the progress and overruns the plan for some tickets.
  const pace = random.pick([0.7, 0.85, 1, 1, 1.1, 1.35])
  const booked = Math.round((planned * progress * pace) / 15) * 15

  const tags = TAG_OPTIONS.filter(() => random.chance(0.14)).map(option => option.value)
  const internal = type === 'maintenance' || random.chance(0.12)
  const checklist = random.chance(0.35) ? random.int(1, 6) : 0

  return {
    id: ticketNumber(index),
    title: `${random.pick(SUBJECTS)}: ${random.pick(CONCERNS[type])}`,
    status,
    type,
    priority: random.pick(PRIORITIES),
    discipline: random.pick(DISCIPLINES[type]),
    customer: customerReference(customer),
    project: random.pick(customer.projects),
    // The first person is the signed-in user and carries more tickets than the others.
    assignee: random.chance(0.08) ? null : random.chance(0.2) ? PEOPLE[0]! : random.pick(PEOPLE),
    creator: random.pick(PEOPLE),
    // A ticket waits for one with a lower number.
    dependsOn: index > 0 && random.chance(0.12) ? ticketReference(random.int(0, index - 1)) : null,
    deadline,
    delivery: deadline !== null && random.chance(0.4) ? dayFromToday(random.int(5, 90)) : null,
    created: dayFromToday(-random.int(2, 120)),
    release: random.chance(0.7) ? random.pick(RELEASE_OPTIONS).value : null,
    tags,
    billing: internal ? 'internal' : random.pick(BILLINGS),
    internal,
    checklist,
    checklistDone: finished ? checklist : Math.round(checklist * progress),
    planned,
    booked,
    progress,
    rate: random.pick(RATES),
  }
}

function makeTickets(): Ticket[] {
  const random = createRandom(20260520)
  return Array.from({length: TICKET_COUNT}, (_, index) => makeTicket(index, random))
}

export const tickets: Ticket[] = makeTickets()
