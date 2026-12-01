// The toolbar by the roles of the collection's fields and the groups of its defaults: quick filters in groups without
// a visible caption, the chips of a due date and of a priority on the pressure scale, the choice of one context with its tile, and the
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
  it('shows the groups of quick filters by proximity, named for assistive technology only, a hairline beside each group', () => {
    render(<TodoToolbar />)
    const groups = [...document.querySelectorAll<HTMLElement>('[data-slot="quick-filter-group"]')]
    expect(groups.map(group => group.getAttribute('aria-label'))).toEqual(['When', 'Important'])
    expect(groups.map(group => group.querySelector('[data-slot="quick-filter-caption"]'))).toEqual([null, null])
    expect(groups[0]).toHaveClass('gap-[5px]')
    expect(screen.queryByText('When')).toBeNull()
    // Context, When, Important and the toggle of no group: a hairline before each group and after the last one.
    const items = [...document.querySelectorAll<HTMLElement>('[data-overflow-item]')]
    expect(items.map(item => item.querySelector(':scope > [data-slot="quick-filter-separator"]') !== null)).toEqual([false, true, true, true])
  })

  it('offers a due date as chips for late, today and this week, on the pressure scale and without a number', async () => {
    const user = userEvent.setup()
    render(<TodoToolbar />)
    const late = chip('Due', 'Overdue')
    expect(late).toHaveAttribute('data-pressure', '1')
    expect(late).toHaveAccessibleName('Overdue')
    expect(late.querySelector('[data-slot="count"]')).toBeNull()
    expect(late.querySelector('[data-slot="option-icon"]')).toHaveClass('text-pressure-1')
    expect(chip('Due', 'Today')).toHaveAttribute('data-pressure', '2')
    expect(chip('Due', 'This week')).not.toHaveAttribute('data-pressure')
    await user.click(late)
    expect(chip('Due', 'Overdue')).toHaveAttribute('aria-pressed', 'true')
    expect(chip('Due', 'Overdue')).toHaveClass('state-tinted', 'aria-pressed:tint-pressure-1')
  })

  it('offers a priority as chips with the dot of each pressure and the number of rows, the word as tooltip and name, coloured once pressed, and dims a chip without rows', async () => {
    const user = userEvent.setup()
    render(<TodoToolbar />)
    const high = chip('Priority', 'High')
    expect(high.querySelector('[data-slot="pressure-dot"]')).toHaveClass('bg-pressure-2')
    expect(high).toHaveAccessibleName('High, 2 rows')
    expect(high).toHaveAttribute('title', 'High')
    expect(high.querySelector('[data-slot="label"]')).toBeNull()
    expect(high.querySelector('[data-slot="count"]')).toHaveTextContent('2')
    expect(chip('Priority', 'Normal')).toHaveAttribute('data-empty', 'true')
    expect(high).not.toHaveAttribute('data-empty')
    await user.click(high)
    expect(chip('Priority', 'High')).toHaveClass('state-tinted', 'aria-pressed:tint-pressure-2')
  })

  it('chooses one context through a pill that leads with its tile; the frame stays neutral', async () => {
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
    // Among the quiet chips of the row the tile stands before the name, not flush with the pill's edge.
    expect(chosen.querySelector('[data-slot="context-tile"]')).toHaveClass('size-5.5', 'rounded-full')
    expect(chosen).toHaveClass('border-transparent', 'bg-transparent')
    expect(toolbar).toHaveClass('surface-card')
    expect(toolbar).not.toHaveClass('edge-tinted')
  })

  it('keeps the frame neutral while several contexts or none are chosen', () => {
    render(<TodoToolbar options={{defaultSnapshot: {view: null, state: {filters: [{field: 'context', operator: 'notIn', values: ['home']}]}}}} />)
    expect(document.querySelector('[data-slot="toolbar"]')).not.toHaveClass('edge-tinted')
  })

  it('keeps grouped quick filters to one row, and moves what does not fit from the end into "More filters"', () => {
    const restore = mockLayout({containerWidth: 330, itemWidth: 150})
    try {
      render(<TodoToolbar />)
      // Room for one unit of 150 px beside the menu of 60: the groups stand as wholes, the others move.
      expect(document.querySelectorAll('[data-overflow-item]')).toHaveLength(1)
      expect(filters().getByRole('button', {name: 'More filters'})).toBeInTheDocument()
      expect(screen.getByRole('group', {name: 'Filters'})).not.toHaveClass('flex-wrap')
      expect(document.querySelector('[data-slot="toolbar-row"]')).toHaveClass('items-center')
    } finally {
      restore()
    }
  })

  it('puts a hairline between the groups, outside the flow, in the middle of the 16 px between them', () => {
    render(<TodoToolbar />)
    const items = [...document.querySelectorAll<HTMLElement>('[data-overflow-item]')]
    const separator = items[2]!.querySelector('[data-slot="quick-filter-separator"]')!
    expect(separator).toHaveClass('absolute', '-left-2')
    expect(screen.getByRole('group', {name: 'Filters'})).toHaveClass('gap-x-4')
  })

  it('renders every hairline before the layout is read', () => {
    render(<TodoToolbar />)
    const items = [...document.querySelectorAll<HTMLElement>('[data-overflow-item]')]
    expect(items.some(item => item.hasAttribute('data-row-start'))).toBe(false)
    expect(items.slice(1).every(item => item.querySelector('[data-slot="quick-filter-separator"]') !== null)).toBe(true)
  })

  it('moves a group into "More filters" as a whole, under its caption, once the row has no room for it', async () => {
    const restore = mockLayout({containerWidth: 330, itemWidth: 200})
    try {
      const user = userEvent.setup()
      render(<TodoToolbar />)
      expect(document.querySelectorAll('[data-overflow-item]')).toHaveLength(1)
      await user.click(filters().getByRole('button', {name: 'More filters'}))
      const more = await screen.findByRole('dialog', {name: 'More filters'})
      const groups = [...more.querySelectorAll<HTMLElement>('[data-slot="quick-filter-group"]')]
      expect(groups.map(group => group.getAttribute('aria-label'))).toEqual(['When', 'Important'])
      expect(groups.map(group => group.querySelector('[data-slot="quick-filter-caption"]')?.textContent)).toEqual(['When', 'Important'])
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
