// The areas of work of the invented application. Tasks and undertakings
// belong to one of them; the navigation lists them and the overview shows one
// at a time. Data only.

import type {FieldOption} from '../collection'

export type ContextId = 'clients' | 'sales' | 'office' | 'team'

export interface Context extends FieldOption {
  value: ContextId
  /** One line under the name. */
  summary: string
}

export const CONTEXTS: Context[] = [
  {value: 'clients', label: 'Kundenarbeit', tone: 'primary', summary: 'Projekte und Wartung'},
  {value: 'sales', label: 'Vertrieb', tone: 'info', summary: 'Angebote und Messen'},
  {value: 'office', label: 'Verwaltung', tone: 'warning', summary: 'Buchhaltung und Büro'},
  {value: 'team', label: 'Team', tone: 'success', summary: 'Bewerbungen und Weiterbildung'},
]

export const contextOf = (id: ContextId): Context => CONTEXTS.find(context => context.value === id)!
