// The fields of a ticket: one definition for the table column, the filter and
// the group header. Data only, so a server reads the list state with it.

import {defineFields, type FieldOption, type FieldReference} from '../../collection'
import {loadProjects} from '../directory'
import {dueBucket} from '../due'

export type TicketStatus = 'new' | 'planned' | 'active' | 'feedback' | 'review' | 'done' | 'closed'
export type TicketType = 'bug' | 'feature' | 'task' | 'support' | 'maintenance'
export type TicketPriority = 'low' | 'normal' | 'high' | 'urgent'

export interface Ticket {
  id: string
  title: string
  status: TicketStatus
  type: TicketType
  priority: TicketPriority
  customer: FieldReference
  project: FieldReference
  assignee: FieldReference | null
  creator: FieldReference
  /** ISO date, or `null` without a deadline. */
  deadline: string | null
  /** ISO date. */
  created: string
  release: string | null
  tags: string[]
  /** Minutes. */
  planned: number
  /** Minutes. */
  booked: number
  /** Share of the work that is done, 0 to 1. */
  progress: number
  /** EUR per hour. */
  rate: number
  billable: boolean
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

export const DEADLINE_OPTIONS: FieldOption[] = [
  {value: 'overdue', label: 'Überfällig', tone: 'destructive'},
  {value: 'today', label: 'Heute', tone: 'warning'},
  {value: 'thisWeek', label: 'Diese Woche', tone: 'info'},
  {value: 'nextWeek', label: 'Nächste Woche', tone: 'neutral'},
  {value: 'later', label: 'Später', tone: 'neutral'},
  {value: 'none', label: 'Ohne Deadline', tone: 'neutral'},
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

/** Minutes of planned effort that are not booked yet; never negative. */
export const openEffort = (ticket: Ticket): number => Math.max(ticket.planned - ticket.booked, 0)

/** Booked effort as a share of the planned effort; `null` without a plan. */
export const bookedShare = (ticket: Ticket): number | null => (ticket.planned > 0 ? ticket.booked / ticket.planned : null)

/** The value of the planned effort in EUR; `null` for a ticket that is not billed. */
export const ticketValue = (ticket: Ticket): number | null => (ticket.billable ? (ticket.planned / 60) * ticket.rate : null)

export const ticketFields = defineFields<Ticket>([
  {id: 'id', label: 'Nr.', type: 'text', width: 96},
  {id: 'title', label: 'Titel', type: 'text', primary: true, width: 300},
  {id: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS, width: 128},
  {id: 'type', label: 'Art', type: 'select', options: TYPE_OPTIONS, width: 128},
  {id: 'priority', label: 'Priorität', type: 'select', options: PRIORITY_OPTIONS, width: 112},
  {id: 'customer', label: 'Kunde', type: 'reference', width: 220},
  {id: 'project', label: 'Projekt', type: 'reference', dependsOn: 'customer', loadOptions: loadProjects, width: 180},
  {id: 'assignee', label: 'Verantwortlich', type: 'person', width: 180},
  {id: 'creator', label: 'Erstellt von', type: 'person', width: 180},
  {id: 'deadline', label: 'Deadline', type: 'date', width: 120},
  {
    id: 'deadlineBucket',
    label: 'Fälligkeit',
    type: 'select',
    options: DEADLINE_OPTIONS,
    value: ticket => dueBucket(ticket.deadline),
    width: 148,
  },
  {id: 'created', label: 'Erstellt', type: 'date', width: 120},
  {id: 'release', label: 'Release', type: 'select', options: RELEASE_OPTIONS, width: 104},
  {id: 'tags', label: 'Tags', type: 'multiSelect', options: TAG_OPTIONS, width: 220},
  {id: 'planned', label: 'Aufwand geplant', type: 'duration', aggregate: 'sum', width: 176},
  {id: 'booked', label: 'Aufwand gebucht', type: 'duration', aggregate: 'sum', width: 180},
  {id: 'open', label: 'Aufwand offen', type: 'duration', aggregate: 'sum', value: openEffort, width: 164},
  {id: 'progress', label: 'Fortschritt', type: 'percent', width: 136},
  {
    id: 'bookedShare',
    label: 'Gebucht zu geplant',
    type: 'percent',
    value: bookedShare,
    thresholds: [
      {from: 1, tone: 'destructive'},
      {from: 0.8, to: 1, tone: 'warning'},
    ],
    width: 196,
  },
  {id: 'rate', label: 'Stundensatz', type: 'currency', currency: 'EUR', decimals: 0, width: 136},
  {id: 'value', label: 'Auftragswert', type: 'currency', currency: 'EUR', decimals: 0, aggregate: 'sum', value: ticketValue, width: 152},
  {id: 'billable', label: 'Abrechenbar', type: 'boolean', labels: {true: 'Abrechenbar', false: 'Intern'}, width: 128},
])

export const getTicketId = (ticket: Ticket): string => ticket.id
