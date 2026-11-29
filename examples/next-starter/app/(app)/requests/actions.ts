'use server'

// The server actions of a request. They answer with data (`FormSaveResult`),
// never by throwing: Next drops the message of an error thrown in a server
// action in production, a returned message reaches the field. They check with
// the same schema and the same functions the form uses in the browser, and on
// top what only the server knows.

import {
  formErrorsFor,
  formErrorsFromIssues,
  formValuesOf,
  saveFailure,
  validateSchema,
  type FormErrors,
  type FormSaveResult,
} from '@meimberg/ui/collection'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { CURRENT_USER, TEAMS, requestFields, requestSchema, type RequestValues } from './requests'
import { insertRequest, listRequests, loadRequest, teamOf, updateRequest } from './store'

const EDITABLE = new Set(requestFields.filter(field => field.editable === true).map(field => field.id))

/** What only the server can check: whether the person works in the team, and for a new request whether it is one already. */
function serverErrors(values: RequestValues, creating: boolean): FormErrors | null {
  const fieldErrors: Record<string, string[]> = {}
  if (values.owner !== null && teamOf(values.owner) !== values.team) {
    const team = TEAMS.find(option => option.value === values.team)?.label ?? values.team
    const message = `${values.owner.label} arbeitet nicht im Team ${team}.`
    fieldErrors.owner = [message]
    fieldErrors.team = [message]
  }
  if (creating) {
    const title = values.title.toLocaleLowerCase('de')
    const twin = listRequests().find(request => request.status !== 'done' && request.title.toLocaleLowerCase('de') === title)
    if (twin !== undefined) fieldErrors.title = [`Die offene Anfrage ${twin.id} hat denselben Titel.`]
  }
  return Object.keys(fieldErrors).length === 0 ? null : { formErrors: [], fieldErrors }
}

function revalidateRequests(id: string) {
  revalidatePath('/requests')
  revalidatePath('/requests-server')
  revalidatePath(`/requests/${id}`)
}

/** Saves one field of a request (record page, field-wise). Reports only what concerns that field. */
export async function saveRequestField(id: string, name: string, value: unknown): Promise<FormSaveResult> {
  try {
    const current = loadRequest(id)
    if (current === undefined) return { ok: false, message: `Die Anfrage ${id} gibt es nicht mehr.` }
    if (!EDITABLE.has(name)) return { ok: false, message: 'Dieses Feld lässt sich nicht ändern.' }
    const parsed = await validateSchema(requestSchema, { ...formValuesOf(requestFields, current), [name]: value })
    if (!parsed.ok) return { ok: false, ...formErrorsFor(formErrorsFromIssues(parsed.issues), name) }
    const conflict = serverErrors(parsed.value, false)
    const own = conflict === null ? null : formErrorsFor(conflict, name)
    if (own !== null && Object.keys(own.fieldErrors).length > 0) return { ok: false, ...own }
    const record = updateRequest(id, { [name]: parsed.value[name as keyof RequestValues] }, CURRENT_USER)
    revalidateRequests(id)
    return { ok: true, record }
  } catch (error) {
    return saveFailure(error, 'Die Anfrage ließ sich nicht speichern.')
  }
}

/** Creates a request from the form "Anfrage anlegen" and opens it; checks the whole record. */
export async function createRequest(input: unknown): Promise<FormSaveResult> {
  let id: string
  try {
    const parsed = await validateSchema(requestSchema, input)
    if (!parsed.ok) return { ok: false, ...formErrorsFromIssues(parsed.issues) }
    const conflict = serverErrors(parsed.value, true)
    if (conflict !== null) return { ok: false, ...conflict }
    id = insertRequest(parsed.value, CURRENT_USER).id
    revalidateRequests(id)
  } catch (error) {
    return saveFailure(error, 'Die Anfrage ließ sich nicht anlegen.')
  }
  // Outside the `try`: `redirect` throws to hand the navigation to Next.
  redirect(`/requests/${id}`)
}
