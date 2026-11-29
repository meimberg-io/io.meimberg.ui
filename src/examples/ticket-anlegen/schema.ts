// What a new ticket must hold, checked in the form and again by the server.
// zod 4 through the Standard Schema interface of the form. Data only.

import {z} from 'zod'
import {TODAY_ISO} from '../today'

const chosen = (message: string) =>
  z
    .string()
    .nullable()
    .refine(value => value !== null && value !== '', message)

const reference = z.object({id: z.string(), label: z.string(), imageUrl: z.string().optional()})

const file = z.object({
  id: z.string(),
  name: z.string(),
  size: z.number().optional(),
  type: z.string().optional(),
  url: z.string().optional(),
})

export const MAX_TAGS = 5
export const MAX_ATTACHMENTS = 8

export const newTicketSchema = z
  .object({
    title: z.string().trim().min(5, 'Der Titel braucht mindestens fünf Zeichen.').max(120, 'Der Titel hat höchstens 120 Zeichen.'),
    type: chosen('Wähle die Art des Tickets.'),
    description: z.string(),
    attachments: z.array(file).max(MAX_ATTACHMENTS, `Ein Ticket hat höchstens ${MAX_ATTACHMENTS} Dateien.`),
    tags: z.array(z.string()).max(MAX_TAGS, `Höchstens ${MAX_TAGS} Schlagwörter.`),
    customer: chosen('Wähle den Kunden.'),
    project: chosen('Wähle das Projekt.'),
    dependsOn: reference.nullable(),
    assignee: reference.nullable(),
    priority: chosen('Wähle eine Priorität.'),
    discipline: z.string().nullable(),
    deadline: z
      .string()
      .nullable()
      .refine(value => value === null || value >= TODAY_ISO, 'Die Deadline liegt vor heute.'),
    delivery: z.string().nullable(),
    planned: z.number().int().min(0, 'Der Aufwand kann nicht negativ sein.').nullable(),
    points: z.number().int('Schätze in ganzen Punkten.').min(0, 'Die Schätzung kann nicht negativ sein.').max(100, 'Schätze höchstens 100 Punkte.').nullable(),
    billing: chosen('Wähle, wie das Ticket abgerechnet wird.'),
    fixedPrice: z.number().min(0, 'Ein Festpreis kann nicht negativ sein.').nullable(),
    internal: z.boolean(),
  })
  .superRefine((ticket, context) => {
    if (ticket.billing === 'fixed' && (ticket.fixedPrice === null || ticket.fixedPrice === 0)) {
      context.addIssue({code: 'custom', path: ['fixedPrice'], message: 'Nenne den Festpreis.'})
    }
    if (ticket.delivery !== null && ticket.deadline !== null && ticket.delivery < ticket.deadline) {
      context.addIssue({code: 'custom', path: ['delivery'], message: 'Die Lieferung liegt vor der Deadline.'})
    }
  })
