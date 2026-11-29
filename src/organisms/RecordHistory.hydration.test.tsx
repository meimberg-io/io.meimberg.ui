// The history hydrates server HTML that another clock in another time zone rendered: the server of an app runs in
// UTC or its data centre's zone, the browser in the user's.

import {afterEach, describe, expect, it, vi} from 'vitest'
import {act, startTransition, type ReactNode} from 'react'
import {hydrateRoot, type Root} from 'react-dom/client'
import {renderToString} from 'react-dom/server'
import type {RecordHistoryEntry} from '../lib/record'
import {RecordHistory} from './RecordHistory'

const entries: RecordHistoryEntry[] = [
  // 28 November in Los Angeles, 29 November in Berlin.
  {id: 'c-1', kind: 'change', at: '2026-11-29T03:00:00Z', author: {id: 'u-1', label: 'Anna Berg'}, changes: [{field: 'status', from: 'open', to: 'done'}]},
  {id: 'e-1', kind: 'event', at: '2026-11-20T09:00:00Z', text: 'Ticket created'},
]

const originalZone = process.env.TZ
let root: Root | null = null

afterEach(() => {
  act(() => root?.unmount())
  root = null
  document.body.innerHTML = ''
  vi.useRealTimers()
  process.env.TZ = originalZone
})

/** Renders `node` as a server in `zone` at `serverTime`, then hydrates it as a browser in another zone at another time. */
async function hydrateAcross(node: ReactNode, server: {zone: string; time: string}, client: {zone: string; time: string}) {
  vi.useFakeTimers({toFake: ['Date']})
  process.env.TZ = server.zone
  vi.setSystemTime(new Date(server.time))
  const html = renderToString(node)
  const container = document.createElement('div')
  container.innerHTML = html
  document.body.append(container)

  process.env.TZ = client.zone
  vi.setSystemTime(new Date(client.time))
  const errors: string[] = []
  await act(async () => {
    startTransition(() => {
      root = hydrateRoot(container, node, {onRecoverableError: error => errors.push(String(error).slice(0, 200))})
    })
    await new Promise(resolve => setTimeout(resolve, 20))
  })
  return {html, container, errors}
}

const server = {zone: 'America/Los_Angeles', time: '2026-11-29T10:00:00Z'}
const browser = {zone: 'Europe/Berlin', time: '2026-11-29T12:00:00Z'}

describe('RecordHistory hydration', () => {
  it('hydrates without a mismatch when server and browser read different clocks and time zones', async () => {
    const {html, container, errors} = await hydrateAcross(<RecordHistory entries={entries} />, server, browser)
    expect(errors).toEqual([])
    // The server writes date and time, no relative time.
    expect(html).not.toMatch(/ago/)
    // Mounted, the browser shows relative times and its own days.
    expect(container.textContent).toMatch(/9 hours ago/)
    expect(container.textContent).toMatch(/Today/)
  })

  it('renders relative times on the server when `now` and `timeZone` are given', async () => {
    const now = () => new Date('2026-11-29T10:00:00Z')
    const {html, errors} = await hydrateAcross(<RecordHistory entries={entries} now={now} timeZone="Europe/Berlin" />, server, browser)
    expect(errors).toEqual([])
    expect(html).toMatch(/7 hours ago/)
    expect(html).toMatch(/Today/)
  })
})
