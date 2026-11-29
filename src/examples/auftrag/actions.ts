// The actions of the order record as data. The example has no pages to go to,
// so an action shows a toast that says where it leads. Closing the order asks
// for the day and a note first and saves on its own.

import {z} from 'zod'
import {actionInput, defineFields, toast, type Action} from '../../index'
import {BarChart3, CheckCircle2, Clock, Copy, FileText, Ticket} from '../../particles/icons'
import {TODAY_ISO} from '../today'
import type {OrderRecord} from './fields'

interface Closing {
  closedOn: string | null
  note: string
}

const closingFields = defineFields<Closing>([
  {id: 'closedOn', label: 'Abgeschlossen am', type: 'date'},
  {id: 'note', label: 'Bemerkung', type: 'text', description: 'Steht im Verlauf des Auftrags.'},
])

const closingSchema = z.object({
  closedOn: z.string({message: 'Gib den Tag des Abschlusses an'}),
  note: z.string(),
})

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

/** The actions of the record header: the first is the main button, two more stand beside it, the rest in the menu. */
export function orderActions(order: OrderRecord): Action[] {
  return [
    {
      id: 'invoice',
      label: 'Abrechnung anlegen',
      icon: FileText,
      disabled: order.delivered > order.billed ? false : 'Es ist nichts offen, das abgerechnet werden könnte',
      run: () => void toast(`Hier öffnet eine neue Abrechnung für ${order.id}.`),
    },
    {id: 'tickets', label: 'Tickets anzeigen', icon: Ticket, run: () => void toast(`Hier öffnen die Tickets zu ${order.id}.`)},
    {
      id: 'close',
      label: 'Abschließen',
      icon: CheckCircle2,
      input: actionInput<Closing, z.output<typeof closingSchema>>({
        title: 'Auftrag abschließen',
        description: 'Danach lassen sich keine Zeiten mehr auf den Auftrag buchen.',
        fields: closingFields,
        schema: closingSchema,
        defaultValues: () => ({closedOn: TODAY_ISO, note: ''}),
        submit: async () => {
          await wait(400)
          toast.success(`${order.id} ist abgeschlossen.`)
          return {ok: true}
        },
      }),
    },
    {id: 'times', label: 'Zeitbuchungen der letzten 14 Tage', icon: Clock, run: () => void toast(`Hier öffnen die Zeitbuchungen zu ${order.id}.`)},
    {id: 'analysis', label: 'Auswertung öffnen', icon: BarChart3, run: () => void toast(`Hier öffnet die Auswertung zu ${order.id}.`)},
    {id: 'duplicate', label: 'Duplizieren', icon: Copy, run: () => void toast(`Hier entsteht eine Kopie von ${order.id} als Angebot.`)},
  ]
}

/** Tells the user the order is saved; the save bar has gone by then. */
export function announceSaved(order: OrderRecord): void {
  toast.success(`${order.id} ist gespeichert.`)
}
