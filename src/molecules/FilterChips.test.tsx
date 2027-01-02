import {describe, expect, it} from 'vitest'
import {screen, within} from '@testing-library/react'
import {renderZone, type ZoneOptions} from '../internal/collection/test-harness'
import type {CollectionView} from '../lib/collection'
import {CircleDot} from '../particles/icons'
import {chipServiceRequestFields, serviceRequestFields, serviceRequests, STATUS_OPTIONS} from '../organisms/collection-story-data'
import {FilterChips, type FilterChipsProps} from './FilterChips'
import {FilterRow} from './FilterRow'

function setup(props: FilterChipsProps, options: ZoneOptions = {}) {
  return renderZone(<FilterChips {...props} />, {fields: chipServiceRequestFields, ...options})
}

const chip = (name: string | RegExp) => screen.getByRole('button', {name})
const pressed = () => screen.getAllByRole('button').filter(button => button.getAttribute('aria-pressed') === 'true').map(button => button.textContent)
const countOf = (status: string) => serviceRequests.filter(request => request.status === status).length

describe('FilterChips', () => {
  describe('a choice', () => {
    it('renders one toggle per option in a group named by the field', () => {
      setup({field: 'status'})
      const group = screen.getByRole('group', {name: 'Status'})
      expect(within(group).getAllByRole('button').map(button => button.textContent)).toEqual(STATUS_OPTIONS.map(option => option.label))
      expect(within(group).getAllByRole('button').every(button => button.getAttribute('aria-pressed') === 'false')).toBe(true)
    })

    it('writes an ordinary `in` condition and reads it back as pressed chips', async () => {
      const {user, collection} = setup({field: 'status'})
      await user.click(chip('New'))
      await user.click(chip('Waiting'))
      expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['new', 'waiting']}])
      expect(pressed()).toEqual(['New', 'Waiting'])
      await user.click(chip('New'))
      await user.click(chip('Waiting'))
      expect(collection().state.filters).toEqual([])
      expect(pressed()).toEqual([])
    })

    it('shows the filter of the view it stands in', () => {
      setup({field: 'status'}, {initialView: 'open'})
      expect(pressed()).toEqual(['New', 'Planned', 'In progress', 'Waiting'])
    })

    it('is operated with the keyboard: Tab moves between the chips, Space and Enter toggle', async () => {
      const {user, collection} = setup({field: 'status'})
      await user.tab()
      expect(chip('New')).toHaveFocus()
      await user.keyboard(' ')
      await user.tab()
      expect(chip('Planned')).toHaveFocus()
      await user.keyboard('{Enter}')
      expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['new', 'planned']}])
    })
  })

  describe('counts', () => {
    it('shows none unless the collection or the prop asks for them', () => {
      setup({field: 'status'})
      expect(document.querySelector('[data-slot="count"]')).toBeNull()
      expect(chip('New')).toHaveAccessibleName('New')
    })

    it('counts the rows behind each chip and makes the number part of its name', () => {
      setup({field: 'status'}, {filterCounts: true})
      expect(chip(/^New/)).toHaveAccessibleName(`New, ${countOf('new')} rows`)
      expect(within(chip(/^Done/)).getByText(String(countOf('done')))).toHaveAttribute('aria-hidden', 'true')
    })

    it('counts without the filter on its own field, so the other chips keep their numbers', async () => {
      const {user} = setup({field: 'status'}, {filterCounts: true})
      await user.click(chip(/^New/))
      expect(chip(/^New/)).toHaveAttribute('aria-pressed', 'true')
      expect(chip(/^Done/)).toHaveAccessibleName(`Done, ${countOf('done')} rows`)
    })

    it('counts with the search and the filters on other fields', () => {
      setup({field: 'status'}, {filterCounts: true, initialState: {filters: [{field: 'billable', operator: 'is', values: ['true']}], search: 'printer'}})
      const expected = serviceRequests.filter(request => request.billable && request.title.toLowerCase().includes('printer') && request.status === 'new').length
      expect(chip(/^New/)).toHaveAccessibleName(`New, ${expected} ${expected === 1 ? 'row' : 'rows'}`)
    })

    it('takes the numbers of the app for the field, which is how server mode gets them', () => {
      setup({field: 'status'}, {mode: 'server', filterCounts: {status: {new: 1, done: 2400}}})
      expect(chip(/^New/)).toHaveAccessibleName('New, 1 row')
      expect(chip(/^Done/)).toHaveAccessibleName('Done, 2,400 rows')
      // An option without a number shows none.
      expect(chip('Planned')).toHaveAccessibleName('Planned')
    })

    it('lets the prop win over the collection', () => {
      setup({field: 'status', counts: false}, {filterCounts: true})
      expect(document.querySelector('[data-slot="count"]')).toBeNull()
    })

    it('does not count one page of a server answer', () => {
      setup({field: 'status', counts: true}, {mode: 'server'})
      expect(document.querySelector('[data-slot="count"]')).toBeNull()
    })

    it('reads the number in the language of the package', () => {
      setup({field: 'status'}, {german: true, filterCounts: {status: {new: 1, done: 2400}}})
      expect(chip(/^New/)).toHaveAccessibleName('New, 1 Zeile')
      expect(chip(/^Done/)).toHaveAccessibleName('Done, 2.400 Zeilen')
    })
  })

  describe('a yes/no field', () => {
    it('is a yes and a no chip in a group named by the field, with a number each, that exclude each other', async () => {
      const {user, collection} = setup({field: 'billable'}, {filterCounts: true})
      const billable = serviceRequests.filter(request => request.billable).length
      const group = screen.getByRole('group', {name: 'Billable'})
      expect(within(group).getAllByRole('button').map(button => button.getAttribute('data-value'))).toEqual(['true', 'false'])
      expect(chip(/^Yes/)).toHaveAccessibleName(`Yes, ${billable} rows`)
      expect(chip(/^No/)).toHaveAccessibleName(`No, ${serviceRequests.length - billable} rows`)
      await user.click(chip(/^Yes/))
      expect(collection().state.filters).toEqual([{field: 'billable', operator: 'is', values: ['true']}])
      expect(pressed()).toEqual([expect.stringMatching(/^Yes/)])
      await user.click(chip(/^No/))
      expect(collection().state.filters).toEqual([{field: 'billable', operator: 'is', values: ['false']}])
      expect(pressed()).toEqual([expect.stringMatching(/^No/)])
      await user.click(chip(/^No/))
      expect(collection().state.filters).toEqual([])
    })

    it('takes the labels of the field and of the language', () => {
      setup({field: 'billable'}, {german: true})
      expect(chip('Ja')).toBeInTheDocument()
      expect(chip('Nein')).toBeInTheDocument()
    })
  })

  describe('a yes/no field shown as a toggle', () => {
    it('is one chip named by the field that keeps the rows that are true, with its number', async () => {
      const {user, collection} = renderZone(<FilterChips field="billable" />, {views: [], filterCounts: true})
      const billable = serviceRequests.filter(request => request.billable).length
      const group = screen.getByRole('group', {name: 'Billable'})
      expect(within(group).getAllByRole('button')).toHaveLength(1)
      expect(document.querySelector('[data-slot="filter-chips-label"]')).toBeNull()
      const toggle = chip(/^Billable/)
      expect(toggle).toHaveAccessibleName(`Billable, ${billable} rows`)
      await user.click(toggle)
      expect(collection().state.filters).toEqual([{field: 'billable', operator: 'is', values: ['true']}])
      expect(toggle).toHaveAttribute('aria-pressed', 'true')
      // A switch is tinted neutral while it is on.
      expect(toggle).toHaveClass('state-tinted', 'tint-neutral')
      expect(toggle).not.toHaveClass('tint-primary')
      await user.click(toggle)
      expect(collection().state.filters).toEqual([])
    })

    it('shows the icon of the field alone with `filterAs: "icon"`, named and titled by its label', async () => {
      const Glyph = ({className}: {className?: string}) => <svg data-testid="glyph" className={className} />
      const fields = serviceRequestFields.map(field => (field.id === 'billable' && field.type === 'boolean' ? {...field, icon: Glyph, filterAs: 'icon' as const} : field))
      const {user, collection} = renderZone(<FilterChips field="billable" />, {fields, views: []})
      const toggle = chip('Billable')
      expect(toggle).toHaveTextContent('')
      expect(toggle).toHaveAttribute('title', 'Billable')
      expect(within(toggle).getByTestId('glyph')).toBeInTheDocument()
      await user.click(toggle)
      expect(collection().state.filters).toEqual([{field: 'billable', operator: 'is', values: ['true']}])
      expect(toggle).toHaveAttribute('aria-pressed', 'true')
    })

    it('toggles "false" for a field that offers only that value, named by its label for it', async () => {
      const fields = serviceRequestFields.map(field => (field.id === 'billable' ? {...field, filterValues: ['false'], labels: {true: 'Billable', false: 'Not billable'}} : field))
      const {user, collection} = renderZone(<FilterChips field="billable" />, {fields, views: []})
      await user.click(chip('Not billable'))
      expect(collection().state.filters).toEqual([{field: 'billable', operator: 'is', values: ['false']}])
    })

    it('stays off under a condition it does not express, which the filter row keeps showing until the toggle replaces it', async () => {
      const views: CollectionView[] = [{id: 'unbilled', label: 'Not billable', state: {filters: [{field: 'billable', operator: 'is', values: ['false']}]}}]
      const {user, collection} = renderZone(
        <>
          <FilterChips field="billable" />
          <FilterRow />
        </>,
        {views},
      )
      const rowTexts = () => [...document.querySelectorAll('[data-slot="filter-row"] [data-slot="filter-chip"]')].map(element => element.textContent)
      expect(chip('Billable')).toHaveAttribute('aria-pressed', 'false')
      expect(rowTexts()).toEqual(['Billable is No'])
      await user.click(chip('Billable'))
      expect(collection().state.filters).toEqual([{field: 'billable', operator: 'is', values: ['true']}])
      await user.click(chip('Billable'))
      expect(collection().state.filters).toEqual([])
      expect(rowTexts()).toEqual([])
    })
  })

  describe('the form of the quick filters', () => {
    it('gives every chip the height, radius and type of the pills and the icon of its option', () => {
      const fields = chipServiceRequestFields.map(field =>
        field.id === 'status' && field.type === 'select' ? {...field, options: field.options.map(option => ({...option, icon: CircleDot}))} : field,
      )
      renderZone(
        <>
          <FilterChips field="status" />
          <FilterChips field="team" />
        </>,
        {fields, views: []},
      )
      const items = [...within(screen.getByRole('group', {name: 'Status'})).getAllByRole('button'), screen.getByRole('button', {name: 'Team'})]
      for (const item of items) expect(item).toHaveClass('h-7', 'rounded-control', 'caption', 'font-medium')
      expect(chip('New').querySelector('[data-slot="option-icon"]')).not.toBeNull()
    })
  })

  describe('a date field', () => {
    it('offers its date chips and sets one period at a time', async () => {
      const {user, collection} = setup({field: 'due'}, {filterCounts: true})
      const group = screen.getByRole('group', {name: 'Due'})
      expect(within(group).getAllByRole('button').map(button => button.textContent?.replace(/[\d,].*$/, ''))).toEqual(['Overdue', 'Today', 'This week', 'Next week', 'No date'])
      const withoutDate = serviceRequests.filter(request => request.due === null).length
      expect(chip(/^No date/)).toHaveAccessibleName(`No date, ${withoutDate} rows`)

      await user.click(chip(/^Overdue/))
      expect(collection().state.filters).toEqual([{field: 'due', operator: 'lt', values: ['@today']}])
      await user.click(chip(/^Overdue/))
      await user.click(chip(/^Today/))
      expect(collection().state.filters).toEqual([{field: 'due', operator: 'between', values: ['@today']}])
      await user.click(chip(/^This week/))
      expect(collection().state.filters).toEqual([{field: 'due', operator: 'between', values: ['@thisWeek']}])
      expect(pressed()).toHaveLength(1)
      await user.click(chip(/^No date/))
      expect(collection().state.filters).toEqual([{field: 'due', operator: 'empty', values: []}])
      await user.click(chip(/^No date/))
      expect(collection().state.filters).toEqual([])
    })

    it('switches every chip off, also in a view that filters the field: what is pressed is the filter', async () => {
      const upToToday: CollectionView = {id: 'mine', label: 'Mine', state: {filters: [{field: 'due', operator: 'lte', values: ['@today']}]}}
      const {user, collection} = setup({field: 'due'}, {initialView: 'mine', initialUserViews: [upToToday]})
      expect(pressed().map(text => text?.replace(/[\d,].*$/, ''))).toEqual(['Overdue', 'Today'])
      await user.click(chip(/^Overdue/))
      expect(collection().state.filters).toEqual([{field: 'due', operator: 'between', values: ['@today']}])
      await user.click(chip(/^Today/))
      expect(collection().state.filters).toEqual([])
      expect(pressed()).toEqual([])
    })

    it('names its chips in the language of the package', () => {
      setup({field: 'due'}, {german: true})
      expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(['Überfällig', 'Heute', 'Diese Woche', 'Nächste Woche', 'Ohne Datum'])
    })

    it('writes overdue together with a period as one condition up to the end of that period', async () => {
      const {user, collection} = renderZone(
        <>
          <FilterChips field="due" />
          <FilterRow />
        </>,
        {fields: chipServiceRequestFields, filterCounts: true},
      )
      const todayCount = chip(/^Today/).textContent
      await user.click(chip(/^Overdue/))
      await user.click(chip(/^Today/))
      expect(collection().state.filters).toEqual([{field: 'due', operator: 'lte', values: ['@today']}])
      expect(pressed().map(text => text?.replace(/[\d,].*$/, ''))).toEqual(['Overdue', 'Today'])
      // The rows are those due up to and including today, and the filter row says so in words.
      const expected = serviceRequests.filter(request => request.due !== null && request.due <= '2026-05-20')
      expect(collection().rows.map(row => row.id)).toEqual(expected.map(row => row.id))
      expect(within(screen.getByRole('group', {name: 'Active filters'})).getByText('on or before', {exact: false})).toBeInTheDocument()
      // Each chip keeps counting its own rows.
      expect(chip(/^Today/).textContent).toBe(todayCount)

      await user.click(chip(/^This week/))
      expect(collection().state.filters).toEqual([{field: 'due', operator: 'lte', values: ['@thisWeek']}])
      await user.click(chip(/^Overdue/))
      expect(collection().state.filters).toEqual([{field: 'due', operator: 'between', values: ['@thisWeek']}])
    })

    it('shows exactly the rows of the pressed chips when overdue meets a period without today', async () => {
      const {user, collection} = renderZone(<FilterChips field="due" />, {fields: chipServiceRequestFields, filterCounts: true})
      const count = (name: RegExp) => Number(chip(name).querySelector('[data-slot="count"]')?.textContent)
      const overdue = count(/^Overdue/)
      const nextWeek = count(/^Next week/)
      await user.click(chip(/^Overdue/))
      expect(collection().rows).toHaveLength(overdue)
      // Next week takes the place of overdue: together they would keep today and the rest of this week as well.
      await user.click(chip(/^Next week/))
      expect(collection().state.filters).toEqual([{field: 'due', operator: 'between', values: ['@nextWeek']}])
      expect(pressed().map(text => text?.replace(/[\d,].*$/, ''))).toEqual(['Next week'])
      expect(collection().rows).toHaveLength(nextWeek)
      await user.click(chip(/^Overdue/))
      expect(collection().state.filters).toEqual([{field: 'due', operator: 'lt', values: ['@today']}])
      expect(collection().rows).toHaveLength(overdue)
    })

    it('shows a view "today and overdue" as both chips pressed', () => {
      const views: CollectionView[] = [{id: 'due-now', label: 'Due now', state: {filters: [{field: 'due', operator: 'lte', values: ['@today']}]}}]
      setup({field: 'due'}, {views})
      expect(pressed()).toEqual(['Overdue', 'Today'])
    })
  })

  describe('a person field', () => {
    it('offers the people the rows carry and writes their ids', async () => {
      const {user, collection} = setup({field: 'owner'})
      const group = screen.getByRole('group', {name: 'Owner'})
      expect(within(group).getAllByRole('button').map(button => button.textContent)).toEqual([
        'Ada Brandt',
        'Jonas Keller',
        'Lena Voss',
        'Mira Solberg',
        'Noah Lindqvist',
        'Tariq Hale',
      ])
      await user.click(chip('Mira Solberg'))
      expect(collection().state.filters).toEqual([{field: 'owner', operator: 'in', values: ['p-03']}])
    })

    it('shows a filter on the current user through that user\'s chip', () => {
      setup({field: 'owner'}, {currentUser: {id: 'p-03', label: 'Mira Solberg'}, initialState: {filters: [{field: 'owner', operator: 'in', values: ['@me']}]}})
      expect(pressed()).toEqual(['Mira Solberg'])
    })
  })

  describe('the condition of the active view', () => {
    const notBillable = {field: 'billable', operator: 'is' as const, values: ['false']}
    const views: CollectionView[] = [
      {id: 'unbilled', label: 'Not billable', state: {filters: [{field: 'status', operator: 'in', values: ['new']}, notBillable]}},
    ]
    const zone = (
      <>
        <FilterChips field="billable" />
        <FilterChips field="status" />
        <FilterRow />
      </>
    )
    const rowTexts = () => [...document.querySelectorAll('[data-slot="filter-row"] [data-slot="filter-chip"]')].map(element => element.textContent)

    it('shows the condition of the view pressed and leaves the field without a condition when its chip is switched off', async () => {
      const {user, collection} = renderZone(zone, {fields: chipServiceRequestFields, views})
      const toggle = chip('Yes')
      expect(toggle).toHaveAttribute('aria-pressed', 'false')
      expect(chip('No')).toHaveAttribute('aria-pressed', 'true')
      expect(collection().dirty).toBe(false)
      expect(rowTexts()).toEqual(['Status is New', 'Billable is No'])

      await user.click(toggle)
      expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['new']}, {field: 'billable', operator: 'is', values: ['true']}])
      expect(toggle).toHaveAttribute('aria-pressed', 'true')
      expect(collection().dirty).toBe(true)
      expect(rowTexts()).toEqual(['Status is New', 'Billable is Yes'])

      await user.click(toggle)
      // A click switches exactly the chip it hits: neither chip is pressed, and the field filters nothing.
      expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['new']}])
      expect(pressed()).toEqual(['New'])
      expect(collection().dirty).toBe(true)
      expect(rowTexts()).toEqual(['Status is New'])
    })

    it('holds for the chips of a choice: switching the last one off leaves the field without a condition', async () => {
      const {user, collection} = renderZone(zone, {fields: chipServiceRequestFields, views})
      await user.click(chip('Done'))
      await user.click(chip('New'))
      expect(collection().state.filters).toContainEqual({field: 'status', operator: 'in', values: ['done']})
      await user.click(chip('Done'))
      expect(collection().state.filters).toEqual([notBillable])
      expect(pressed()).toEqual(['No'])
    })

    it('removes the condition where the view sets none', async () => {
      const {user, collection} = setup({field: 'billable'})
      await user.click(chip('Yes'))
      await user.click(chip('Yes'))
      expect(collection().state.filters).toEqual([])
      expect(collection().dirty).toBe(false)
    })
  })

  describe('forms and fallbacks', () => {
    it('shows the label of the field and lets the chips wrap where it is asked to', () => {
      const {container} = setup({field: 'status', wrap: true, showLabel: true})
      expect(within(container.querySelector<HTMLElement>('[data-slot="filter-chips"]')!).getByText('Status')).toHaveAttribute('aria-hidden', 'true')
      expect(screen.getByRole('group', {name: 'Status'})).toHaveClass('flex-wrap')
    })

    it('renders the pill of the filter control for a field that does not ask for chips', () => {
      setup({field: 'team'})
      expect(screen.getByRole('button', {name: 'Team'})).toHaveAttribute('data-slot', 'filter-control')
      expect(document.querySelector('[data-slot="filter-chips"]')).toBeNull()
    })

    it('renders the locked pill while the field waits for another one', () => {
      const fields = chipServiceRequestFields.map(field => (field.id === 'owner' ? {...field, dependsOn: 'team'} : field))
      setup({field: 'owner'}, {fields})
      expect(screen.getByRole('button', {name: 'Owner'})).toHaveAttribute('aria-disabled', 'true')
    })

    it('renders nothing for an unknown field', () => {
      const {container} = setup({field: 'nothing'})
      expect(container).toBeEmptyDOMElement()
    })
  })
})
