// The actions of the order list as data. The example has no pages to go to,
// so every action shows a toast that says where it leads.

import {toast} from '../../index'
import type {Action, RowActions} from '../../index'
import {AddIcon, BarChart3, Clock, Download, FileText, ListOrdered, Ticket} from '../../particles/icons'
import type {Order} from './fields'

export const orderPageActions: Action[] = [
  {id: 'create', label: 'Neuer Auftrag', icon: AddIcon, shortcut: 'c', run: () => void toast('Hier öffnet das Formular für einen neuen Auftrag.')},
]

export const orderToolbarActions: Action[] = [
  {id: 'export', label: 'Exportieren', icon: Download, run: () => void toast.success('Die Auswertung wird als Tabelle exportiert.')},
]

export function openOrder(order: Order): void {
  toast(`Hier öffnet ${order.id}: ${order.title}`)
}

/** One direct action and a menu per order (R-12); the jumps to the lists that hang on an order sit in the menu. */
export function orderRowActions(order: Order): RowActions {
  return {
    primary: {id: 'positions', label: 'Positionen', icon: ListOrdered, run: () => void toast(`Hier öffnen die Positionen von ${order.id}.`)},
    menu: [
      {id: 'tickets', label: 'Tickets anzeigen', icon: Ticket, run: () => void toast(`Hier öffnen die Tickets zu ${order.id}.`)},
      {id: 'times', label: 'Zeitbuchungen der letzten 14 Tage', icon: Clock, run: () => void toast(`Hier öffnen die Zeitbuchungen zu ${order.id}.`)},
      {id: 'analysis', label: 'Auswertung öffnen', icon: BarChart3, run: () => void toast(`Hier öffnet die Auswertung zu ${order.id}.`)},
      {
        id: 'invoice',
        label: 'Abrechnung anlegen',
        icon: FileText,
        disabled: order.delivered > order.billed ? false : 'Es ist nichts offen, das abgerechnet werden könnte',
        run: () => void toast(`Hier öffnet eine neue Abrechnung für ${order.id}.`),
      },
    ],
  }
}
