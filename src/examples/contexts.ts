// The areas of work of the invented application. Tasks and undertakings
// belong to one of them; the navigation lists them and the overview shows one
// at a time. Data only: each area names its icon, which the filters, the
// inputs and the mark of an area show.

import type {FieldOption, SelectFieldDefinition} from '../collection'
import {BriefcaseBusiness, Handshake, Landmark, Users} from '../particles/icons'

export type ContextId = 'clients' | 'sales' | 'office' | 'team'

export interface Context extends FieldOption {
  value: ContextId
  /** One line under the name. */
  summary: string
}

export const CONTEXT_ICONS = {clients: BriefcaseBusiness, sales: Handshake, office: Landmark, team: Users} as const

export const CONTEXTS: Context[] = [
  {value: 'clients', label: 'Kundenarbeit', tone: 'primary', icon: CONTEXT_ICONS.clients, summary: 'Projekte und Wartung'},
  {value: 'sales', label: 'Vertrieb', tone: 'info', icon: CONTEXT_ICONS.sales, summary: 'Angebote und Messen'},
  {value: 'office', label: 'Verwaltung', tone: 'warning', icon: CONTEXT_ICONS.office, summary: 'Buchhaltung und Büro'},
  {value: 'team', label: 'Team', tone: 'success', icon: CONTEXT_ICONS.team, summary: 'Bewerbungen und Weiterbildung'},
]

export const contextOf = (id: ContextId): Context => CONTEXTS.find(context => context.value === id)!

/**
 * The area of a record as a field, defined once: every list and form that takes it shows the same filter (a menu of
 * one area with the icon of each), input, chip and cell.
 */
export function contextField<Row>(): SelectFieldDefinition<Row> {
  return {id: 'context', label: 'Bereich', type: 'select', options: CONTEXTS, maxValues: 1}
}
