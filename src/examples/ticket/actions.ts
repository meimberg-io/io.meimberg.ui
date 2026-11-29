// The actions of the ticket record page as data: the header's, the two steps
// with input (the workflow step and the time booking), and the actions at the
// edge of single fields. A step hands its values to the server through the
// handlers the page passes in; an action without a place to go to in the
// example shows a toast.

import {addDays, format, parseISO} from 'date-fns'
import {actionInput, defineFields, formatDateValue, formatPercent, type FieldAction, type FieldReference, type FormSaveResult} from '../../collection'
import {toast} from '../../index'
import type {Action} from '../../index'
import {Bell, CircleDot, Clock, CopyPlus, Link2, Plus, SquareArrowOutUpRight, Trash2, Undo2, UserCheck} from '../../particles/icons'
import {CURRENT_USER, PEOPLE} from '../directory'
import {TODAY, TODAY_ISO} from '../today'
import {STATUS_OPTIONS, isOpen} from '../ticketliste/fields'
import {uploadTicketFiles, type TicketRecord} from './fields'
import {bookingSchema, statusStepSchema, type BookingOutput, type BookingValues, type StatusStepOutput, type StatusStepValues} from './schema'

/** What the steps send; the page binds them to the server and keeps the record it answers with. */
export interface TicketStepHandlers {
  setStatus: (step: StatusStepOutput) => Promise<FormSaveResult>
  book: (booking: BookingOutput) => Promise<FormSaveResult>
  subscribe: (on: boolean) => Promise<FormSaveResult>
}

/**
 * The header's actions. "Abonnieren" is a toggle: pressed while the signed-in user gets the ticket's messages, with
 * the number of subscribers beside it.
 */
export function ticketHeaderActions(ticket: TicketRecord, handlers: TicketStepHandlers): Action[] {
  const subscribed = ticket.subscribers.some(person => person.id === CURRENT_USER.id)
  return [
    {id: 'follow-up', label: 'Folgeticket anlegen', icon: CopyPlus, run: () => void toast(`Hier öffnet das Formular für ein Folgeticket zu ${ticket.id}.`)},
    {
      id: 'subscribe',
      label: 'Abonnieren',
      icon: Bell,
      pressed: subscribed,
      count: ticket.subscribers.length,
      run: async () => {
        const result = await handlers.subscribe(!subscribed)
        if (result?.ok === false) toast.error(result.message ?? 'Das Abonnement ließ sich nicht ändern.')
      },
    },
    {id: 'copy-link', label: 'Link kopieren', icon: Link2, iconOnly: true, run: () => void toast.success('Der Link zum Ticket ist kopiert.')},
    {
      id: 'delete',
      label: 'Löschen',
      icon: Trash2,
      tone: 'destructive',
      confirm: {title: `${ticket.id} löschen?`, description: 'Das Ticket und sein Verlauf sind danach nicht mehr da.'},
      run: () => void toast(`${ticket.id} ist gelöscht.`),
    },
  ]
}

const assignToMe: FieldAction = {id: 'me', label: 'Mir zuweisen', icon: UserCheck, run: ({setValue}) => setValue(CURRENT_USER)}

/**
 * The step of the workflow (R-18): the next status, who works on it next, a message and files. It saves on its
 * own, whatever the ticket holds unsaved; the status itself only changes this way.
 */
export function statusStepAction(ticket: TicketRecord, handlers: TicketStepHandlers): Action {
  const toCreator: FieldAction = {id: 'creator', label: `Zurück an ${ticket.creator.label}`, icon: Undo2, run: ({setValue}) => setValue(ticket.creator)}
  return {
    id: 'set-status',
    label: 'Status setzen',
    icon: CircleDot,
    input: actionInput<StatusStepValues, StatusStepOutput>({
      submitLabel: 'Ausführen',
      fields: defineFields<StatusStepValues>([
        {id: 'status', label: 'Aktion', type: 'select', options: STATUS_OPTIONS.filter(option => option.value !== ticket.status)},
        {id: 'assignTo', label: 'Zuweisen an', type: 'person', options: PEOPLE},
        {id: 'comment', label: 'Mitteilung', type: 'richText'},
        {id: 'attachments', label: 'Dateien zur Mitteilung', type: 'files', upload: uploadTicketFiles},
      ]),
      entries: [
        {field: 'status', placeholder: 'Neuen Status wählen'},
        // R-19: two quick buttons at the edge, the third in the menu.
        {field: 'assignTo', actions: [assignToMe, toCreator], menuActions: ['clear']},
        {field: 'comment', hint: 'Pflicht bei Rückfrage'},
        'attachments',
      ],
      schema: statusStepSchema,
      defaultValues: () => ({status: undefined, assignTo: ticket.assignee, comment: '', attachments: []}),
      submit: values => handlers.setStatus(values),
    }),
  }
}

/**
 * Books working time of today on the ticket (R-18); it saves on its own and adds a row to the working times. `start`
 * is where the user's day of bookings ends so far; a new booking starts there.
 */
export function bookTimeAction(ticket: TicketRecord, handlers: TicketStepHandlers, start: string | null): Action {
  return {
    id: 'book-time',
    label: 'Zeit buchen',
    icon: Clock,
    disabled: isOpen(ticket) ? false : 'Auf ein erledigtes Ticket wird nicht gebucht',
    input: actionInput<BookingValues, BookingOutput>({
      description: `Für heute, ${formatDateValue(TODAY_ISO, 'de-DE')}.`,
      submitLabel: 'Buchen',
      fields: defineFields<BookingValues>([
        {id: 'from', label: 'Von', type: 'time'},
        {id: 'to', label: 'Bis', type: 'time'},
        {id: 'activity', label: 'Tätigkeit', type: 'text', multiline: 2},
        {
          id: 'remaining',
          label: 'Restaufwand',
          type: 'duration',
          // What the ticket counts as done once the rest is planned: booked against booked and rest.
          suffix: remaining => (typeof remaining === 'number' && ticket.booked + remaining > 0 ? `${formatPercent(ticket.booked / (ticket.booked + remaining), {locale: 'de-DE'})} erledigt` : null),
        },
      ]),
      entries: [
        {field: 'from', actions: ['now', 'clear']},
        {field: 'to', actions: ['now', 'clear']},
        'activity',
        {field: 'remaining', hint: 'optional', description: 'Setzt den geplanten Aufwand auf gebucht und Rest.'},
      ],
      schema: bookingSchema,
      defaultValues: () => ({from: start ?? undefined, activity: '', remaining: null}),
      submit: values => handlers.book(values),
    }),
  }
}

/** "Anlegen" beside the customer: the app's own dialog would open here. */
export const createCustomer: FieldAction = {id: 'create-customer', label: 'Kunde anlegen', icon: Plus, run: () => void toast('Hier öffnet das Formular für einen neuen Kunden.')}

export const openProject: FieldAction = {
  id: 'open-project',
  label: 'Projekt öffnen',
  icon: SquareArrowOutUpRight,
  run: ({value}) => void toast(value === null ? 'Wähle zuerst ein Projekt.' : `Hier öffnet das Projekt ${(value as FieldReference).label}.`),
}

export const createDependency: FieldAction = {id: 'create-dependency', label: 'Ticket anlegen', icon: Plus, run: () => void toast('Hier öffnet das Formular für das Ticket, auf das dieses wartet.')}

/** Moves the deadline a week on, from today when it has none. */
export const deadlineNextWeek: FieldAction = {
  id: 'next-week',
  label: 'Eine Woche später',
  run: ({value, setValue}) => setValue(format(addDays(typeof value === 'string' && value !== '' ? parseISO(value) : TODAY, 7), 'yyyy-MM-dd')),
}
