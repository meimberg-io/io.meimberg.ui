import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {CURRENT_USER} from '../directory'
import {expectDataOnly, expectNoOwnMechanics, tableRows} from '../test-support'
import {TODAY_ISO} from '../today'
import {tickets} from '../ticketliste/data'
import {openTodos} from '../ticketliste/fields'
import {ticketRecords} from './data'
import {CLOSED_RELEASE} from './fields'
import {myOpenTicketIds} from './server'
import {Ticket} from './Ticket'

vi.mock('../../hooks/use-mobile', () => ({useIsMobile: () => false}))

const MY_OPEN = myOpenTicketIds()
const recordOf = (id: string) => ticketRecords.find(record => record.id === id)!
const inWork = MY_OPEN.find(id => recordOf(id).release !== CLOSED_RELEASE && recordOf(id).status === 'active' && recordOf(id).bookings.length > 1)!
const inClosedRelease = MY_OPEN.find(id => recordOf(id).release === CLOSED_RELEASE)!
const withOpenTodos = MY_OPEN.find(id => openTodos(recordOf(id)) > 0)!
/** Where the signed-in user's bookings of today end. */
const dayEnd = ticketRecords
  .flatMap(record => record.bookings)
  .filter(booking => booking.date === TODAY_ISO && booking.person.id === CURRENT_USER.id)
  .reduce((end, booking) => (booking.to > end ? booking.to : end), '00:00')
const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

const section = (name: string) => screen.getByRole('region', {name})
const heading = () => screen.getByRole('heading', {level: 1})
const history = () => document.querySelector<HTMLElement>('[data-slot="record-history-zone"]')!

function renderTicket(ticketId: string) {
  const user = userEvent.setup()
  render(<Ticket ticketId={ticketId} latency={0} />)
  return user
}

beforeEach(() => {
  window.localStorage.clear()
})

describe('Ticket data', () => {
  it('gives every ticket of the list a record whose working times add up to its booked effort', () => {
    expect(ticketRecords.map(record => record.id)).toEqual(tickets.map(ticket => ticket.id))
    for (const record of ticketRecords) {
      expect(record.bookings.reduce((sum, booking) => sum + booking.minutes, 0), record.id).toBe(record.booked)
    }
  })

  it("keeps the signed-in user's bookings of today free of overlaps", () => {
    const today = ticketRecords
      .flatMap(record => record.bookings)
      .filter(booking => booking.date === TODAY_ISO && booking.person.id === CURRENT_USER.id)
      .sort((a, b) => a.from.localeCompare(b.from))
    expect(today.length).toBeGreaterThan(1)
    for (let index = 1; index < today.length; index++) expect(minutesOf(today[index]!.from)).toBeGreaterThanOrEqual(minutesOf(today[index - 1]!.to))
  })

  it('pages through "Meine offenen", which holds a ticket in work, one in the closed release and one with open todos', () => {
    expect(MY_OPEN.length).toBeGreaterThan(10)
    expect(inWork).toBeDefined()
    expect(inClosedRelease).toBeDefined()
    expect(withOpenTodos).toBeDefined()
  })
})

describe('Ticket', () => {
  it('shows number, title, status, actions and the place in the list in the header', () => {
    renderTicket(inWork)
    const ticket = recordOf(inWork)
    expect(heading()).toHaveTextContent(`${ticket.id} ${ticket.title}`)
    expect(document.querySelector('[data-slot="paging"]')).toHaveTextContent(`${MY_OPEN.indexOf(inWork) + 1} / ${MY_OPEN.length}`)
    expect(screen.getByRole('button', {name: 'Tickets'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Folgeticket anlegen'})).toBeInTheDocument()
    expect(screen.getByText(`${ticket.customer.label} · ${ticket.project.label}`)).toBeInTheDocument()
  })

  it('stands in seven sections without tabs, beside the property column and above the history', () => {
    renderTicket(inWork)
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-slot="record-section"]')).map(element => element.dataset.section)
    expect(sections).toEqual(['ticket', 'base', 'work', 'figures', 'workflow', 'booking', 'bookings'])
    expect(screen.queryByRole('tablist')).toBeNull()
    const properties = within(screen.getByRole('complementary', {name: 'Eigenschaften'}))
    for (const label of ['Status', 'Bearbeiter', 'Berechnung', 'Stundensatz', 'Sprint']) expect(properties.getByText(label)).toBeInTheDocument()
    expect(screen.getByRole('heading', {name: 'Verlauf'})).toBeInTheDocument()
  })

  it('edits the record in open inputs and shows the figures read only', () => {
    renderTicket(inWork)
    expect(within(section('Ticket')).getByRole('textbox', {name: 'Titel'})).toHaveValue(recordOf(inWork).title)
    expect(within(section('Basisdaten')).getByRole('textbox', {name: 'Kundenreferenz'})).toBeInTheDocument()
    expect(within(section('Bearbeitung')).getAllByRole('button', {name: 'Leeren'})).toHaveLength(2)
    const figures = section('Ticketdaten')
    expect(within(figures).queryByRole('textbox')).toBeNull()
    expect(figures.querySelectorAll('[role="progressbar"]')).toHaveLength(3)
  })

  it('shows the working times as a child collection with their sum', () => {
    renderTicket(inWork)
    expect(tableRows()).toHaveLength(recordOf(inWork).bookings.length)
    expect(screen.getByRole('table', {name: 'Arbeitszeiten'})).toBeInTheDocument()
  })

  it('saves explicitly through the save bar and shows the stored ticket', async () => {
    const user = renderTicket(inWork)
    expect(document.querySelector('[data-slot="save-bar"]')).toBeNull()
    const title = within(section('Ticket')).getByRole('textbox', {name: 'Titel'})
    await user.clear(title)
    await user.type(title, 'Einrichtung beim Kunden abschließen')
    const bar = screen.getByRole('region', {name: 'Ungespeicherte Änderungen'})
    await user.click(within(bar).getByRole('button', {name: 'Speichern'}))
    await waitFor(() => expect(heading()).toHaveTextContent('Einrichtung beim Kunden abschließen'))
    expect(document.querySelector('[data-slot="save-bar"]')).toBeNull()
    expect(history()).toHaveTextContent(/hat Titel von .* geändert/)
  })

  it('shows what the server refuses at the fields and in the overview', async () => {
    const user = renderTicket(inClosedRelease)
    expect(document.querySelector('[data-slot="banner"]')).toHaveTextContent(`Das Release ${CLOSED_RELEASE} ist abgeschlossen`)
    const reference = within(section('Basisdaten')).getByRole('textbox', {name: 'Kundenreferenz'})
    await user.clear(reference)
    await user.type(reference, 'ALT-20417')
    await user.click(screen.getByRole('button', {name: 'Speichern'}))
    const summary = await screen.findByRole('alert')
    expect(summary).toHaveTextContent('Das Ticket wurde nicht gespeichert')
    expect(within(summary).getByRole('button', {name: /^Kundenreferenz: Diese Kundenreferenz gibt es/})).toBeInTheDocument()
    expect(within(summary).getByRole('button', {name: /^Release: Das Release/})).toBeInTheDocument()
    await user.click(within(summary).getByRole('button', {name: /^Kundenreferenz/}))
    await waitFor(() => expect(reference).toHaveFocus())
  })

  it('checks a value in the browser before it asks the server', async () => {
    const user = renderTicket(inWork)
    const reference = within(section('Basisdaten')).getByRole('textbox', {name: 'Kundenreferenz'})
    await user.clear(reference)
    await user.type(reference, 'falsch')
    await user.click(screen.getByRole('button', {name: 'Speichern'}))
    const summary = await screen.findByRole('alert')
    expect(within(summary).getByRole('button', {name: 'Kundenreferenz: Die Kundenreferenz hat die Form AB-12345'})).toBeInTheDocument()
    expect(summary).not.toHaveTextContent('Das Ticket wurde nicht gespeichert')
  })

  it('books time of today in its own step, from where the day of bookings ends, and refuses an overlap', async () => {
    const user = renderTicket(inWork)
    const booking = within(section('Zeit buchen'))
    const start = (booking.getByRole('textbox', {name: 'Von'}) as HTMLInputElement).value
    expect(start).toBe(dayEnd)
    const end = `${String(Number(start.slice(0, 2)) + 1).padStart(2, '0')}:${start.slice(3)}`
    await user.type(booking.getByRole('textbox', {name: 'Bis'}), end)
    await user.type(booking.getByRole('textbox', {name: 'Tätigkeit'}), 'Abstimmung mit dem Kunden')
    await user.click(booking.getByRole('button', {name: 'Buchen'}))
    await waitFor(() => expect(tableRows()).toHaveLength(recordOf(inWork).bookings.length + 1))
    expect(tableRows()[0]).toHaveTextContent('Abstimmung mit dem Kunden')
    // The step saves on its own: the record holds no unsaved changes.
    expect(document.querySelector('[data-slot="save-bar"]')).toBeNull()

    await user.clear(booking.getByRole('textbox', {name: 'Von'}))
    await user.type(booking.getByRole('textbox', {name: 'Von'}), start)
    await user.type(booking.getByRole('textbox', {name: 'Bis'}), end)
    await user.type(booking.getByRole('textbox', {name: 'Tätigkeit'}), 'Noch einmal')
    await user.click(booking.getByRole('button', {name: 'Buchen'}))
    expect(await booking.findAllByText(`Du hast von ${start} bis ${end} schon auf ${inWork} gebucht`)).not.toHaveLength(0)
  })

  it('sets the status through the workflow step and records it in the history', async () => {
    const user = renderTicket(inWork)
    const workflow = within(section('Workflow'))
    await user.click(workflow.getByRole('combobox', {name: 'Aktion'}))
    await user.click(await screen.findByRole('option', {name: 'In Prüfung'}))
    await user.click(workflow.getByRole('button', {name: 'Ausführen'}))
    await waitFor(() => expect(document.querySelector('[data-slot="meta"]')).toHaveTextContent('In Prüfung'))
    expect(history()).toHaveTextContent(/hat Status von In Arbeit auf In Prüfung geändert/)
  })

  it('asks for a message when the step is a question to the customer', async () => {
    const user = renderTicket(inWork)
    const workflow = within(section('Workflow'))
    await user.click(workflow.getByRole('combobox', {name: 'Aktion'}))
    await user.click(await screen.findByRole('option', {name: 'Rückfrage'}))
    await user.click(workflow.getByRole('button', {name: 'Ausführen'}))
    expect(await workflow.findByText('Eine Rückfrage braucht eine Mitteilung')).toBeInTheDocument()
  })

  it('refuses to close a ticket with open todos', async () => {
    const user = renderTicket(withOpenTodos)
    const workflow = within(section('Workflow'))
    await user.click(workflow.getByRole('combobox', {name: 'Aktion'}))
    await user.click(await screen.findByRole('option', {name: 'Erledigt'}))
    await user.click(workflow.getByRole('button', {name: 'Ausführen'}))
    expect(await workflow.findAllByText(/^Das Ticket hat noch (ein offenes Todo|\d+ offene Todos)$/)).not.toHaveLength(0)
  })

  it('hands the ticket on through the quick buttons of "Zuweisen an"', async () => {
    const user = renderTicket(inWork)
    const workflow = within(section('Workflow'))
    const creator = recordOf(inWork).creator
    await user.click(workflow.getByRole('button', {name: `Zurück an ${creator.label}`}))
    expect(workflow.getByRole('combobox', {name: 'Zuweisen an'})).toHaveTextContent(creator.label)
  })

  it('pages to the next ticket with J', async () => {
    const user = renderTicket(MY_OPEN[0]!)
    await user.keyboard('j')
    await waitFor(() => expect(heading()).toHaveTextContent(MY_OPEN[1]!))
    expect(document.querySelector('[data-slot="paging"]')).toHaveTextContent(`2 / ${MY_OPEN.length}`)
  })

  it('keeps fields, schema, data and server free of React, so a server imports them', () => {
    for (const file of ['fields.ts', 'schema.ts', 'data.ts', 'server.ts']) expectDataOnly(`src/examples/ticket/${file}`)
  })

  it('holds no form or list mechanics of its own', () => {
    // `currentId` stands for the address, `ticket` for what the server answered with.
    expectNoOwnMechanics('src/examples/ticket', 'Ticket.tsx', ['currentId', 'ticket'])
  })
})
