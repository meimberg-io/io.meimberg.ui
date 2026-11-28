// The invented people, customers and projects the examples share.

import type {FieldReference} from '../collection'

export const PEOPLE: FieldReference[] = [
  {id: 'p-01', label: 'Jana Albrecht'},
  {id: 'p-02', label: 'Tobias Reimann'},
  {id: 'p-03', label: 'Miriam Scholz'},
  {id: 'p-04', label: 'Henrik Paulsen'},
  {id: 'p-05', label: 'Carla Wenzel'},
  {id: 'p-06', label: 'Deniz Aydin'},
  {id: 'p-07', label: 'Frieda Lorenz'},
  {id: 'p-08', label: 'Malte Brückner'},
  {id: 'p-09', label: 'Selin Kaya'},
  {id: 'p-10', label: 'Ole Petersen'},
]

/** The person who is signed in. */
export const CURRENT_USER = PEOPLE[0]!
export const CURRENT_USER_EMAIL = 'jana.albrecht@musterwerk.example'

export interface Customer extends FieldReference {
  projects: FieldReference[]
}

export const CUSTOMERS: Customer[] = [
  {
    id: 'c-01',
    label: 'Nordlicht Logistik GmbH',
    projects: [
      {id: 'pr-011', label: 'Lagersteuerung'},
      {id: 'pr-012', label: 'Fahrerportal'},
    ],
  },
  {
    id: 'c-02',
    label: 'Hafenkante Immobilien AG',
    projects: [
      {id: 'pr-021', label: 'Mieterportal'},
      {id: 'pr-022', label: 'Nebenkostenabrechnung'},
    ],
  },
  {
    id: 'c-03',
    label: 'Brunnenhof Klinik gGmbH',
    projects: [
      {id: 'pr-031', label: 'Patientenaufnahme'},
      {id: 'pr-032', label: 'Dienstplanung'},
    ],
  },
  {
    id: 'c-04',
    label: 'Sonnberg Energie GmbH',
    projects: [
      {id: 'pr-041', label: 'Zählerablesung'},
      {id: 'pr-042', label: 'Kundenkonto'},
    ],
  },
  {
    id: 'c-05',
    label: 'Feldmark Agrartechnik KG',
    projects: [
      {id: 'pr-051', label: 'Ersatzteilshop'},
      {id: 'pr-052', label: 'Händlerportal'},
    ],
  },
  {
    id: 'c-06',
    label: 'Lindenau Verlag GmbH',
    projects: [
      {id: 'pr-061', label: 'Redaktionssystem'},
      {id: 'pr-062', label: 'Abo-Verwaltung'},
    ],
  },
  {
    id: 'c-07',
    label: 'Tiefblau Reisen GmbH',
    projects: [
      {id: 'pr-071', label: 'Buchungsstrecke'},
      {id: 'pr-072', label: 'Reiseleiter-App'},
    ],
  },
  {
    id: 'c-08',
    label: 'Kupferberg Maschinenbau AG',
    projects: [
      {id: 'pr-081', label: 'Wartungsplaner'},
      {id: 'pr-082', label: 'Angebotskonfigurator'},
    ],
  },
]

const toReference = ({id, label}: FieldReference): FieldReference => ({id, label})

/** A customer as the value of a reference field. */
export const customerReference = (customer: Customer): FieldReference => toReference(customer)

/**
 * The projects a filter offers: those of the customers in `context.customer`,
 * or all of them, narrowed by `query`.
 */
export function loadProjects(query: string, context: Record<string, unknown>): Promise<FieldReference[]> {
  const customers = Array.isArray(context.customer) ? (context.customer as string[]) : []
  const needle = query.trim().toLowerCase()
  return Promise.resolve(
    CUSTOMERS.filter(customer => customers.length === 0 || customers.includes(customer.id))
      .flatMap(customer => customer.projects)
      .filter(project => project.label.toLowerCase().includes(needle)),
  )
}
