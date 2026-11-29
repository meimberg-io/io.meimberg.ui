// The fields of a new ticket, as the form "Ticket anlegen" places them. The
// upload, the new tags and the search for tickets go to the server, so the
// definitions are built for one server. Data only.

import {defineFields, type FieldDefinition, type FieldFile, type FieldOption, type FieldReference} from '../../collection'
import {CUSTOMERS, PEOPLE} from '../directory'
import {BILLING_OPTIONS, DISCIPLINE_OPTIONS, PRIORITY_OPTIONS, TAG_OPTIONS, TYPE_OPTIONS} from '../ticketliste/fields'
import type {TicketServer} from './server'

export interface NewTicket {
  title: string
  /** A value of `TYPE_OPTIONS`. */
  type: string | null
  /** Markdown. */
  description: string
  attachments: FieldFile[]
  tags: string[]
  /** Id of a customer of the directory. */
  customer: string | null
  /** Id of a project of that customer. */
  project: string | null
  /** An open ticket of the same project that has to be done first. */
  dependsOn: FieldReference | null
  assignee: FieldReference | null
  priority: string | null
  discipline: string | null
  /** ISO date. */
  deadline: string | null
  /** ISO date agreed with the customer. */
  delivery: string | null
  /** Minutes. */
  planned: number | null
  /** Story points. */
  points: number | null
  billing: string | null
  /** EUR, for a ticket at a fixed price. */
  fixedPrice: number | null
  /** Only the team sees the ticket, and it is not charged. */
  internal: boolean
}

export const CUSTOMER_OPTIONS: FieldOption[] = CUSTOMERS.map(customer => ({value: customer.id, label: customer.label}))

/** Every project; the field offers those of the chosen customer. */
export const PROJECT_OPTIONS: FieldOption[] = CUSTOMERS.flatMap(customer => customer.projects.map(project => ({value: project.id, label: project.label})))

/** The projects of the customer in `context.customer`. */
export function projectsOf(context: Record<string, unknown>): FieldOption[] {
  const customer = CUSTOMERS.find(candidate => candidate.id === context.customer)
  return customer === undefined ? [] : PROJECT_OPTIONS.filter(option => customer.projects.some(project => project.id === option.value))
}

/** Files the storage takes: images, PDF, text and archives up to 10 MB. */
export const ATTACHMENT_TYPES = 'image/*,application/pdf,text/plain,.log,.zip'
export const ATTACHMENT_MAX_SIZE = 10 * 1024 * 1024

/** The fields of the form, bound to `server` for uploads, new tags and the ticket search. */
export function newTicketFields(server: TicketServer): FieldDefinition<NewTicket>[] {
  return defineFields<NewTicket>([
    {id: 'title', label: 'Titel', type: 'text'},
    {id: 'type', label: 'Art', type: 'select', options: TYPE_OPTIONS},
    {id: 'description', label: 'Beschreibung', type: 'richText'},
    {
      id: 'attachments',
      label: 'Dateien',
      type: 'files',
      upload: server.uploadAttachment,
      accept: ATTACHMENT_TYPES,
      maxSize: ATTACHMENT_MAX_SIZE,
    },
    {id: 'tags', label: 'Schlagwörter', type: 'multiSelect', options: TAG_OPTIONS, create: server.createTag},
    {id: 'customer', label: 'Kunde', type: 'select', options: CUSTOMER_OPTIONS},
    {id: 'project', label: 'Projekt', type: 'select', dependsOn: 'customer', options: PROJECT_OPTIONS, optionsFor: projectsOf},
    {id: 'dependsOn', label: 'Abhängig von', type: 'reference', dependsOn: 'project', loadOptions: server.searchTickets},
    {id: 'assignee', label: 'Bearbeitung', type: 'person', options: PEOPLE},
    {id: 'priority', label: 'Priorität', type: 'select', options: PRIORITY_OPTIONS},
    {id: 'discipline', label: 'Disziplin', type: 'select', options: DISCIPLINE_OPTIONS},
    {id: 'deadline', label: 'Deadline', type: 'date'},
    {id: 'delivery', label: 'Lieferdatum', type: 'date'},
    {id: 'planned', label: 'Geplanter Aufwand', type: 'duration'},
    {id: 'points', label: 'Schätzung', type: 'number', unit: 'Punkte', decimals: 0},
    {id: 'billing', label: 'Abrechnung', type: 'select', options: BILLING_OPTIONS},
    {id: 'fixedPrice', label: 'Festpreis', type: 'currency', currency: 'EUR'},
    {id: 'internal', label: 'Nur intern', type: 'boolean', labels: {true: 'Intern', false: 'Für den Kunden sichtbar'}},
  ])
}
