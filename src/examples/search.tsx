// The records search of the invented application for the command palette:
// tickets, orders, tasks and undertakings whose number or title hold the
// typed text, as the search endpoint of an app would answer, after a short
// delay and abortable.

import type {CommandRecord, CommandSearch} from '../index'
import {ListTodo, ReceiptText, Rocket, Ticket} from '../particles/icons'
import {tasks} from './aufgabenliste/data'
import {orders} from './auftragsliste/data'
import {tickets} from './ticketliste/data'
import {undertakings} from './vorhaben/data'

/** Hits per kind of record. */
const LIMIT = 5

/** How long the invented endpoint takes to answer, in ms. */
const LATENCY = 120

interface Searchable {
  id: string
  title: string
}

function matching<T extends Searchable>(rows: readonly T[], text: string, record: (row: T) => CommandRecord): CommandRecord[] {
  return rows
    .filter(row => row.title.toLowerCase().includes(text) || row.id.toLowerCase().includes(text))
    .slice(0, LIMIT)
    .map(record)
}

const ticketRecord = (ticket: Searchable): CommandRecord => ({
  id: `ticket:${ticket.id}`,
  label: ticket.title,
  description: ticket.id,
  icon: <Ticket className="size-4" />,
  href: `/tickets/${ticket.id}`,
  group: 'Tickets',
})

export const searchExamples: CommandSearch = (query, {signal}) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const text = query.toLowerCase()
      resolve([
        ...matching(tickets, text, ticketRecord),
        ...matching(orders, text, order => ({id: `order:${order.id}`, label: order.title, description: order.id, icon: <ReceiptText className="size-4" />, href: `/auftraege/${order.id}`, group: 'Aufträge'})),
        ...matching(tasks, text, task => ({id: `task:${task.id}`, label: task.title, icon: <ListTodo className="size-4" />, href: `/aufgaben/${task.id}`, group: 'Aufgaben'})),
        ...matching(undertakings, text, undertaking => ({id: `undertaking:${undertaking.id}`, label: undertaking.title, icon: <Rocket className="size-4" />, href: `/vorhaben/${undertaking.id}`, group: 'Vorhaben'})),
      ])
    }, LATENCY)
    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('The search was aborted.', 'AbortError'))
    })
  })

/** What the signed-in user opened last. */
export const RECENT_RECORDS: CommandRecord[] = tickets.slice(0, 3).map(ticketRecord)
