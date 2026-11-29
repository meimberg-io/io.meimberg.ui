// What an order must hold to be saved, checked by the form in the browser and
// again by the server action. A position names its service, has a quantity
// above zero and a price that is not negative.

import {z} from 'zod'

const reference = (message: string) => z.object({id: z.string(), label: z.string()}, {message})

export const positionSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, 'Benenne die Leistung'),
  unit: z.enum(['hours', 'flat', 'piece']),
  quantity: z.number({message: 'Gib eine Menge an'}).positive('Die Menge muss größer als 0 sein'),
  price: z.number({message: 'Gib einen Einzelpreis an'}).min(0, 'Der Einzelpreis darf nicht negativ sein'),
})

export const orderSchema = z
  .object({
    title: z.string().trim().min(3, 'Gib dem Auftrag einen Titel'),
    type: z.enum(['project', 'maintenance', 'support', 'consulting', 'licence']),
    owner: reference('Wähle die verantwortliche Person'),
    target: z.number({message: 'Gib einen Zielwert an'}).min(0.5, 'Der Zielwert liegt zwischen 50 % und 150 %').max(1.5, 'Der Zielwert liegt zwischen 50 % und 150 %'),
    orderedOn: z.string().nullable(),
    start: z.string({message: 'Gib den Beginn an'}),
    end: z.string().nullable(),
    customer: reference('Wähle den Kunden'),
    project: reference('Wähle das Projekt'),
    contact: z.string(),
    customerOrderNumber: z.string(),
    contract: z.enum(['fixed', 'effort', 'quota']),
    billingCycle: z.enum(['monthly', 'quarterly', 'milestone']),
    proof: z.enum(['timesheet', 'flat', 'none']),
    paymentTerms: z.enum(['days14', 'days30', 'days45']),
    positions: z.array(positionSchema).min(1, 'Ein Auftrag braucht mindestens eine Position'),
  })
  .refine(values => values.end === null || values.end >= values.start, {path: ['end'], message: 'Das Ende liegt vor dem Beginn'})

export type OrderValues = z.input<typeof orderSchema>
export type OrderOutput = z.output<typeof orderSchema>
