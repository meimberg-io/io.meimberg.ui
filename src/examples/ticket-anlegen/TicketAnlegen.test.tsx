import {describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {format} from 'date-fns'
import {de} from 'date-fns/locale'
import {validateSchema} from '../../collection'
import {CUSTOMERS} from '../directory'
import {TODAY} from '../today'
import {tickets} from '../ticketliste/data'
import {isOpen} from '../ticketliste/fields'
import {expectDataOnly, expectNoOwnMechanics} from '../test-support'
import {DRAFT_WITH_ERRORS, EMPTY_TICKET} from './data'
import {newTicketFields, type NewTicket} from './fields'
import {newTicketSchema} from './schema'
import {createTicketServer, GOODWILL_LIMIT, type TicketServer} from './server'
import {SECTIONS, TicketAnlegen} from './TicketAnlegen'

vi.mock('../../hooks/use-mobile', () => ({useIsMobile: () => false}))

const FOLDER = 'src/examples/ticket-anlegen'

/** A ticket the schema and the server take. */
const VALID: NewTicket = {
  ...EMPTY_TICKET,
  title: 'Export: Seitenzahlen fehlen',
  type: 'bug',
  customer: 'c-06',
  project: 'pr-061',
  billing: 'effort',
  planned: 120,
}

const instant = () => createTicketServer({latency: 0})

function renderPage(props: {draft?: NewTicket; server?: TicketServer} = {}) {
  const user = userEvent.setup()
  render(<TicketAnlegen server={props.server ?? instant()} draft={props.draft} />)
  return user
}

const section = (name: string) => screen.getByRole('region', {name})
const save = () => screen.getByRole('button', {name: 'Ticket anlegen'})
const combobox = (name: string) => screen.getByRole('combobox', {name})

describe('Ticket anlegen', () => {
  it('places every new field kind in four sections', () => {
    const fields = newTicketFields(instant())
    const placed = SECTIONS.flatMap(entry => ('fields' in entry && entry.fields ? entry.fields : [])).map(entry => (typeof entry === 'string' ? entry : entry.field))
    expect(placed.sort()).toEqual(fields.map(field => field.id).sort())
    const kinds = new Set(fields.map(field => field.type))
    for (const kind of ['text', 'richText', 'files', 'multiSelect', 'select', 'reference', 'person', 'date', 'duration', 'number', 'currency', 'boolean']) {
      expect(kinds, kind).toContain(kind)
    }
    const byId = Object.fromEntries(fields.map(field => [field.id, field]))
    expect(byId.attachments).toMatchObject({type: 'files', upload: expect.any(Function)})
    expect(byId.tags).toMatchObject({type: 'multiSelect', create: expect.any(Function)})
    expect(byId.project).toMatchObject({dependsOn: 'customer', optionsFor: expect.any(Function)})
    expect(byId.dependsOn).toMatchObject({type: 'reference', dependsOn: 'project', loadOptions: expect.any(Function)})
  })

  it('shows the form page with header, banner, sections and the footer that stays in view', () => {
    renderPage()
    expect(screen.getByRole('heading', {level: 1, name: 'Ticket anlegen'})).toBeInTheDocument()
    expect(screen.getByRole('form', {name: 'Ticket anlegen'})).toBeInTheDocument()
    expect(screen.getByText('Der Kunde sieht neue Tickets im Portal')).toBeInTheDocument()
    expect(['Ticket', 'Einordnung', 'Planung', 'Abrechnung'].map(name => section(name).dataset.section)).toEqual(['ticket', 'basics', 'planning', 'billing'])
    const footer = document.querySelector<HTMLElement>('[data-slot="form-page-footer"]')!
    expect(footer).toHaveClass('sticky', 'bottom-0')
    expect(within(footer).getByRole('link', {name: 'Abbrechen'})).toHaveAttribute('href', '/tickets')
    expect(within(footer).getByRole('button', {name: 'Ticket anlegen'})).toBeInTheDocument()
    expect(screen.getByRole('textbox', {name: /^Titel/})).toHaveValue('')
    expect(combobox('Priorität')).toHaveTextContent('Normal')
  })

  it('locks project and dependency until the customer is chosen, offers the projects of that customer and empties both on a change', async () => {
    const user = renderPage()
    expect(combobox('Projekt')).toBeDisabled()
    expect(within(section('Einordnung')).getByText('Zuerst Kunde wählen')).toBeInTheDocument()
    expect(within(section('Einordnung')).getByText('Zuerst Projekt wählen')).toBeInTheDocument()

    await user.click(combobox('Kunde'))
    await user.click(await screen.findByRole('option', {name: 'Lindenau Verlag GmbH'}))
    await waitFor(() => expect(combobox('Projekt')).toBeEnabled())
    await user.click(combobox('Projekt'))
    expect((await screen.findAllByRole('option')).map(option => option.textContent)).toEqual(['Redaktionssystem', 'Abo-Verwaltung'])
    await user.click(screen.getByRole('option', {name: 'Redaktionssystem'}))

    const open = tickets.filter(ticket => ticket.project.id === 'pr-061' && isOpen(ticket))
    expect(open.length).toBeGreaterThan(0)
    await user.click(await waitFor(() => {
      const field = combobox('Abhängig von')
      expect(field).toBeEnabled()
      return field
    }))
    const first = open[0]!
    await screen.findByRole('option', {name: `${first.id} · ${first.title}`})
    expect(screen.getAllByRole('option').map(option => option.textContent)).toEqual(open.map(ticket => `${ticket.id} · ${ticket.title}`))
    await user.click(screen.getByRole('option', {name: `${first.id} · ${first.title}`}))
    await waitFor(() => expect(combobox('Abhängig von')).toHaveTextContent(first.id))

    await user.click(combobox('Kunde'))
    await user.click(await screen.findByRole('option', {name: CUSTOMERS[0]!.label}))
    await waitFor(() => expect(combobox('Abhängig von')).toBeDisabled())
    expect(combobox('Projekt')).not.toHaveTextContent('Redaktionssystem')
    expect(combobox('Abhängig von')).toHaveTextContent('Wählen…')

    await user.click(save())
    expect(await screen.findByRole('button', {name: 'Projekt: Wähle das Projekt.'})).toBeInTheDocument()
  })

  it('checks the draft against the schema and jumps from the overview to each field', async () => {
    const createTicket = vi.fn()
    const user = renderPage({draft: DRAFT_WITH_ERRORS, server: {...instant(), createTicket}})
    await user.click(save())
    const summary = await screen.findByRole('alert', {name: '4 Angaben prüfen'})
    expect(within(summary).getAllByRole('button').map(link => link.textContent)).toEqual([
      'Titel: Der Titel braucht mindestens fünf Zeichen.',
      'Projekt: Wähle das Projekt.',
      'Deadline: Die Deadline liegt vor heute.',
      'Schätzung: Schätze höchstens 100 Punkte.',
    ])
    expect(createTicket).not.toHaveBeenCalled()
    await waitFor(() => expect(screen.getByRole('textbox', {name: /^Titel/})).toHaveFocus())
    await user.click(within(summary).getByRole('button', {name: /^Schätzung/}))
    await waitFor(() => expect(screen.getByRole('textbox', {name: 'Schätzung'})).toHaveFocus())
  })

  it('asks for the fixed price only when the ticket is charged at a fixed price', async () => {
    const fixed = await validateSchema(newTicketSchema, {...VALID, billing: 'fixed'})
    expect(fixed).toEqual({ok: false, issues: [{name: 'fixedPrice', message: 'Nenne den Festpreis.'}]})
    expect(await validateSchema(newTicketSchema, {...VALID, billing: 'fixed', fixedPrice: 1800})).toMatchObject({ok: true})
    expect(await validateSchema(newTicketSchema, VALID)).toMatchObject({ok: true})
  })

  it('shows what the server refuses: goodwill beyond eight hours', async () => {
    const user = renderPage({draft: {...VALID, billing: 'goodwill', planned: GOODWILL_LIMIT + 60}})
    await user.click(save())
    const summary = await screen.findByRole('alert', {name: '2 Angaben prüfen'})
    expect(summary).toHaveTextContent('Die Abrechnung gibt Kulanz nur bis acht Stunden frei.')
    expect(within(summary).getByRole('button', {name: 'Geplanter Aufwand: Bei Kulanz höchstens 8:00 Stunden.'})).toBeInTheDocument()
    expect(screen.getByRole('textbox', {name: /^Geplanter Aufwand/})).toHaveAttribute('aria-invalid', 'true')
  })

  it('creates the ticket and says so', async () => {
    const user = renderPage({draft: VALID})
    await user.click(save())
    expect(await screen.findByText('Ticket TK-4221 ist angelegt.')).toBeInTheDocument()
    expect(screen.queryByRole('alert', {name: /Angabe/})).not.toBeInTheDocument()
  })

  it('asks before cancel drops changes', async () => {
    const user = renderPage()
    const cancel = screen.getByRole('link', {name: 'Abbrechen'})
    await user.type(screen.getByRole('textbox', {name: /^Titel/}), 'Neu')
    await user.click(cancel)
    const question = await screen.findByRole('alertdialog', {name: 'Ungespeicherte Änderungen verwerfen?'})
    await user.click(within(question).getByRole('button', {name: 'Weiter bearbeiten'}))
    expect(screen.getByRole('textbox', {name: /^Titel/})).toHaveValue('Neu')
  })

  it('uploads a file with progress and shows the refusal of an empty one', async () => {
    const user = renderPage({server: createTicketServer({latency: 0.1})})
    const input = section('Ticket').querySelector<HTMLInputElement>('input[type="file"]')!
    await user.upload(input, new File(['Seitenzahl fehlt'], 'Bericht.pdf', {type: 'application/pdf'}))
    expect(await screen.findByRole('progressbar')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('progressbar')).not.toBeInTheDocument())
    expect(screen.getByText('Bericht.pdf')).toBeInTheDocument()

    await user.upload(input, new File([], 'leer.txt', {type: 'text/plain'}))
    expect(await screen.findByText('Die Datei ist leer.')).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Erneut versuchen'})).toBeInTheDocument()
  })

  it('creates a new tag and keeps a name that is too long', async () => {
    const user = renderPage()
    const tags = combobox('Schlagwörter')
    await user.type(tags, 'Druckvorlage{Enter}')
    expect(await screen.findByRole('button', {name: 'Druckvorlage entfernen'})).toBeInTheDocument()
    await user.type(tags, 'Ein viel zu langer Name für ein Schlagwort{Enter}')
    expect(await screen.findByText('„Ein viel zu langer Name für ein Schlagwort“ konnte nicht angelegt werden.')).toBeInTheDocument()
  })

  it('shows "Wählen…" in every empty select without a placeholder of its own', () => {
    renderPage()
    for (const name of ['Art', 'Kunde', 'Projekt', 'Disziplin']) expect(combobox(name)).toHaveTextContent('Wählen…')
  })

  it("sets the deadline to the example's today and clears it from the edge of the field", async () => {
    const user = renderPage()
    const planning = section('Planung')
    await user.click(within(planning).getAllByRole('button', {name: 'Heute'})[0]!)
    const deadline = screen.getByRole('button', {name: /^Deadline/})
    await waitFor(() => expect(deadline).toHaveTextContent(format(TODAY, 'PPP', {locale: de})))
    await user.click(within(planning).getAllByRole('button', {name: 'Leeren'})[0]!)
    await waitFor(() => expect(deadline).toHaveTextContent('Datum wählen…'))
  })

  it('keeps no mechanics of its own and its data modules without React', () => {
    expectNoOwnMechanics(FOLDER, 'TicketAnlegen.tsx', [])
    for (const file of ['fields.ts', 'schema.ts', 'server.ts', 'data.ts']) expectDataOnly(`${FOLDER}/${file}`)
  })
})
