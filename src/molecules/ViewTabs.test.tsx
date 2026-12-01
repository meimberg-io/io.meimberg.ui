import {describe, expect, it, vi} from 'vitest'
import {act, screen, within} from '@testing-library/react'
import {mockLayout, renderZone} from '../internal/collection/test-harness'
import {serviceRequestUserViews, serviceRequestViews} from '../organisms/collection-story-data'
import {ViewTabs} from './ViewTabs'

const tab = (name: string | RegExp) => screen.getByRole('tab', {name})

describe('ViewTabs', () => {
  describe('resting state', () => {
    it('renders nothing with a single view and an unchanged state', () => {
      const {container} = renderZone(<ViewTabs />, {views: serviceRequestViews.slice(0, 1)})
      expect(container).toBeEmptyDOMElement()
    })

    it('renders nothing without views', () => {
      const {container} = renderZone(<ViewTabs />, {views: []})
      expect(container).toBeEmptyDOMElement()
    })

    it('renders nothing with a single view even while the state deviates: the changes stand in the toolbar', () => {
      const {container} = renderZone(<ViewTabs />, {views: serviceRequestViews.slice(0, 1), initialState: {search: 'printer'}})
      expect(container).toBeEmptyDOMElement()
    })
  })

  describe('tabs', () => {
    it('lists the views as tabs and marks the active one', () => {
      renderZone(<ViewTabs />, {initialView: 'open'})
      const list = screen.getByRole('tablist', {name: 'Views'})
      expect(within(list).getAllByRole('tab').map(element => element.textContent)).toEqual(['All requests', 'Open', 'Due this week', 'Billable'])
      expect(tab('Open')).toHaveAttribute('aria-selected', 'true')
      expect(tab('All requests')).toHaveAttribute('aria-selected', 'false')
      expect(screen.queryByRole('group', {name: 'Changes to the view'})).not.toBeInTheDocument()
    })

    it('activates a view on click', async () => {
      const {user, collection} = renderZone(<ViewTabs />)
      await user.click(tab('Due this week'))
      expect(collection().activeView?.id).toBe('due-this-week')
      expect(collection().state.filters).toEqual([{field: 'due', operator: 'between', values: ['@thisWeek']}])
      expect(tab('Due this week')).toHaveAttribute('aria-selected', 'true')
    })

    it('keeps one tab in the tab order and moves the focus with the arrow keys without activating', async () => {
      const {user, collection} = renderZone(<ViewTabs />, {initialView: 'open'})
      expect(screen.getAllByRole('tab').map(element => element.tabIndex)).toEqual([-1, 0, -1, -1])
      tab('Open').focus()
      await user.keyboard('{ArrowRight}')
      expect(tab('Due this week')).toHaveFocus()
      await user.keyboard('{End}')
      expect(tab('Billable')).toHaveFocus()
      await user.keyboard('{ArrowRight}')
      expect(tab('All requests')).toHaveFocus()
      await user.keyboard('{ArrowLeft}')
      expect(tab('Billable')).toHaveFocus()
      await user.keyboard('{Home}')
      expect(tab('All requests')).toHaveFocus()
      expect(collection().activeView?.id).toBe('open')
      await user.keyboard('{Enter}')
      expect(collection().activeView?.id).toBe('all')
    })

    it('does not reset a changed state when the active tab is clicked', async () => {
      const {user, collection} = renderZone(<ViewTabs />, {initialView: 'open', initialState: {search: 'printer'}})
      await user.click(tab(/Open/))
      expect(collection().state.search).toBe('printer')
    })

    it('marks shipped views as readonly and gives them no menu', async () => {
      const {user} = renderZone(<ViewTabs />, {initialView: 'open'})
      expect(tab('Open')).toHaveAttribute('data-readonly', 'true')
      expect(tab('Open')).not.toHaveAttribute('aria-haspopup')
      await user.click(tab('Open'))
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    })

    it('takes the German labels from the language package', () => {
      renderZone(<ViewTabs />, {german: true, initialView: 'open', initialState: {search: 'drucker'}})
      expect(screen.getByRole('tablist', {name: 'Ansichten'})).toBeInTheDocument()
      expect(tab('Open, geändert')).toBeInTheDocument()
    })
  })

  describe('a changed state', () => {
    it('marks the active tab by a dot and leaves discarding and saving to the toolbar', () => {
      const {container} = renderZone(<ViewTabs />, {initialView: 'open', initialState: {search: 'printer'}})
      expect(tab('Open, changed')).toHaveAttribute('aria-selected', 'true')
      expect(tab('Open, changed').querySelector('[data-slot="changed"]')).not.toBeNull()
      expect(container.querySelector('[data-slot="view-actions"]')).toBeNull()
    })

    it('offers to save a changed view of the user as a new view through the menu of its tab', async () => {
      const {user, collection} = renderZone(<ViewTabs />, {
        initialView: 'view-urgent',
        initialUserViews: serviceRequestUserViews,
        initialState: {search: 'printer'},
      })
      await user.click(tab('Urgent and high, changed'))
      await user.click(await screen.findByRole('menuitem', {name: 'Save as new view…'}))
      const form = await screen.findByRole('dialog', {name: 'Save as new view…'})
      expect(within(form).getByRole('textbox', {name: 'Name of the view'})).toHaveValue('')
      await user.type(within(form).getByRole('textbox', {name: 'Name of the view'}), 'Printers{Enter}')
      expect(collection().activeView?.label).toBe('Printers')
      expect(collection().activeView?.state.search).toBe('printer')
      expect(collection().views.find(view => view.id === 'view-urgent')?.state.search).not.toBe('printer')
    })
  })

  describe('a view of the user', () => {
    const options = {initialView: 'view-urgent', initialUserViews: serviceRequestUserViews}

    it('selects the view on the first click and opens its menu on the active tab', async () => {
      const {user, collection} = renderZone(<ViewTabs />, {...options, initialView: 'open'})
      expect(tab('Urgent and high')).not.toHaveAttribute('aria-haspopup')
      await user.click(tab('Urgent and high'))
      expect(collection().activeView?.id).toBe('view-urgent')
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()

      expect(tab('Urgent and high')).toHaveAttribute('aria-haspopup', 'menu')
      await user.click(tab('Urgent and high'))
      const menu = await screen.findByRole('menu')
      expect(within(menu).getAllByRole('menuitem').map(item => item.textContent)).toEqual(['Rename', 'Delete'])
    })

    it('renames the view through the form', async () => {
      const {user, collection} = renderZone(<ViewTabs />, options)
      await user.click(tab('Urgent and high'))
      await user.click(await screen.findByRole('menuitem', {name: 'Rename'}))
      const form = await screen.findByRole('dialog', {name: 'Rename'})
      const name = within(form).getByRole('textbox', {name: 'Name of the view'})
      expect(name).toHaveValue('Urgent and high')
      await user.clear(name)
      await user.type(name, 'Escalations')
      await user.click(within(form).getByRole('button', {name: 'Rename'}))
      expect(collection().views.find(view => view.id === 'view-urgent')?.label).toBe('Escalations')
      expect(tab('Escalations')).toHaveAttribute('aria-selected', 'true')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('asks before it deletes the view, then falls back to the default view', async () => {
      const {user, collection} = renderZone(<ViewTabs />, options)
      await user.click(tab('Urgent and high'))
      await user.click(await screen.findByRole('menuitem', {name: 'Delete'}))
      const question = await screen.findByRole('alertdialog', {name: 'Delete the view "Urgent and high"?'})
      expect(question).toHaveAccessibleDescription('The view is removed for good. The rows it shows are not affected.')
      expect(collection().views.some(view => view.id === 'view-urgent')).toBe(true)
      const confirm = within(question).getByRole('button', {name: 'Delete view'})
      expect(confirm.className).toContain('tint-destructive')

      await user.click(confirm)
      expect(collection().views.map(view => view.id)).toEqual(['all', 'open', 'due-this-week', 'billable'])
      expect(collection().activeView?.id).toBe('all')
      expect(screen.queryByRole('tab', {name: 'Urgent and high'})).not.toBeInTheDocument()
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(tab('All requests')).toHaveFocus()
    })

    it('keeps the view when the question is cancelled or dismissed', async () => {
      const {user, collection} = renderZone(<ViewTabs />, options)
      await user.click(tab('Urgent and high'))
      await user.click(await screen.findByRole('menuitem', {name: 'Delete'}))
      await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', {name: 'Cancel'}))
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(collection().activeView?.id).toBe('view-urgent')
      expect(tab('Urgent and high')).toHaveFocus()

      await user.click(tab('Urgent and high'))
      await user.click(await screen.findByRole('menuitem', {name: 'Delete'}))
      await screen.findByRole('alertdialog')
      await user.keyboard('{Escape}')
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(collection().views.some(view => view.id === 'view-urgent')).toBe(true)
    })

    it('asks in German with the language package', async () => {
      const {user} = renderZone(<ViewTabs />, {...options, german: true})
      await user.click(tab('Urgent and high'))
      await user.click(await screen.findByRole('menuitem', {name: 'Löschen'}))
      const question = await screen.findByRole('alertdialog', {name: 'Ansicht „Urgent and high“ löschen?'})
      expect(within(question).getByRole('button', {name: 'Ansicht löschen'})).toBeInTheDocument()
      expect(within(question).getByRole('button', {name: 'Abbrechen'})).toBeInTheDocument()
    })

    it('opens the menu from the keyboard', async () => {
      const {user} = renderZone(<ViewTabs />, options)
      tab('Urgent and high').focus()
      await user.keyboard('{Enter}')
      expect(await screen.findByRole('menu')).toBeInTheDocument()
    })
  })

  describe('counts', () => {
    it('shows no number while the collection carries none', () => {
      renderZone(<ViewTabs />)
      expect(document.querySelector('[data-slot="count"]')).toBeNull()
      expect(tab('Open')).toHaveAccessibleName('Open')
    })

    it('shows the number of rows of each view and makes it part of the name of the tab', () => {
      renderZone(<ViewTabs />, {viewCounts: true})
      expect(tab(/^All requests/)).toHaveAccessibleName('All requests, 60 rows')
      expect(tab(/^Open/)).toHaveAccessibleName('Open, 48 rows')
      expect(within(tab(/^Open/)).getByText('48')).toHaveAttribute('aria-hidden', 'true')
    })

    it('keeps the number of a view while the state deviates from it', async () => {
      renderZone(<ViewTabs />, {viewCounts: true, initialState: {search: 'printer'}})
      expect(tab(/^All requests/)).toHaveAccessibleName('All requests, 60 rows, changed')
    })

    it('takes the numbers of the app, says one row in the singular and leaves a view without a number bare', () => {
      renderZone(<ViewTabs />, {mode: 'server', viewCounts: {all: 1240, open: 1}})
      expect(tab(/^All requests/)).toHaveAccessibleName('All requests, 1,240 rows')
      expect(tab(/^Open/)).toHaveAccessibleName('Open, 1 row')
      expect(tab('Billable')).toHaveAccessibleName('Billable')
    })

    it('reads the number in the language of the package', () => {
      renderZone(<ViewTabs />, {german: true, viewCounts: {all: 1240, open: 1}})
      expect(tab(/^All requests/)).toHaveAccessibleName('All requests, 1.240 Zeilen')
      expect(tab(/^Open/)).toHaveAccessibleName('Open, 1 Zeile')
    })

    it('shows the number in the more menu as well', async () => {
      const restore = mockLayout({containerWidth: 320, itemWidth: 100})
      try {
        const {user} = renderZone(<ViewTabs />, {viewCounts: true, initialView: 'billable'})
        await user.click(screen.getByRole('button', {name: 'More'}))
        const menu = await screen.findByRole('menu')
        expect(within(menu).getByRole('menuitemradio', {name: 'Open, 48 rows'})).toBeInTheDocument()
      } finally {
        restore()
      }
    })
  })

  describe('look', () => {
    it('is a pill of a segment group at 36 px: a grey track, the active tab a white pill, semibold with a light shadow, the number as plain text', () => {
      const {container} = renderZone(<ViewTabs />, {viewCounts: true})
      const track = container.querySelector<HTMLElement>('[role="tablist"] [data-slot="view-group"]')!
      expect(track).toHaveClass('h-9', 'rounded-full', 'bg-surface-2', 'p-0.5')
      expect(container.querySelector('[data-slot="view-tabs"]')).not.toHaveClass('border-b')
      const active = container.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')!
      expect(active).toHaveClass('aria-selected:bg-card', 'aria-selected:shadow-[var(--elev-card)]', 'aria-selected:font-semibold', 'body-sm')
      expect(active.querySelector('[data-slot="count"]')).toHaveAttribute('data-form', 'plain')
      expect(active.querySelector('svg.lucide-chevron-down')).toBeNull()
    })
  })

  describe('groups', () => {
    it('stands the shipped views and those of the user in two segment groups, the views of the user marked by a bookmark', () => {
      const {container} = renderZone(<ViewTabs />, {initialUserViews: serviceRequestUserViews})
      const groups = [...container.querySelectorAll<HTMLElement>('[role="tablist"] > [data-slot="view-group"]')]
      expect(groups.map(group => group.dataset.group)).toEqual(['shipped', 'own'])
      for (const group of groups) expect(group).toHaveAttribute('role', 'none')
      const tabsOf = (group: HTMLElement) => within(group).getAllByRole('tab')
      expect(tabsOf(groups[0]!).map(element => element.textContent)).toEqual(['All requests', 'Open', 'Due this week', 'Billable'])
      expect(tabsOf(groups[0]!).every(element => element.querySelector('[data-slot="own-view"]') === null)).toBe(true)
      expect(tabsOf(groups[1]!).length).toBeGreaterThan(0)
      expect(tabsOf(groups[1]!).every(element => element.querySelector('[data-slot="own-view"]') !== null)).toBe(true)
    })

    it('moves the focus with the arrow keys across both groups', async () => {
      const {user} = renderZone(<ViewTabs />, {initialUserViews: serviceRequestUserViews, initialView: 'billable'})
      tab('Billable').focus()
      await user.keyboard('{ArrowRight}')
      expect(tab('Urgent and high')).toHaveFocus()
    })
  })

  describe('density', () => {
    it('follows the density of the state of the collection in its spacing, while the tabs keep the height of a segment group', () => {
      const {container, collection} = renderZone(<ViewTabs />)
      const bar = () => container.querySelector<HTMLElement>('[data-slot="view-tabs"]')!
      expect(bar()).toHaveAttribute('data-density', 'comfortable')
      expect(bar()).toHaveClass('gap-3')
      expect(tab('Open')).toHaveClass('h-8', 'rounded-full')
      act(() => collection().setDensity('compact'))
      expect(bar()).toHaveAttribute('data-density', 'compact')
      expect(bar()).toHaveClass('gap-2')
      expect(tab('Open')).toHaveClass('h-8')
    })
  })

  describe('overflow', () => {
    it('moves the tabs that do not fit into the more menu and keeps the active tab', async () => {
      // 60 for "more" and 100 per tab in 320: two tabs fit.
      const restore = mockLayout({containerWidth: 320, itemWidth: 100})
      try {
        const {user, collection} = renderZone(<ViewTabs />, {initialView: 'billable'})
        expect(screen.getAllByRole('tab').map(element => element.textContent)).toEqual(['All requests', 'Billable'])
        expect(tab('Billable')).toHaveAttribute('aria-selected', 'true')

        await user.click(screen.getByRole('button', {name: 'More'}))
        const menu = await screen.findByRole('menu')
        expect(within(menu).getAllByRole('menuitemradio').map(item => item.textContent)).toEqual(['Open', 'Due this week'])
        await user.click(within(menu).getByRole('menuitemradio', {name: 'Due this week'}))
        expect(collection().activeView?.id).toBe('due-this-week')
        expect(screen.getAllByRole('tab').map(element => element.textContent)).toEqual(['All requests', 'Due this week'])
      } finally {
        restore()
      }
    })

    it('tells how many tabs moved into "More", and draws "More" as a grey track like the groups beside it', () => {
      const restore = mockLayout({containerWidth: 320, itemWidth: 100})
      try {
        const onOverflow = vi.fn()
        renderZone(<ViewTabs onOverflow={onOverflow} />, {initialView: 'billable'})
        expect(onOverflow).toHaveBeenLastCalledWith(2)
        expect(screen.getByRole('button', {name: 'More'})).toHaveClass('h-9', 'rounded-full', 'bg-surface-2', 'body-sm')
      } finally {
        restore()
      }
    })

    it('shows every tab while there is room', () => {
      const restore = mockLayout({containerWidth: 800, itemWidth: 100})
      try {
        renderZone(<ViewTabs />)
        expect(screen.getAllByRole('tab')).toHaveLength(4)
        expect(screen.queryByRole('button', {name: 'More'})).not.toBeInTheDocument()
      } finally {
        restore()
      }
    })
  })
})
