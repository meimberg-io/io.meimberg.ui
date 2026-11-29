import {describe, expect, it, vi} from 'vitest'
import {fireEvent, render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {tasks} from '../aufgabenliste/data'
import type {Task} from '../aufgabenliste/fields'
import {CONTEXTS, type ContextId} from '../contexts'
import {daysUntil} from '../due'
import {expectDataOnly, expectNoOwnMechanics, listEntries, listGroupLabels} from '../test-support'
import {undertakings} from '../vorhaben/data'
import {AREA_FIGURES} from './data'
import {Uebersicht} from './Uebersicht'

vi.mock('../../hooks/use-mobile', () => ({useIsMobile: () => false}))

const openOf = (context: ContextId) => tasks.filter(task => task.context === context && !task.done)
const dueIn = (task: Task, first: number, last: number) => task.due !== null && daysUntil(task.due)! >= first && daysUntil(task.due)! <= last
const panel = (name: string) => screen.getByRole('region', {name})
const areaTile = (name: string) => screen.getByRole('button', {name: new RegExp(`^${name}`), pressed: undefined})
const figure = (label: string) => screen.getByText(label, {selector: '[title]'}).closest<HTMLElement>('[data-tone]')!

describe('Übersicht', () => {
  it('shows the first area with its head and its two actions', () => {
    render(<Uebersicht />)
    expect(screen.getByRole('heading', {level: 1, name: 'Kundenarbeit'})).toBeInTheDocument()
    expect(screen.getByText(/Mittwoch, 20\.05\.2026/)).toHaveTextContent('Stand: vor 5 Minuten')
    expect(screen.getByRole('button', {name: 'Aktualisieren'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Neue Aufgabe'})).toBeInTheDocument()
  })

  it('stands the switcher of the areas above the header, which is framed as a panel (gaps 58 and 80)', () => {
    render(<Uebersicht />)
    const zone = document.querySelector<HTMLElement>('[data-slot="above-header"]')!
    expect(zone).toContainElement(areaTile('Vertrieb'))
    const header = screen.getByRole('heading', {level: 1, name: 'Kundenarbeit'}).closest<HTMLElement>('[data-framed]')!
    expect(header).toContainElement(screen.getByRole('button', {name: 'Neue Aufgabe'}))
    expect(header).not.toContainElement(zone)
    expect(zone.compareDocumentPosition(header) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('renders navigation, breadcrumbs and the links of its sections through the link of the frame (gap 60)', () => {
    render(<Uebersicht />)
    const links = [
      within(screen.getByRole('navigation', {name: 'Pfadnavigation'})).getByRole('link', {name: 'Bereiche'}),
      screen.getAllByRole('link', {name: /Aufgaben/})[0]!,
      within(panel('Heute fällig')).getByRole('link', {name: 'Alle anzeigen'}),
    ]
    // The link of the frame stays on the page: a click does not navigate.
    for (const link of links) expect(fireEvent.click(link)).toBe(false)
  })

  it('offers one tile per area and marks the one that is shown', () => {
    render(<Uebersicht context="sales" />)
    for (const context of CONTEXTS) {
      const count = undertakings.filter(undertaking => undertaking.context === context.value).length
      expect(areaTile(context.label).querySelector('[data-slot="selectable-tile-description"]')).toHaveTextContent(
        `${count} Vorhaben · ${openOf(context.value).length} offen`,
      )
      expect(areaTile(context.label)).toHaveAttribute('aria-pressed', String(context.value === 'sales'))
    }
  })

  it('switches the area through a tile', async () => {
    const user = userEvent.setup()
    render(<Uebersicht />)
    await user.click(areaTile('Team'))
    expect(screen.getByRole('heading', {level: 1, name: 'Team'})).toBeInTheDocument()
    expect(areaTile('Team')).toHaveAttribute('aria-pressed', 'true')
    expect(within(screen.getByRole('navigation', {name: 'Pfadnavigation'})).getByText('Team')).toBeInTheDocument()
    const own = undertakings.filter(undertaking => undertaking.context === 'team')
    expect(listEntries(panel(`Vorhaben (${own.length})`))).toHaveLength(own.length)
  })

  it('shows five key figures with the change since last week', () => {
    render(<Uebersicht />)
    const open = openOf('clients')
    expect(figure('Offen')).toHaveTextContent(`Offen${open.length}Aufgaben`)
    expect(figure('Offen')).toHaveTextContent(`${open.length - AREA_FIGURES.clients.lastWeek.open}`)
    expect(figure('Überfällig')).toHaveTextContent(`Überfällig${open.filter(task => dueIn(task, -1000, -1)).length}`)
    expect(figure('Heute fällig')).toHaveTextContent(`Heute fällig${open.filter(task => dueIn(task, 0, 0)).length}`)
    expect(figure('Eingang')).toHaveTextContent(`Eingang${AREA_FIGURES.clients.incoming}zu sichten`)
    expect(figure('Offen').querySelector('svg')).not.toBeNull()
    // Five figures stand in one row of five columns on a wide screen.
    expect(figure('Offen').parentElement).toHaveClass('grid-cols-2', 'md:grid-cols-3', 'xl:grid-cols-5')
  })

  it('shows the undertakings of the area as tiles in a section with a count and a link', () => {
    render(<Uebersicht />)
    const own = undertakings.filter(undertaking => undertaking.context === 'clients')
    const section = panel(`Vorhaben (${own.length})`)
    expect(listEntries(section)).toHaveLength(own.length)
    for (const undertaking of own) expect(within(section).getByRole('heading', {level: 3, name: undertaking.title})).toBeInTheDocument()
    expect(within(section).getByRole('link', {name: 'Alle anzeigen'})).toHaveAttribute('href', '/vorhaben')
  })

  it('says how fresh the lists of every area are', async () => {
    const user = userEvent.setup()
    render(<Uebersicht context="team" />)
    expect(screen.getByText(/Mittwoch, 20\.05\.2026/)).toHaveTextContent('Stand: jetzt')
    await user.click(areaTile('Verwaltung'))
    expect(screen.getByText(/Mittwoch, 20\.05\.2026/)).toHaveTextContent('Stand: vor 1 Stunde')
  })

  it('shows the tasks of the area in four framed panels', () => {
    render(<Uebersicht />)
    for (const name of ['Heute fällig', 'Diese Woche', 'Rückstand', 'Wartet']) expect(panel(name)).toHaveAttribute('data-framed')
    const open = openOf('clients')
    expect(listEntries(panel('Heute fällig'))).toHaveLength(open.filter(task => dueIn(task, -1000, 0)).length)
    expect(within(panel('Heute fällig')).getByRole('link', {name: 'Alle anzeigen'})).toHaveAttribute('href', '/aufgaben?view=today')
    expect(listEntries(panel('Diese Woche'))).toHaveLength(open.filter(task => dueIn(task, 1, 4)).length)
    expect(listEntries(panel('Rückstand'))).toHaveLength(open.filter(task => task.due === null && (task.priority === 'p1' || task.priority === 'p2')).length)
    expect(panel('Rückstand')).toHaveTextContent('Dringend und hoch, ohne Termin')
    expect(listEntries(panel('Wartet'))).toHaveLength(open.filter(task => task.waiting).length)
  })

  it('groups the panel of the week day by day', () => {
    render(<Uebersicht />)
    const week = openOf('clients').filter(task => dueIn(task, 1, 4))
    const labels = listGroupLabels(panel('Diese Woche'))
    expect(labels).toHaveLength(new Set(week.map(task => task.due)).size)
    expect(labels.length).toBeGreaterThan(1)
    for (const label of labels) expect(label).toMatch(/^\d{2}\.\d{2}\.2026$/)
    const weekdays = Array.from(panel('Diese Woche').querySelectorAll('[data-slot="group-description"]')).map(node => node.textContent)
    expect(weekdays).toHaveLength(labels.length)
    for (const weekday of weekdays) expect(weekday).toMatch(/^(Donnerstag|Freitag|Samstag|Sonntag)$/)
  })

  it('says so when a panel has no task', () => {
    render(<Uebersicht context="sales" />)
    expect(openOf('sales').filter(task => task.waiting)).toHaveLength(0)
    expect(panel('Wartet')).toHaveTextContent('Nichts wartet auf eine Antwort.')
    expect(panel('Rückstand')).toHaveTextContent('Kein Rückstand.')
  })

  it('finishes a task through the checkbox of its row: the panel and the figures follow', async () => {
    const user = userEvent.setup()
    render(<Uebersicht />)
    const open = openOf('clients')
    const first = listEntries(panel('Heute fällig'))[0]!
    await user.click(within(first).getByRole('checkbox'))
    expect(listEntries(panel('Heute fällig'))).toHaveLength(open.filter(task => dueIn(task, -1000, 0)).length - 1)
    expect(figure('Offen')).toHaveTextContent(`Offen${open.length - 1}Aufgaben`)
    expect(areaTile('Kundenarbeit')).toHaveTextContent(`${open.length - 1} offen`)
  })

  it('keeps fields and data free of React', () => {
    for (const file of ['fields.ts', 'data.ts']) expectDataOnly(`src/examples/uebersicht/${file}`)
  })

  it('holds no list mechanics of its own', () => {
    // `context` is the area the overview shows, which a route names in an application; `tasks` are the tasks of the example.
    expectNoOwnMechanics('src/examples/uebersicht', 'Uebersicht.tsx', ['context', 'tasks'])
  })
})
