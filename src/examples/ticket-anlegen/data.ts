// The values the form "Ticket anlegen" starts with: an empty ticket, and a
// draft that breaks four rules of the schema in three sections. Data only.

import {PEOPLE} from '../directory'
import {dayFromToday} from '../today'
import type {NewTicket} from './fields'

export const EMPTY_TICKET: NewTicket = {
  title: '',
  type: null,
  description: '',
  attachments: [],
  tags: [],
  customer: null,
  project: null,
  dependsOn: null,
  assignee: null,
  priority: 'normal',
  discipline: null,
  deadline: null,
  delivery: null,
  planned: null,
  points: null,
  billing: 'effort',
  fixedPrice: null,
  internal: false,
}

/** Too short a title, no project, a deadline in the past and an estimate above the limit. */
export const DRAFT_WITH_ERRORS: NewTicket = {
  ...EMPTY_TICKET,
  title: 'PDF',
  type: 'bug',
  description: 'Beim **Export als PDF** fehlen die Seitenzahlen.\n\n1. Monatsbericht öffnen\n2. „Als PDF“ wählen\n3. Die Fußzeile ist leer.',
  attachments: [{id: 'att-draft-1', name: 'Fußzeile ohne Seitenzahl.png', size: 184_320, type: 'image/png'}],
  tags: ['data'],
  customer: 'c-06',
  project: null,
  assignee: PEOPLE[2]!,
  priority: 'high',
  discipline: 'development',
  deadline: dayFromToday(-2),
  planned: 90,
  points: 150,
}
