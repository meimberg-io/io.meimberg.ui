// The toolbar by the roles of the collection's fields and the groups of its defaults: quick filters under captions,
// the chips of a due date and of a priority on the pressure scale, the choice of one context with its tile, and the
// frame in the colour of the context the collection is filtered to.

import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {CollectionProvider} from '../hooks/collection-context'
import {useCollection, type UseCollectionOptions} from '../hooks/use-collection'
import {axeFindings} from '../internal/axe'
import {mockLayout} from '../internal/collection/test-harness'
import type {CollectionDefaults} from '../lib/collection'
import {defineFields} from '../lib/fields'
import {Toolbar} from './Toolbar'

const isMobile = vi.hoisted(() => ({value: false}))
vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => isMobile.value}))

beforeEach(() => {
  isMobile.value = false
})

interface Todo {
  id: string
  title: string
  priority: 'p1' | 'p2' | 'p3' | 'p4'
  due: string | null
  context: 'office' | 'home' | 'club'
  waiting: boolean
}

const TODAY = new Date(2026, 10, 25)

const fields = defineFields<Todo>([
  {id: 'title', label: 'Title', type: 'text', primary: true},
  {
    id: 'priority',
    label: 'Priority',
    type: 'select',
    role: 'priority',
    options: [
      {value: 'p1', label: 'Urgent', pressure: 1},
      {value: 'p2', label: 'High', pressure: 2},
      {value: 'p3', label: 'Normal', pressure: 3},
      {value: 'p4', label: 'Low', pressure: 4},
    ],
  },
  {id: 'due', label: 'Due', type: 'date', role: 'due', groupBy: 'due'},
  {
    id: 'context',
    label: 'Context',
    type: 'select',
    role: 'context',
    maxValues: 1,
    options: [
      {value: 'office', label: 'Office', tint: 'teal'},
      {value: 'home', label: 'Home', tint: 'plum'},
      {value: 'club', label: 'Club', tint: 'violet'},
    ],
  },
  {id: 'waiting', label: 'Waiting', type: 'boolean'},
])

const todos: Todo[] = [
  {id: '1', title: 'Prepare the offer', priority: 'p1', due: '2026-11-23', context: 'office', waiting: false},
  {id: '2', title: 'Send the minutes', priority: 'p2', due: '2026-11-25', context: 'home', waiting: false},
  {id: '3', title: 'Order drinks', priority: 'p2', due: '2026-11-27', context: 'home', waiting: true},
  {id: '4', title: 'Collect ideas', priority: 'p4', due: null, context: 'office', waiting: false},
]

const defaults: CollectionDefaults = {
  pinnedFilters: ['context', 'due', 'priority', 'waiting'],
  quickFilterGroups: [
    {label: 'When', fields: ['due']},
    {label: 'Important', fields: ['priority']},
  ],
}

function TodoToolbar({options}: {options?: Partial<UseCollectionOptions<Todo>>}) {
  const collection = useCollection<Todo>({id: 'todos', fields, rows: todos, getRowId: todo => todo.id, today: TODAY, defaults, filterCounts: true, ...options})
  return (
    <CollectionProvider collection={collection}>
      <Toolbar />
    </CollectionProvider>
  )
}

const filters = () => within(screen.getByRole('group', {name: 'Filters'}))
const chip = (group: string, label: string) => within(filters().getByRole('group', {name: group})).getByRole('button', {name: new RegExp(`^${label}`)})

describe('Toolbar by the roles of its fields', () => {
  it('shows the groups of quick filters under their captions, a hairline beside each group', () => {
    render(<TodoToolbar />)
    const groups = [...document.querySelectorAll<HTMLElement>('[data-slot="quick-filter-group"]')]
    expect(groups.map(group => group.getAttribute('aria-label'))).toEqual(['When', 'Important'])
    expect(groups.map(group => group.querySelector('[data-slot="quick-filter-caption"]'))).toEqual([expect.any(HTMLElement), expect.any(HTMLElement)])
    expect(groups[0]!.querySelector('[data-slot="quick-filter-caption"]')).toHaveClass('eyebrow', 'text-muted-foreground')
    // Context, When, Important and the toggle of no group: a hairline before each group and after the last one.
    const items = [...document.querySelectorAll<HTMLElement>('[data-overflow-item]')]
    expect(items.map(item => item.querySelector(':scope > [data-slot="quick-filter-separator"]') !== null)).toEqual([false, true, true, true])
  })

  it('offers a due date as chips for late, today and this week, on the pressure scale and with their numbers', async () => {
    const user = userEvent.setup()
    render(<TodoToolbar />)
    const late = chip('Due', 'Overdue')
    expect(late).toHaveAttribute('data-pressure', '1')
    expect(late).toHaveAccessibleName('Overdue, 1 row')
    expect(late.querySelector('[data-slot="option-icon"]')).toHaveClass('text-pressure-1')
    expect(chip('Due', 'Today')).toHaveAttribute('data-pressure', '2')
    expect(chip('Due', 'This week')).not.toHaveAttribute('data-pressure')
    await user.click(late)
    expect(chip('Due', 'Overdue')).toHaveAttribute('aria-pressed', 'true')
    expect(chip('Due', 'Overdue')).toHaveClass('state-tinted', 'aria-pressed:tint-pressure-1')
  })

  it('offers a priority as chips with the dot of each pressure, coloured once pressed, and dims a chip without rows', async () => {
    const user = userEvent.setup()
    render(<TodoToolbar />)
    const high = chip('Priority', 'High')
    expect(high.querySelector('[data-slot="pressure-dot"]')).toHaveClass('bg-pressure-2')
    expect(high).toHaveAccessibleName('High, 2 rows')
    expect(chip('Priority', 'Normal')).toHaveAttribute('data-empty', 'true')
    expect(high).not.toHaveAttribute('data-empty')
    await user.click(high)
    expect(chip('Priority', 'High')).toHaveClass('state-tinted', 'aria-pressed:tint-pressure-2')
  })

  it('chooses one context through a pill that leads with its tile; the frame takes the colour of the context', async () => {
    const user = userEvent.setup()
    render(<TodoToolbar />)
    const toolbar = document.querySelector<HTMLElement>('[data-slot="toolbar"]')!
    expect(toolbar).toHaveClass('surface-card')
    expect(toolbar).not.toHaveClass('edge-tinted')
    const pill = filters().getByRole('button', {name: 'Context'})
    expect(pill.querySelector('[data-slot="all-contexts"]')).not.toBeNull()

    await user.click(pill)
    const menu = await screen.findByRole('menu', {name: 'Context'})
    const items = within(menu).getAllByRole('menuitemradio')
    expect(items[0]!.querySelector('[data-slot="all-contexts"]')).not.toBeNull()
    expect(items.slice(1).map(item => item.querySelector('[data-slot="context-tile"]')?.getAttribute('data-tint'))).toEqual(['teal', 'plum', 'violet'])
    expect(within(menu).getByRole('menuitemradio', {name: 'Office, 2 rows'})).toHaveAttribute('aria-checked', 'false')
    await user.click(within(menu).getByRole('menuitemradio', {name: /^Home/}))

    const chosen = filters().getByRole('button', {name: 'Context: Home'})
    expect(chosen.querySelector('[data-slot="context-tile"]')).toHaveAttribute('data-tint', 'plum')
    expect(chosen.querySelector('[data-slot="context-tile"]')).toHaveClass('self-stretch', 'rounded-none')
    expect(toolbar).toHaveClass('surface-card', 'edge-tinted', 'tint-context-plum')
  })

  it('keeps the frame neutral while several contexts or none are chosen', () => {
    render(<TodoToolbar options={{defaultSnapshot: {view: null, state: {filters: [{field: 'context', operator: 'notIn', values: ['home']}]}}}} />)
    expect(document.querySelector('[data-slot="toolbar"]')).not.toHaveClass('edge-tinted')
  })

  it('lets grouped quick filters take a second row before any of them moves into "More filters"', () => {
    const restore = mockLayout({containerWidth: 330, itemWidth: 150})
    try {
      render(<TodoToolbar />)
      expect(document.querySelectorAll('[data-overflow-item]')).toHaveLength(4)
      expect(filters().queryByRole('button', {name: /^More filters/})).toBeNull()
      expect(screen.getByRole('group', {name: 'Filters'})).toHaveClass('flex-wrap')
      // Filter menu, display and search keep the top of the first row.
      expect(document.querySelector('[data-slot="toolbar"]')).toHaveClass('items-start')
    } finally {
      restore()
    }
  })

  it('hides the hairline of a group that begins the second row, and keeps it between neighbours of one row', () => {
    const restore = mockLayout({containerWidth: 330, itemWidth: 150})
    // The first two units stand in the first row, the others in the second.
    const top = vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) {
      return Number(this.dataset.overflowItem ?? 0) >= 2 ? 34 : 0
    })
    try {
      render(<TodoToolbar />)
      const items = [...document.querySelectorAll<HTMLElement>('[data-overflow-item]')]
      expect(items.map(item => item.hasAttribute('data-row-start'))).toEqual([false, false, true, false])
      const separator = (item: HTMLElement) => item.querySelector('[data-slot="quick-filter-separator"]')!
      // Outside the flow in the middle of the gap, hidden by the mark: nothing measured moves.
      expect(separator(items[2]!)).toHaveClass('absolute', '-left-2', 'group-data-[row-start]/unit:hidden')
      expect(items[2]).toHaveClass('group/unit', 'relative')
      // Between groups the gap is wider than between the chips of a group.
      expect(screen.getByRole('group', {name: 'Filters'})).toHaveClass('gap-x-4')
      expect(items[1]!.hasAttribute('data-row-start')).toBe(false)
    } finally {
      top.mockRestore()
      restore()
    }
  })

  it('renders every hairline before the layout is read', () => {
    render(<TodoToolbar />)
    const items = [...document.querySelectorAll<HTMLElement>('[data-overflow-item]')]
    expect(items.some(item => item.hasAttribute('data-row-start'))).toBe(false)
    expect(items.slice(1).every(item => item.querySelector('[data-slot="quick-filter-separator"]') !== null)).toBe(true)
  })

  it('moves a group into "More filters" as a whole, under its caption, once two rows are not enough', async () => {
    const restore = mockLayout({containerWidth: 330, itemWidth: 200})
    try {
      const user = userEvent.setup()
      render(<TodoToolbar />)
      expect(document.querySelectorAll('[data-overflow-item]')).toHaveLength(1)
      await user.click(filters().getByRole('button', {name: 'More filters'}))
      const more = await screen.findByRole('dialog', {name: 'More filters'})
      const groups = [...more.querySelectorAll<HTMLElement>('[data-slot="quick-filter-group"]')]
      expect(groups.map(group => group.getAttribute('aria-label'))).toEqual(['When', 'Important'])
      expect(within(groups[1]!).getByRole('group', {name: 'Priority'})).toBeInTheDocument()
      expect(within(more).getByRole('group', {name: 'Waiting'})).toBeInTheDocument()
    } finally {
      restore()
    }
  })

  it('passes axe with its groups and chips', async () => {
    const {container} = render(<TodoToolbar />)
    expect(await axeFindings(container)).toEqual([])
  })
})
