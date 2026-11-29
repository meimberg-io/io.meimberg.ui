// What a ticket, a workflow step and a time booking must hold to be saved,
// checked by the form in the browser and again by the server. Rules that need
// the stored data, such as a closed release or an overlapping booking, only
// the server checks.

import {z} from 'zod'

const reference = z.object({id: z.string(), label: z.string(), imageUrl: z.string().optional()})
const requiredReference = (message: string) => z.object({id: z.string(), label: z.string(), imageUrl: z.string().optional()}, {message})
const file = z.object({id: z.string(), name: z.string(), size: z.number().optional(), type: z.string().optional(), url: z.string().optional()})

export const TICKET_STATUSES = ['new', 'planned', 'active', 'feedback', 'review', 'done', 'closed'] as const

export const ticketSchema = z.object({
  title: z.string().trim().min(3, 'Gib dem Ticket einen Titel mit mindestens drei Zeichen'),
  followUpOf: reference.nullable(),
  text: z.string(),
  files: z.array(file),
  tags: z.array(z.string()),
  customer: requiredReference('Wähle den Kunden'),
  project: requiredReference('Wähle das Projekt'),
  type: z.enum(['bug', 'feature', 'task', 'support', 'maintenance'], {message: 'Wähle die Ticketart'}),
  discipline: z.enum(['development', 'concept', 'design', 'operations'], {message: 'Wähle die Disziplin'}),
  source: z.enum(['mail', 'phone', 'portal', 'meeting'], {message: 'Wähle den Eingang'}),
  externalId: z
    .string()
    .trim()
    .regex(/^([A-Z]{2,4}-\d{3,6})?$/, 'Die Kundenreferenz hat die Form AB-12345'),
  contact: z.string().trim(),
  internal: z.boolean(),
  priority: z.enum(['low', 'normal', 'high', 'urgent'], {message: 'Wähle die Priorität'}),
  release: z.string().nullable(),
  planned: z.number({message: 'Gib den geplanten Aufwand an'}).min(0, 'Der Aufwand darf nicht negativ sein'),
  quoted: z.number().min(0, 'Der Aufwand darf nicht negativ sein').nullable(),
  deadline: z.string().nullable(),
  delivery: z.string().nullable(),
  dependsOn: reference.nullable(),
  billing: z.enum(['effort', 'fixed', 'goodwill', 'internal'], {message: 'Wähle die Berechnung'}),
  rate: z.number({message: 'Gib den Stundensatz an'}).positive('Der Stundensatz muss größer als 0 sein'),
  sprint: z.string().nullable(),
})

export type TicketValues = z.input<typeof ticketSchema>
export type TicketOutput = z.output<typeof ticketSchema>

/** The step of the workflow: the next status, who works on it next, a message and files for it. */
export const statusStepSchema = z
  .object({
    status: z.enum(TICKET_STATUSES, {message: 'Wähle den neuen Status'}),
    assignTo: reference.nullable(),
    comment: z.string(),
    attachments: z.array(file),
  })
  .refine(step => step.status !== 'feedback' || step.comment.trim() !== '', {path: ['comment'], message: 'Eine Rückfrage braucht eine Mitteilung'})

export type StatusStepValues = z.input<typeof statusStepSchema>
export type StatusStepOutput = z.output<typeof statusStepSchema>

const TIME = /^\d{2}:\d{2}$/

/** A booking of today: from and to as `HH:mm`, what was done, and optionally the effort still left. */
export const bookingSchema = z
  .object({
    from: z.string({message: 'Gib den Beginn an'}).regex(TIME, 'Gib den Beginn an'),
    to: z.string({message: 'Gib das Ende an'}).regex(TIME, 'Gib das Ende an'),
    activity: z.string().trim().min(1, 'Beschreibe die Tätigkeit'),
    remaining: z.number().min(0, 'Der Restaufwand darf nicht negativ sein').nullable(),
  })
  .refine(booking => booking.to > booking.from, {path: ['to'], message: 'Das Ende liegt vor dem Beginn'})

export type BookingValues = z.input<typeof bookingSchema>
export type BookingOutput = z.output<typeof bookingSchema>
