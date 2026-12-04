import {readFileSync} from 'node:fs'
import path from 'node:path'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {CONTEXTS, contextOf} from '../contexts'
import {daysUntil} from '../due'
import {expectDataOnly, expectNoOwnMechanics, footerCount, listEntries, listGroupLabels, toolbar} from '../test-support'
import {Aufgabenliste} from './Aufgabenliste'
import {tasks} from './data'
import {GOALS, LISTS, PRIORITY_OPTIONS, type Task} from './fields'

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
/** A chip of a pinned filter; the chips of the priority name their row count, the chips of the due date have none. */
const chip = (field: string, label: string) => within(toolbar().getByRole('group', {name: field})).getByRole('button', {name: new RegExp(`^${label}(, |$)`)})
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
    const counts = [current, open.filter(task => dueWithin(task, 0)), open.filter(task => task.waiting), open, tasks.filter(task => task.done)].map(rows => rows.length)
    expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual(
      ['Aktuell', 'Heute', 'Warten', 'Alle', 'Erledigt'].map((label, index) => `${label}${counts[index]}, ${counts[index]} Zeilen`),
    )
    expect(viewTab('Aktuell')).toHaveAttribute('aria-selected', 'true')
    expect(listEntries()).toHaveLength(current.length)
    expect(footerCount()).toBe(`${current.length} von 50 Zeilen`)
    expect(listGroupLabels()).toEqual(dueGroups(current))
    expect(listGroupLabels()[0]).toBe('Überfällig')
    expect(document.querySelector('[data-view-type]')).toHaveAttribute('data-view-type', 'list')
  })

  it('counts the open tasks in the header line', () => {
    render(<Aufgabenliste />)
    const header = screen.getByRole('heading', {level: 1, name: 'Aufgaben'}).parentElement!
    expect(header).toHaveTextContent(`${open.length} offen`)
    expect(header).toHaveTextContent(`${open.filter(task => dueWithin(task, -1)).length} überfällig`)
  })

  it('keeps what a shipped view stands for out of the filter card: no pressed chip, no switch, the secondary area closed', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    const secondary = document.querySelector<HTMLElement>('[data-slot="toolbar"] [data-slot="card-secondary"]')!
    for (const view of ['Aktuell', 'Warten', 'Erledigt']) {
      await user.click(viewTab(view))
      expect(secondary).toHaveAttribute('data-state', 'closed')
      expect(toolbar().queryByRole('group', {name: 'Umfang'})).toBeNull()
      expect(toolbar().queryAllByRole('button', {pressed: true})).toEqual([])
    }
  })

  it('offers no generic filter menu: the pinned quick filters reach every filter that matters', () => {
    render(<Aufgabenliste />)
    expect(toolbar().queryByRole('button', {name: /^Filter/})).toBeNull()
  })

  it('has the views with their numbers at the left and the grouping at the right, above the filter card', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    const bar = document.querySelector<HTMLElement>('[data-slot="view-bar"]')!
    expect([...bar.children].map(part => part.getAttribute('data-slot'))).toEqual(['view-tabs', 'view-settings'])
    expect(bar.compareDocumentPosition(document.querySelector('[data-slot="toolbar"]')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    const grouping = within(bar).getByRole('radiogroup', {name: 'Gruppierung'})
    expect(within(grouping).getAllByRole('radio').map(radio => radio.getAttribute('aria-label'))).toEqual(['Keine', 'Pro Kontext', 'Pro Bucket', 'Pro Priorität', 'Pro Fälligkeit'])
    expect(within(grouping).getByRole('radio', {name: 'Pro Fälligkeit'})).toHaveAttribute('aria-checked', 'true')
    await user.click(within(grouping).getByRole('radio', {name: 'Pro Priorität'}))
    expect(listGroupLabels()).toEqual(PRIORITY_OPTIONS.filter(option => current.some(task => task.priority === option.value)).map(option => option.label))
    await user.click(within(grouping).getByRole('radio', {name: 'Keine'}))
    expect(listGroupLabels()).toEqual([])
    expect(listEntries()).toHaveLength(current.length)
  })

  it('leaves the grouping out of the display menu, which keeps the sorting', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    const bar = document.querySelector<HTMLElement>('[data-slot="view-bar"]')!
    await user.click(within(bar).getByRole('button', {name: 'Anzeige'}))
    const menu = await screen.findByRole('dialog', {name: 'Anzeige'})
    expect(within(menu).queryByText('Gruppierung')).toBeNull()
    expect(within(menu).getByText('Sortierung')).toBeInTheDocument()
  })

  it('shows the tags that are chosen beside their pill, in the colour of their vocabulary, and removes them there', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    await user.click(toolbar().getByRole('button', {name: 'Tags'}))
    await user.click(await screen.findByRole('button', {name: 'Anruf'}))
    await user.click(await screen.findByRole('button', {name: 'Kurz'}))
    await user.keyboard('{Escape}')
    const beside = document.querySelector<HTMLElement>('[data-slot="toolbar"] [data-slot="filter-tags"]')!
    const tags = [...beside.querySelectorAll<HTMLElement>('[data-slot="tag"]')]
    expect(tags.map(tag => [tag.textContent, tag.getAttribute('data-tint')])).toEqual([['Anruf', 'sky'], ['Kurz', 'sand']])
    const called = current.filter(task => task.tags.includes('call') || task.tags.includes('quick')).length
    expect(listEntries()).toHaveLength(called)
    await user.click(within(beside).getByRole('button', {name: 'Anruf entfernen'}))
    expect([...beside.querySelectorAll('[data-slot="tag"]')].map(tag => tag.textContent)).toEqual(['Kurz'])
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

    // The finished tasks, struck through.
    await user.click(viewTab('Erledigt'))
    const finished = listEntries()
    expect(finished).toHaveLength(tasks.filter(task => task.done).length)
    expect(finished.every(entry => entry.hasAttribute('data-done'))).toBe(true)
    expect(finished[0]!.querySelector('[data-slot="row-title"]')).toHaveClass('line-through')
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
    expect(toolbar().getByRole('button', {name: 'Kontext: Vertrieb'})).toBeInTheDocument()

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

  it('narrows the view through the due date chips "Überfällig", "Heute" and "Woche"; overdue and a period are one condition', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    await user.click(viewTab('Alle'))
    // The chips of a due date show no number.
    expect(chip('Fälligkeit', 'Überfällig')).toHaveAccessibleName('Überfällig')
    await user.click(chip('Fälligkeit', 'Überfällig'))
    expect(listEntries()).toHaveLength(open.filter(task => dueWithin(task, -1)).length)
    await user.click(chip('Fälligkeit', 'Heute'))
    const pressedChips = () => ['Überfällig', 'Heute', 'Woche'].map(label => chip('Fälligkeit', label).getAttribute('aria-pressed'))
    expect(pressedChips()).toEqual(['true', 'true', 'false'])
    expect(listEntries()).toHaveLength(open.filter(task => dueWithin(task, 0)).length)
    // "Woche" is this week and takes the place of "Heute"; overdue stays beside it.
    await user.click(chip('Fälligkeit', 'Woche'))
    expect(pressedChips()).toEqual(['true', 'false', 'true'])
    // Every chip switches off, so the list returns to every open task.
    await user.click(chip('Fälligkeit', 'Woche'))
    await user.click(chip('Fälligkeit', 'Überfällig'))
    expect(pressedChips()).toEqual(['false', 'false', 'false'])
    expect(listEntries()).toHaveLength(open.length)
  })

  it('chooses one bucket at a time through the menu of its quick filter, each with its icon', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    await user.click(viewTab('Alle'))
    await user.click(toolbar().getByRole('button', {name: 'Bucket'}))
    const menu = await screen.findByRole('menu', {name: 'Bucket'})
    const items = within(menu).getAllByRole('menuitemradio')
    expect(items.map(item => item.textContent?.replace(/\d.*$/, ''))).toEqual(['Alle', ...LISTS.map(list => list.label)])
    expect(items.slice(1).every(item => item.querySelector('svg') !== null)).toBe(true)
    await user.click(within(menu).getByRole('menuitemradio', {name: /^Büro/}))
    expect(listEntries()).toHaveLength(open.filter(task => task.list === 'premises').length)
    expect(toolbar().getByRole('button', {name: 'Bucket: Büro'})).toBeInTheDocument()
  })

  it('lists the tags under the heads of their vocabularies', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    await user.click(toolbar().getByRole('button', {name: 'Tags'}))
    const picker = await screen.findByRole('dialog', {name: 'Tags'})
    expect([...picker.querySelectorAll('[role="presentation"]')].map(head => head.textContent)).toEqual(['Weg', 'Markierung'])
  })

  it('chooses one area at a time through the menu of its quick filter, with the tile of each area', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    await user.click(toolbar().getByRole('button', {name: 'Kontext'}))
    const menu = await screen.findByRole('menu', {name: 'Kontext'})
    // Each area with the number of tasks behind it.
    expect(within(menu).getAllByRole('menuitemradio').map(item => item.textContent?.replace(/\d.*$/, ''))).toEqual(['Alle', ...CONTEXTS.map(context => context.label)])
    const team = current.filter(task => task.context === 'team').length
    expect(within(menu).getByRole('menuitemradio', {name: `Team, ${team} ${team === 1 ? 'Zeile' : 'Zeilen'}`})).toBeInTheDocument()
    expect([...menu.querySelectorAll('[data-slot="context-tile"]')].map(tile => tile.getAttribute('data-tint'))).toEqual(CONTEXTS.map(context => context.tint))
    expect(menu.querySelector('[data-slot="all-contexts"]')).not.toBeNull()
    await user.click(within(menu).getByRole('menuitemradio', {name: /^Team/}))
    expect(listEntries()).toHaveLength(team)
    // The pill leads with the tile of the chosen area; the toolbar's edge stays neutral.
    const pill = toolbar().getByRole('button', {name: 'Kontext: Team'})
    expect(pill.querySelector('[data-slot="context-tile"]')).toHaveAttribute('data-tint', 'green')
    expect(document.querySelector('[data-slot="toolbar"]')).not.toHaveClass('edge-tinted')
    // A tile takes the place of the area the menu chose.
    await user.click(tile('Vertrieb'))
    expect(toolbar().getByRole('button', {name: 'Kontext: Vertrieb'})).toBeInTheDocument()
    expect(tile('Team')).toHaveAttribute('aria-pressed', 'false')
  })

  it('sets the late and today groups of the grouping by date on the band of their pressure, the others quiet', () => {
    render(<Aufgabenliste />)
    const headers = [...document.querySelectorAll<HTMLElement>('[data-slot="group-header"]')]
    const pressureOf = (label: string) => headers.find(header => header.querySelector('[data-slot="group-label"]')?.textContent === label)?.getAttribute('data-pressure')
    expect(pressureOf('Überfällig')).toBe('1')
    expect(pressureOf('Heute')).toBe('2')
    expect(pressureOf('Diese Woche')).toBeNull()
    expect(headers[0]).toHaveClass('bg-pressure-1-soft', 'text-pressure-1-text')
  })

  it('stands the quick filters in four groups by proximity, named for assistive technology and without a caption', () => {
    render(<Aufgabenliste />)
    const groups = [...document.querySelectorAll<HTMLElement>('[data-slot="quick-filter-group"]')]
    expect(groups.map(group => group.getAttribute('aria-label'))).toEqual(['Auswahl', 'Wichtig', 'Wann', 'Schlagwörter'])
    expect(groups.every(group => group.querySelector('[data-slot="quick-filter-caption"]') === null)).toBe(true)
    expect(within(groups[0]!).getAllByRole('button').map(button => button.getAttribute('aria-label') ?? button.textContent)).toEqual(['Kontext', 'Bucket'])
    expect(within(groups[1]!).getAllByRole('button').map(button => button.getAttribute('title'))).toEqual(PRIORITY_OPTIONS.map(option => option.label))
    expect(within(groups[2]!).getByRole('group', {name: 'Fälligkeit'})).toBeInTheDocument()
    expect(within(groups[3]!).getByRole('button', {name: 'Tags'})).toBeInTheDocument()
  })

  it('stands the priority as four chips with the dot and the number, the word as tooltip and name', () => {
    render(<Aufgabenliste />)
    for (const option of PRIORITY_OPTIONS) {
      const own = current.filter(task => task.priority === option.value).length
      const button = chip('Priorität', option.label)
      expect(button).toHaveAttribute('title', option.label)
      expect(button).toHaveAccessibleName(`${option.label}, ${own} ${own === 1 ? 'Zeile' : 'Zeilen'}`)
      expect(button.querySelector('[data-slot="pressure-dot"]')).not.toBeNull()
      expect(button).toHaveTextContent(String(own))
    }
  })

  it('searches', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    await user.click(toolbar().getByRole('button', {name: 'Suche'}))
    await user.type(screen.getByRole('textbox', {name: 'Aufgaben durchsuchen'}), current[0]!.title)
    await waitFor(() => expect(listEntries()).toHaveLength(1))
    expect(listEntries()[0]).toHaveTextContent(current[0]!.title)
  })

  it('finishes a task through the circle of its row, in the colour of its priority', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    const first = listEntries()[0]!
    const task = current.find(entry => first.textContent?.includes(entry.title))!
    const context = CONTEXTS.find(entry => entry.value === task.context)!
    const before = open.filter(entry => entry.context === task.context).length

    const circle = within(first).getByRole('checkbox', {name: task.title})
    // The circle carries the pressure of the priority, which it names in words.
    const priority = PRIORITY_OPTIONS.find(option => option.value === task.priority)!
    expect(circle).toHaveAttribute('data-pressure', String(priority.pressure))
    expect(circle).toHaveAccessibleDescription(`${priority.label}, Offen`)
    // The tile of the area stands at the end of the row.
    expect(first.querySelector('[data-slot="row-context"] [data-slot="context-tile"]')).toHaveAttribute('data-tint', context.tint)
    await user.click(circle)
    await waitFor(() => expect(listEntries()).toHaveLength(current.length - 1))
    expect(tile(context.label)).toHaveTextContent(`${context.label}${before - 1}`)
  })

  it('creates a task in the dialog and checks it before it saves', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    await user.click(screen.getByRole('button', {name: 'Neue Aufgabe'}))
    const dialog = await screen.findByRole('dialog', {name: 'Aufgabe anlegen'})
    expect(within(dialog).queryByRole('button', {name: 'In Bucket verschieben'})).toBeNull()

    await user.click(within(dialog).getByRole('button', {name: 'Anlegen'}))
    expect(await within(dialog).findAllByText('Gib einen Titel ein.')).not.toHaveLength(0)
    expect(screen.getByRole('dialog', {name: 'Aufgabe anlegen'})).toBeInTheDocument()

    await user.type(within(dialog).getByRole('textbox', {name: 'Titel'}), 'Blumen für den Empfang bestellen')
    await user.click(within(dialog).getByRole('button', {name: 'Wartet'}))
    await user.click(within(dialog).getByRole('button', {name: 'Anlegen'}))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    await user.click(viewTab('Warten'))
    expect(screen.getByText('Blumen für den Empfang bestellen')).toBeInTheDocument()
    await user.click(viewTab('Alle'))
    expect(footerCount()).toBe(`${open.length + 1} von ${tasks.length + 1} Zeilen`)
  })

  it('edits a task from the menu of its row and saves it explicitly', async () => {
    const user = userEvent.setup()
    render(<Aufgabenliste />)
    const first = listEntries()[0]!
    const task = current.find(entry => first.textContent?.includes(entry.title))!
    await user.click(within(first).getByRole('button', {name: 'Weitere Aktionen'}))
    await user.click(await screen.findByRole('menuitem', {name: 'Bearbeiten'}))
    const dialog = await screen.findByRole('dialog', {name: task.title})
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
    const dialog = await screen.findByRole('dialog', {name: tasks[2]!.title})
    expect(within(dialog).getByRole('textbox', {name: 'Titel'})).toHaveValue(tasks[2]!.title)
  })

  describe('the task dialog', () => {
    const edited = tasks.find(task => task.id === 'task-33')!
    const openDialog = async () => {
      render(<Aufgabenliste dialog={{kind: 'edit', id: edited.id}} />)
      return within(await screen.findByRole('dialog', {name: edited.title}))
    }

    it('shows the area in its head, the two formatted texts, area and goal, and the property row of chips', async () => {
      const dialog = await openDialog()
      expect(document.querySelector('[data-slot="header-end"]')).toHaveTextContent(contextOf(edited.context).label)
      const texts = Array.from(document.querySelectorAll<HTMLElement>('[data-slot="form-dialog-body"] label')).map(label => label.textContent)
      expect(texts.slice(0, 5)).toEqual(['Titel', 'Beschreibung', 'Eigene Notiz', 'Kontext', 'Ziel'])
      expect(dialog.getByRole('combobox', {name: 'Ziel'})).toHaveTextContent(GOALS.find(goal => goal.value === edited.goal)!.label)

      const chips = document.querySelector<HTMLElement>('[data-layout="chips"]')!
      expect(within(chips).getByRole('button', {name: 'Erledigt'})).toBeInTheDocument()
      expect(within(chips).getByRole('button', {name: /^Priorität/})).toBeInTheDocument()
      expect(within(chips).getByRole('button', {name: 'Wartet'})).toBeInTheDocument()
      // The tags stand as tags beside the dashed chip that adds them, as high as the chips around; the list reads as a chip.
      // Its name starts with what it shows, then the field and its values.
      const tags = within(chips).getByRole('button', {name: /, Tags(: |$)/})
      expect(tags).toHaveClass('h-6.5', 'border-dashed')
      const list = LISTS.find(entry => entry.value === edited.list)!.label
      expect(within(chips).getByText(list).closest('[data-slot="field-chip-value"]')).not.toBeNull()
      expect(within(chips).queryByRole('button', {name: new RegExp(list)})).toBeNull()
    })

    it('clears the goal with the button beside its field', async () => {
      const user = userEvent.setup()
      const dialog = await openDialog()
      const goal = dialog.getByRole('combobox', {name: 'Ziel'})
      expect(goal.closest('[data-slot="field-input"]')!.querySelector('button[aria-label="Leeren"]')).toBeNull()
      const actions = goal.closest('[data-slot="record-field"]')!.querySelector<HTMLElement>('[data-slot="field-actions"]')!
      await user.click(within(actions).getByRole('button', {name: 'Leeren'}))
      expect(dialog.getByRole('combobox', {name: 'Ziel'})).toHaveTextContent('Ohne Ziel')
    })

    it('names in its head the area the form holds, also for a new task and after a change (gap 84)', async () => {
      const user = userEvent.setup()
      render(<Aufgabenliste dialog={{kind: 'new'}} />)
      const dialog = within(await screen.findByRole('dialog', {name: 'Aufgabe anlegen'}))
      const head = () => document.querySelector<HTMLElement>('[data-slot="header-end"]')!
      expect(head()).toHaveTextContent('Kundenarbeit')
      await user.click(dialog.getByRole('combobox', {name: 'Kontext'}))
      await user.click(await screen.findByRole('option', {name: 'Team'}))
      expect(head()).toHaveTextContent('Team')
    })

    it('offers the goals of the chosen area and clears the goal when the area changes', async () => {
      const user = userEvent.setup()
      const dialog = await openDialog()
      await user.click(dialog.getByRole('combobox', {name: 'Ziel'}))
      const own = GOALS.filter(goal => goal.context === edited.context).map(goal => goal.label)
      expect((await screen.findAllByRole('option')).map(option => option.textContent)).toEqual(own)
      await user.keyboard('{Escape}')

      await user.click(dialog.getByRole('combobox', {name: 'Kontext'}))
      await user.click(await screen.findByRole('option', {name: 'Team'}))
      expect(dialog.getByRole('combobox', {name: 'Ziel'})).toHaveTextContent('Ohne Ziel')
      expect(dialog.getByText('Geleert, weil sich Kontext geändert hat')).toBeInTheDocument()
      await user.click(dialog.getByRole('combobox', {name: 'Ziel'}))
      expect((await screen.findAllByRole('option')).map(option => option.textContent)).toEqual(GOALS.filter(goal => goal.context === 'team').map(goal => goal.label))
    })

    it('saves the task once the change of the area has cleared its goal', async () => {
      const user = userEvent.setup()
      const dialog = await openDialog()
      await user.click(dialog.getByRole('combobox', {name: 'Kontext'}))
      await user.click(await screen.findByRole('option', {name: 'Team'}))
      await user.click(dialog.getByRole('button', {name: 'Speichern'}))
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    })

    it('offers the priorities with the dot of their tone and clears the date from its chip', async () => {
      const user = userEvent.setup()
      await openDialog()
      const chips = within(document.querySelector<HTMLElement>('[data-layout="chips"]')!)
      await user.click(chips.getByRole('button', {name: /^Priorität/}))
      const options = within(await screen.findByRole('menu', {name: 'Priorität'})).getAllByRole('menuitemradio')
      expect(options.map(option => option.querySelector('.rounded-full') !== null)).toEqual(options.map(() => true))
      await user.keyboard('{Escape}')
      expect(edited.due).not.toBeNull()
      // The X of the date carries the label of the action clear, as at the field.
      await user.click(chips.getByRole('button', {name: 'Leeren'}))
      expect(chips.getByRole('button', {name: /^Fälligkeit/})).toHaveTextContent('Fälligkeit')
      expect(chips.queryByRole('button', {name: 'Leeren'})).toBeNull()
    })

    it('shows a refusal of the server at the field and in the overview and keeps the dialog open', async () => {
      const user = userEvent.setup()
      const dialog = await openDialog()
      const sibling = tasks.find(task => task.list === edited.list && task.id !== edited.id)!
      const title = dialog.getByRole('textbox', {name: 'Titel'})
      await user.clear(title)
      await user.type(title, sibling.title)
      await user.click(dialog.getByRole('button', {name: 'Speichern'}))
      const message = 'In diesem Bucket gibt es schon eine Aufgabe mit diesem Titel.'
      expect(await dialog.findByText(message)).toBeInTheDocument()
      expect(dialog.getByRole('button', {name: `Titel: ${message}`})).toBeInTheDocument()
      expect(dialog.getByRole('textbox', {name: 'Titel'})).toHaveValue(sibling.title)
      expect(dialog.getByRole('textbox', {name: 'Titel'})).toHaveFocus()
    })

    it('asks before it drops changes, and keeps the task as it was', async () => {
      const user = userEvent.setup()
      const dialog = await openDialog()
      await user.type(dialog.getByRole('textbox', {name: 'Titel'}), ' bis Freitag')
      await user.keyboard('{Escape}')
      const question = await screen.findByRole('alertdialog', {name: 'Änderungen verwerfen?'})
      await user.click(within(question).getByRole('button', {name: 'Verwerfen'}))
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      await user.click(viewTab('Alle'))
      expect(screen.getByText(edited.title)).toBeInTheDocument()
      expect(screen.queryByText(`${edited.title} bis Freitag`)).toBeNull()
    })

    it('moves the task into another list through the side action, which waits for unsaved changes', async () => {
      const user = userEvent.setup()
      const dialog = await openDialog()
      const move = () => dialog.getByRole('button', {name: 'In Bucket verschieben'})
      await user.type(dialog.getByRole('textbox', {name: 'Titel'}), '!')
      expect(move()).toBeDisabled()
      await user.type(dialog.getByRole('textbox', {name: 'Titel'}), '{Backspace}')
      expect(move()).toBeEnabled()

      await user.click(move())
      const input = within(await screen.findByRole('dialog', {name: 'In Bucket verschieben'}))
      await user.click(input.getByRole('combobox', {name: 'Kontext'}))
      await user.click(await screen.findByRole('option', {name: 'Team'}))
      await user.click(input.getByRole('combobox', {name: 'Bucket'}))
      await user.click(await screen.findByRole('option', {name: 'Weiterbildung'}))
      await user.click(input.getByRole('button', {name: 'Verschieben'}))
      await waitFor(() => expect(screen.queryByRole('dialog', {name: 'In Bucket verschieben'})).toBeNull())

      // The task dialog stays open on the moved task: its area changed and the goal of the old one went.
      const moved = screen.getByRole('dialog', {name: edited.title})
      expect(moved).toHaveTextContent('Team')
      expect(within(moved).getByRole('combobox', {name: 'Kontext'})).toHaveTextContent('Team')
      expect(within(moved).getByRole('combobox', {name: 'Ziel'})).toHaveTextContent('Ohne Ziel')
    })
  })

  it('keeps fields, views and data free of React, so a server imports them', () => {
    for (const file of ['fields.ts', 'views.ts', 'data.ts', 'form.ts']) expectDataOnly(`src/examples/aufgabenliste/${file}`)
  })

  it('holds no list or form mechanics of its own', () => {
    // `tasks` are the tasks of the example, which has no server; `dialog` says which dialog is open.
    expectNoOwnMechanics('src/examples/aufgabenliste', 'Aufgabenliste.tsx', ['tasks', 'dialog'])
    // The dialog keeps no state: values, checks, saving and the question before leaving are the form's.
    expectNoOwnMechanics('src/examples/aufgabenliste', 'TaskDialog.tsx', [])
    for (const file of ['Aufgabenliste.tsx', 'TaskDialog.tsx']) {
      const source = readFileSync(path.resolve(process.cwd(), 'src/examples/aufgabenliste', file), 'utf8')
      expect(source, file).not.toMatch(/react-hook-form|\buse(Form|Watch|Controller|Effect)\b|setFieldValue|submitDisabled|onSubmit=|useLeaveGuard|requestLeave/)
    }
    const dialog = readFileSync(path.resolve(process.cwd(), 'src/examples/aufgabenliste/TaskDialog.tsx'), 'utf8')
    expect(dialog).toMatch(/useRecordForm<[^>]*>\(/)
    expect(dialog).toMatch(/form=\{form\}/)
    expect(dialog).toMatch(/mode: 'explicit'/)
  })
})
