import {describe, expect, it} from 'vitest'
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

    it('appears with a single view as soon as the state deviates', () => {
      renderZone(<ViewTabs />, {views: serviceRequestViews.slice(0, 1), initialState: {search: 'printer'}})
      expect(tab(/All requests/)).toHaveAttribute('aria-selected', 'true')
      expect(screen.getByRole('button', {name: 'Discard changes'})).toBeInTheDocument()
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
      expect(screen.getByRole('button', {name: 'Änderungen verwerfen'})).toBeInTheDocument()
      expect(screen.getByRole('button', {name: 'Als neue Ansicht speichern…'})).toBeInTheDocument()
    })
  })

  describe('a changed state', () => {
    it('marks the active tab and offers reset and save as on a shipped view', () => {
      renderZone(<ViewTabs />, {initialView: 'open', initialState: {search: 'printer'}})
      expect(tab('Open, changed')).toHaveAttribute('aria-selected', 'true')
      const actions = screen.getByRole('group', {name: 'Changes to the view'})
      expect(within(actions).getAllByRole('button').map(button => button.getAttribute('aria-label'))).toEqual(['Discard changes', 'Save as new view…'])
    })

    it('resets to the view', async () => {
      const {user, collection} = renderZone(<ViewTabs />, {initialView: 'open', initialState: {search: 'printer'}})
      await user.click(screen.getByRole('button', {name: 'Discard changes'}))
      expect(collection().dirty).toBe(false)
      expect(collection().state.search).toBe('')
      expect(screen.queryByRole('group', {name: 'Changes to the view'})).not.toBeInTheDocument()
      expect(tab('Open')).toBeInTheDocument()
    })

    it('saves a view of the user in place', async () => {
      const {user, collection} = renderZone(<ViewTabs />, {
        initialView: 'view-urgent',
        initialUserViews: serviceRequestUserViews,
        initialState: {density: 'compact'},
      })
      await user.click(screen.getByRole('button', {name: 'Save to this view'}))
      expect(collection().dirty).toBe(false)
      expect(collection().views.find(view => view.id === 'view-urgent')?.state.density).toBe('compact')
      expect(screen.queryByRole('button', {name: 'Save to this view'})).not.toBeInTheDocument()
    })

    it('saves the state as a new view under the name from the form', async () => {
      const {user, collection} = renderZone(<ViewTabs />, {initialView: 'open', initialState: {search: 'printer'}})
      await user.click(screen.getByRole('button', {name: 'Save as new view…'}))
      const form = await screen.findByRole('dialog', {name: 'Save as new view…'})
      const submit = within(form).getByRole('button', {name: 'Save view'})
      expect(submit).toBeDisabled()
      await user.type(within(form).getByRole('textbox', {name: 'Name of the view'}), '  Printer requests ')
      await user.click(submit)

      const saved = collection().activeView
      expect(saved?.label).toBe('Printer requests')
      expect(saved?.readonly).toBeUndefined()
      expect(saved?.state.search).toBe('printer')
      expect(saved?.pinnedFilters).toEqual(['status', 'priority', 'owner'])
      expect(collection().dirty).toBe(false)
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(tab('Printer requests')).toHaveAttribute('aria-selected', 'true')
    })

    it('submits the form with Enter and leaves it with cancel', async () => {
      const {user, collection} = renderZone(<ViewTabs />, {initialView: 'open', initialState: {search: 'printer'}})
      await user.click(screen.getByRole('button', {name: 'Save as new view…'}))
      await user.click(await screen.findByRole('button', {name: 'Cancel'}))
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(collection().views).toHaveLength(4)

      await user.click(screen.getByRole('button', {name: 'Save as new view…'}))
      await user.type(await screen.findByRole('textbox', {name: 'Name of the view'}), 'Mine{Enter}')
      expect(collection().activeView?.label).toBe('Mine')
    })

    it('offers only reset without a place to save views', () => {
      renderZone(<ViewTabs />, {initialView: 'open', initialUserViews: null, initialState: {search: 'printer'}})
      const actions = screen.getByRole('group', {name: 'Changes to the view'})
      expect(within(actions).getAllByRole('button').map(button => button.getAttribute('aria-label'))).toEqual(['Discard changes'])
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
    it('is a segment group at 28 px: a grey track, the active tab white with a light shadow, a number as a Count', () => {
      const {container} = renderZone(<ViewTabs />, {viewCounts: true})
      const list = container.querySelector<HTMLElement>('[role="tablist"]')!
      expect(list).toHaveClass('h-7', 'bg-surface-2', 'p-0.5')
      expect(container.querySelector('[data-slot="view-tabs"]')).not.toHaveClass('border-b')
      const active = container.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')!
      expect(active).toHaveClass('aria-selected:bg-card', 'aria-selected:shadow-[var(--elev-card)]')
      expect(active.querySelector('[data-slot="count"]')).not.toBeNull()
    })
  })

  describe('density', () => {
    it('follows the density of the state of the collection in its spacing, while the tabs keep the height of a segment group', () => {
      const {container, collection} = renderZone(<ViewTabs />)
      const bar = () => container.querySelector<HTMLElement>('[data-slot="view-tabs"]')!
      expect(bar()).toHaveAttribute('data-density', 'comfortable')
      expect(bar()).toHaveClass('gap-3')
      expect(tab('Open')).toHaveClass('h-6')
      act(() => collection().setDensity('compact'))
      expect(bar()).toHaveAttribute('data-density', 'compact')
      expect(bar()).toHaveClass('gap-2')
      expect(tab('Open')).toHaveClass('h-6')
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
