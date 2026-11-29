// The areas of work of the invented application. Tasks and undertakings
// belong to one of them; the navigation lists them and the overview shows one
// at a time. Data only: each area names the tint and the letters of its tile,
// which every place shows that marks an area, and its icon, which the filters
// and inputs of a field without the role `context` show.

import type {ContextTint, FieldOption, SelectFieldDefinition} from '../collection'
import {BriefcaseBusiness, Handshake, Landmark, Users} from '../particles/icons'

export type ContextId = 'clients' | 'sales' | 'office' | 'team'

export interface Context extends FieldOption {
  value: ContextId
  tint: ContextTint
  initials: string
  /** One line under the name. */
  summary: string
}

export const CONTEXT_ICONS = {clients: BriefcaseBusiness, sales: Handshake, office: Landmark, team: Users} as const

export const CONTEXTS: Context[] = [
  {value: 'clients', label: 'Kundenarbeit', tint: 'teal', initials: 'KA', icon: CONTEXT_ICONS.clients, summary: 'Projekte und Wartung'},
  {value: 'sales', label: 'Vertrieb', tint: 'indigo', initials: 'VT', icon: CONTEXT_ICONS.sales, summary: 'Angebote und Messen'},
  {value: 'office', label: 'Verwaltung', tint: 'plum', initials: 'VW', icon: CONTEXT_ICONS.office, summary: 'Buchhaltung und Büro'},
  {value: 'team', label: 'Team', tint: 'green', initials: 'TM', icon: CONTEXT_ICONS.team, summary: 'Bewerbungen und Weiterbildung'},
]

export const contextOf = (id: ContextId): Context => CONTEXTS.find(context => context.value === id)!

/**
 * The area of a record as a field, defined once: every list and form that takes it shows the same filter (a menu of
 * one area), input, chip and cell. With `role` the field says it is the record's context: every place then shows the
 * tile of the area, a list puts it at the end of each row.
 */
export function contextField<Row>({role = false}: {role?: boolean} = {}): SelectFieldDefinition<Row> {
  return {id: 'context', label: 'Bereich', type: 'select', options: CONTEXTS, maxValues: 1, ...(role ? {role: 'context' as const} : {})}
}
