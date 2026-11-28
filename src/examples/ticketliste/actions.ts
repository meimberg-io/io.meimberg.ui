// The actions of the ticket list as data: page header, toolbar, row menu,
// context menu and bulk bar render them from here. An action changes the
// tickets through the handlers the page passes in, or shows a toast where the
// example has no place to go to.

import {toast} from '../../index'
import type {Action, RowActions} from '../../index'
import {AddIcon, Check, Clock, Download, History, Play, ReceiptText, Upload, UserPlus} from '../../particles/icons'
import {CURRENT_USER} from '../directory'
import {OPEN_STATUSES, STATUS_OPTIONS, type Ticket, type TicketStatus} from './fields'

/** What the actions change; the page owns the tickets. */
export interface TicketHandlers {
  assignToMe: (tickets: Ticket[]) => void
  setStatus: (tickets: Ticket[], status: TicketStatus) => void
}

/** `tickets` with `patch` applied to the ones in `changed`. */
export function patchTickets(tickets: Ticket[], changed: Ticket[], patch: Partial<Ticket>): Ticket[] {
  const ids = new Set(changed.map(ticket => ticket.id))
  return tickets.map(ticket => (ids.has(ticket.id) ? {...ticket, ...patch} : ticket))
}

const statusLabel = (status: TicketStatus) => STATUS_OPTIONS.find(option => option.value === status)?.label ?? status
const isOpen = (ticket: Ticket) => OPEN_STATUSES.includes(ticket.status)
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

/** One direct action and a menu per ticket (R-12); the jumps to related lists sit in the same menu. */
export function ticketRowActions(ticket: Ticket, handlers: TicketHandlers): RowActions {
  const mine = ticket.assignee?.id === CURRENT_USER.id
  return {
    primary: {
      id: 'book',
      label: 'Zeit buchen',
      icon: Clock,
      disabled: isOpen(ticket) ? false : 'Auf ein erledigtes Ticket wird nicht gebucht',
      run: () => void toast(`Hier öffnet die Zeitbuchung für ${ticket.id}.`),
    },
    menu: [
      {
        id: 'assign',
        label: 'Mir zuweisen',
        icon: UserPlus,
        disabled: mine ? 'Das Ticket ist dir schon zugewiesen' : false,
        run: () => {
          handlers.assignToMe([ticket])
          toast.success(`${ticket.id} ist dir zugewiesen.`)
        },
      },
      {
        id: 'start',
        label: `Status: ${statusLabel('active')}`,
        icon: Play,
        hidden: ticket.status === 'active' || !isOpen(ticket),
        run: () => {
          handlers.setStatus([ticket], 'active')
          toast.success(`${ticket.id} ist in Arbeit.`)
        },
      },
      {
        id: 'close',
        label: 'Schließen',
        icon: Check,
        disabled: isOpen(ticket) ? false : 'Das Ticket ist schon erledigt',
        run: () => {
          handlers.setStatus([ticket], 'closed')
          toast.success(`${ticket.id} ist geschlossen.`)
        },
      },
      {id: 'times', label: 'Zeitbuchungen anzeigen', icon: History, run: () => void toast(`Hier öffnen die Zeitbuchungen zu ${ticket.id}.`)},
      {id: 'order', label: 'Auftrag anzeigen', icon: ReceiptText, run: () => void toast(`Hier öffnet der Auftrag zu ${ticket.id}.`)},
    ],
  }
}

/** What can be done with several tickets at once (R-11). `done` runs after an action that changed them. */
export function ticketBulkActions(tickets: Ticket[], handlers: TicketHandlers, done: () => void): Action[] {
  const open = tickets.filter(isOpen)
  const nothingOpen = open.length === 0 ? 'Die Auswahl enthält kein offenes Ticket' : false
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
    {
      id: 'start',
      label: `Status: ${statusLabel('active')}`,
      icon: Play,
      disabled: nothingOpen,
      run: () => {
        handlers.setStatus(open, 'active')
        toast.success(`${countLabel(open)} in Arbeit gesetzt.`)
        done()
      },
    },
    {
      id: 'close',
      label: 'Schließen',
      icon: Check,
      disabled: nothingOpen,
      run: () => {
        handlers.setStatus(open, 'closed')
        toast.success(`${countLabel(open)} geschlossen.`)
        done()
      },
    },
  ]
}
