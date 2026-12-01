// A quick filter of a yes/no field is not offered while the active view fixes that field with its `baseFilters`.

import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {CollectionProvider} from '../hooks/collection-context'
import {useCollection, type UseCollectionOptions} from '../hooks/use-collection'
import {FilterChips} from '../molecules/FilterChips'
import {mockLayout} from '../internal/collection/test-harness'
import type {CollectionDefaults, CollectionView} from '../lib/collection'
import {defineFields} from '../lib/fields'
import {Toolbar} from './Toolbar'

const isMobile = vi.hoisted(() => ({value: false}))
vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => isMobile.value}))

beforeEach(() => {
  isMobile.value = false
})

interface Task {
  id: string
  title: string
  done: boolean
  waiting: boolean
}

const fields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text', primary: true},
  {id: 'done', label: 'Done', type: 'boolean', role: 'done'},
  {id: 'waiting', label: 'Waiting', type: 'boolean'},
])

const tasks: Task[] = [
  {id: '1', title: 'Prepare the offer', done: false, waiting: false},
  {id: '2', title: 'Send the minutes', done: true, waiting: false},
  {id: '3', title: 'Order drinks', done: false, waiting: true},
]

const views: CollectionView[] = [
  {id: 'current', label: 'Current', readonly: true, state: {}, baseFilters: [{field: 'done', operator: 'is', values: ['false']}]},
  {id: 'finished', label: 'Finished', readonly: true, state: {}, baseFilters: [{field: 'done', operator: 'is', values: ['true']}]},
  {id: 'all', label: 'All', readonly: true, state: {}},
]

const defaults: CollectionDefaults = {pinnedFilters: ['done', 'waiting']}

function TaskToolbar({options}: {options?: Partial<UseCollectionOptions<Task>>}) {
  const collection = useCollection<Task>({id: 'tasks', fields, rows: tasks, getRowId: task => task.id, defaults, views, ...options})
  return (
    <CollectionProvider collection={collection}>
      <Toolbar />
    </CollectionProvider>
  )
}

const doneSwitch = () => screen.queryByRole('button', {name: 'Done'})

describe('the done switch beside views with base filters', () => {
  it('is not offered in the view "Current", which fixes done to false', () => {
    render(<TaskToolbar options={{defaultView: 'current'}} />)
    expect(doneSwitch()).toBeNull()
    expect(screen.getByRole('button', {name: 'Waiting'})).toBeInTheDocument()
  })

  it('is not offered in the view "Finished", which fixes done to true', () => {
    render(<TaskToolbar options={{defaultView: 'finished'}} />)
    expect(doneSwitch()).toBeNull()
  })

  it('is not drawn by the chips of the field wherever they stand', () => {
    function Chips({view}: {view: string}) {
      const collection = useCollection<Task>({id: 'tasks', fields, rows: tasks, getRowId: task => task.id, defaults, views, defaultView: view})
      return (
        <CollectionProvider collection={collection}>
          <FilterChips field="done" />
        </CollectionProvider>
      )
    }
    const {unmount} = render(<Chips view="current" />)
    expect(screen.queryAllByRole('button')).toHaveLength(0)
    unmount()
    render(<Chips view="all" />)
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('works as before in a view without base filters', () => {
    render(<TaskToolbar options={{defaultView: 'all'}} />)
    expect(doneSwitch()).toBeInTheDocument()
  })

  it('works as before without views', () => {
    render(<TaskToolbar options={{views: undefined}} />)
    expect(doneSwitch()).toBeInTheDocument()
  })

  it('comes back when the user switches to a view that leaves done free', async () => {
    const user = userEvent.setup()
    function Switching() {
      const collection = useCollection<Task>({id: 'tasks', fields, rows: tasks, getRowId: task => task.id, defaults, views, defaultView: 'current'})
      return (
        <CollectionProvider collection={collection}>
          <button type="button" onClick={() => collection.setView('all')}>
            show all
          </button>
          <Toolbar />
        </CollectionProvider>
      )
    }
    render(<Switching />)
    expect(doneSwitch()).toBeNull()
    await user.click(screen.getByRole('button', {name: 'show all'}))
    expect(doneSwitch()).toBeInTheDocument()
  })

  it('is not in "More filters" either, which then counts only what is offered', async () => {
    const restore = mockLayout({containerWidth: 100, itemWidth: 150})
    try {
      const user = userEvent.setup()
      render(<TaskToolbar options={{defaultView: 'current'}} />)
      await user.click(screen.getByRole('button', {name: 'More filters'}))
      const more = await screen.findByRole('dialog', {name: 'More filters'})
      expect(within(more).queryByRole('button', {name: 'Done'})).toBeNull()
      expect(within(more).getByRole('button', {name: 'Waiting'})).toBeInTheDocument()
    } finally {
      restore()
    }
  })
})
