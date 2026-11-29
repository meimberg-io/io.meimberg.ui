// The records search behind the command palette: the requests whose number or
// title hold the text in `q`, as JSON. The palette asks it while the user types
// and aborts a request whose answer it no longer needs.

import { listRequests } from '../../../(app)/requests/store'

/** Hits in one answer. */
const LIMIT = 8

export interface RequestHit {
  id: string
  title: string
}

export function GET(request: Request): Response {
  const text = (new URL(request.url).searchParams.get('q') ?? '').trim().toLowerCase()
  if (text === '') return Response.json([])
  const hits: RequestHit[] = listRequests()
    .filter(row => row.id.toLowerCase().includes(text) || row.title.toLowerCase().includes(text))
    .slice(0, LIMIT)
    .map(row => ({ id: row.id, title: row.title }))
  return Response.json(hits)
}
