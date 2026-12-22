import {describe, expect, it} from 'vitest'
import {act, screen, within} from '@testing-library/react'
import {mockLayout, renderZone} from '../internal/collection/test-harness'
import type {FilterCondition} from '../lib/collection'
import {chipServiceRequestFields, chipServiceRequestViews, dependentServiceRequestFields} from '../organisms/collection-story-data'
import {FilterRow} from './FilterRow'
import {Toolbar} from '../organisms/Toolbar'

const FILTERS: FilterCondition[] = [
  {field: 'status', operator: 'in', values: ['new', 'active']},
  {field: 'priority', operator: 'notIn', values: ['low']},
  {field: 'owner', operator: 'in', values: ['p-03']},
  {field: 'due', operator: 'between', values: ['@thisWeek']},
  {field: 'cost', operator: 'between', values: ['250', '1200']},
  {field: 'estimate', operator: 'gte', values: ['90']},
  {field: 'billable', operator: 'is', values: ['true']},
  {field: 'title', operator: 'contains', values: ['printer']},
  {field: 'team', operator: 'empty', values: []},
]

/** The texts of the chips of the conditions, in order: the names of their buttons. */
const chipTexts = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement>('[data-slot="filter-chip"]')].map(chip => within(chip).getAllByRole('button')[0].textContent)

describe('FilterRow', () => {
  it('renders nothing without a filter, a sorting and a search term', () => {
    const {container} = renderZone(<FilterRow />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing for a search of blanks', () => {
    const {container} = renderZone(<FilterRow />, {initialState: {search: '   '}})
    expect(container).toBeEmptyDOMElement()
  })

  it('describes every condition in words', () => {
    const {container} = renderZone(<FilterRow />, {initialState: {filters: FILTERS}})
    expect(screen.getByRole('group', {name: 'Active filters'})).toBeInTheDocument()
    expect(chipTexts(container)).toEqual([
      'Status is one of New, In progress',
      'Priority is not Low',
      'Owner is Mira Solberg',
      'Due is This week',
      'Cost between €250.00 – €1,200.00',
      'Estimate at least 1:30',
      'Billable is Yes',
      'Title contains printer',
      'Team is empty',
    ])
  })

  it('marks every filter chip with the field of its condition', () => {
    const {container} = renderZone(<FilterRow />, {initialState: {filters: FILTERS}})
    const chips = [...container.querySelectorAll<HTMLElement>('[data-slot="filter-chip"]')]
    expect(chips.map(chip => chip.dataset.field)).toEqual(FILTERS.map(condition => condition.field))
  })

  it('draws every chip of the row in the chip form with a cross that removes it', () => {
    const {container} = renderZone(<FilterRow />, {initialState: {filters: FILTERS, search: 'printer'}})
    const chips = container.querySelectorAll<HTMLElement>('[data-slot="filter-chip"], [data-slot="search-chip"]')
    expect(chips.length).toBe(FILTERS.length + 1)
    for (const chip of chips) {
      expect(chip).toHaveClass('h-7', 'rounded-control', 'border', 'surface-control', 'caption', 'font-medium')
      expect(chip).not.toHaveClass('rounded-full')
      const buttons = within(chip).getAllByRole('button')
      expect(buttons[buttons.length - 1]).toHaveClass('size-4')
    }
  })

  it('describes every condition in German with the language package', () => {
    const {container} = renderZone(<FilterRow />, {german: true, initialState: {filters: FILTERS, sort: [{field: 'due', direction: 'desc'}], search: 'drucker'}})
    expect(screen.getByRole('group', {name: 'Aktive Filter'})).toBeInTheDocument()
    expect(chipTexts(container)).toEqual([
      'Status ist eines von New, In progress',
      'Priority ist nicht Low',
      'Owner ist Mira Solberg',
      'Due ist Diese Woche',
      'Cost zwischen 250,00 € – 1.200,00 €',
      'Estimate mindestens 1:30',
      'Billable ist Ja',
      'Title enthält printer',
      'Team ist leer',
    ])
    expect(container.querySelector('[data-slot="sort-chip"]')).toHaveTextContent('Sortiert nach Due (absteigend)')
    expect(container.querySelector('[data-slot="search-chip"]')).toHaveTextContent('Suche: drucker')
    expect(screen.getByRole('button', {name: 'Filter entfernen: Status ist eines von New, In progress'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Alle entfernen'})).toBeInTheDocument()
  })

  it('removes a condition through its chip', async () => {
    const {user, collection} = renderZone(<FilterRow />, {initialState: {filters: FILTERS.slice(0, 2)}})
    await user.click(screen.getByRole('button', {name: 'Remove filter: Status is one of New, In progress'}))
    expect(collection().state.filters).toEqual([FILTERS[1]])
    await user.click(screen.getByRole('button', {name: 'Remove filter: Priority is not Low'}))
    expect(collection().state.filters).toEqual([])
    expect(screen.queryByRole('group', {name: 'Active filters'})).not.toBeInTheDocument()
  })

  it('shows the chosen values alone in the form values, one chip each, the field named for assistive technology only', () => {
    const {container} = renderZone(<FilterRow chipForm="values" />, {initialState: {filters: FILTERS.slice(0, 2)}})
    const chips = [...container.querySelectorAll<HTMLElement>('[data-slot="filter-chip"]')]
    expect(chips.map(chip => chip.dataset.field)).toEqual(['status', 'status', 'priority'])
    expect(chips.map(chip => within(chip).getAllByRole('button')[0].textContent)).toEqual(['Status: New', 'Status: In progress', 'Priority is not Low'])
    expect(chips.map(chip => chip.querySelector('.sr-only')?.textContent)).toEqual(['Status: ', 'Status: ', 'Priority '])
  })

  it('removes one value through its chip in the form values and keeps the others', async () => {
    const {user, collection} = renderZone(<FilterRow chipForm="values" />, {initialState: {filters: FILTERS.slice(0, 1)}})
    await user.click(screen.getByRole('button', {name: 'Remove filter: Status: New'}))
    expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['active']}])
    await user.click(screen.getByRole('button', {name: 'Remove filter: Status: In progress'}))
    expect(collection().state.filters).toEqual([])
  })

  it('removes the filter that depends on a removed one', async () => {
    const {user, collection} = renderZone(<FilterRow />, {
      fields: dependentServiceRequestFields,
      initialState: {filters: [{field: 'team', operator: 'in', values: ['infrastructure']}, {field: 'owner', operator: 'in', values: ['p-03']}]},
    })
    await user.click(screen.getByRole('button', {name: 'Remove filter: Team is Infrastructure'}))
    expect(collection().state.filters).toEqual([])
  })

  it('reopens the editor of a condition from its chip', async () => {
    const {user, collection} = renderZone(<FilterRow />, {initialState: {filters: FILTERS.slice(0, 2)}})
    await user.click(screen.getByRole('button', {name: 'Status is one of New, In progress'}))
    const editor = await screen.findByRole('dialog', {name: 'Status'})
    expect(within(editor).getByRole('checkbox', {name: 'New'})).toBeChecked()
    expect(within(editor).getByRole('checkbox', {name: 'Done'})).not.toBeChecked()
    await user.click(within(editor).getByRole('checkbox', {name: 'Done'}))
    expect(collection().state.filters[0]).toEqual({field: 'status', operator: 'in', values: ['new', 'active', 'done']})
    expect(screen.getByRole('button', {name: 'Status is one of New, In progress, Done', hidden: true})).toBeInTheDocument()

    // The chip and its editor stay while the operator changes.
    await user.click(within(editor).getByRole('combobox', {name: 'Condition'}))
    await user.click(await screen.findByRole('option', {name: 'is none of'}))
    expect(collection().state.filters).toEqual([{field: 'status', operator: 'notIn', values: ['new', 'active', 'done']}, FILTERS[1]])
    expect(screen.getByRole('dialog', {name: 'Status'})).toBeInTheDocument()
  })

  it('opens the editor with the condition of the chip when a field carries two', async () => {
    const {user} = renderZone(<FilterRow />, {
      initialState: {filters: [{field: 'cost', operator: 'gte', values: ['100']}, {field: 'cost', operator: 'lte', values: ['900']}]},
    })
    await user.click(screen.getByRole('button', {name: 'Cost at most €900.00'}))
    const editor = await screen.findByRole('dialog', {name: 'Cost'})
    expect(within(editor).getByRole('combobox', {name: 'Condition'})).toHaveTextContent('at most')
    expect(within(editor).getByRole('textbox', {name: 'Cost'})).toHaveValue('900.00')
  })

  it('shows the sorting and the search term as chips of their own', async () => {
    const {user, container, collection} = renderZone(<FilterRow />, {
      initialState: {sort: [{field: 'due', direction: 'asc'}, {field: 'cost', direction: 'desc'}], search: 'printer'},
    })
    expect(container.querySelector('[data-slot="sort-chip"]')).toHaveTextContent('Sorted by Due (ascending), Cost (descending)')
    expect(container.querySelector('[data-slot="search-chip"]')).toHaveTextContent('Search: printer')
    await user.click(screen.getByRole('button', {name: 'Remove sorting'}))
    expect(collection().state.sort).toEqual([])
    await user.click(screen.getByRole('button', {name: 'Clear search'}))
    expect(collection().state.search).toBe('')
    expect(container).toBeEmptyDOMElement()
  })

  it('shows the sorting alone without "Clear all"', () => {
    renderZone(<FilterRow />, {initialState: {sort: [{field: 'due', direction: 'asc'}]}})
    expect(screen.getByRole('button', {name: 'Remove sorting'})).toBeInTheDocument()
    expect(screen.queryByRole('button', {name: 'Clear all'})).not.toBeInTheDocument()
  })

  describe('clear all', () => {
    it('clears filters and search on a view without filters', async () => {
      const {user, collection} = renderZone(<FilterRow />, {initialState: {filters: FILTERS.slice(0, 2), search: 'printer', sort: [{field: 'due', direction: 'asc'}]}})
      await user.click(screen.getByRole('button', {name: 'Clear all'}))
      expect(collection().state.filters).toEqual([])
      expect(collection().state.search).toBe('')
      // The sorting is display, not a filter.
      expect(collection().state.sort).toEqual([{field: 'due', direction: 'asc'}])
    })

    it('goes back to the filters of the view first, then removes them as well', async () => {
      const {user, collection} = renderZone(<FilterRow />, {
        initialView: 'open',
        initialState: {filters: [{field: 'status', operator: 'in', values: ['done']}, FILTERS[1]], search: 'printer'},
      })
      await user.click(screen.getByRole('button', {name: 'Clear all'}))
      expect(collection().state.filters).toEqual(collection().baseState.filters)
      expect(collection().state.search).toBe('')
      expect(collection().dirty).toBe(false)

      await user.click(screen.getByRole('button', {name: 'Clear all'}))
      expect(collection().state.filters).toEqual([])
      expect(collection().dirty).toBe(true)
    })
  })

  describe('beside the toolbar', () => {
    const zone = (
      <>
        <Toolbar />
        <FilterRow />
      </>
    )
    const rowChipTexts = () =>
      [...document.querySelectorAll<HTMLElement>('[data-slot="filter-row"] [data-slot="filter-chip"]')].map(chip => within(chip).getAllByRole('button')[0].textContent)

    it('renders nothing of its own: the toolbar shows the conditions in the secondary area of its card', () => {
      renderZone(zone, {initialView: 'open', initialState: {filters: [{field: 'team', operator: 'in', values: ['workplace']}]}})
      const rows = document.querySelectorAll('[data-slot="filter-row"]')
      expect(rows).toHaveLength(1)
      expect(document.querySelector('[data-slot="toolbar"] [data-slot="card-secondary"]')).toContainElement(rows[0] as HTMLElement)
    })

    it('does not repeat a condition whose pinned control stands in the toolbar', () => {
      // The view "open" pins status, priority and owner; its status condition shows in the pill.
      renderZone(zone, {initialView: 'open', initialState: {filters: [{field: 'status', operator: 'in', values: ['new']}, {field: 'team', operator: 'in', values: ['workplace']}]}})
      expect(rowChipTexts()).toEqual(['Team is Workplace'])
    })

    it('does not repeat the condition of a quick filter that has moved into "More filters": its count stands for it', () => {
      // A row of 270 px for quick filters of 100 px and a menu of 60 px: status and priority stay, the owner moves.
      const restore = mockLayout({containerWidth: 270, itemWidth: 100})
      try {
        renderZone(zone, {initialView: 'open', initialState: {filters: [{field: 'status', operator: 'in', values: ['new']}, {field: 'owner', operator: 'in', values: ['p-03']}]}})
        expect(within(screen.getByRole('group', {name: 'Filters'})).queryByRole('button', {name: /^Owner/})).toBeNull()
        expect(screen.getByRole('button', {name: 'More filters, 1 active'})).toBeInTheDocument()
        expect(rowChipTexts()).toEqual([])
      } finally {
        restore()
      }
    })

    it('keeps a condition the pinned chips cannot show, and leaves out one they show pressed', () => {
      const chips = {fields: chipServiceRequestFields, views: chipServiceRequestViews, initialView: 'open'}
      renderZone(zone, {...chips, initialState: {filters: [{field: 'due', operator: 'between', values: ['@lastMonth']}, {field: 'billable', operator: 'is', values: ['false']}]}})
      expect(rowChipTexts()).toEqual(['Due is Last month'])
    })

    it('shows the sorting only when it deviates from the view, and its cross returns to the view', async () => {
      const {user, collection} = renderZone(zone, {initialView: 'open'})
      // The view sorts by due date itself.
      expect(collection().state.sort).toEqual([{field: 'due', direction: 'asc'}])
      expect(document.querySelector('[data-slot="sort-chip"]')).toBeNull()
      act(() => collection().setSort([{field: 'cost', direction: 'desc'}]))
      expect(document.querySelector('[data-slot="sort-chip"]')).toHaveTextContent('Sorted by Cost (descending)')
      await user.click(screen.getByRole('button', {name: 'Remove sorting'}))
      expect(collection().state.sort).toEqual([{field: 'due', direction: 'asc'}])
      expect(document.querySelector('[data-slot="sort-chip"]')).toBeNull()
    })
  })
})
