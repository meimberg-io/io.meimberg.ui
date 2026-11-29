// Rows as real links (`rowHref`): a plain click navigates through the app's link, a click with a modifier or the
// middle button is left to the browser, Enter follows the link, and `onRowOpen` takes the plain click.

import {beforeEach, describe, expect, it, vi} from 'vitest'
import {fireEvent, render, screen, within} from '@testing-library/react'
import type {AnchorHTMLAttributes} from 'react'
import {useCollection} from '../hooks/use-collection'
import {defineFields} from '../lib/fields'
import {CollectionList} from '../organisms/CollectionList'
import {CollectionTable} from '../organisms/CollectionTable'
import {DataTable} from '../organisms/DataTable'
import {RowList} from '../organisms/RowList'
import {ListDetailPage} from '../templates/ListDetailPage'
import {ListPage} from '../templates/ListPage'

interface Ticket {
  id: string
  title: string
  status: string
}

const fields = defineFields<Ticket>([
  {id: 'title', label: 'Title', type: 'text', primary: true},
  {id: 'status', label: 'Status', type: 'text'},
])

const tickets: Ticket[] = [
  {id: 't-1', title: 'Printer jams', status: 'open'},
  {id: 't-2', title: 'Router down', status: 'done'},
]

const getRowId = (ticket: Ticket) => ticket.id
// A hash address: jsdom follows only those itself.
const rowHref = (ticket: Ticket) => `#/tickets/${ticket.id}`

/** Navigations the app's link performed, as a client router does: on a plain click, taking it over. */
const navigations: string[] = []
function AppLink({href, onClick, ...rest}: AnchorHTMLAttributes<HTMLAnchorElement> & {href: string}) {
  return (
    <a
      {...rest}
      href={href}
      onClick={event => {
        onClick?.(event)
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        navigations.push(href)
      }}
    />
  )
}

beforeEach(() => {
  navigations.length = 0
})

/** Clicks `element`; `true` when the page left the click's default to the browser, which then opens the link. */
const click = (element: Element, init?: MouseEventInit) => fireEvent.click(element, init)

const linkOf = (name: string) => screen.getByRole('link', {name})

describe('DataTable with rowHref', () => {
  it('renders the primary cell as a link that navigates on a plain click', () => {
    render(<DataTable<Ticket> fields={fields} rows={tickets} getRowId={getRowId} rowHref={rowHref} linkComponent={AppLink} />)
    const link = linkOf('Printer jams')
    expect(link).toHaveAttribute('href', '#/tickets/t-1')
    expect(click(link)).toBe(false)
    expect(navigations).toEqual(['#/tickets/t-1'])
  })

  it.each([
    ['Cmd', {metaKey: true}],
    ['Ctrl', {ctrlKey: true}],
    ['Shift', {shiftKey: true}],
    ['the middle button', {button: 1}],
  ])('leaves a click with %s to the browser and does not open the row', (_, init) => {
    const onRowOpen = vi.fn()
    render(<DataTable<Ticket> fields={fields} rows={tickets} getRowId={getRowId} rowHref={rowHref} onRowOpen={onRowOpen} linkComponent={AppLink} />)
    expect(click(linkOf('Printer jams'), init)).toBe(true)
    expect(navigations).toEqual([])
    expect(onRowOpen).not.toHaveBeenCalled()
  })

  it('follows the link on Enter on a focused row', () => {
    render(<DataTable<Ticket> fields={fields} rows={tickets} getRowId={getRowId} rowHref={rowHref} linkComponent={AppLink} />)
    const row = linkOf('Router down').closest('tr')!
    row.focus()
    fireEvent.keyDown(row, {key: 'Enter'})
    expect(navigations).toEqual(['#/tickets/t-2'])
  })

  it('lets onRowOpen take the plain click and Enter while the link keeps its address', () => {
    const onRowOpen = vi.fn()
    render(<DataTable<Ticket> fields={fields} rows={tickets} getRowId={getRowId} rowHref={rowHref} onRowOpen={onRowOpen} linkComponent={AppLink} />)
    expect(click(linkOf('Printer jams'))).toBe(false)
    expect(onRowOpen).toHaveBeenCalledWith(tickets[0])
    expect(navigations).toEqual([])
    const row = linkOf('Router down').closest('tr')!
    fireEvent.keyDown(row, {key: 'Enter'})
    expect(onRowOpen).toHaveBeenLastCalledWith(tickets[1])
  })
})

describe('RowList with rowHref', () => {
  const renderRow = (ticket: Ticket) => ({title: <span>{ticket.title}</span>})

  it('makes the whole entry a link named by its content', () => {
    render(<RowList<Ticket> rows={tickets} getRowId={getRowId} renderRow={renderRow} rowHref={rowHref} linkComponent={AppLink} />)
    const link = linkOf('Printer jams')
    expect(link).toHaveAttribute('href', '#/tickets/t-1')
    fireEvent.click(link)
    expect(navigations).toEqual(['#/tickets/t-1'])
  })

  it('leaves a Cmd-click to the browser and follows the link on Enter', () => {
    render(<RowList<Ticket> rows={tickets} getRowId={getRowId} renderRow={renderRow} rowHref={rowHref} linkComponent={AppLink} />)
    expect(click(linkOf('Printer jams'), {metaKey: true})).toBe(true)
    expect(navigations).toEqual([])
    const entry = linkOf('Router down').closest('[data-slot="entry"]') as HTMLElement
    fireEvent.keyDown(entry, {key: 'Enter'})
    expect(navigations).toEqual(['#/tickets/t-2'])
  })

  it('keeps the controls of an entry above the link', () => {
    const rowActions = () => ({menu: [{id: 'archive', label: 'Archive', run: () => {}}]})
    render(<RowList<Ticket> rows={tickets} getRowId={getRowId} renderRow={renderRow} rowHref={rowHref} rowActions={rowActions} linkComponent={AppLink} />)
    const entry = linkOf('Printer jams').closest('[data-slot="entry"]') as HTMLElement
    expect(within(entry).getByRole('button', {name: 'More actions'}).parentElement).toHaveClass('relative', 'z-1')
  })
})

describe('ListPage and ListDetailPage with rowHref', () => {
  function Tickets({detail}: {detail: boolean}) {
    const collection = useCollection({id: 'tickets', fields, rows: tickets, getRowId, viewTypes: ['table', 'list']})
    const content = {table: <CollectionTable<Ticket> />, list: <CollectionList<Ticket> renderRow={ticket => ({title: ticket.title})} />}
    if (!detail) return <ListPage title="Tickets" collection={collection} content={content} rowHref={rowHref} linkComponent={AppLink} />
    return (
      <ListDetailPage
        title="Tickets"
        collection={collection}
        content={content}
        rowHref={rowHref}
        linkComponent={AppLink}
        detail={ticket => <p>Detail of {ticket.title}</p>}
      />
    )
  }

  it('hands the address and the app’s link to the table of a list page', () => {
    render(<Tickets detail={false} />)
    fireEvent.click(linkOf('Printer jams'))
    expect(navigations).toEqual(['#/tickets/t-1'])
  })

  it('opens the detail on a plain click and leaves a Cmd-click to the browser', async () => {
    render(<Tickets detail />)
    expect(click(linkOf('Printer jams'), {ctrlKey: true})).toBe(true)
    expect(screen.queryByText('Detail of Printer jams')).not.toBeInTheDocument()
    fireEvent.click(linkOf('Printer jams'))
    expect(await screen.findByText('Detail of Printer jams')).toBeInTheDocument()
    expect(navigations).toEqual([])
  })
})
