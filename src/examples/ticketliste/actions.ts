// The actions of the ticket list as data: page header, toolbar, row menu,
// context menu, bulk bar and the preview render them from here. An action
// changes the tickets through the handlers the page passes in, or shows a
// toast where the example has no place to go to.

import {toast} from '../../index'
import type {Action, RowActions} from '../../index'
import {AddIcon, Check, CircleDot, Clock, Download, EditIcon, History, ReceiptText, Upload, UserPlus} from '../../particles/icons'
import {CURRENT_USER} from '../directory'
import {STATUS_OPTIONS, isOpen, type Ticket, type TicketStatus} from './fields'

/** What the actions change; the page owns the tickets. */
export interface TicketHandlers {
  assignToMe: (tickets: Ticket[]) => void
  setStatus: (tickets: Ticket[], status: TicketStatus) => void
  /** Opens the ticket on its record page. */
  openFull: (ticket: Ticket) => void
}

/** `tickets` with `patch` applied to the ones in `changed`. */
export function patchTickets(tickets: Ticket[], changed: Ticket[], patch: Partial<Ticket>): Ticket[] {
  const ids = new Set(changed.map(ticket => ticket.id))
  return tickets.map(ticket => (ids.has(ticket.id) ? {...ticket, ...patch} : ticket))
}

const countLabel = (tickets: Ticket[]) => (tickets.length === 1 ? tickets[0]!.id : `${tickets.length} Tickets`)

export const ticketPageActions: Action[] = [
  {id: 'create', label: 'Neues Ticket', icon: AddIcon, shortcut: 'c', run: () => void toast('Hier öffnet das Formular für ein neues Ticket.')},
  {id: 'import', label: 'Importieren', icon: Upload, run: () => void toast('Hier beginnt der Import aus einer Datei.')},
]

export const ticketToolbarActions: Action[] = [
  {id: 'export', label: 'Exportieren', icon: Download, run: () => void toast.success('Die Liste wird als Tabelle exportiert.')},
]

export function openTicket(ticket: Ticket): void {
  toast(`Hier öffnet ${ticket.id}: ${ticket.title}`)
}

/** "Status setzen" with one sub-action per status; `done` runs after the change. */
function setStatusAction(tickets: Ticket[], handlers: TicketHandlers, done?: () => void): Action {
  return {
    id: 'status',
    label: 'Status setzen',
    icon: CircleDot,
    children: STATUS_OPTIONS.map(option => ({
      id: option.value,
      label: option.label,
      hidden: tickets.every(ticket => ticket.status === option.value),
      run: () => {
        handlers.setStatus(tickets, option.value as TicketStatus)
        toast.success(`${countLabel(tickets)}: ${option.label}`)
        done?.()
      },
    })),
  }
}

function bookAction(ticket: Ticket): Action {
  return {
    id: 'book',
    label: 'Zeit buchen',
    icon: Clock,
    disabled: isOpen(ticket) ? false : 'Auf ein erledigtes Ticket wird nicht gebucht',
    run: () => void toast(`Hier öffnet die Zeitbuchung für ${ticket.id}.`),
  }
}

function assignAction(ticket: Ticket, handlers: TicketHandlers): Action {
  const mine = ticket.assignee?.id === CURRENT_USER.id
  return {
    id: 'assign',
    label: 'Mir zuweisen',
    icon: UserPlus,
    disabled: mine ? 'Das Ticket ist dir schon zugewiesen' : false,
    run: () => {
      handlers.assignToMe([ticket])
      toast.success(`${ticket.id} ist dir zugewiesen.`)
    },
  }
}

/** One direct action and a menu per ticket (R-12); the jumps to related lists sit in the same menu. */
export function ticketRowActions(ticket: Ticket, handlers: TicketHandlers): RowActions {
  return {
    primary: {id: 'edit', label: 'Bearbeiten', icon: EditIcon, run: () => handlers.openFull(ticket)},
    menu: [
      bookAction(ticket),
      assignAction(ticket, handlers),
      setStatusAction([ticket], handlers),
      {id: 'times', label: 'Zeitbuchungen anzeigen', icon: History, run: () => void toast(`Hier öffnen die Zeitbuchungen zu ${ticket.id}.`)},
      {id: 'order', label: 'Auftrag anzeigen', icon: ReceiptText, run: () => void toast(`Hier öffnet der Auftrag zu ${ticket.id}.`)},
    ],
  }
}

/** The actions of the preview: the same as in the row's menu, without the jumps to other lists. */
export function ticketDetailActions(ticket: Ticket, handlers: TicketHandlers): Action[] {
  return [assignAction(ticket, handlers), setStatusAction([ticket], handlers), bookAction(ticket)]
}

/** What can be done with several tickets at once (R-11). `done` runs after an action that changed them. */
export function ticketBulkActions(tickets: Ticket[], handlers: TicketHandlers, done: () => void): Action[] {
  const open = tickets.filter(isOpen)
  return [
    {
      id: 'assign',
      label: 'Mir zuweisen',
      icon: UserPlus,
      run: () => {
        handlers.assignToMe(tickets)
        toast.success(`${countLabel(tickets)} dir zugewiesen.`)
        done()
      },
    },
    setStatusAction(tickets, handlers, done),
    {
      id: 'close',
      label: 'Schließen',
      icon: Check,
      disabled: open.length === 0 ? 'Die Auswahl enthält kein offenes Ticket' : false,
      run: () => {
        handlers.setStatus(open, 'closed')
        toast.success(`${countLabel(open)} geschlossen.`)
        done()
      },
    },
  ]
}
