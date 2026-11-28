import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {CURRENT_USER} from '../directory'
import {dueBucket} from '../due'
import {expectDataOnly, expectNoOwnMechanics, footerCount, giveVirtualRowsRoom, tableGroupLabels, tableRows, toolbar} from '../test-support'
import {tickets} from './data'
import {DEADLINE_OPTIONS, OPEN_STATUSES, type Ticket} from './fields'
import {Ticketliste} from './Ticketliste'

vi.mock('../../hooks/use-mobile', () => ({useIsMobile: () => false}))

const isOpen = (ticket: Ticket) => OPEN_STATUSES.includes(ticket.status)
const isMine = (ticket: Ticket) => ticket.assignee?.id === CURRENT_USER.id
const mineOpen = tickets.filter(ticket => isOpen(ticket) && isMine(ticket))

/** The labels of the deadline groups that hold one of `rows`, in the order of the options. */
const deadlineGroups = (rows: Ticket[]) =>
  DEADLINE_OPTIONS.filter(option => rows.some(ticket => dueBucket(ticket.deadline) === option.value)).map(option => option.label)

beforeEach(() => {
  window.localStorage.clear()
  giveVirtualRowsRoom()
})

describe('Ticketliste', () => {
  it('has about 120 tickets, a share of them open and assigned to the signed-in user', () => {
    expect(tickets).toHaveLength(120)
    expect(new Set(tickets.map(ticket => ticket.id)).size).toBe(120)
    expect(mineOpen.length).toBeGreaterThan(10)
  })

  it('opens with my open tickets, grouped by deadline, in the compact density', () => {
    render(<Ticketliste />)
    expect(screen.getByRole('heading', {level: 1, name: 'Tickets'})).toBeInTheDocument()
    expect(screen.getByRole('tab', {name: 'Meine offenen'})).toHaveAttribute('aria-selected', 'true')
    expect(tableRows()).toHaveLength(mineOpen.length)
    expect(footerCount()).toBe(`${mineOpen.length} von 120 Zeilen`)
    expect(tableGroupLabels()).toEqual(deadlineGroups(mineOpen))
    expect(tableGroupLabels()[0]).toBe('Überfällig')
    expect(document.querySelector('[data-slot="collection-table"]')).toHaveAttribute('data-density', 'compact')
  })

  it('shows the shipped views as tabs and the state of the page as a banner', () => {
    render(<Ticketliste />)
    expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual(['Meine offenen', 'Alle offenen', 'Überfällig', 'Erledigt'])
    expect(document.querySelector('[data-slot="banner"]')).toHaveTextContent('Der April ist abgeschlossen.')
  })

  it('applies a view', async () => {
    const user = userEvent.setup()
    render(<Ticketliste />)
    await user.click(screen.getByRole('tab', {name: 'Erledigt'}))
    const finished = tickets.filter(ticket => !isOpen(ticket))
    expect(tableRows()).toHaveLength(finished.length)
    expect(footerCount()).toBe(`${finished.length} von 120 Zeilen`)
    expect(tableGroupLabels()).toEqual([])
    expect(screen.getByRole('columnheader', {name: /Gebucht zu geplant/})).toBeInTheDocument()

    await user.click(screen.getByRole('tab', {name: 'Überfällig'}))
    const overdue = tickets.filter(ticket => isOpen(ticket) && dueBucket(ticket.deadline) === 'overdue')
    expect(tableRows()).toHaveLength(overdue.length)
  })

  it('filters through a pinned filter of the toolbar and marks the view as changed', async () => {
    const user = userEvent.setup()
    render(<Ticketliste />)
    await user.click(toolbar().getByRole('button', {name: 'Art'}))
    const options = await screen.findByRole('group', {name: 'Art'})
    await user.click(within(options).getByRole('checkbox', {name: 'Fehler'}))
    const bugs = mineOpen.filter(ticket => ticket.type === 'bug')
    expect(bugs.length).toBeGreaterThan(0)
    expect(tableRows()).toHaveLength(bugs.length)
    expect(footerCount()).toBe(`${bugs.length} von 120 Zeilen`)
    expect(screen.getByRole('tab', {name: 'Meine offenen, geändert'})).toHaveAttribute('aria-selected', 'true')
  })

  it('offers every other field through "Filter"', async () => {
    const user = userEvent.setup()
    render(<Ticketliste />)
    await user.click(toolbar().getByRole('button', {name: /^Filter ?\d+ aktiv$/}))
    const dialog = await screen.findByRole('dialog', {name: 'Filter'})
    for (const field of ['Priorität', 'Release', 'Tags', 'Aufwand geplant', 'Abrechenbar']) {
      expect(within(dialog).getByRole('button', {name: new RegExp(`^${field}`)})).toBeInTheDocument()
    }
  })

  it('searches', async () => {
    const user = userEvent.setup()
    render(<Ticketliste />)
    const wanted = mineOpen[0]!
    await user.type(toolbar().getByRole('textbox', {name: 'Tickets durchsuchen'}), wanted.id)
    await waitFor(() => expect(footerCount()).toBe('1 von 120 Zeilen'))
    expect(tableRows()[0]).toHaveTextContent(wanted.title)
  })

  it('closes the selected tickets through a bulk action', async () => {
    const user = userEvent.setup()
    render(<Ticketliste />)
    const boxes = screen.getAllByRole('checkbox', {name: 'Zeile auswählen'})
    await user.click(boxes[0]!)
    await user.click(boxes[1]!)
    const bar = screen.getByRole('group', {name: 'Sammelaktionen'})
    expect(bar).toHaveTextContent('2 ausgewählt')
    await user.click(within(bar).getByRole('button', {name: 'Schließen'}))
    expect(tableRows()).toHaveLength(mineOpen.length - 2)
    expect(screen.queryByRole('group', {name: 'Sammelaktionen'})).toBeNull()
  })

  it('offers one direct action and a menu per row', async () => {
    const user = userEvent.setup()
    render(<Ticketliste />)
    const row = tableRows()[0]!
    expect(within(row).getByRole('button', {name: 'Zeit buchen'})).toBeInTheDocument()
    await user.click(within(row).getByRole('button', {name: 'Weitere Aktionen'}))
    const menu = await screen.findByRole('menu')
    for (const name of [/^Mir zuweisen/, /^Schließen/, 'Zeitbuchungen anzeigen', 'Auftrag anzeigen']) {
      expect(within(menu).getByRole('menuitem', {name})).toBeInTheDocument()
    }
  })

  it('keeps fields, views and data free of React, so a server imports them', () => {
    for (const file of ['fields.ts', 'views.ts', 'data.ts']) expectDataOnly(`src/examples/ticketliste/${file}`)
  })

  it('holds no list mechanics of its own', () => {
    // `rows` are the tickets of the example, which has no server.
    expectNoOwnMechanics('src/examples/ticketliste', 'Ticketliste.tsx', ['rows'])
  })
})
