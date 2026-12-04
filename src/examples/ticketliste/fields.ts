// The fields of a ticket: one definition for the table column, the filter and
// the group header. Data only, so a server reads the list state with it.

import {defineFields, type FieldOption, type FieldReference} from '../../collection'
import {loadProjects} from '../directory'
import {TODAY_ISO} from '../today'

export type TicketStatus = 'new' | 'planned' | 'active' | 'feedback' | 'review' | 'done' | 'closed'
export type TicketType = 'bug' | 'feature' | 'task' | 'support' | 'maintenance'
export type TicketPriority = 'low' | 'normal' | 'high' | 'urgent'
export type TicketDiscipline = 'development' | 'concept' | 'design' | 'operations'
export type TicketBilling = 'effort' | 'fixed' | 'goodwill' | 'internal'

export interface Ticket {
  id: string
  title: string
  status: TicketStatus
  type: TicketType
  priority: TicketPriority
  discipline: TicketDiscipline
  customer: FieldReference
  project: FieldReference
  assignee: FieldReference | null
  creator: FieldReference
  /** The ticket this one waits for, or `null`. */
  dependsOn: FieldReference | null
  /** ISO date, or `null` without a deadline. */
  deadline: string | null
  /** ISO date agreed with the customer, or `null`. */
  delivery: string | null
  /** ISO date. */
  created: string
  release: string | null
  tags: string[]
  billing: TicketBilling
  /** Only the team sees the ticket. */
  internal: boolean
  /** Entries of the checklist: how many there are and how many are done. */
  checklist: number
  checklistDone: number
  /** Minutes. */
  planned: number
  /** Minutes. */
  booked: number
  /** Share of the work that is done, 0 to 1. */
  progress: number
  /** EUR per hour. */
  rate: number
}

export const STATUS_OPTIONS: FieldOption[] = [
  {value: 'new', label: 'Neu', tone: 'neutral'},
  {value: 'planned', label: 'Eingeplant', tone: 'info'},
  {value: 'active', label: 'In Arbeit', tone: 'primary'},
  {value: 'feedback', label: 'Rückfrage', tone: 'warning'},
  {value: 'review', label: 'In Prüfung', tone: 'info'},
  {value: 'done', label: 'Erledigt', tone: 'success'},
  {value: 'closed', label: 'Geschlossen', tone: 'neutral'},
]

/** The statuses in which a ticket still needs work. */
export const OPEN_STATUSES: TicketStatus[] = ['new', 'planned', 'active', 'feedback', 'review']

export const TYPE_OPTIONS: FieldOption[] = [
  {value: 'bug', label: 'Fehler', tone: 'destructive'},
  {value: 'feature', label: 'Anforderung', tone: 'primary'},
  {value: 'task', label: 'Aufgabe', tone: 'neutral'},
  {value: 'support', label: 'Support', tone: 'info'},
  {value: 'maintenance', label: 'Wartung', tone: 'neutral'},
]

export const PRIORITY_OPTIONS: FieldOption[] = [
  {value: 'urgent', label: 'Dringend', tone: 'destructive'},
  {value: 'high', label: 'Hoch', tone: 'warning'},
  {value: 'normal', label: 'Normal', tone: 'info'},
  {value: 'low', label: 'Niedrig', tone: 'neutral'},
]

export const DISCIPLINE_OPTIONS: FieldOption[] = [
  {value: 'development', label: 'Entwicklung'},
  {value: 'concept', label: 'Konzeption'},
  {value: 'design', label: 'Gestaltung'},
  {value: 'operations', label: 'Betrieb'},
]

export const BILLING_OPTIONS: FieldOption[] = [
  {value: 'effort', label: 'Nach Aufwand'},
  {value: 'fixed', label: 'Festpreis'},
  {value: 'goodwill', label: 'Kulanz', tone: 'warning'},
  {value: 'internal', label: 'Intern'},
]

export const RELEASE_OPTIONS: FieldOption[] = [
  {value: '2026.5', label: '2026.5'},
  {value: '2026.6', label: '2026.6'},
  {value: '2026.7', label: '2026.7'},
]

export const TAG_OPTIONS: FieldOption[] = [
  {value: 'security', label: 'Sicherheit', tone: 'destructive'},
  {value: 'performance', label: 'Performance', tone: 'warning'},
  {value: 'accessibility', label: 'Barrierefreiheit', tone: 'info'},
  {value: 'data', label: 'Datenpflege', tone: 'neutral'},
  {value: 'interface', label: 'Schnittstelle', tone: 'primary'},
]

export const isOpen = (ticket: Pick<Ticket, 'status'>): boolean => OPEN_STATUSES.includes(ticket.status)

/** Minutes of planned effort that are not booked yet; never negative. */
export const openEffort = (ticket: Ticket): number => Math.max(ticket.planned - ticket.booked, 0)

/** Booked effort as a share of the planned effort; `null` without a plan. */
export const bookedShare = (ticket: Ticket): number | null => (ticket.planned > 0 ? ticket.booked / ticket.planned : null)

/** The value of the planned effort in EUR; `null` for a ticket that is not charged. */
export const ticketValue = (ticket: Ticket): number | null =>
  ticket.billing === 'effort' || ticket.billing === 'fixed' ? (ticket.planned / 60) * ticket.rate : null

/** Entries of the checklist that are still open. */
export const openTodos = (ticket: Pick<Ticket, 'checklist' | 'checklistDone'>): number => ticket.checklist - ticket.checklistDone

export const ticketFields = defineFields<Ticket>([
  // Beside the open preview only number, title, priority and deadline stay.
  {id: 'id', label: 'Ticket', type: 'text', width: 108, opensRow: true},
  {id: 'customer', label: 'Kunde', type: 'reference', width: 108, hideBesideDetail: true},
  {id: 'project', label: 'Projekt', type: 'reference', dependsOn: 'customer', loadOptions: loadProjects, width: 104, hideBesideDetail: true},
  {id: 'title', label: 'Titel', type: 'text', primary: true, width: 156, wrap: true},
  {
    id: 'todos',
    label: 'Offene Todos',
    shortLabel: 'Todos',
    description: 'Einträge der Checkliste, die noch offen sind.',
    type: 'number',
    value: openTodos,
    tone: open => (open > 0 ? 'warning' : undefined),
    width: 92,
    hideBesideDetail: true,
  },
  {id: 'discipline', label: 'Disziplin', type: 'select', options: DISCIPLINE_OPTIONS, width: 108, hideBesideDetail: true},
  {
    id: 'dependsOn',
    label: 'Abhängig von',
    shortLabel: 'Abhängig',
    description: 'Das Ticket, das vorher fertig sein muss.',
    type: 'reference',
    width: 108,
    hideBesideDetail: true,
  },
  {id: 'priority', label: 'Priorität', shortLabel: 'Prio', type: 'select', options: PRIORITY_OPTIONS, width: 116},
  {
    id: 'deadline',
    label: 'Deadline',
    type: 'date',
    groupBy: 'day',
    // Past its deadline and still open.
    tone: (deadline, ticket) => (ticket !== undefined && isOpen(ticket) && deadline < TODAY_ISO ? 'destructive' : undefined),
    width: 120,
  },
  {id: 'delivery', label: 'Lieferdatum', type: 'date', groupBy: 'week', width: 128, hideBesideDetail: true},
  {id: 'release', label: 'Release', type: 'select', options: RELEASE_OPTIONS, width: 108, hideBesideDetail: true},
  {id: 'tags', label: 'Tags', type: 'multiSelect', options: TAG_OPTIONS, width: 200, hideBesideDetail: true},
  {id: 'billing', label: 'Berechnung', type: 'select', options: BILLING_OPTIONS, width: 140, hideBesideDetail: true},
  {id: 'booked', label: 'Aufwand gebucht', shortLabel: 'Zeit', type: 'duration', aggregate: 'sum', width: 96, hideBesideDetail: true},
  {id: 'progress', label: 'Fortschritt', type: 'percent', display: 'bar', width: 136, hideBesideDetail: true},
  {id: 'open', label: 'Aufwand offen', type: 'duration', aggregate: 'sum', value: openEffort, width: 152, hideBesideDetail: true},

  {id: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS, width: 132},
  {id: 'type', label: 'Ticketart', shortLabel: 'Art', type: 'select', options: TYPE_OPTIONS, width: 132},
  {id: 'assignee', label: 'Bearbeiter', type: 'person', width: 184, noValueGroup: 'first'},
  {id: 'creator', label: 'Erstellt von', type: 'person', width: 184},
  {id: 'created', label: 'Erstellt', type: 'date', groupBy: 'month', width: 120},
  {id: 'planned', label: 'Aufwand geplant', shortLabel: 'Geplant', type: 'duration', aggregate: 'sum', width: 116},
  {
    id: 'bookedShare',
    label: 'Gebucht zu geplant',
    shortLabel: 'Gebucht %',
    description: 'Gebuchter Aufwand im Verhältnis zum geplanten. Die Summe setzt alle gebuchten zu allen geplanten Stunden ins Verhältnis.',
    type: 'percent',
    value: bookedShare,
    aggregate: tickets => {
      const planned = tickets.reduce((total, ticket) => total + ticket.planned, 0)
      return planned > 0 ? tickets.reduce((total, ticket) => total + ticket.booked, 0) / planned : null
    },
    thresholds: [
      {from: 1, tone: 'destructive'},
      {from: 0.8, to: 1, tone: 'warning'},
    ],
    width: 148,
  },
  {id: 'rate', label: 'Stundensatz', type: 'currency', currency: 'EUR', decimals: 0, width: 136},
  {id: 'value', label: 'Auftragswert', type: 'currency', currency: 'EUR', decimals: 0, aggregate: 'sum', value: ticketValue, width: 152},
  {id: 'internal', label: 'Intern', type: 'boolean', width: 104},
])

export const getTicketId = (ticket: Ticket): string => ticket.id
