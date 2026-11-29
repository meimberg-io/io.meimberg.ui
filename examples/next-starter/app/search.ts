// The records search of the command palette in the browser: asks the search
// endpoint of the starter and turns its hits into records the palette opens.

import type { CommandSearch } from '@meimberg/ui'
import type { RequestHit } from './api/requests/search/route'

export const searchRequests: CommandSearch = async (query, { signal }) => {
  const response = await fetch(`/api/requests/search?q=${encodeURIComponent(query)}`, { signal })
  if (!response.ok) throw new Error(`The search answered ${response.status}.`)
  const hits: RequestHit[] = await response.json()
  return hits.map(hit => ({ id: hit.id, label: hit.title, description: hit.id, href: `/requests/${hit.id}`, group: 'Anfragen' }))
}
