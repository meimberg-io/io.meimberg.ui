import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {CONTEXTS} from '../contexts'
import {daysUntil} from '../due'
import {expectDataOnly, expectNoOwnMechanics, footerCount, listEntries, listGroupLabels, toolbar} from '../test-support'
import {Aufgabenliste} from './Aufgabenliste'
import {tasks} from './data'
import type {Task} from './fields'

vi.mock('../../hooks/use-mobile', () => ({useIsMobile: () => false}))

// Today is a Wednesday: the week ends in four days, the next one in eleven.
const DUE_GROUPS: [string, (days: number | null) => boolean][] = [
  ['Überfällig', days => days !== null && days < 0],
  ['Heute', days => days === 0],
  ['Diese Woche', days => days !== null && days > 0 && days <= 4],
  ['Nächste Woche', days => days !== null && days > 4 && days <= 11],
  ['Später', days => days !== null && days > 11],
  ['Ohne Datum', days => days === null],
]
const dueGroups = (rows: Task[]) => DUE_GROUPS.filter(([, holds]) => rows.some(task => holds(daysUntil(task.due)))).map(([label]) => label)
const dueWithin = (task: Task, last: number) => task.due !== null && daysUntil(task.due)! <= last

const open = tasks.filter(task => !task.done)
const current = open.filter(task => !task.waiting && dueWithin(task, 4))
const viewTab = (label: string) => screen.getByRole('tab', {name: new RegExp(`^${label}, `)})
const chip = (field: string, label: string) => within(toolbar().getByRole('group', {name: field})).getByRole('button', {name: new RegExp(`^${label}, `)})
const tile = (name: string) => within(document.querySelector<HTMLElement>('[data-slot="intro"]')!).getByRole('button', {name: new RegExp(`^${name}`)})

beforeEach(() => {
  window.localStorage.clear()
})

describe('Aufgabenliste', () => {
  it('has 50 tasks with open, waiting and finished ones among them', () => {
    expect(tasks).toHaveLength(50)
    expect(new Set(tasks.map(task => task.id)).size).toBe(50)
    expect(tasks.some(task => task.done)).toBe(true)
    expect(tasks.some(task => task.waiting)).toBe(true)
    expect(current.length).toBeGreaterThan(10)
  })

  it('opens with the view "Aktuell" as a comfortable row list, grouped by how far the date is away', () => {
    render(<Aufgabenliste />)
    expect(screen.getByRole('heading', {level: 1, name: 'Aufgaben'})).toBeInTheDocument()
    const counts = [current, open.filter(task => dueWithin(task, 0)), open.filter(task => task.waiting), open].map(rows => rows.length)
    expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual(
      ['Aktuell', 'Heute', 'Warten', 'Alle'].map((label, index) => `${label}${counts[index]}, ${counts[index]} Zeilen`),
    )
    expect(viewTab('Aktuell')).toHaveAttribute('aria-selected', 'true')
    expect(listEntries()).toHaveLength(current.length)
    expect(footerCount()).toBe(`${current.length} von 50 Zeilen`)
    expect(listGroupLabels()).toEqual(dueGroups(current))
    expect(listGroupLabels()[0]).toBe('Überfällig')
    expect(document.querySelector('[data-slot="collection-list"]')).toHaveAttribute('data-density', 'comfortable')
    expect(document.querySelector('[data-view-type]')).toHaveAttribute('data-view-type', 'list')
  })

  it('counts the open tasks in the header line', () => {
    render(<Aufgabenliste />)
    const header = screen.getByRole('heading', {level: 1, name: 'Aufgaben'}).parentElement!
    expect(header).toHaveTextContent(`${open.length} offen`)
    expect(header).toHaveTextContent(`${open.filter(task => dueWithin(task, -1)).length} überfällig`)
  })

  it('reads a condition on a yes-or-no field as a sentence', () => {
    render(<Aufgabenliste />)
    expect(document.querySelector('[data-slot="filter-row"]')).toHaveTextContent('Wartet ist Nein')
  })

  it('applies the shipped views', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)

    await user.click(viewTab('Heute'))
    const today = open.filter(task => dueWithin(task, 0))
    expect(listEntries()).toHaveLength(today.length)
    expect(listGroupLabels()).toEqual(dueGroups(today))

    await user.click(viewTab('Warten'))
    const waiting = open.filter(task => task.waiting)
    expect(listEntries()).toHaveLength(waiting.length)
    expect(listGroupLabels()).toEqual(CONTEXTS.filter(context => waiting.some(task => task.context === context.value)).map(context => context.label))

    await user.click(viewTab('Alle'))
    expect(listEntries()).toHaveLength(open.length)
    expect(listGroupLabels()).toEqual(dueGroups(open))
  })

  it('shows one tile per area with the number of its open tasks and their spread over the priorities', () => {
    render(<Aufgabenliste />)
    for (const context of CONTEXTS) {
      const own = open.filter(task => task.context === context.value)
      expect(tile(context.label)).toHaveTextContent(`${context.label}${own.length}`)
      expect(tile(context.label)).toHaveTextContent(`Normal: ${own.filter(task => task.priority === 'p3').length}`)
    }
  })

  it('filters through a tile: the tile sets the area filter of the toolbar', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    await user.click(tile('Vertrieb'))
    const sales = current.filter(task => task.context === 'sales')
    expect(tile('Vertrieb')).toHaveAttribute('aria-pressed', 'true')
    expect(listEntries()).toHaveLength(sales.length)
    expect(toolbar().getByRole('button', {name: 'Bereich: Vertrieb'})).toBeInTheDocument()

    await user.click(tile('Vertrieb'))
    expect(tile('Vertrieb')).toHaveAttribute('aria-pressed', 'false')
    expect(listEntries()).toHaveLength(current.length)
  })

  it('filters through the chips of a pinned filter, each with the number of tasks behind it', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    const high = current.filter(task => task.priority === 'p2')
    expect(high.length).toBeGreaterThan(0)
    expect(chip('Priorität', 'Hoch')).toHaveAccessibleName(`Hoch, ${high.length} Zeilen`)
    await user.click(chip('Priorität', 'Hoch'))
    expect(chip('Priorität', 'Hoch')).toHaveAttribute('aria-pressed', 'true')
    expect(listEntries()).toHaveLength(high.length)
  })

  it('shows the date condition of a view as pressed chips: overdue and one period are one condition', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    const pressed = () => ['Überfällig', 'Heute', 'Diese Woche'].filter(label => chip('Termin', label).getAttribute('aria-pressed') === 'true')
    expect(pressed()).toEqual(['Überfällig', 'Diese Woche'])

    await user.click(viewTab('Heute'))
    expect(pressed()).toEqual(['Überfällig', 'Heute'])
    const overdue = open.filter(task => dueWithin(task, -1))
    expect(chip('Termin', 'Überfällig')).toHaveAccessibleName(`Überfällig, ${overdue.length} Zeilen`)

    await user.click(chip('Termin', 'Heute'))
    expect(pressed()).toEqual(['Überfällig'])
    expect(listEntries()).toHaveLength(overdue.length)

    // Without a chip the date falls back to the condition of the view.
    await user.click(chip('Termin', 'Überfällig'))
    expect(pressed()).toEqual(['Überfällig', 'Heute'])
    expect(listEntries()).toHaveLength(open.filter(task => dueWithin(task, 0)).length)
  })

  it('shows the open tasks of the view as the pressed chip "Nein", finished ones through "Ja", and returns to the view', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    expect(chip('Erledigt', 'Nein')).toHaveAttribute('aria-pressed', 'true')
    expect(chip('Erledigt', 'Ja')).toHaveAttribute('aria-pressed', 'false')

    await user.click(chip('Erledigt', 'Ja'))
    expect(chip('Erledigt', 'Ja')).toHaveAttribute('aria-pressed', 'true')
    expect(chip('Erledigt', 'Nein')).toHaveAttribute('aria-pressed', 'false')
    expect(listEntries().length).toBeGreaterThan(0)
    for (const entry of listEntries()) expect(within(entry).getByRole('checkbox')).toBeChecked()

    await user.click(chip('Erledigt', 'Ja'))
    expect(chip('Erledigt', 'Nein')).toHaveAttribute('aria-pressed', 'true')
    expect(listEntries()).toHaveLength(current.length)
  })

  it('describes each group of the grouping by date and counts its urgent and high tasks', () => {
    render(<Aufgabenliste />)
    const header = document.querySelector<HTMLElement>('[data-slot="group-header"]')!
    expect(header).toHaveTextContent('Überfällig')
    expect(header).toHaveTextContent('Der Termin ist verstrichen: erledigen oder neu planen.')
    const overdue = current.filter(task => dueWithin(task, -1))
    expect(header).toHaveTextContent(`${overdue.filter(task => task.priority === 'p1').length} dringend`)
  })

  it('searches', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    await user.type(toolbar().getByRole('textbox', {name: 'Aufgaben durchsuchen'}), current[0]!.title)
    await waitFor(() => expect(listEntries()).toHaveLength(1))
    expect(listEntries()[0]).toHaveTextContent(current[0]!.title)
  })

  it('finishes a task through the checkbox of its row', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    const first = listEntries()[0]!
    const task = current.find(entry => first.textContent?.includes(entry.title))!
    const context = CONTEXTS.find(entry => entry.value === task.context)!
    const before = open.filter(entry => entry.context === task.context).length

    await user.click(within(first).getByRole('checkbox', {name: `Erledigt: ${task.title}`}))
    expect(listEntries()).toHaveLength(current.length - 1)
    expect(tile(context.label)).toHaveTextContent(`${context.label}${before - 1}`)
  })

  it('creates a task in the dialog', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    await user.click(screen.getByRole('button', {name: 'Neue Aufgabe'}))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('button', {name: 'Anlegen'})).toBeDisabled()
    await user.type(within(dialog).getByRole('textbox', {name: 'Titel'}), 'Blumen für den Empfang bestellen')
    await user.click(within(dialog).getByRole('switch', {name: 'Wartet auf Antwort'}))
    await user.click(within(dialog).getByRole('button', {name: 'Anlegen'}))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    await user.click(viewTab('Warten'))
    expect(screen.getByText('Blumen für den Empfang bestellen')).toBeInTheDocument()
    await user.click(viewTab('Alle'))
    expect(footerCount()).toBe(`${open.length + 1} von 51 Zeilen`)
  })

  it('edits a task from the menu of its row', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    const first = listEntries()[0]!
    const task = current.find(entry => first.textContent?.includes(entry.title))!
    await user.click(within(first).getByRole('button', {name: 'Weitere Aktionen'}))
    await user.click(await screen.findByRole('menuitem', {name: 'Bearbeiten'}))
    const dialog = await screen.findByRole('dialog')
    const title = within(dialog).getByRole('textbox', {name: 'Titel'})
    expect(title).toHaveValue(task.title)
    await user.clear(title)
    await user.type(title, 'Geänderter Titel')
    await user.click(within(dialog).getByRole('button', {name: 'Speichern'}))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByText('Geänderter Titel')).toBeInTheDocument()
    expect(listEntries()).toHaveLength(current.length)
  })

  it('opens with a dialog when it is given one', async () => {
    render(<Aufgabenliste dialog={{kind: 'edit', id: tasks[2]!.id}} />)
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('textbox', {name: 'Titel'})).toHaveValue(tasks[2]!.title)
  })

  it('keeps fields, views and data free of React, so a server imports them', () => {
    for (const file of ['fields.ts', 'views.ts', 'data.ts']) expectDataOnly(`src/examples/aufgabenliste/${file}`)
  })

  it('holds no list mechanics of its own', () => {
    // `tasks` are the tasks of the example, which has no server; `dialog` says which dialog is open.
    expectNoOwnMechanics('src/examples/aufgabenliste', 'Aufgabenliste.tsx', ['tasks', 'dialog'])
  })
})
