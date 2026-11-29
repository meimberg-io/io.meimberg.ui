// What a list shows by the roles of its collection's fields: the circle that ticks a record off in the colour of its
// priority, the due date and the tile of the context in columns at the end, a finished record struck through, and
// group heads of a grouping by due date on the band of their pressure.

import {describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useState} from 'react'
import {CollectionProvider} from '../hooks/collection-context'
import {useCollection, type UseCollectionOptions} from '../hooks/use-collection'
import {axeFindings} from '../internal/axe'
import type {RowFormSpec} from '../internal/record-list/types'
import {defineFields} from '../lib/fields'
import {CollectionList} from './CollectionList'
import {CollectionTable} from './CollectionTable'
import {CollectionTiles} from './CollectionTiles'

interface Todo {
  id: string
  title: string
  priority: 'p1' | 'p2' | 'p3' | 'p4' | null
  due: string | null
  context: 'office' | 'home' | null
  done: boolean
}

const TODAY = new Date(2026, 10, 29)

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
    options: [
      {value: 'office', label: 'Office', tint: 'teal', initials: 'OF'},
      {value: 'home', label: 'Home', tint: 'plum'},
    ],
  },
  {id: 'done', label: 'Done', type: 'boolean', role: 'done', editable: true},
])

const todos: Todo[] = [
  {id: '1', title: 'Prepare the offer', priority: 'p1', due: '2026-11-27', context: 'office', done: false},
  {id: '2', title: 'Send the minutes', priority: 'p2', due: '2026-11-29', context: 'home', done: false},
  {id: '3', title: 'Collect ideas', priority: 'p4', due: null, context: null, done: false},
  {id: '4', title: 'Renew the licence', priority: 'p3', due: '2026-12-11', context: 'office', done: true},
]

interface ListProps {
  options?: Partial<UseCollectionOptions<Todo>>
  rowForm?: RowFormSpec<Todo>
  tiles?: boolean
}

function TodoList({options, rowForm, tiles = false}: ListProps) {
  const collection = useCollection<Todo>({id: 'todos', fields, rows: todos, getRowId: todo => todo.id, today: TODAY, ...options})
  return (
    <CollectionProvider collection={collection}>
      {tiles ? (
        <CollectionTiles<Todo> aria-label="Todos" renderTile={todo => ({title: todo.title})} rowForm={rowForm} />
      ) : (
        <CollectionList<Todo> aria-label="Todos" renderRow={todo => ({title: todo.title})} rowForm={rowForm} />
      )}
    </CollectionProvider>
  )
}

const entry = (title: string) => screen.getByText(title).closest<HTMLElement>('[role="listitem"]')!

describe('CollectionList by the roles of its fields', () => {
  it('leads each row with the circle in the pressure of its priority, a marker that only reads without a row form', () => {
    render(<TodoList />)
    const circle = entry('Prepare the offer').querySelector('[data-slot="priority-check"]')!
    expect(circle).toHaveAttribute('data-pressure', '1')
    expect(circle).toHaveAttribute('role', 'img')
    expect(circle).toHaveAccessibleName('Prepare the offer: Urgent, Open')
    expect(entry('Renew the licence').querySelector('[data-slot="priority-check"]')).toHaveAttribute('data-state', 'done')
    expect(screen.queryByRole('checkbox')).toBeNull()
  })

  it('ticks a record off through the row form: the circle saves the done field', async () => {
    const user = userEvent.setup()
    const save = vi.fn<RowFormSpec<Todo>['save']>(() => ({ok: true}))
    render(<TodoList rowForm={{save}} />)
    const circle = within(entry('Send the minutes')).getByRole('checkbox', {name: 'Send the minutes'})
    expect(circle).toHaveAttribute('aria-checked', 'false')
    expect(circle).toHaveAccessibleDescription('High, Open')
    await user.click(circle)
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1))
    expect(save.mock.calls[0]![0].id).toBe('2')
    expect(save.mock.calls[0]![1]).toMatchObject({name: 'done', value: true, previous: false})
    expect(circle).toHaveAttribute('aria-checked', 'true')
  })

  it('keeps the circle a marker where the done field is not editable', () => {
    const readOnly = fields.map(field => (field.id === 'done' ? {...field, editable: false} : field))
    render(<TodoList options={{fields: readOnly}} rowForm={{save: () => ({ok: true})}} />)
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(entry('Send the minutes').querySelector('[data-slot="priority-check"]')).toHaveAttribute('role', 'img')
  })

  it('shows the due date and the tile of the context in columns at the end; a missing value shows nothing', () => {
    render(<TodoList />)
    const late = entry('Prepare the offer')
    expect(late.querySelector('[data-slot="row-due"] [data-slot="due-label"]')).toHaveAttribute('data-status', 'late')
    expect(late.querySelector('[data-slot="row-due"]')).toHaveTextContent('2 days ago')
    const meta = late.querySelector('[data-slot="row-meta"]')!
    expect(meta.lastElementChild).toHaveAttribute('data-slot', 'row-context')
    expect(within(late).getByRole('img', {name: 'Office'})).toHaveAttribute('data-tint', 'teal')

    const quiet = entry('Collect ideas')
    expect(quiet.querySelector('[data-slot="row-due"]')).toBeEmptyDOMElement()
    expect(quiet.querySelector('[data-slot="row-context"]')).toBeEmptyDOMElement()
    expect(quiet.querySelector('[data-slot="row-meta"]')).not.toHaveTextContent('—')
  })

  it('strikes the title of a finished record through in the muted colour, without fading the row', () => {
    render(<TodoList />)
    const done = entry('Renew the licence')
    expect(done).toHaveAttribute('data-done', 'true')
    expect(done.className).not.toMatch(/(^| )opacity-/)
    expect(done.querySelector('[data-slot="row-title"]')).toHaveClass('line-through', 'text-muted-foreground')
    expect(entry('Collect ideas')).not.toHaveAttribute('data-done')
  })

  it('sets the head of the late and of today\'s group on the band of their pressure, the others quiet', () => {
    render(<TodoList options={{defaults: {grouping: 'due'}}} />)
    const headers = [...document.querySelectorAll<HTMLElement>('[data-slot="group-header"]')]
    const labels = headers.map(header => header.querySelector('[data-slot="group-label"]')?.textContent)
    expect(labels).toEqual(['Overdue', 'Today', 'Next week', 'No date'])
    expect(headers.map(header => header.getAttribute('data-pressure'))).toEqual(['1', '2', null, null])
    expect(headers[0]).toHaveClass('bg-pressure-1-soft', 'text-pressure-1-text')
    expect(headers[2]).toHaveClass('bg-surface-2')
    expect(headers.map(header => header.querySelector('[data-slot="group-mark"]') !== null)).toEqual([true, true, true, false])
  })

  it('counts the open rows of a group in its head while the collection has a done field', () => {
    render(<TodoList options={{defaults: {grouping: 'context'}}} />)
    const head = screen.getByText('Office', {selector: '[data-slot="group-label"]'}).closest<HTMLElement>('[data-slot="group-header"]')!
    // Office holds two rows, one of them done.
    expect(within(screen.getByRole('list', {name: 'Office'})).getAllByRole('listitem')).toHaveLength(2)
    expect(within(head).getByText('1 entry')).toBeInTheDocument()
  })

  it('heads a group of a context with its tile', () => {
    render(<TodoList options={{defaults: {grouping: 'context'}}} />)
    const head = screen.getByText('Office', {selector: '[data-slot="group-label"]'}).closest<HTMLElement>('[data-slot="group-header"]')!
    expect(head.querySelector('[data-slot="group-mark"] [data-slot="context-tile"]')).toHaveAttribute('data-tint', 'teal')
  })

  it('adds nothing to a list whose fields have no role', () => {
    const plain = fields.map(field => ({...field, role: undefined}))
    render(<TodoList options={{fields: plain as typeof fields}} />)
    expect(document.querySelector('[data-slot="priority-check"], [data-slot="row-due"], [data-slot="row-context"], [data-done]')).toBeNull()
  })

  it('passes axe with the circles of a row form', async () => {
    const {container} = render(<TodoList rowForm={{save: () => ({ok: true})}} />)
    expect(await axeFindings(container)).toEqual([])
  })
})

describe('CollectionTiles by the roles of its fields', () => {
  it('puts the circle first in the head and the due date and the tile into the meta line of a tile', () => {
    render(<TodoList tiles />)
    const tile = entry('Prepare the offer')
    expect(tile.querySelector('[data-slot="tile-check"] [data-slot="priority-check"]')).toHaveAttribute('data-pressure', '1')
    const meta = tile.querySelector('[data-slot="tile-meta"]')!
    expect(meta.querySelector('[data-slot="due-label"]')).toHaveAttribute('data-status', 'late')
    expect(meta.querySelector('[data-slot="context-tile"]')).toHaveAttribute('data-tint', 'teal')
    expect(entry('Collect ideas').querySelector('[data-slot="tile-meta"]')).toBeNull()
    expect(entry('Renew the licence').querySelector('[data-slot="tile-title"]')).toHaveClass('line-through')
  })
})

/** A list whose rows follow what the row form saves, as an app's would. */
function LiveList() {
  const [rows, setRows] = useState(todos)
  return (
    <TodoList
      options={{rows, defaults: {filters: [{field: 'done', operator: 'is', values: ['false']}]}}}
      rowForm={{
        save: (todo, {name, value}) => {
          setRows(current => current.map(row => (row.id === todo.id ? {...row, [name]: value} : row)))
          return {ok: true}
        },
      }}
    />
  )
}

describe('CollectionList ticking a record off', () => {
  it('lets the row leave a list of open records once the app took the change', async () => {
    const user = userEvent.setup()
    render(<LiveList />)
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    await user.click(screen.getByRole('checkbox', {name: 'Prepare the offer'}))
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(2))
    expect(screen.queryByText('Prepare the offer')).toBeNull()
  })
})

describe('CollectionTable by the roles of its fields', () => {
  it('counts the open rows of a group in its head while the collection has a done field', () => {
    function TodoTable() {
      const collection = useCollection<Todo>({id: 'todos', fields, rows: todos, getRowId: todo => todo.id, today: TODAY, defaults: {grouping: 'context'}})
      return (
        <CollectionProvider collection={collection}>
          <CollectionTable<Todo> aria-label="Todos" />
        </CollectionProvider>
      )
    }
    render(<TodoTable />)
    const head = screen.getAllByRole('row').find(row => row.getAttribute('data-state') !== null && row.textContent?.includes('Office'))!
    // Office holds two rows, one of them done.
    expect(head).toHaveTextContent('Office11 row')
  })
})
