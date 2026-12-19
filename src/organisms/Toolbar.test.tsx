import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {act, screen, waitFor, within} from '@testing-library/react'
import {mockLayout, renderZone} from '../internal/collection/test-harness'
import type {Action} from '../lib/actions'
import type {CollectionView} from '../lib/collection'
import {Download, Printer, RefreshCw} from '../particles/icons'
import {chipServiceRequestFields, chipServiceRequestViews, serviceRequests, StoryCollection} from './collection-story-data'
import {renderToString} from 'react-dom/server'
import {Toolbar} from './Toolbar'

const isMobile = vi.hoisted(() => ({value: false}))
vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => isMobile.value}))

beforeEach(() => {
  isMobile.value = false
})

function makeActions(): Action[] {
  return [
    {id: 'export', label: 'Export', run: vi.fn()},
    {id: 'refresh', label: 'Refresh', run: vi.fn()},
    {id: 'hidden', label: 'Hidden', hidden: true, run: vi.fn()},
    {id: 'import', label: 'Import', run: vi.fn()},
    {id: 'print', label: 'Print', run: vi.fn()},
  ]
}

const slots = (container: HTMLElement) => [...container.querySelectorAll('[data-slot="toolbar-row"] > [data-slot]')].map(group => group.getAttribute('data-slot'))

describe('Toolbar', () => {
  describe('groups', () => {
    it('has the four groups in fixed order: filters with the filter menu, display, search, actions', () => {
      const {container} = renderZone(<Toolbar actions={makeActions()} />)
      expect(slots(container)).toEqual(['filters', 'filter-menu', 'display', 'end'])
      const end = container.querySelector('[data-slot="end"]')!
      expect([...end.children].map(group => group.querySelector('[data-slot="search-toggle"]') ? 'search' : group.getAttribute('data-slot'))).toEqual(['search', 'actions'])
      expect(within(container.querySelector<HTMLElement>('[data-slot="filter-menu"]')!).getByRole('button', {name: 'Filter'})).toBeInTheDocument()
      expect(within(container.querySelector<HTMLElement>('[data-slot="display"]')!).getByRole('button', {name: 'Display'})).toBeInTheDocument()
      expect(screen.getByRole('button', {name: 'Search'})).toHaveAttribute('data-slot', 'search-toggle')
    })

    it('is a card in the tone of the card heads whose one row is followed by the secondary area', () => {
      const {container} = renderZone(<Toolbar />)
      const card = container.querySelector<HTMLElement>('[data-slot="toolbar"]')!
      expect(card).toHaveClass('surface-card', 'surface-filter-bar')
      expect([...card.children].map(part => part.getAttribute('data-slot'))).toEqual(['toolbar-row', 'card-secondary'])
      expect(card.querySelector('[data-slot="card-secondary"]')).toHaveAttribute('data-state', 'closed')
    })

    it('shows the display menu as an icon button that keeps its name', () => {
      renderZone(<Toolbar />)
      const display = screen.getByRole('button', {name: 'Display'})
      expect(display).toHaveTextContent('')
      expect(display).toHaveAttribute('title', 'Display')
    })

    it('names its search landmark by aria-label or aria-labelledby, wide and narrow', async () => {
      const {unmount, user} = renderZone(<Toolbar aria-label="Requests" />)
      await user.click(screen.getByRole('button', {name: 'Search'}))
      expect(screen.getByRole('search', {name: 'Requests'})).toBeInTheDocument()
      unmount()
      isMobile.value = true
      renderZone(
        <>
          <h2 id="tickets">Tickets</h2>
          <Toolbar aria-labelledby="tickets" aria-label="Ignored" />
        </>,
      )
      expect(screen.getByRole('search', {name: 'Tickets'})).toBeInTheDocument()
    })

    it('stands the search as a field from the start with searchOpen, without taking the focus', () => {
      renderZone(<Toolbar searchOpen />)
      const search = screen.getByRole('search')
      expect(search.querySelector('input')).not.toHaveFocus()
      expect(document.querySelector('[data-slot="search-toggle"]')).toBeNull()
    })

    it('puts the set conditions into the row before the search with conditionsInRow, and none below it', () => {
      const {container} = renderZone(<Toolbar conditionsInRow />, {initialView: 'open', initialState: {filters: [{field: 'team', operator: 'in', values: ['workplace']}]}})
      const row = container.querySelector('[data-slot="toolbar-row"]')!
      const conditions = row.querySelector('[data-slot="filter-row"]')!
      expect(conditions).not.toBeNull()
      expect(within(conditions as HTMLElement).getByRole('button', {name: 'Clear all'})).toBeInTheDocument()
      expect(conditions.nextElementSibling).toHaveAttribute('data-slot', 'end')
      expect(container.querySelectorAll('[data-slot="filter-row"]')).toHaveLength(1)
    })

    it('leaves out the search and the actions when there are none', () => {
      const {container} = renderZone(<Toolbar search={false} />)
      expect(slots(container)).toEqual(['filters', 'filter-menu', 'display'])
      expect(screen.queryByRole('search')).not.toBeInTheDocument()
      expect(screen.queryByRole('button', {name: 'Search'})).not.toBeInTheDocument()
    })

    it('takes the German labels from the language package', async () => {
      const {user} = renderZone(<Toolbar actions={makeActions()} />, {german: true})
      expect(screen.getByRole('group', {name: 'Filter'})).toBeInTheDocument()
      expect(screen.getByRole('button', {name: 'Anzeige'})).toBeInTheDocument()
      expect(screen.getByRole('group', {name: 'Aktionen'})).toBeInTheDocument()
      await user.click(screen.getByRole('button', {name: 'Suche'}))
      expect(screen.getByRole('textbox', {name: 'Suchen…'})).toBeInTheDocument()
    })
  })

  describe('filters', () => {
    it('leaves out the filter menu with filterMenu false, wide and in the sheet of the narrow form, and keeps the conditions in the secondary area', async () => {
      const {unmount} = renderZone(<Toolbar filterMenu={false} />, {initialView: 'open', initialState: {filters: [{field: 'team', operator: 'in', values: ['workplace']}]}})
      expect(screen.queryByRole('button', {name: /^Filter/})).not.toBeInTheDocument()
      expect(document.querySelector('[data-slot="card-secondary"] [data-slot="filter-chip"]')).not.toBeNull()
      unmount()
      isMobile.value = true
      const {user} = renderZone(<Toolbar filterMenu={false} />, {initialView: 'open'})
      await user.click(document.querySelector<HTMLElement>('[data-slot="filter-and-display"]')!)
      expect(await screen.findByRole('dialog')).toBeInTheDocument()
      expect(document.querySelector('[data-slot="filter-panel"]')).toBeNull()
    })

    it('leaves out the filter menu while every filterable field is pinned', () => {
      const fields = chipServiceRequestFields.map(field => (field.id === 'status' || field.id === 'priority' ? field : {...field, filterable: false}))
      const {container} = renderZone(<Toolbar />, {fields, views: [], defaults: {pinnedFilters: ['status', 'priority']}})
      expect(within(screen.getByRole('group', {name: 'Filters'})).getAllByRole('group').map(group => group.getAttribute('aria-label'))).toEqual(['Status', 'Priority'])
      expect(container.querySelector('[data-slot="filter-menu"]')).toBeNull()
      expect(screen.queryByRole('button', {name: 'Filter'})).not.toBeInTheDocument()
    })

    it('shows the filter controls the active view pins, before the filter menu', () => {
      const {container} = renderZone(<Toolbar />, {initialView: 'open'})
      const group = screen.getByRole('group', {name: 'Filters'})
      const buttons = within(group).getAllByRole('button').map(button => button.textContent)
      expect(buttons).toEqual(['Status: New, Planned, In progress, Waiting', 'Priority', 'Owner'])
      expect(group.nextElementSibling).toBe(container.querySelector('[data-slot="filter-menu"]'))
      expect(screen.getByRole('button', {name: 'Filter1 active'})).toBeInTheDocument()
    })

    it('follows the pinned filters of the view that becomes active', async () => {
      const {collection} = renderZone(<Toolbar />, {initialView: 'open'})
      collection().setView('all')
      await waitFor(() => expect(screen.getByRole('button', {name: 'Team'})).toBeInTheDocument())
      expect(screen.queryByRole('button', {name: 'Priority'})).not.toBeInTheDocument()
    })

    it('writes a filter through a pinned control', async () => {
      const {user, collection} = renderZone(<Toolbar />)
      await user.click(screen.getByRole('button', {name: 'Team'}))
      await user.click(await screen.findByRole('checkbox', {name: 'Workplace'}))
      expect(collection().state.filters).toEqual([{field: 'team', operator: 'in', values: ['workplace']}])
    })

    it('keeps the quick filters to one row and moves the rest into "More filters"', async () => {
      // A row of 270 px, quick filters of 100 px and a menu of 60 px: two quick filters stay, the owner moves.
      const restore = mockLayout({containerWidth: 270, itemWidth: 100})
      try {
        const {container, user} = renderZone(<Toolbar />, {initialView: 'open'})
        const group = screen.getByRole('group', {name: 'Filters'})
        expect(group).not.toHaveClass('flex-wrap')
        const buttons = within(group).getAllByRole('button')
        expect(buttons.map(button => button.textContent)).toEqual(['Status: New, Planned, In progress, Waiting', 'Priority', 'More filters'])
        // The filter menu, display, search and actions stand beside the row.
        const menu = screen.getByRole('button', {name: 'Filter1 active'})
        expect(group).not.toContainElement(menu)
        expect(group).not.toContainElement(container.querySelector<HTMLElement>('[data-slot="display"]'))
        await user.click(within(group).getByRole('button', {name: 'More filters'}))
        const more = await screen.findByRole('dialog', {name: 'More filters'})
        expect(within(more).getByRole('button', {name: 'Owner'})).toHaveAttribute('data-slot', 'filter-control')
      } finally {
        restore()
      }
    })

    it('says how many conditions the quick filters in "More filters" carry', () => {
      const restore = mockLayout({containerWidth: 270, itemWidth: 100})
      try {
        renderZone(<Toolbar />, {initialView: 'open', initialState: {filters: [{field: 'owner', operator: 'in', values: ['p-01']}]}})
        const more = screen.getByRole('button', {name: 'More filters, 1 active'})
        expect(more).toHaveAttribute('data-active', 'true')
        // Quiet in the row: no tint, the number bare.
        expect(more).toHaveClass('h-6.5', 'rounded-control', 'body-sm', 'font-medium', 'border-transparent')
        expect(more.querySelector('[data-slot="count"]')).toHaveAttribute('data-form', 'plain')
      } finally {
        restore()
      }
    })

    it('keeps every quick filter and shows no menu while the row holds them all', () => {
      const restore = mockLayout({containerWidth: 400, itemWidth: 100})
      try {
        renderZone(<Toolbar />, {initialView: 'open'})
        expect(within(screen.getByRole('group', {name: 'Filters'})).getAllByRole('button')).toHaveLength(3)
        expect(screen.queryByRole('button', {name: /^More filters/})).toBeNull()
      } finally {
        restore()
      }
    })

    it('moves every quick filter into the menu when the row has room for none', async () => {
      const restore = mockLayout({containerWidth: 80, itemWidth: 100})
      try {
        const {user} = renderZone(<Toolbar />, {initialView: 'open'})
        const group = screen.getByRole('group', {name: 'Filters'})
        // The status of the view "Open" is in the menu now: the menu counts its condition.
        expect(within(group).getAllByRole('button').map(button => button.getAttribute('aria-label') ?? button.textContent)).toHaveLength(1)
        await user.click(within(group).getByRole('button', {name: 'More filters, 1 active'}))
        const more = await screen.findByRole('dialog', {name: 'More filters'})
        expect(within(more).getAllByRole('button').map(button => button.textContent)).toEqual(['Status: New, Planned, In progress, Waiting', 'Priority', 'Owner'])
      } finally {
        restore()
      }
    })

    it('keeps "More filters" open while a quick filter in it changes', async () => {
      const restore = mockLayout({containerWidth: 80, itemWidth: 100})
      try {
        const {user, collection} = renderZone(<Toolbar />, {fields: chipServiceRequestFields, views: chipServiceRequestViews})
        await user.click(screen.getByRole('button', {name: 'More filters'}))
        const more = await screen.findByRole('dialog', {name: 'More filters'})
        await user.click(within(more).getByRole('button', {name: 'New'}))
        expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['new']}])
        expect(screen.getByRole('dialog', {name: 'More filters'})).toBeInTheDocument()
        expect(within(screen.getByRole('dialog', {name: 'More filters'})).getByRole('button', {name: 'New'})).toHaveAttribute('aria-pressed', 'true')
      } finally {
        restore()
      }
    })

    it('shows no menu without layout', () => {
      renderZone(<Toolbar />, {initialView: 'open'})
      expect(within(screen.getByRole('group', {name: 'Filters'})).getAllByRole('button')).toHaveLength(3)
      expect(screen.queryByRole('button', {name: /^More filters/})).toBeNull()
    })
  })

  describe('pinned filters as chips', () => {
    const chips = {fields: chipServiceRequestFields, views: chipServiceRequestViews}

    it('shows a pinned field that asks for chips as toggles and the others as pills', () => {
      renderZone(<Toolbar />, chips)
      const group = screen.getByRole('group', {name: 'Filters'})
      expect(within(group).getByRole('group', {name: 'Status'})).toBeInTheDocument()
      expect(within(within(group).getByRole('group', {name: 'Billable'})).getByRole('button', {name: 'Yes'})).toHaveAttribute('aria-pressed', 'false')
      expect(within(group).getByRole('button', {name: 'Team'})).toHaveAttribute('data-slot', 'filter-control')
    })

    it('writes the same filter as the filter menu and shows the numbers the collection carries', async () => {
      const {user, collection} = renderZone(<Toolbar />, {...chips, filterCounts: true})
      const waiting = serviceRequests.filter(request => request.status === 'waiting').length
      await user.click(screen.getByRole('button', {name: `Waiting, ${waiting} rows`}))
      expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['waiting']}])
      expect(collection().dirty).toBe(true)
      // The filter menu counts the same condition.
      expect(screen.getByRole('button', {name: /^Filter\s*1 active/})).toBeInTheDocument()
    })

    it('moves a row of chips into "More filters" as one item', () => {
      // A row of 270 px: the chips of the status and of "Billable" stay, the pill of the team moves into the menu.
      const restore = mockLayout({containerWidth: 270, itemWidth: 100})
      try {
        renderZone(<Toolbar />, chips)
        const group = screen.getByRole('group', {name: 'Filters'})
        expect(within(group).getByRole('group', {name: 'Status'})).toBeInTheDocument()
        expect(within(group).getByRole('group', {name: 'Billable'})).toBeInTheDocument()
        expect(within(group).queryByRole('button', {name: 'Team'})).toBeNull()
        expect(within(group).getByRole('button', {name: 'More filters'})).toBeInTheDocument()
      } finally {
        restore()
      }
    })
  })

  describe('pinned filters of the collection', () => {
    const views: CollectionView[] = [
      {id: 'all', label: 'All requests', readonly: true, state: {}},
      {id: 'own', label: 'Own list', readonly: true, state: {}, pinnedFilters: ['priority']},
      {id: 'none', label: 'Nothing pinned', readonly: true, state: {}, pinnedFilters: []},
    ]
    const defaults = {pinnedFilters: ['team', 'billable']}
    const pinnedNames = () => {
      const group = screen.queryByRole('group', {name: 'Filters'})
      return group === null ? [] : within(group).getAllByRole('button').map(button => button.getAttribute('aria-label') ?? button.textContent)
    }

    it('shows the pinned filters of the defaults under every view without a list of its own', async () => {
      const {collection} = renderZone(<Toolbar />, {views, defaults})
      expect(collection().pinnedFilters).toEqual(['team', 'billable'])
      expect(pinnedNames()).toEqual(['Team', 'Billable'])
      act(() => collection().setView('own'))
      await waitFor(() => expect(pinnedNames()).toEqual(['Priority']))
      act(() => collection().setView('none'))
      await waitFor(() => expect(pinnedNames()).toEqual([]))
    })

    it('gives a view the user saves the pinned filters of the view it was saved from', async () => {
      const {collection} = renderZone(<Toolbar />, {views, defaults})
      act(() => void collection().saveViewAs!('Mine'))
      await waitFor(() => expect(collection().activeView?.label).toBe('Mine'))
      expect(collection().activeView?.pinnedFilters).toBeUndefined()
      expect(pinnedNames()).toEqual(['Team', 'Billable'])
      act(() => collection().setView('own'))
      act(() => void collection().saveViewAs!('Mine too'))
      await waitFor(() => expect(collection().activeView?.label).toBe('Mine too'))
      expect(collection().activeView?.pinnedFilters).toEqual(['priority'])
    })

    it('lets a view of the user without a list take the pinned filters of the defaults', () => {
      renderZone(<Toolbar />, {views, defaults, initialUserViews: [{id: 'view-mine', label: 'Mine', state: {}}], initialView: 'view-mine'})
      expect(pinnedNames()).toEqual(['Team', 'Billable'])
    })

    it('shows the pinned filters of the defaults in a collection without views', () => {
      renderZone(<Toolbar />, {views: [], defaults})
      expect(pinnedNames()).toEqual(['Team', 'Billable'])
    })
  })

  describe('one form for every quick filter', () => {
    it('gives pills, chips and toggles one height, radius and type', () => {
      const views: CollectionView[] = [{id: 'all', label: 'All', readonly: true, state: {}, pinnedFilters: ['status', 'team', 'due', 'billable']}]
      const fields = chipServiceRequestFields.map(field => (field.id === 'billable' && field.type === 'boolean' ? {...field, filterAs: undefined} : field))
      renderZone(<Toolbar />, {fields, views})
      const items = within(screen.getByRole('group', {name: 'Filters'})).getAllByRole('button')
      expect(items.length).toBeGreaterThan(5)
      // Quiet in the row: 13 px type, no surface or border while off.
      for (const item of items) expect(item).toHaveClass('h-6.5', 'rounded-control', 'body-sm', 'font-medium')
      expect(screen.getByRole('button', {name: 'Billable'})).toHaveAttribute('aria-pressed', 'false')
    })
  })

  describe('secondary area', () => {
    const tagged = [
      ...chipServiceRequestFields,
      {
        id: 'tags',
        label: 'Tags',
        type: 'multiSelect' as const,
        input: 'tags' as const,
        value: (row: {team: string}) => (row.team === 'workplace' ? ['hardware'] : ['software']),
        options: [
          {value: 'hardware', label: 'Hardware', tint: 'sky' as const},
          {value: 'software', label: 'Software', tint: 'olive' as const},
        ],
      },
    ]

    it('is closed without conditions, a deviating sorting or an open search, and opens with the first of them', () => {
      const {container, collection} = renderZone(<Toolbar />)
      const secondary = () => container.querySelector('[data-slot="card-secondary"]')!
      expect(secondary()).toHaveAttribute('data-state', 'closed')
      act(() => collection().setFilters([{field: 'billable', operator: 'is', values: ['true']}]))
      expect(secondary()).toHaveAttribute('data-state', 'open')
      expect(within(secondary() as HTMLElement).getByRole('group', {name: 'Active filters'})).toHaveTextContent('Billable is Yes')
      act(() => collection().setFilters([]))
      expect(secondary()).toHaveAttribute('data-state', 'closed')
      act(() => collection().setSort([{field: 'cost', direction: 'desc'}]))
      expect(secondary()).toHaveAttribute('data-state', 'open')
      expect(within(secondary() as HTMLElement).getByRole('button', {name: 'Remove sorting'})).toBeInTheDocument()
    })

    it('shows the values of a pinned field of tags beside its pill, as removable tags in the colour of their vocabulary', async () => {
      const {container, user, collection} = renderZone(<Toolbar />, {
        fields: tagged,
        views: [],
        defaults: {pinnedFilters: ['team', 'tags']},
        initialState: {filters: [{field: 'tags', operator: 'in', values: ['hardware', 'software']}]},
      })
      const secondary = container.querySelector<HTMLElement>('[data-slot="card-secondary"]')!
      expect(secondary.querySelector('[data-slot="filter-chip"]')).toBeNull()
      expect(secondary.querySelector('[data-slot="tag"]')).toBeNull()
      const beside = container.querySelector<HTMLElement>('[data-slot="filters"] [data-slot="filter-tags"]')!
      const tags = [...beside.querySelectorAll<HTMLElement>('[data-slot="tag"]')]
      expect(tags.map(tag => [tag.textContent, tag.dataset.tint])).toEqual([['Hardware', 'sky'], ['Software', 'olive']])
      // The pill names the field and neither a value nor a count; it stays neutral, the tags speak for the choice.
      const pill = within(beside).getByRole('button', {name: /^Tags/})
      expect(pill).toHaveTextContent(/^Tags$/)
      expect(pill.querySelector('[data-slot="count"]')).toBeNull()
      expect(pill).not.toHaveClass('state-tinted')
      await user.click(within(beside).getByRole('button', {name: 'Remove Hardware'}))
      expect(collection().state.filters).toEqual([{field: 'tags', operator: 'in', values: ['software']}])
      expect([...container.querySelectorAll('[data-slot="filter-tags"] [data-slot="tag"]')].map(tag => tag.textContent)).toEqual(['Software'])
    })

    it('shows three chosen tags beside the pill and the rest as "+n", which opens the choice', async () => {
      const many = [
        ...chipServiceRequestFields,
        {
          id: 'tags',
          label: 'Tags',
          type: 'multiSelect' as const,
          input: 'tags' as const,
          value: () => [],
          options: ['a', 'b', 'c', 'd', 'e'].map(value => ({value, label: value.toUpperCase(), tint: 'sky' as const})),
        },
      ]
      const {container, user} = renderZone(<Toolbar />, {
        fields: many,
        views: [],
        defaults: {pinnedFilters: ['team', 'tags']},
        initialState: {filters: [{field: 'tags', operator: 'in', values: ['a', 'b', 'c', 'd', 'e']}]},
      })
      const beside = container.querySelector<HTMLElement>('[data-slot="filter-tags"]')!
      expect([...beside.querySelectorAll('[data-slot="tag"]')].map(tag => tag.textContent)).toEqual(['A', 'B', 'C'])
      const more = beside.querySelector<HTMLElement>('[data-slot="more-tags"]')!
      expect(more).toHaveTextContent('+2')
      expect(more).toHaveAccessibleName('5 active')
      await user.click(more)
      expect(await screen.findByRole('dialog', {name: 'Tags'})).toBeInTheDocument()
    })

    it('renders the first time without a chip for a condition a control of the row expresses, in a closed area', () => {
      // The server renders both forms; the wide one is the one a desktop shows. Nothing arrives by an effect.
      const html = renderToString(
        <StoryCollection initialView="open" initialState={{filters: [{field: 'status', operator: 'in', values: ['new']}]}}>
          <Toolbar />
        </StoryCollection>,
      )
      const host = document.createElement('div')
      host.innerHTML = html
      const wide = host.querySelector<HTMLElement>('[data-slot="toolbar"][class*="max-md:hidden"]')!
      expect(wide.querySelector('[data-slot="filter-chip"]')).toBeNull()
      expect(wide.querySelector('[data-slot="card-secondary"]')).toHaveAttribute('data-state', 'closed')
    })

    it('counts on "More filters" the controls inside that are on, not the raw conditions', () => {
      const restore = mockLayout({containerWidth: 270, itemWidth: 100})
      try {
        // Hidden: the owner pill. Without a value it is off; with one it is on.
        const {unmount} = renderZone(<Toolbar />, {initialView: 'open'})
        expect(screen.getByRole('button', {name: 'More filters'})).toHaveAttribute('data-active', 'false')
        unmount()
        renderZone(<Toolbar />, {initialView: 'open', initialState: {filters: [{field: 'status', operator: 'in', values: ['new']}, {field: 'owner', operator: 'in', values: ['p-03']}]}})
        expect(screen.getByRole('button', {name: 'More filters, 1 active'})).toBeInTheDocument()
      } finally {
        restore()
      }
    })

    it('clears every condition with "Clear all"', async () => {
      const {user, collection} = renderZone(<Toolbar />, {initialState: {filters: [{field: 'team', operator: 'in', values: ['workplace']}, {field: 'billable', operator: 'is', values: ['true']}]}})
      await user.click(screen.getByRole('button', {name: 'Clear all'}))
      expect(collection().state.filters).toEqual([])
    })

    it('shows a chip for the search only in the field, never as a condition', () => {
      renderZone(<Toolbar />, {initialState: {search: 'printer'}})
      expect(document.querySelector('[data-slot="search-chip"]')).toBeNull()
    })
  })

  describe('quiet chips', () => {
    it('draws the controls of the row without surface or border while they are off, and tinted with a border once on', () => {
      renderZone(<Toolbar />, {initialView: 'open', initialState: {filters: [{field: 'priority', operator: 'in', values: ['urgent']}]}})
      const filters = screen.getByRole('group', {name: 'Filters'})
      const owner = within(filters).getByRole('button', {name: 'Owner'})
      expect(owner).toHaveClass('border-transparent', 'bg-transparent')
      expect(within(filters).getByRole('button', {name: /^Priority/})).toHaveClass('state-tinted')
      expect(screen.getByRole('button', {name: /^Filter/})).not.toHaveClass('border')
    })
  })

  describe('frame', () => {
    it('has one fixed frame: a 48 px row whose controls stand 10 px from every edge, the cells of the end too', () => {
      const {container} = renderZone(<Toolbar actions={[{id: 'export', label: 'Export', run: () => undefined}]} />, {initialView: 'open', initialState: {search: 'printer'}})
      const bar = container.querySelector<HTMLElement>('[data-slot="toolbar"]')!
      expect(bar).not.toHaveAttribute('data-density')
      expect(bar.querySelector('[data-slot="toolbar-row"]')).toHaveClass('min-h-12', 'pl-2.5', 'gap-x-3')
      expect(bar.querySelector('[data-slot="view-actions"]')).toHaveClass('px-2.5')
      expect(bar.querySelector('[data-slot="actions"]')).toHaveClass('px-2.5')
    })
  })

  describe('display', () => {
    it('passes view types and display options on to the display menu', async () => {
      const {user, collection} = renderZone(
        <Toolbar
          viewTypes={[{key: 'table', label: 'Table'}, {key: 'list', label: 'List'}]}
          displayOptions={[{key: 'duration', label: 'Durations', choices: [{value: 'hm', label: 'Hours and minutes'}, {value: 'decimal', label: 'Decimal hours'}]}]}
        />,
        {viewTypes: ['table', 'list']},
      )
      await user.click(screen.getByRole('button', {name: 'Display'}))
      await user.click(await screen.findByRole('radio', {name: 'List'}))
      await user.click(screen.getByRole('radio', {name: 'Decimal hours'}))
      expect(collection().state.viewType).toBe('list')
      expect(collection().state.display).toEqual({duration: 'decimal'})
    })
  })

  describe('search', () => {
    it('writes the search term a moment after the last keystroke', async () => {
      const {user, collection} = renderZone(<Toolbar searchPlaceholder="Search requests…" />)
      await user.click(screen.getByRole('button', {name: 'Search'}))
      const input = screen.getByRole('textbox', {name: 'Search requests…'})
      await user.type(input, 'toner')
      expect(collection().state.search).toBe('')
      await waitFor(() => expect(collection().state.search).toBe('toner'))
      expect(collection().rows.length).toBeGreaterThan(0)
      expect(collection().rows.every(row => row.title.toLowerCase().includes('toner'))).toBe(true)
    })

    it('shows the search term of the state, without taking the focus', () => {
      renderZone(<Toolbar />, {initialState: {search: 'printer'}})
      const input = screen.getByRole('textbox', {name: 'Search…'})
      expect(input).toHaveValue('printer')
      expect(input).not.toHaveFocus()
    })

    it('is a magnifier at the end of the row that opens the field in its place and closes it empty with Escape', async () => {
      const restore = mockLayout({containerWidth: 800, itemWidth: 100})
      try {
        const {container, user} = renderZone(<Toolbar />, {initialView: 'open'})
        expect(screen.queryByRole('search')).not.toBeInTheDocument()
        const magnifier = screen.getByRole('button', {name: 'Search'})
        expect(magnifier).toHaveAttribute('data-slot', 'search-toggle')
        expect(magnifier.parentElement).toHaveClass('border-l')
        await user.click(magnifier)
        const field = within(screen.getByRole('search')).getByRole('textbox')
        expect(field).toHaveFocus()
        expect(container.querySelector('[data-slot="toolbar-row"]')).toContainElement(field)
        await user.keyboard('{Escape}')
        expect(screen.queryByRole('search')).not.toBeInTheDocument()
        expect(screen.getByRole('button', {name: 'Search'})).toHaveFocus()
      } finally {
        restore()
      }
    })

    it('keeps the field while it holds a term, however little room there is', () => {
      const restore = mockLayout({containerWidth: 270, itemWidth: 100})
      try {
        renderZone(<Toolbar />, {initialView: 'open', initialState: {search: 'printer'}})
        expect(within(screen.getByRole('search')).getByRole('textbox')).toHaveValue('printer')
      } finally {
        restore()
      }
    })

    it('opens in the row after a hairline and grows into the room the other groups leave, never below its least width', async () => {
      const {container, user} = renderZone(<Toolbar />)
      await user.click(screen.getByRole('button', {name: 'Search'}))
      const search = screen.getByRole('search')
      expect(container.querySelector('[data-slot="toolbar-row"]')).toContainElement(search)
      expect(container.querySelector('[data-slot="card-secondary"]')).toHaveAttribute('data-state', 'closed')
      expect(search).toHaveClass('flex-1', 'border-l')
      expect(search).toHaveAttribute('data-least-width', '160')
      expect(search).toHaveStyle({minWidth: '160px'})
      expect(container.querySelector('[data-slot="end"]')).toHaveClass('flex-1')
    })
  })

  describe('actions', () => {
    it('shows two actions as buttons and the rest in the menu', async () => {
      const actions = makeActions()
      const {user} = renderZone(<Toolbar actions={actions} />)
      const group = screen.getByRole('group', {name: 'Actions'})
      expect(within(group).getAllByRole('button').map(button => button.textContent || button.getAttribute('aria-label'))).toEqual(['Export', 'Refresh', 'More actions'])
      await user.click(within(group).getByRole('button', {name: 'Export'}))
      expect(actions[0].run).toHaveBeenCalledTimes(1)

      await user.click(within(group).getByRole('button', {name: 'More actions'}))
      const items = await screen.findAllByRole('menuitem')
      expect(items.map(item => item.textContent)).toEqual(['Import', 'Print'])
      await user.click(items[1])
      expect(actions[4].run).toHaveBeenCalledTimes(1)
    })

    it('follows `maxActions` and has no menu when every action is a button', () => {
      renderZone(<Toolbar actions={makeActions()} maxActions={4} />)
      const group = screen.getByRole('group', {name: 'Actions'})
      expect(within(group).getAllByRole('button').map(button => button.textContent)).toEqual(['Export', 'Refresh', 'Import', 'Print'])
    })
  })

  describe('its own width', () => {
    // The first row needs 80 + 80 for filter menu and display, 30 for the search, 100 per labelled button and 30
    // per icon button: 420 with two labelled actions and the menu, 280 with icons, 250 with one icon, 220 with none.
    let frameWidth = 0
    let resize = () => {}
    let restore: () => void = () => {}

    /** `filterWidth`: the width of every pinned filter control. */
    function mockToolbarLayout(width: number, filterWidth = 0) {
      frameWidth = width
      const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        let size = 0
        if (this.hasAttribute('data-overflow-item')) size = filterWidth
        // The search stands at its least width; the group around it counts it as 30 px.
        if (this.hasAttribute('data-least-width')) size = Number(this.dataset.leastWidth)
        if (this.dataset.slot === 'filter-menu' || this.dataset.slot === 'display') size = 80
        if (this.dataset.slot === 'end') {
          size = this.querySelector('[data-slot="search"], [data-slot="search-toggle"]') === null ? 0 : 30
          for (const button of this.querySelectorAll('[data-slot="actions"] button')) size += button.textContent === '' ? 30 : 100
        }
        return {width: size, height: 0, top: 0, left: 0, right: size, bottom: 0, x: 0, y: 0, toJSON: () => ({})}
      })
      const client = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (this: Element) {
        return this instanceof HTMLElement && this.dataset.slot === 'toolbar-row' ? frameWidth : 0
      })
      const observers = new Set<() => void>()
      vi.stubGlobal(
        'ResizeObserver',
        class {
          private readonly callback: () => void
          constructor(callback: () => void) {
            this.callback = callback
          }
          observe() {
            observers.add(this.callback)
          }
          unobserve() {}
          disconnect() {
            observers.delete(this.callback)
          }
        },
      )
      resize = () => act(() => observers.forEach(callback => callback()))
      restore = () => {
        rect.mockRestore()
        client.mockRestore()
        vi.unstubAllGlobals()
      }
    }

    afterEach(() => restore())

    function iconActions(): Action[] {
      return [
        {id: 'export', label: 'Export', icon: Download, run: vi.fn()},
        {id: 'refresh', label: 'Refresh', icon: RefreshCw, run: vi.fn()},
        {id: 'print', label: 'Print', icon: Printer, run: vi.fn()},
      ]
    }

    const actionsGroup = () => screen.getByRole('group', {name: 'Actions'})
    const shownActions = () => within(actionsGroup()).getAllByRole('button').map(button => [button.getAttribute('aria-label') ?? button.textContent, button.textContent !== ''])

    it('shows the labels while the first row fits', () => {
      mockToolbarLayout(530)
      renderZone(<Toolbar actions={iconActions()} />)
      expect(shownActions()).toEqual([
        ['Export', true],
        ['Refresh', true],
        ['More actions', false],
      ])
    })

    it('shows the icons of the actions first, named by their label, which is also their tooltip', async () => {
      mockToolbarLayout(350)
      const actions = iconActions()
      const {user} = renderZone(<Toolbar actions={actions} />)
      expect(shownActions()).toEqual([
        ['Export', false],
        ['Refresh', false],
        ['More actions', false],
      ])
      const exportButton = within(actionsGroup()).getByRole('button', {name: 'Export'})
      expect(exportButton).toHaveAttribute('title', 'Export')
      await user.click(exportButton)
      expect(actions[0]!.run).toHaveBeenCalledTimes(1)
    })

    it('then moves the buttons into the menu, the last first', async () => {
      mockToolbarLayout(265)
      const {user} = renderZone(<Toolbar actions={iconActions()} />)
      expect(shownActions()).toEqual([
        ['Export', false],
        ['More actions', false],
      ])
      await user.click(within(actionsGroup()).getByRole('button', {name: 'More actions'}))
      expect((await screen.findAllByRole('menuitem')).map(item => item.textContent)).toEqual(['Refresh', 'Print'])
    })

    it('takes the narrow form when nothing else fits, and the wide one again once it has room', () => {
      mockToolbarLayout(200)
      const {container} = renderZone(<Toolbar actions={iconActions()} />)
      expect(container.querySelector('[data-slot="filter-and-display"]')).toBeInTheDocument()
      expect(screen.queryByRole('group', {name: 'Actions'})).not.toBeInTheDocument()

      frameWidth = 530
      resize()
      expect(container.querySelector('[data-slot="filter-and-display"]')).not.toBeInTheDocument()
      expect(shownActions()).toEqual([
        ['Export', true],
        ['Refresh', true],
        ['More actions', false],
      ])

      frameWidth = 350
      resize()
      expect(shownActions().map(([, labelled]) => labelled)).toEqual([false, false, false])
    })

    describe('beside pinned filters (gap 83)', () => {
      // Three pinned filters of 100 px flow into two rows beside the first row: two rows of 200 px hold all three,
      // two rows of 100 px only two. With labels the first row takes 590 px, with icons 450.
      const pinnedShown = () => within(screen.getByRole('group', {name: 'Filters'})).getAllByRole('button').length

      it('lets the labels of the actions give way before a pinned filter moves behind the filter menu', () => {
        mockToolbarLayout(700, 100)
        renderZone(<Toolbar actions={iconActions()} />, {initialView: 'open'})
        expect(shownActions().map(([, labelled]) => labelled)).toEqual([false, false, false])
        expect(pinnedShown()).toBe(3)
        expect(screen.getByRole('button', {name: 'Filter1 active'})).toBeInTheDocument()
      })

      it('keeps the labels while the filters fit beside them, and takes them again once there is room', () => {
        mockToolbarLayout(700, 100)
        renderZone(<Toolbar actions={iconActions()} />, {initialView: 'open'})
        frameWidth = 900
        resize()
        expect(shownActions().map(([, labelled]) => labelled)).toEqual([true, true, false])
        expect(pinnedShown()).toBe(3)
        frameWidth = 700
        resize()
        expect(shownActions().map(([, labelled]) => labelled)).toEqual([false, false, false])
        expect(pinnedShown()).toBe(3)
      })

      it('moves no button into the menu for the filters: they move into "More filters" then', () => {
        mockToolbarLayout(500, 100)
        renderZone(<Toolbar actions={iconActions()} />, {initialView: 'open'})
        expect(shownActions()).toEqual([
          ['Export', false],
          ['Refresh', false],
          ['More actions', false],
        ])
        expect(screen.getByRole('button', {name: /^More filters/})).toBeInTheDocument()
      })

      it('moves the filters into "More filters" for actions that have no icon to show', () => {
        mockToolbarLayout(530, 100)
        renderZone(<Toolbar actions={makeActions()} />, {initialView: 'open'})
        expect(shownActions()).toEqual([
          ['Export', true],
          ['Refresh', true],
          ['More actions', false],
        ])
        expect(pinnedShown()).toBe(2)
      })
    })

    it('keeps the labels of actions without an icon and moves them into the menu instead', () => {
      mockToolbarLayout(340)
      renderZone(<Toolbar actions={makeActions()} />)
      expect(shownActions()).toEqual([
        ['Export', true],
        ['More actions', false],
      ])
    })
  })

  describe('number of matches (gap 54)', () => {
    it('stands before the search with showCount and follows filters and search', async () => {
      const {container, collection} = renderZone(<Toolbar showCount />)
      const all = collection().allRows.length
      const count = container.querySelector<HTMLElement>('[data-slot="match-count"]')!
      expect(count).toHaveTextContent(`${all} results`)
      expect(count).toHaveAttribute('role', 'status')
      expect(count.parentElement!.nextElementSibling).toContainElement(container.querySelector('[data-slot="search-toggle"]'))
      act(() => collection().setSearch('printer'))
      await waitFor(() => expect(count).toHaveTextContent(`${collection().total} of ${all}`))
    })

    it('insets the count and the conditions that open the row like the label of a button', () => {
      const {container} = renderZone(<Toolbar showCount conditionsInRow filterMenu={false} display={false} />, {initialView: 'open', initialState: {filters: [{field: 'team', operator: 'in', values: ['workplace']}]}})
      expect(container.querySelector('[data-slot="toolbar-row"] > [data-slot="filter-row"]')).toHaveClass('first:pl-2.5')
      expect(container.querySelector('[data-slot="match-count-cell"]')).toHaveClass('[[data-slot=end]:first-child>&]:pl-2.5')
    })

    it('is left out without showCount, and stands in the narrow form as well', () => {
      const {container, unmount} = renderZone(<Toolbar />)
      expect(container.querySelector('[data-slot="match-count"]')).toBeNull()
      unmount()
      isMobile.value = true
      renderZone(<Toolbar showCount />, {german: true})
      expect(document.querySelector('[data-slot="match-count"]')).toHaveTextContent(/^\d+ Treffer$/)
    })
  })

  describe('below md', () => {
    beforeEach(() => {
      isMobile.value = true
    })

    it('is the search and one button, with the actions in a menu', () => {
      const {container} = renderZone(<Toolbar actions={makeActions()} />, {initialView: 'open'})
      // One row whose parts are centred.
      expect(container.querySelector('[data-slot="toolbar-row"]')).toHaveClass('items-center')
      expect(container.querySelector('[data-slot="filters"]')).toBeNull()
      const row = container.querySelector<HTMLElement>('[data-slot="toolbar-row"]')!
      expect(within(row).getAllByRole('button').map(button => button.textContent || button.getAttribute('aria-label'))).toEqual(['Filter and display1, 1 active', 'More actions'])
      // The conditions stand in the secondary area of the card, as in the wide form.
      expect(within(container.querySelector<HTMLElement>('[data-slot="card-secondary"]')!).getByRole('group', {name: 'Active filters'})).toBeInTheDocument()
      expect(screen.getByRole('textbox', {name: 'Search…'})).toBeInTheDocument()
      expect(screen.queryByRole('button', {name: 'Priority'})).not.toBeInTheDocument()
    })

    it('opens a sheet with the filter and display settings that writes the same state', async () => {
      const {user, collection} = renderZone(<Toolbar />)
      await user.click(screen.getByRole('button', {name: 'Filter and display'}))
      const sheet = await screen.findByRole('dialog', {name: 'Filter and display'})
      expect(within(sheet).getAllByRole('heading', {level: 2}).map(heading => heading.textContent)).toEqual(['Filter and display', 'Filter', 'Display'])

      await user.click(within(sheet).getByRole('button', {name: 'Status'}))
      await user.click(within(sheet).getByRole('checkbox', {name: 'Waiting'}))
      expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['waiting']}])
    })

    it('writes the search', async () => {
      const {user, collection} = renderZone(<Toolbar />)
      await user.type(screen.getByRole('textbox', {name: 'Search…'}), 'router')
      await waitFor(() => expect(collection().state.search).toBe('router'))
    })

    it('keeps the name of the sheet button while its label is hidden on a phone', () => {
      renderZone(<Toolbar />, {initialView: 'open'})
      const button = screen.getByRole('button', {name: /^Filter and display/})
      expect(button).toHaveAccessibleName('Filter and display, 1 active')
      // The label is for assistive technology below `sm` and visible from there on.
      expect(within(button).getByText('Filter and display')).toHaveClass('sr-only', 'sm:not-sr-only')
      expect(within(button).getByText('1').closest('[aria-hidden="true"]')).not.toBeNull()
    })

    it('shows the pinned filters that are chips at the top of the sheet, wrapping and with their label', async () => {
      const {user, collection} = renderZone(<Toolbar />, {fields: chipServiceRequestFields, views: chipServiceRequestViews, initialView: 'open', filterCounts: true})
      await user.click(screen.getByRole('button', {name: /^Filter and display/}))
      const sheet = await screen.findByRole('dialog', {name: 'Filter and display'})
      const pinned = sheet.querySelector<HTMLElement>('[data-slot="pinned-chips"]')!
      expect(within(pinned).getAllByRole('group').map(group => group.getAttribute('aria-label'))).toEqual(['Status', 'Due', 'Billable'])
      expect(within(pinned).getByRole('group', {name: 'Status'})).toHaveClass('flex-wrap')
      expect(within(within(pinned).getByRole('group', {name: 'Billable'})).getByRole('button', {name: /^Yes/})).toHaveAttribute('aria-pressed', 'false')

      await user.click(within(pinned).getByRole('button', {name: /^Overdue/}))
      expect(collection().state.filters).toContainEqual({field: 'due', operator: 'lt', values: ['@today']})
      expect(within(pinned).getByRole('button', {name: /^Overdue/})).toHaveAttribute('aria-pressed', 'true')
    })
  })
})
