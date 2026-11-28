import {beforeEach, describe, expect, it, vi} from 'vitest'
import {screen, waitFor, within} from '@testing-library/react'
import {mockLayout, renderZone} from '../internal/collection/test-harness'
import type {Action} from '../lib/actions'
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

const slots = (container: HTMLElement) => [...container.querySelectorAll('[data-slot="toolbar"] > [data-slot]')].map(group => group.getAttribute('data-slot'))

describe('Toolbar', () => {
  describe('groups', () => {
    it('has the four groups in fixed order: filters, display, search, actions', () => {
      const {container} = renderZone(<Toolbar actions={makeActions()} />)
      expect(slots(container)).toEqual(['filters', 'display', 'end'])
      const end = container.querySelector('[data-slot="end"]')!
      expect([...end.children].map(group => group.getAttribute('data-slot'))).toEqual(['search', 'actions'])
      expect(within(screen.getByRole('group', {name: 'Filters'})).getByRole('button', {name: 'Filter'})).toBeInTheDocument()
      expect(screen.getByRole('button', {name: 'Display'})).toBeInTheDocument()
      expect(within(screen.getByRole('search')).getByRole('textbox', {name: 'Search…'})).toBeInTheDocument()
    })

    it('leaves out the search and the actions when there are none', () => {
      const {container} = renderZone(<Toolbar search={false} />)
      expect(slots(container)).toEqual(['filters', 'display'])
      expect(screen.queryByRole('search')).not.toBeInTheDocument()
    })

    it('takes the German labels from the language package', () => {
      renderZone(<Toolbar actions={makeActions()} />, {german: true})
      expect(screen.getByRole('group', {name: 'Filter'})).toBeInTheDocument()
      expect(screen.getByRole('button', {name: 'Anzeige'})).toBeInTheDocument()
      expect(screen.getByRole('group', {name: 'Aktionen'})).toBeInTheDocument()
      expect(screen.getByRole('textbox', {name: 'Suchen…'})).toBeInTheDocument()
    })
  })

  describe('filters', () => {
    it('shows the filter controls the active view pins, before the filter menu', () => {
      renderZone(<Toolbar />, {initialView: 'open'})
      const buttons = within(screen.getByRole('group', {name: 'Filters'})).getAllByRole('button').map(button => button.textContent)
      expect(buttons).toEqual(['Status: New, Planned, In progress, Waiting', 'Priority', 'Owner', 'Filter11 active'])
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

    it('stays single-line: pinned controls that do not fit are left out, the filter menu stays and counts them', () => {
      // A row of 150 px with pinned controls of 100 px each: one of the three controls fits.
      const restore = mockLayout({containerWidth: 150, itemWidth: 100})
      try {
        renderZone(<Toolbar />, {initialView: 'open'})
        const group = screen.getByRole('group', {name: 'Filters'})
        expect(within(group).getAllByRole('button')[0]).toHaveTextContent('Status: New, Planned, In progress, Waiting')
        expect(within(group).getAllByRole('button')).toHaveLength(2)
        const menu = within(group).getByRole('button', {name: 'Filter1 active2 more pinned filters in the menu'})
        expect(within(menu).getByText('+2').closest('[aria-hidden="true"]')).not.toBeNull()
      } finally {
        restore()
      }
    })

    it('shows no count of hidden filters while every pinned control fits', () => {
      renderZone(<Toolbar />, {initialView: 'open'})
      expect(within(screen.getByRole('group', {name: 'Filters'})).getAllByRole('button')).toHaveLength(4)
      expect(document.querySelector('[data-slot="hidden-pinned"]')).toBeNull()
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
      const input = screen.getByRole('textbox', {name: 'Search requests…'})
      await user.type(input, 'toner')
      expect(collection().state.search).toBe('')
      await waitFor(() => expect(collection().state.search).toBe('toner'))
      expect(collection().rows.length).toBeGreaterThan(0)
      expect(collection().rows.every(row => row.title.toLowerCase().includes('toner'))).toBe(true)
    })

    it('shows the search term of the state', () => {
      renderZone(<Toolbar />, {initialState: {search: 'printer'}})
      expect(screen.getByRole('textbox', {name: 'Search…'})).toHaveValue('printer')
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

  describe('below md', () => {
    beforeEach(() => {
      isMobile.value = true
    })

    it('is the search and one button, with the actions in a menu', () => {
      renderZone(<Toolbar actions={makeActions()} />, {initialView: 'open'})
      expect(screen.getAllByRole('button').map(button => button.textContent || button.getAttribute('aria-label'))).toEqual(['Filter and display11 active', 'More actions'])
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

      await user.click(within(sheet).getByRole('radio', {name: 'Compact'}))
      expect(collection().state.density).toBe('compact')
    })

    it('writes the search', async () => {
      const {user, collection} = renderZone(<Toolbar />)
      await user.type(screen.getByRole('textbox', {name: 'Search…'}), 'router')
      await waitFor(() => expect(collection().state.search).toBe('router'))
    })
  })
})
