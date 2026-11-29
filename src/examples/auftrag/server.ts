// The server action of the order as the example imitates it: it checks the
// whole record again with the schema of the form, then what only the server
// knows, and answers with the stored record. The value and the sold hours of
// the order follow from its positions.

import {formErrorsFromIssues, validateSchema, type FormSaveResult} from '../../collection'
import {positionsHours, positionsValue, type OrderRecord} from './fields'
import {orderSchema} from './schema'

/** The lowest price of an hour the company sells, in EUR. */
export const MINIMUM_RATE = 95

const SERVER_DELAY = 600

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

export async function saveOrder(stored: OrderRecord, input: unknown, delay = SERVER_DELAY): Promise<FormSaveResult> {
  await wait(delay)
  const parsed = await validateSchema(orderSchema, input)
  if (!parsed.ok) return {ok: false, ...formErrorsFromIssues(parsed.issues)}
  const values = parsed.value

  const fieldErrors: Record<string, string[]> = {}
  values.positions.forEach((position, index) => {
    if (position.unit === 'hours' && position.price < MINIMUM_RATE) fieldErrors[`positions.${index}.price`] = [`Unter dem Mindestsatz von ${MINIMUM_RATE} € je Stunde`]
  })
  if (Object.keys(fieldErrors).length > 0) return {ok: false, message: 'Der Auftrag wurde nicht gespeichert.', fieldErrors}

  const positions = values.positions.map((position, index) => ({...position, id: position.id ?? `pos-new-${index + 1}`}))
  const record: OrderRecord = {...stored, ...values, positions, value: positionsValue(positions), hoursSold: positionsHours(positions)}
  return {ok: true, record}
}
