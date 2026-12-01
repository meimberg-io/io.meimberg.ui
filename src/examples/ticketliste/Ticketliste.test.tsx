import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {formatDuration} from '../../lib/format'
import {CURRENT_USER} from '../directory'
import {expectDataOnly, expectNoOwnMechanics, footerCount, tableGroupLabels, tableRows, toolbar} from '../test-support'
import {TODAY_ISO} from '../today'
import {tickets} from './data'
import {isOpen, openEffort, type Ticket} from './fields'
import {Ticketliste} from './Ticketliste'

vi.mock('../../hooks/use-mobile', () => ({useIsMobile: () => false}))

const isMine = (ticket: Ticket) => ticket.assignee?.id === CURRENT_USER.id
const mineOpen = tickets.filter(ticket => isOpen(ticket) && isMine(ticket))
const overdue = (ticket: Ticket) => isOpen(ticket) && ticket.deadline !== null && ticket.deadline < TODAY_ISO
const days = (rows: Ticket[]) => new Set(rows.map(ticket => ticket.deadline)).size
const rowOf = (ticket: Ticket) => tableRows().find(row => row.textContent?.includes(ticket.id))!
const header = (column: string) => document.querySelector<HTMLElement>(`thead th[data-column="${column}"]`)

beforeEach(() => {
  window.localStorage.clear()
})

/** The tab of a view; its name ends with the number of its rows and, when its state was changed, says so. */
const viewTab = (label: string, changed = false) => screen.getByRole('tab', {name: new RegExp(`^${label}, \\d+ Zeilen?${changed ? ', geändert' : ''}$`)})

describe('Ticketliste', () => {
  it('has 120 tickets, a share of them open and assigned to the signed-in user', () => {
    expect(tickets).toHaveLength(120)
    expect(new Set(tickets.map(ticket => ticket.id)).size).toBe(120)
    expect(mineOpen.length).toBeGreaterThan(10)
  })

  it('opens with my open tickets, grouped by the day of the deadline, in the compact density', () => {
    render(<Ticketliste />)
    expect(screen.getByRole('heading', {level: 1, name: 'Tickets'})).toBeInTheDocument()
    expect(viewTab('Meine offenen')).toHaveAttribute('aria-selected', 'true')
    expect(tableRows()).toHaveLength(mineOpen.length)
    expect(footerCount()).toBe(`${mineOpen.length} von 120 Zeilen`)

    const groups = tableGroupLabels()
    expect(groups).toHaveLength(days(mineOpen))
    // The weekday stands before the date the group header shows by default.
    expect(groups[0]).toMatch(/^(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag), \d{2}\.\d{2}\.\d{4}$/)
    expect(document.querySelector('[data-slot="collection-table"]')).toHaveAttribute('data-density', 'compact')
  })

  it('shows the columns in the order of the view, the deadline also while the list is grouped by it', () => {
    render(<Ticketliste />)
    const columns = Array.from(document.querySelectorAll<HTMLElement>('thead th[data-column]'))
      .map(cell => cell.dataset.column)
      .filter(column => !column?.startsWith('__'))
    expect(columns).toEqual(['id', 'customer', 'project', 'title', 'priority', 'deadline', 'todos', 'discipline', 'dependsOn', 'delivery', 'release', 'tags', 'billing', 'booked', 'progress', 'open'])
    // The title breaks into two lines instead of being cut off.
    expect(tableRows()[0]!.querySelector('[data-lines]')).toHaveAttribute('data-lines', '2')
    // The header shows the short label; the full label stays its accessible name.
    expect(header('booked')).toHaveTextContent('Zeit')
    expect(screen.getByRole('columnheader', {name: /Aufwand gebucht/})).toBe(header('booked'))
  })

  it('reads "my" tickets from the signed-in user and says so at the pinned filter, not again in the filter row', () => {
    render(<Ticketliste />)
    expect(toolbar().getByRole('button', {name: 'Bearbeiter: Ich'})).toBeInTheDocument()
    expect(document.querySelector('[data-slot="filter-row"]')?.textContent ?? '').not.toContain('Bearbeiter')
  })

  it('shows the sums of the list under their columns', () => {
    render(<Ticketliste />)
    const sums = document.querySelector<HTMLElement>('tfoot')!
    const total = (value: (ticket: Ticket) => number) => formatDuration(mineOpen.reduce((sum, ticket) => sum + value(ticket), 0), {locale: 'de-DE', display: 'units'})
    expect(sums).toHaveTextContent(total(ticket => ticket.booked))
    expect(sums).toHaveTextContent(total(openEffort))
  })

  it('colours a deadline that an open ticket has passed', () => {
    render(<Ticketliste />)
    const late = mineOpen.find(overdue)!
    const inTime = mineOpen.find(ticket => ticket.deadline !== null && ticket.deadline >= TODAY_ISO)!
    const deadlineCell = (ticket: Ticket) => rowOf(ticket).querySelector('[class*="text-destructive"]')
    expect(deadlineCell(late)).not.toBeNull()
    expect(deadlineCell(inTime)).toBeNull()
  })

  it('shows the shipped views as tabs and the state of the page as a banner', () => {
    render(<Ticketliste />)
    expect(screen.getAllByRole('tab').map(tab => tab.textContent?.replace(/\d.*$/, ''))).toEqual(['Meine offenen', 'Alle offenen', 'Überfällig', 'Erledigt'])
    expect(viewTab('Meine offenen')).toHaveAccessibleName(`Meine offenen, ${mineOpen.length} Zeilen`)
    expect(viewTab('Erledigt')).toHaveAccessibleName(`Erledigt, ${tickets.filter(ticket => ticket.status === 'done' || ticket.status === 'closed').length} Zeilen`)
    expect(document.querySelector('[data-slot="banner"]')).toHaveTextContent('Der April ist abgeschlossen')
  })

  it('applies a view', async () => {
    const user = userEvent.setup()
    render(<Ticketliste />)
    await user.click(viewTab('Erledigt'))
    const finished = tickets.filter(ticket => !isOpen(ticket))
    expect(tableRows()).toHaveLength(finished.length)
    expect(footerCount()).toBe(`${finished.length} von 120 Zeilen`)
    expect(tableGroupLabels()).toEqual([])
    expect(screen.getByRole('columnheader', {name: /Gebucht zu geplant/})).toBeInTheDocument()

    await user.click(viewTab('Überfällig'))
    expect(tableRows()).toHaveLength(tickets.filter(overdue).length)
  })

  it('filters through a pinned filter of the toolbar and marks the view as changed', async () => {
    const user = userEvent.setup()
    render(<Ticketliste />)
    const customer = mineOpen[0]!.customer
    await user.click(toolbar().getByRole('button', {name: 'Kunde'}))
    const options = await screen.findByRole('group', {name: 'Kunde'})
    await user.click(within(options).getByRole('checkbox', {name: customer.label}))
    const theirs = mineOpen.filter(ticket => ticket.customer.id === customer.id)
    expect(tableRows()).toHaveLength(theirs.length)
    expect(footerCount()).toBe(`${theirs.length} von 120 Zeilen`)
    expect(viewTab('Meine offenen', true)).toHaveAttribute('aria-selected', 'true')
  })

  it('offers every other field through "Filter"', async () => {
    const user = userEvent.setup()
    render(<Ticketliste />)
    await user.click(toolbar().getByRole('button', {name: /^Filter ?\d+ aktiv/}))
    const dialog = await screen.findByRole('dialog', {name: 'Filter'})
    for (const field of ['Priorität', 'Disziplin', 'Release', 'Tags', 'Berechnung', 'Aufwand gebucht', 'Intern']) {
      expect(within(dialog).getByRole('button', {name: new RegExp(`^${field}`)})).toBeInTheDocument()
    }
  })

  it('searches', async () => {
    const user = userEvent.setup()
    render(<Ticketliste />)
    const wanted = mineOpen[0]!
    await user.click(toolbar().getByRole('button', {name: 'Suche'}))
    await user.type(screen.getByRole('textbox', {name: 'Tickets durchsuchen'}), wanted.id)
    await waitFor(() => expect(tableRows()).toHaveLength(1))
    expect(tableRows()[0]).toHaveTextContent(wanted.title)
  })

  it('sets the status of the selected tickets through a bulk action with sub-actions', async () => {
    const user = userEvent.setup()
    render(<Ticketliste />)
    const boxes = screen.getAllByRole('checkbox', {name: 'Zeile auswählen'})
    await user.click(boxes[0]!)
    await user.click(boxes[1]!)
    const bar = screen.getByRole('group', {name: 'Sammelaktionen'})
    expect(bar).toHaveTextContent('2 ausgewählt')
    await user.click(within(bar).getByRole('button', {name: 'Status setzen'}))
    await user.click(await screen.findByRole('menuitem', {name: 'Erledigt'}))
    expect(tableRows()).toHaveLength(mineOpen.length - 2)
    expect(screen.queryByRole('group', {name: 'Sammelaktionen'})).toBeNull()
  })

  it('offers one direct action and a menu per row', async () => {
    const user = userEvent.setup()
    render(<Ticketliste />)
    const row = tableRows()[0]!
    expect(within(row).getByRole('button', {name: 'Bearbeiten'})).toBeInTheDocument()
    await user.click(within(row).getByRole('button', {name: 'Weitere Aktionen'}))
    const menu = await screen.findByRole('menu')
    for (const name of ['Zeit buchen', /^Mir zuweisen/, 'Status setzen', 'Zeitbuchungen anzeigen', 'Auftrag anzeigen']) {
      expect(within(menu).getByRole('menuitem', {name})).toBeInTheDocument()
    }
  })

  it('opens the ticket of a clicked row as a preview beside the list', async () => {
    const user = userEvent.setup()
    render(<Ticketliste />)
    const ticket = mineOpen[0]!
    await user.click(within(rowOf(ticket)).getByText(ticket.title))
    const preview = await screen.findByRole('region', {name: 'Detail'})
    expect(within(preview).getByRole('heading')).toHaveTextContent(ticket.title)
    expect(preview).toHaveTextContent(ticket.id)
    expect(preview).toHaveTextContent(ticket.customer.label)
    // Read only: the ticket saves explicitly and is edited on its record page.
    expect(within(preview).queryByRole('textbox')).toBeNull()
    expect(within(preview).queryByRole('combobox')).toBeNull()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('region', {name: 'Detail'})).toBeNull())
  })

  it('makes the title of a row a link to the record page, whose plain click opens the preview', async () => {
    const user = userEvent.setup()
    render(<Ticketliste rowHref={ticket => `/tickets/${ticket.id}`} />)
    const ticket = mineOpen[0]!
    const link = within(rowOf(ticket)).getByRole('link', {name: ticket.title})
    expect(link).toHaveAttribute('href', `/tickets/${ticket.id}`)
    await user.click(link)
    const preview = await screen.findByRole('region', {name: 'Detail'})
    expect(within(preview).getByRole('heading')).toHaveTextContent(ticket.title)
  })

  it('opens the preview also from the number of a ticket, which links to the record page', async () => {
    const user = userEvent.setup()
    render(<Ticketliste rowHref={ticket => `/tickets/${ticket.id}`} />)
    const ticket = mineOpen[1]!
    const link = within(rowOf(ticket)).getByRole('link', {name: new RegExp(ticket.id)})
    expect(link).toHaveAttribute('href', `/tickets/${ticket.id}`)
    await user.click(link)
    const preview = await screen.findByRole('region', {name: 'Detail'})
    expect(within(preview).getByRole('heading')).toHaveTextContent(ticket.title)
  })

  it('leaves number, title, priority and deadline beside the open preview, and every column again once it closes', async () => {
    // From `lg` on the preview stands beside the list.
    const wide = {matches: true, addEventListener: () => {}, removeEventListener: () => {}} as unknown as MediaQueryList
    const matchMedia = vi.spyOn(window, 'matchMedia').mockReturnValue(wide)
    try {
      const user = userEvent.setup()
      render(<Ticketliste defaultOpenId={mineOpen[0]!.id} />)
      const preview = await screen.findByRole('region', {name: 'Detail'})
      const columns = () =>
        Array.from(document.querySelectorAll<HTMLElement>('thead th[data-column]'), cell => cell.dataset.column).filter(column => !column?.startsWith('__'))
      expect(columns()).toEqual(['id', 'title', 'priority', 'deadline'])
      await user.click(within(preview).getByRole('button', {name: 'Schließen'}))
      await waitFor(() => expect(screen.queryByRole('region', {name: 'Detail'})).toBeNull())
      expect(columns()).toHaveLength(16)
    } finally {
      matchMedia.mockRestore()
    }
  })

  it('puts the tickets nobody works on first when the list is grouped by assignee', async () => {
    const user = userEvent.setup()
    render(<Ticketliste />)
    await user.click(viewTab('Überfällig'))
    const groups = tableGroupLabels()
    expect(tickets.some(ticket => overdue(ticket) && ticket.assignee === null)).toBe(true)
    expect(groups[0]).toBe('Kein Wert')
    expect(groups.slice(1)).not.toContain('Kein Wert')
  })

  it('shows the progress of a row as a bar beside its value', () => {
    render(<Ticketliste />)
    const ticket = mineOpen.find(candidate => candidate.progress > 0)!
    const column = header('progress')!
    const cell = rowOf(ticket).children[Array.from(column.parentElement!.children).indexOf(column)] as HTMLElement
    expect(cell.querySelector('[data-slot="percent-bar"]')).not.toBeNull()
    expect(cell).toHaveTextContent(`${Math.round(ticket.progress * 100)} %`)
  })

  it('sets the status from the preview, and the list follows', async () => {
    const user = userEvent.setup()
    const ticket = mineOpen[0]!
    render(<Ticketliste defaultOpenId={ticket.id} />)
    const preview = await screen.findByRole('region', {name: 'Detail'})
    await user.click(within(preview).getByRole('button', {name: 'Status setzen'}))
    await user.click(await screen.findByRole('menuitem', {name: 'Erledigt'}))
    await waitFor(() => expect(tableRows()).toHaveLength(mineOpen.length - 1))
  })

  it('opens the ticket fully from the preview and from "Bearbeiten"', async () => {
    const user = userEvent.setup()
    const onOpenFull = vi.fn()
    const ticket = mineOpen[0]!
    render(<Ticketliste defaultOpenId={ticket.id} onOpenFull={onOpenFull} />)
    const preview = await screen.findByRole('region', {name: 'Detail'})
    await user.click(within(preview).getByRole('button', {name: 'Vollständig öffnen'}))
    expect(onOpenFull).toHaveBeenLastCalledWith(ticket)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('region', {name: 'Detail'})).toBeNull())
    const other = mineOpen[1]!
    await user.click(within(rowOf(other)).getByRole('button', {name: 'Bearbeiten'}))
    expect(onOpenFull).toHaveBeenLastCalledWith(other)
  })

  it('keeps fields, views and data free of React, so a server imports them', () => {
    for (const file of ['fields.ts', 'views.ts', 'data.ts']) expectDataOnly(`src/examples/ticketliste/${file}`)
  })

  it('holds no list mechanics of its own', () => {
    // `rows` are the tickets of the example, which has no server.
    expectNoOwnMechanics('src/examples/ticketliste', 'Ticketliste.tsx', ['rows'])
  })
})
