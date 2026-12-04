import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {CURRENT_USER} from '../directory'
import {expectDataOnly, expectNoOwnMechanics, tableRows} from '../test-support'
import {TODAY_ISO} from '../today'
import {tickets} from '../ticketliste/data'
import {STATUS_OPTIONS, isOpen, openTodos} from '../ticketliste/fields'
import {ticketRecords} from './data'
import {CLOSED_RELEASE, ticketRecordFields} from './fields'
import {myOpenTicketIds} from './server'
import {Ticket} from './Ticket'

vi.mock('../../hooks/use-mobile', () => ({useIsMobile: () => false}))

const MY_OPEN = myOpenTicketIds()
const recordOf = (id: string) => ticketRecords.find(record => record.id === id)!
const inWork = MY_OPEN.find(id => recordOf(id).release !== CLOSED_RELEASE && recordOf(id).status === 'active' && recordOf(id).bookings.length > 1)!
const inClosedRelease = MY_OPEN.find(id => recordOf(id).release === CLOSED_RELEASE)!
const withOpenTodos = MY_OPEN.find(id => openTodos(recordOf(id)) > 0)!
const waiting = MY_OPEN.find(id => recordOf(id).dependsOn !== null)!
const statusLabel = (id: string) => STATUS_OPTIONS.find(option => option.value === tickets.find(ticket => ticket.id === id)!.status)!.label
/** Where the signed-in user's bookings of today end. */
const dayEnd = ticketRecords
  .flatMap(record => record.bookings)
  .filter(booking => booking.date === TODAY_ISO && booking.person.id === CURRENT_USER.id)
  .reduce((end, booking) => (booking.to > end ? booking.to : end), '00:00')
const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

const section = (name: string) => screen.getByRole('region', {name})
const heading = () => screen.getByRole('heading', {level: 1})
const history = () => document.querySelector<HTMLElement>('[data-section="history"]')!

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

  it('stands in four areas on one page, the cards in the columns of their areas', () => {
    renderTicket(inWork)
    const areas = Array.from(document.querySelectorAll<HTMLElement>('[data-slot="record-area"]'))
    expect(areas.map(area => [area.dataset.area, area.querySelector('h2')!.textContent])).toEqual([
      ['content', 'Inhalt'],
      ['data', 'Ticketdaten'],
      ['workflow', 'Workflow'],
      ['log', 'Verlauf'],
    ])
    const cards = (area: string) => Array.from(document.querySelectorAll<HTMLElement>(`[data-area="${area}"] [data-slot="record-section"]`)).map(element => element.dataset.section)
    expect(cards('content')).toEqual(['description'])
    expect(cards('data')).toEqual(['base', 'work', 'planning', 'billing'])
    expect(cards('workflow')).toEqual(['bookings', 'workflow', 'booking'])
    expect(cards('log')).toEqual(['history'])
    const columns = (area: string) => Array.from(document.querySelectorAll<HTMLElement>(`[data-area="${area}"] [data-slot="record-column"]`)).map(column => column.querySelectorAll('[data-slot="record-section"]').length)
    expect(columns('data')).toEqual([1, 1, 2])
    expect(columns('workflow')).toEqual([1, 2])
    expect(screen.queryByRole('tablist')).toBeNull()
    expect(screen.queryByRole('complementary')).toBeNull()
    expect(screen.getByRole('heading', {name: 'Historie'})).toBeInTheDocument()
  })

  it('shows the key figures as a strip in the framed header, under the number and title', () => {
    renderTicket(inWork)
    const ticket = recordOf(inWork)
    const strip = document.querySelector<HTMLElement>('[data-framed] [data-slot="header-strip"]')!
    expect(strip).toHaveTextContent('Fortschritt')
    expect(strip).toHaveTextContent('Gebucht')
    expect(strip).toHaveTextContent('Aufwand offen')
    if (ticket.checklist > 0) expect(strip).toHaveTextContent(`${ticket.checklistDone}von ${ticket.checklist}`)
    expect(heading().compareDocumentPosition(strip) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('puts what classifies the description into the foot of its card', () => {
    renderTicket(inWork)
    const foot = document.querySelector<HTMLElement>('[data-section="description"] [data-slot="card-secondary"]')!
    expect([...foot.querySelectorAll<HTMLElement>('[data-slot="record-tags-field"]')].map(entry => entry.dataset.field)).toEqual(['files', 'followUpOf', 'tags'])
  })

  it('shares one label column in the planning and splits it by a hairline', () => {
    renderTicket(inWork)
    const planning = section('Planung')
    const grid = planning.querySelector<HTMLElement>('[data-slot="record-fields"]')!
    expect(grid).toHaveAttribute('data-label-column', 'true')
    expect(grid.querySelectorAll('hr')).toHaveLength(1)
    expect(within(planning).getByText('Aufwand geplant')).toBeInTheDocument()
  })

  it('edits the record in open inputs and shows the figures read only', () => {
    renderTicket(inWork)
    // The title is edited in place in the header.
    expect(within(heading()).getByRole('button')).toHaveTextContent(recordOf(inWork).title)
    expect(within(section('Basisdaten')).getByRole('textbox', {name: 'Kundenreferenz'})).toBeInTheDocument()
    // The deadline offers today, tomorrow and clear beside its field, never inside it.
    const planning = section('Planung')
    const deadline = planning.querySelector<HTMLElement>('[data-slot="field-actions"]')!
    expect(Array.from(deadline.querySelectorAll(':scope > [data-slot="field-action"]')).map(button => button.getAttribute('aria-label'))).toEqual(['Heute', 'Morgen', 'Leeren'])
    expect(within(planning).queryAllByRole('button', {name: 'Eine Woche später'})).toHaveLength(0)
    // Booked and open read only; the planned effort is edited.
    expect(within(planning).getByRole('textbox', {name: 'Aufwand geplant'})).toBeInTheDocument()
  })

  it('sets the priority on a scale of five cells, each with the dot of its level, and checks the one in force', async () => {
    const user = renderTicket(inWork)
    const scale = within(section('Bearbeitung')).getByRole('radiogroup', {name: 'Priorität'})
    const cells = within(scale).getAllByRole('radio')
    expect(cells.map(cell => cell.textContent)).toEqual(['1', '2', '3', '4', '5'])
    expect(scale.querySelectorAll('[data-slot="pressure-dot"]')).toHaveLength(5)
    expect(within(scale).getByRole('radio', {name: recordOf(inWork).priority})).toBeChecked()
    await user.click(cells[2]!)
    expect(within(scale).getByRole('radio', {name: '3'})).toBeChecked()
  })

  it('edits the internal flag as a check box whose hint stays clickable', async () => {
    const user = renderTicket(inWork)
    const base = within(section('Basisdaten'))
    const box = base.getByRole('checkbox', {name: /Nur das Team sieht das Ticket/})
    const was = recordOf(inWork).internal
    expect(box).toHaveAttribute('aria-checked', String(was))
    await user.click(base.getByText('Nur das Team sieht das Ticket'))
    expect(box).toHaveAttribute('aria-checked', String(!was))
  })

  it('lists the open tickets for "Abhängig von" until the toggle "Alle zeigen" is pressed', async () => {
    const user = renderTicket(inWork)
    const closed = tickets.find(ticket => !isOpen(ticket))!
    const work = within(section('Bearbeitung'))
    const toggle = work.getByRole('button', {name: 'Alle zeigen'})
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await user.click(work.getByRole('combobox', {name: 'Abhängig von'}))
    await user.keyboard(closed.id)
    await waitFor(() => expect(screen.queryByRole('option', {name: new RegExp(closed.id)})).toBeNull())
    await user.keyboard('{Escape}')
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await user.click(work.getByRole('combobox', {name: 'Abhängig von'}))
    await user.keyboard(closed.id)
    expect(await screen.findByRole('option', {name: new RegExp(closed.id)})).toBeInTheDocument()
  })

  it('assigns the signed-in user in the status step with "Ich" and offers the creator beside it', async () => {
    const user = renderTicket(inWork)
    const step = section('Statuswechsel')
    const actions = step.querySelector<HTMLElement>('[data-slot="field-actions"]')!
    expect(Array.from(actions.querySelectorAll(':scope > [data-slot="field-action"]')).map(button => button.getAttribute('aria-label'))).toEqual(['Ich', `Zurück an ${recordOf(inWork).creator.label}`, 'Weitere Aktionen'])
    await user.click(within(actions).getByRole('button', {name: 'Ich'}))
    expect(within(step).getByRole('combobox', {name: 'Zuweisen an'})).toHaveTextContent(CURRENT_USER.label)
  })

  it('shows another ticket behind the dot of its status, in the input and in its list of options', async () => {
    const user = renderTicket(waiting)
    const dependency = recordOf(waiting).dependsOn!
    const input = within(section('Bearbeitung')).getByRole('combobox', {name: 'Abhängig von'})
    expect(input).toHaveTextContent(dependency.label)
    expect(input).toHaveTextContent(statusLabel(dependency.id))
    await user.click(input)
    await user.keyboard(dependency.id)
    const option = await screen.findByRole('option', {name: new RegExp(dependency.id)})
    expect(option).toHaveTextContent(statusLabel(dependency.id))
  })

  it('sets the renderers of the references at their places, so the definitions stay data (gap 85)', () => {
    for (const id of ['followUpOf', 'dependsOn']) {
      const definition = ticketRecordFields.find(field => field.id === id)!
      expect(definition).not.toHaveProperty('renderOption')
      expect(definition).not.toHaveProperty('renderValue')
    }
  })

  it('shows the newest message in the card of the processing (gap 87)', () => {
    const ticket = recordOf(inWork)
    const messages = ticket.history.filter(entry => entry.kind === 'message').sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    expect(messages.length).toBeGreaterThan(0)
    renderTicket(inWork)
    const last = within(within(section('Bearbeitung')).getByRole('region', {name: 'Letzte Mitteilung'}))
    const entries = last.getAllByRole('article')
    expect(entries).toHaveLength(1)
    expect(entries[0]).toHaveAttribute('data-kind', 'message')
    expect(entries[0]!.getAttribute('aria-label')).toContain(messages[0]!.author?.label ?? 'System')
    expect(last.queryByRole('radiogroup')).toBeNull()
  })

  it('shows when and by whom the ticket was created, in the zone of Berlin', () => {
    renderTicket(inWork)
    const ticket = recordOf(inWork)
    const created = new Date(ticket.createdAt)
    const day = created.toLocaleDateString('de-DE', {timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric'})
    const time = created.toLocaleTimeString('de-DE', {timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit'})
    expect(section('Basisdaten')).toHaveTextContent(`${day}, ${time}`)
    expect(section('Basisdaten')).toHaveTextContent(`· ${ticket.creator.label}`)
  })

  it('subscribes to the ticket through a toggle with the number of subscribers', async () => {
    const user = renderTicket(inWork)
    const ticket = recordOf(inWork)
    const subscribed = ticket.subscribers.some(person => person.id === CURRENT_USER.id)
    const toggle = screen.getByRole('button', {name: `Abonnieren ${ticket.subscribers.length}`})
    expect(toggle).toHaveAttribute('aria-pressed', String(subscribed))
    await user.click(toggle)
    const count = ticket.subscribers.length + (subscribed ? -1 : 1)
    await waitFor(() => expect(screen.getByRole('button', {name: `Abonnieren ${count}`})).toHaveAttribute('aria-pressed', String(!subscribed)))
  })

  it('shows the working times as a child collection with their sum', () => {
    renderTicket(inWork)
    expect(tableRows()).toHaveLength(recordOf(inWork).bookings.length)
    expect(screen.getByRole('table', {name: 'Arbeitszeiten'})).toBeInTheDocument()
  })

  it('saves explicitly through the save bar and shows the stored ticket', async () => {
    const user = renderTicket(inWork)
    expect(document.querySelector('[data-slot="save-bar"]')).toBeNull()
    await user.click(within(heading()).getByRole('button'))
    const title = screen.getByRole('textbox', {name: 'Titel'})
    await user.clear(title)
    await user.type(title, 'Einrichtung beim Kunden abschließen')
    const bar = screen.getByRole('region', {name: 'Ungespeicherte Änderungen'})
    await user.click(within(bar).getByRole('button', {name: 'Speichern'}))
    await waitFor(() => expect(heading()).toHaveTextContent('Einrichtung beim Kunden abschließen'))
    expect(document.querySelector('[data-slot="save-bar"]')).toBeNull()
    expect(history()).toHaveTextContent(/Titel .* → Einrichtung beim Kunden abschließen/)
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
    expect(booking.getByRole('textbox', {name: 'Tätigkeit'}).tagName).toBe('TEXTAREA')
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

  it('says beside the remaining effort how much of the ticket is done with it', async () => {
    const user = renderTicket(inWork)
    const booking = within(section('Zeit buchen'))
    const ticket = recordOf(inWork)
    // As much left as booked so far: half of it is done.
    const left = `${Math.floor(ticket.booked / 60)}:${String(ticket.booked % 60).padStart(2, '0')}`
    await user.type(booking.getByRole('textbox', {name: /^Restaufwand/}), left)
    await user.tab()
    expect(section('Zeit buchen')).toHaveTextContent('50 % erledigt')
  })

  it('stands the working times beside the two steps, which grow to the bottom of the area', () => {
    renderTicket(inWork)
    const columns = document.querySelector<HTMLElement>('[data-area="workflow"] [data-slot="record-columns"]')!
    expect(columns.style.getPropertyValue('--area-columns')).toBe('minmax(0,1fr) minmax(0,var(--record-side-width))')
    const column = (index: number) => Array.from(columns.querySelectorAll<HTMLElement>(`[data-column="${index}"] > [data-slot="record-section"]`)).map(element => element.dataset.section)
    expect(column(1)).toEqual(['bookings'])
    expect(column(2)).toEqual(['workflow', 'booking'])
    expect(document.querySelector('[data-section="booking"]')).toHaveClass('lg:flex-1')
  })

  it('shows the optional billing fields as one row while they are empty, and opens all of them with a click', async () => {
    const empty = ticketRecords.find(record => record.quoted === null && record.sprint === null && record.delivery === null)
    expect(empty).toBeDefined()
    const user = renderTicket(empty!.id)
    const billing = within(section('Abrechnung'))
    await user.click(billing.getByRole('button', {name: /Aufwand angeboten, Sprint, Lieferdatum\s*leer/}))
    expect(document.querySelector('[data-slot="record-field-group"]')).toBeNull()
    for (const label of ['Aufwand angeboten', 'Sprint', 'Lieferdatum']) expect(billing.getByText(label, {selector: 'label'})).toBeInTheDocument()
  })

  it('sets the status through the workflow step and records it in the history', async () => {
    const user = renderTicket(inWork)
    const workflow = within(section('Statuswechsel'))
    await user.click(workflow.getByRole('combobox', {name: 'Aktion'}))
    await user.click(await screen.findByRole('option', {name: 'In Prüfung'}))
    await user.click(workflow.getByRole('button', {name: 'Ausführen'}))
    await waitFor(() => expect(document.querySelector('[data-slot="meta"]')).toHaveTextContent('In Prüfung'))
    expect(history()).toHaveTextContent('Status In Arbeit → In Prüfung')
  })

  it('asks for a message when the step is a question to the customer', async () => {
    const user = renderTicket(inWork)
    const workflow = within(section('Statuswechsel'))
    await user.click(workflow.getByRole('combobox', {name: 'Aktion'}))
    await user.click(await screen.findByRole('option', {name: 'Rückfrage'}))
    await user.click(workflow.getByRole('button', {name: 'Ausführen'}))
    expect(await workflow.findByText('Eine Rückfrage braucht eine Mitteilung')).toBeInTheDocument()
  })

  it('refuses to close a ticket with open todos', async () => {
    const user = renderTicket(withOpenTodos)
    const workflow = within(section('Statuswechsel'))
    await user.click(workflow.getByRole('combobox', {name: 'Aktion'}))
    await user.click(await screen.findByRole('option', {name: 'Erledigt'}))
    await user.click(workflow.getByRole('button', {name: 'Ausführen'}))
    expect(await workflow.findAllByText(/^Das Ticket hat noch (ein offenes Todo|\d+ offene Todos)$/)).not.toHaveLength(0)
  })

  it('hands the ticket on through the quick buttons of "Zuweisen an"', async () => {
    const user = renderTicket(inWork)
    const workflow = within(section('Statuswechsel'))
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
    // `currentId` stands for the address, `ticket` for what the server answered with, `showAllDependencies` for the
    // app's own state behind the toggle "Alle zeigen".
    expectNoOwnMechanics('src/examples/ticket', 'Ticket.tsx', ['currentId', 'ticket', 'showAllDependencies'])
  })
})
