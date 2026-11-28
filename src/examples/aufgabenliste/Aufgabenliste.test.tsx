import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {dueBucket} from '../due'
import {expectDataOnly, expectNoOwnMechanics, footerCount, listEntries, listGroupLabels, toolbar} from '../test-support'
import {Aufgabenliste} from './Aufgabenliste'
import {tasks} from './data'
import {CONTEXT_OPTIONS, DUE_OPTIONS, type Task} from './fields'

vi.mock('../../hooks/use-mobile', () => ({useIsMobile: () => false}))

const bucketIn = (task: Task, buckets: string[]) => buckets.includes(dueBucket(task.due))
const current = tasks.filter(task => !task.done && !task.waiting && bucketIn(task, ['overdue', 'today', 'thisWeek']))
const dueGroups = (rows: Task[]) => DUE_OPTIONS.filter(option => rows.some(task => dueBucket(task.due) === option.value)).map(option => option.label)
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

  it('opens with the view "Aktuell" as a comfortable row list, grouped by due date', () => {
    render(<Aufgabenliste />)
    expect(screen.getByRole('heading', {level: 1, name: 'Aufgaben'})).toBeInTheDocument()
    expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual(['Aktuell', 'Heute', 'Warten', 'Alle'])
    expect(screen.getByRole('tab', {name: 'Aktuell'})).toHaveAttribute('aria-selected', 'true')
    expect(listEntries()).toHaveLength(current.length)
    expect(footerCount()).toBe(`${current.length} von 50 Zeilen`)
    expect(listGroupLabels()).toEqual(dueGroups(current))
    expect(document.querySelector('[data-slot="collection-list"]')).toHaveAttribute('data-density', 'comfortable')
    expect(document.querySelector('[data-slot="content"]')).toHaveAttribute('data-view-type', 'list')
  })

  it('applies the shipped views', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)

    await user.click(screen.getByRole('tab', {name: 'Heute'}))
    const today = tasks.filter(task => !task.done && bucketIn(task, ['overdue', 'today']))
    expect(listEntries()).toHaveLength(today.length)
    expect(listGroupLabels()).toEqual(dueGroups(today))

    await user.click(screen.getByRole('tab', {name: 'Warten'}))
    const waiting = tasks.filter(task => !task.done && task.waiting)
    expect(listEntries()).toHaveLength(waiting.length)
    expect(listGroupLabels()).toEqual(CONTEXT_OPTIONS.filter(option => waiting.some(task => task.context === option.value)).map(option => option.label))

    await user.click(screen.getByRole('tab', {name: 'Alle'}))
    expect(listEntries()).toHaveLength(50)
    expect(footerCount()).toBe('50 Zeilen')
  })

  it('shows one tile per context with the number of its open tasks', () => {
    render(<Aufgabenliste />)
    for (const context of CONTEXT_OPTIONS) {
      const open = tasks.filter(task => !task.done && task.context === context.value)
      expect(tile(context.label)).toHaveTextContent(`${context.label}${open.length}`)
    }
  })

  it('filters through a tile: the tile sets the context filter of the toolbar', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    await user.click(tile('Vertrieb'))
    const sales = current.filter(task => task.context === 'sales')
    expect(tile('Vertrieb')).toHaveAttribute('aria-pressed', 'true')
    expect(listEntries()).toHaveLength(sales.length)
    expect(document.querySelector('[data-slot="filter-row"]')).toHaveTextContent('Kontext ist Vertrieb')
    expect(toolbar().getByRole('button', {name: 'Kontext: Vertrieb'})).toBeInTheDocument()

    await user.click(tile('Vertrieb'))
    expect(tile('Vertrieb')).toHaveAttribute('aria-pressed', 'false')
    expect(listEntries()).toHaveLength(current.length)
  })

  it('filters through a pinned filter of the toolbar', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    await user.click(toolbar().getByRole('button', {name: 'Priorität'}))
    const options = await screen.findByRole('group', {name: 'Priorität'})
    await user.click(within(options).getByRole('checkbox', {name: 'Hoch'}))
    const high = current.filter(task => task.priority === 'p2')
    expect(high.length).toBeGreaterThan(0)
    expect(listEntries()).toHaveLength(high.length)
  })

  it('searches', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    await user.type(toolbar().getByRole('textbox', {name: 'Aufgaben durchsuchen'}), current[0]!.title)
    await waitFor(() => expect(listEntries()).toHaveLength(1))
    expect(listEntries()[0]).toHaveTextContent(current[0]!.title)
  })

  it('finishes a task through the toggle of its row', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    const first = listEntries()[0]!
    const task = current.find(entry => first.textContent?.includes(entry.title))!
    const context = CONTEXT_OPTIONS.find(option => option.value === task.context)!
    const open = tasks.filter(entry => !entry.done && entry.context === task.context).length

    await user.click(within(first).getByRole('button', {name: 'Erledigen'}))
    expect(listEntries()).toHaveLength(current.length - 1)
    expect(tile(context.label)).toHaveTextContent(`${context.label}${open - 1}`)
  })

  it('creates a task in the dialog', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    await user.click(screen.getByRole('button', {name: 'Neue Aufgabe'}))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('button', {name: 'Anlegen'})).toBeDisabled()
    await user.type(within(dialog).getByRole('textbox', {name: 'Titel'}), 'Blumen für den Empfang bestellen')
    await user.click(within(dialog).getByRole('button', {name: 'Anlegen'}))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    await user.click(screen.getByRole('tab', {name: 'Alle'}))
    expect(footerCount()).toBe('51 Zeilen')
    expect(screen.getByText('Blumen für den Empfang bestellen')).toBeInTheDocument()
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
