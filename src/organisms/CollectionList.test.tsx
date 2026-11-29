import {afterEach, describe, expect, it, vi} from 'vitest'
import {act, render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {Collection} from '../hooks/use-collection'
import {TicketCollection, ticketFields, tickets, type Ticket, type TicketCollectionProps} from '../internal/record-list/test-harness'
import type {RowActions} from '../lib/actions'
import type {FormSaveResult} from '../lib/form'
import {RecordField} from '../molecules/RecordField'
import {CollectionList, type CollectionListProps} from './CollectionList'

function setup(props: Partial<CollectionListProps<Ticket>> = {}, harness: Omit<TicketCollectionProps, 'children' | 'onCollection'> = {}) {
  const latest: {collection: Collection<Ticket> | null} = {collection: null}
  const view = render(
    <TicketCollection {...harness} onCollection={collection => (latest.collection = collection)}>
      <CollectionList<Ticket> renderRow={ticket => ({title: ticket.title})} {...props} />
    </TicketCollection>,
  )
  return {...view, collection: () => latest.collection!}
}

const entries = () => screen.queryAllByRole('listitem')
const titles = () => entries().map(item => item.querySelector('[data-slot="content"]')?.textContent)
const entry = (title: string) => screen.getByText(title).closest<HTMLElement>('[role="listitem"]')!
const groupHeader = (label: string) => screen.getByText(label).closest<HTMLElement>('[data-slot="group-header"]')!
const groupLabels = () => Array.from(document.querySelectorAll('[data-slot="group-header"] > span[id]')).map(label => label.textContent)

describe('CollectionList', () => {
  it('shows the rows of the collection through the row renderer', () => {
    setup({'aria-label': 'Tickets'})
    expect(screen.getByRole('list', {name: 'Tickets'})).toBeInTheDocument()
    expect(titles()).toEqual(tickets.map(ticket => ticket.title))
  })

  it('follows the search, the filters and the sorting of the collection', () => {
    const {collection} = setup()
    act(() => collection().setSort([{field: 'cost', direction: 'desc'}]))
    expect(titles()).toEqual(['Move phone', 'Renew licence', 'Check backup', 'Unlock account'])
    act(() => collection().setFilters([{field: 'status', operator: 'in', values: ['done']}]))
    expect(titles()).toEqual(['Renew licence', 'Check backup'])
    act(() => collection().setSearch('backup'))
    expect(titles()).toEqual(['Check backup'])
  })

  it('groups by the grouping of the collection, with label, count and the sums of the fields', () => {
    const {collection} = setup()
    act(() => collection().setGrouping('status'))
    expect(groupLabels()).toEqual(['New', 'In progress', 'Done'])
    const done = groupHeader('Done')
    expect(within(done).getByText('2 entries')).toBeInTheDocument()
    expect(within(done).getByText('Estimate').nextElementSibling).toHaveTextContent('2 hr')
    expect(within(done).getByText('Cost').nextElementSibling).toHaveTextContent('€500.00')
    expect(within(screen.getByRole('list', {name: 'Done'})).getAllByRole('listitem')).toHaveLength(2)
    act(() => collection().setGrouping(null))
    expect(groupLabels()).toEqual([])
  })

  it('orders the groups by the sort direction of the grouping field', () => {
    const {collection} = setup()
    act(() => {
      collection().setGrouping('status')
      collection().setSort([{field: 'status', direction: 'desc'}])
    })
    expect(groupLabels()).toEqual(['Done', 'In progress', 'New'])
  })

  it('sums only the visible fields and formats durations by the display option', () => {
    const {collection} = setup()
    act(() => {
      collection().setGrouping('status')
      collection().setDisplay('duration', 'decimal')
    })
    expect(within(groupHeader('Done')).getByText('Estimate').nextElementSibling).toHaveTextContent('2.00')
    act(() => collection().setColumns(['title', 'cost']))
    expect(within(groupHeader('Done')).queryByText('Estimate')).toBeNull()
    expect(within(groupHeader('Done')).getByText('Cost')).toBeInTheDocument()
  })

  it('carries the density of the collection', () => {
    const {container, collection} = setup()
    expect(container.querySelector('[data-slot="collection-list"]')).toHaveAttribute('data-density', 'comfortable')
    act(() => collection().setDensity('compact'))
    expect(container.querySelector('[data-slot="collection-list"]')).toHaveAttribute('data-density', 'compact')
  })

  it('shows one page of a paging collection, with the count and the sums of the whole group in its header', () => {
    const {collection} = setup({}, {options: {pageSize: 1}})
    act(() => collection().setGrouping('status'))
    expect(titles()).toEqual(['Unlock account'])
    act(() => collection().setPage(3))
    expect(titles()).toHaveLength(1)
    const done = groupHeader('Done')
    expect(within(done).getByText('2 entries')).toBeInTheDocument()
    expect(within(done).getByText('Cost').nextElementSibling).toHaveTextContent('€500.00')
  })

  it('colours a sum in a group header by the thresholds of its field', () => {
    const fields = ticketFields.map(field => (field.id === 'cost' ? {...field, thresholds: [{from: 450, tone: 'destructive' as const}]} : field))
    const {collection} = setup({}, {options: {fields}})
    act(() => collection().setGrouping('status'))
    expect(within(groupHeader('Done')).getByText('€500.00')).toHaveClass('text-destructive-text')
    expect(within(groupHeader('New')).getByText('€100.00')).not.toHaveClass('text-destructive-text')
  })

  describe('group header', () => {
    it('renders the label through `groupLabel`, with the field, the key, the rows and the default label like the table', () => {
      const groupLabel = vi.fn(({field, key, rows}: {field: {label: string}; key: string; rows: Ticket[]}) => `${field.label} ${key}: ${rows.length}`)
      const {collection} = setup({groupLabel})
      act(() => collection().setGrouping('status'))
      expect(groupLabels()).toEqual(['Status new: 1', 'Status active: 1', 'Status done: 2'])
      expect(groupLabel).toHaveBeenCalledWith({field: collection().fields[1], key: 'done', rows: [tickets[0], tickets[2]], label: 'Done'})
    })

    it('shows a description and a passive summary of a group, with the field like the table', () => {
      const {collection} = setup({
        groupDescription: ({field, key}) => (key === 'done' ? `${field.label}: closed` : undefined),
        groupSummary: ({key, rows}) => (key === 'done' ? <span>{rows.length} billed</span> : null),
      })
      act(() => collection().setGrouping('status'))
      const header = screen.getByText('Done').closest<HTMLElement>('[data-slot="group-header"]')!
      expect(within(header).getByText('Status: closed')).toHaveAttribute('data-slot', 'group-description')
      expect(screen.getByRole('group', {name: 'Done'})).toHaveAccessibleDescription('Status: closed')
      expect(header.querySelector('[data-slot="group-summary"]')).toHaveTextContent('2 billed')
    })

    it('shows the actions of a group at the end of its header', async () => {
      const user = userEvent.setup()
      const run = vi.fn()
      const groupActions = vi.fn((group: {key: string; rows: Ticket[]}) => [
        {id: 'add', label: `Add ${group.key}`, primary: true, run: () => run(group.key, group.rows.length)},
        {id: 'close', label: 'Close all'},
      ])
      const {collection} = setup({groupActions})
      expect(groupActions).not.toHaveBeenCalled()
      act(() => collection().setGrouping('status'))
      const header = groupHeader('Done')
      await user.click(within(header).getByRole('button', {name: 'Add done'}))
      expect(run).toHaveBeenCalledWith('done', 2)
      expect(groupActions.mock.calls[0][0]).toMatchObject({field: collection().fields[1]})
      await user.click(within(header).getByRole('button', {name: 'Group actions'}))
      expect((await screen.findAllByRole('menuitem')).map(item => item.textContent)).toEqual(['Close all'])
    })
  })

  describe('height', () => {
    afterEach(() => {
      vi.restoreAllMocks()
    })
    const frame = () => document.querySelector<HTMLElement>('[data-slot="row-list"]')!
    const withLayout = () => vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800)

    it('grows with its content by default and fills its parent with `maxHeight="fill"`', () => {
      withLayout()
      const {unmount} = setup()
      expect(frame()).not.toHaveClass('max-h-full')
      unmount()
      setup({maxHeight: 'fill', className: 'mt-2'})
      expect(document.querySelector('[data-slot="collection-list"]')).toHaveClass('flex', 'h-full', 'min-h-0', 'flex-col', 'mt-2')
      expect(frame()).toHaveClass('max-h-full', 'min-h-0')
    })

    it('fills inside a page that fills, and a height of its own wins', () => {
      withLayout()
      const {unmount} = setup({}, {page: {fill: true}})
      expect(frame()).toHaveClass('max-h-full')
      unmount()
      setup({maxHeight: 400}, {page: {fill: true}})
      expect(frame()).not.toHaveClass('max-h-full')
      expect((frame().firstElementChild as HTMLElement).style.maxHeight).toBe('400px')
    })
  })

  describe('selection', () => {
    it('offers no selection without bulk actions', () => {
      setup()
      expect(screen.queryByRole('checkbox')).toBeNull()
    })

    it('offers selection when the list page has bulk actions, and writes it to the collection', async () => {
      const user = userEvent.setup()
      const {collection} = setup({}, {page: {bulkActions: () => []}})
      await user.click(within(entry('Unlock account')).getByRole('checkbox'))
      expect(collection().selection).toEqual(['B'])
      expect(collection().selectedRows).toEqual([tickets[1]])
    })

    it('shows the selection of the collection', () => {
      const {collection} = setup({selectable: true})
      act(() => collection().setSelection(['C']))
      expect(within(entry('Check backup')).getByRole('checkbox')).toBeChecked()
      expect(within(entry('Renew licence')).getByRole('checkbox')).not.toBeChecked()
      act(() => collection().clearSelection())
      expect(within(entry('Check backup')).getByRole('checkbox')).not.toBeChecked()
    })

    it('selects a group of the collection', async () => {
      const user = userEvent.setup()
      const {collection} = setup({selectable: true})
      act(() => collection().setGrouping('status'))
      await user.click(within(groupHeader('Done')).getByRole('checkbox'))
      expect(collection().selection).toEqual(['A', 'C'])
    })
  })

  describe('row actions', () => {
    const rowActions = (ticket: Ticket): RowActions => ({
      primary: {id: 'open', label: `Open ${ticket.id}`},
      menu: [{id: 'close', label: 'Close'}],
    })

    it('takes the row actions and the open handler from the list page', async () => {
      const user = userEvent.setup()
      const onRowOpen = vi.fn()
      setup({}, {page: {rowActions, onRowOpen}})
      expect(within(entry('Move phone')).getByRole('button', {name: 'Open D'})).toBeInTheDocument()
      expect(within(entry('Move phone')).getByRole('button', {name: 'More actions'})).toBeInTheDocument()
      await user.click(screen.getByText('Move phone'))
      expect(onRowOpen).toHaveBeenCalledExactlyOnceWith(tickets[3])
    })

    it('lets its own props override the list page', async () => {
      const user = userEvent.setup()
      const fromPage = vi.fn()
      const own = vi.fn()
      setup(
        {rowActions: ticket => ({primary: {id: 'edit', label: `Edit ${ticket.id}`}}), onRowOpen: own},
        {page: {rowActions, onRowOpen: fromPage}},
      )
      expect(within(entry('Move phone')).getByRole('button', {name: /^Edit D/})).toBeInTheDocument()
      expect(within(entry('Move phone')).queryByRole('button', {name: 'Open D'})).toBeNull()
      await user.click(screen.getByText('Move phone'))
      expect(own).toHaveBeenCalledTimes(1)
      expect(fromPage).not.toHaveBeenCalled()
    })
  })

  describe('states', () => {
    it('shows the loading state of the collection', () => {
      setup({}, {options: {rows: [], loading: true}})
      expect(screen.getByRole('status')).toHaveTextContent('Loading')
      expect(entries()).toHaveLength(0)
    })

    it('shows the error of the collection', () => {
      setup({}, {options: {error: {title: 'The tickets could not be loaded'}}})
      expect(screen.getByRole('alert')).toHaveTextContent('The tickets could not be loaded')
    })

    it('shows "No matches" when the search matches nothing, or the empty state it is given', () => {
      const {collection, rerender} = setup()
      act(() => collection().setSearch('no such ticket'))
      expect(screen.getByText('No matches')).toBeInTheDocument()
      expect(screen.getByText('No entry matches the filters and the search.')).toBeInTheDocument()
      rerender(
        <TicketCollection options={{rows: []}}>
          <CollectionList<Ticket> renderRow={ticket => ({title: ticket.title})} empty={<p>No ticket matches.</p>} />
        </TicketCollection>,
      )
      expect(screen.getByText('No ticket matches.')).toBeInTheDocument()
    })
  })

  describe('server mode', () => {
    it('keeps the order of the rows and takes counts and sums of the groups from the answer', () => {
      const {collection} = setup(
        {groups: [{key: 'done', label: 'Done', count: 12, aggregates: {cost: 4200}}, {key: 'new', label: 'New', count: 7}]},
        {options: {mode: 'server', total: 19}},
      )
      act(() => collection().setSort([{field: 'cost', direction: 'desc'}]))
      expect(titles()).toEqual(tickets.map(ticket => ticket.title))
      act(() => collection().setGrouping('status'))
      expect(groupLabels()).toEqual(['Done', 'New', 'active'])
      const done = groupHeader('Done')
      expect(within(done).getByText('12 entries')).toBeInTheDocument()
      expect(within(done).getByText('Cost').nextElementSibling).toHaveTextContent('€4,200.00')
      expect(within(done).queryByText('Estimate')).toBeNull()
    })

    it('groups the rows as they arrive when the answer names no groups', () => {
      const {collection} = setup({}, {options: {mode: 'server'}})
      act(() => collection().setGrouping('status'))
      expect(groupLabels()).toEqual(['Done', 'New', 'In progress'])
      expect(within(groupHeader('Done')).getByText('Cost').nextElementSibling).toHaveTextContent('€500.00')
    })
  })

  describe('bound fields in a row (gap 63)', () => {
    const editable = ticketFields.map(field => (field.id === 'title' || field.id === 'status' ? {...field, editable: true} : field))
    // Title and description take the app's own content; a bound field there edits quietly in place.
    const boundRow = (ticket: Ticket) => ({
      title: ticket.id,
      description: (
        <>
          <RecordField name="title" />
          <RecordField name="estimate" />
        </>
      ),
    })

    it('gives every row a form of its own: a field shows that row\'s value and saves that row', async () => {
      const user = userEvent.setup()
      const save = vi.fn((): FormSaveResult => ({ok: true}))
      const onRowOpen = vi.fn()
      setup({renderRow: boundRow, rowForm: {save}, onRowOpen}, {options: {fields: editable}})
      const row = entry('Unlock account')
      expect(within(row).getByText('2 hr')).toBeInTheDocument()
      expect(within(row).queryByRole('button', {name: /^Edit Estimate/})).toBeNull()
      await user.click(within(row).getByRole('button', {name: /^Edit Title/}))
      const input = within(row).getByRole('textbox', {name: 'Title'})
      await user.clear(input)
      await user.type(input, 'Unlock account now{Enter}')
      await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(1))
      const [savedRow, change] = save.mock.calls[0] as unknown as [Ticket, {name: string; value: unknown}]
      expect(savedRow.id).toBe('B')
      expect(change).toMatchObject({name: 'title', value: 'Unlock account now'})
      expect(onRowOpen).not.toHaveBeenCalled()
      expect(within(entry('Renew licence')).getByRole('button', {name: /^Edit Title/})).toHaveTextContent('Renew licence')
    })

    it('shows a failed save at the field of its row and keeps the attempted value', async () => {
      const user = userEvent.setup()
      const save = vi.fn((): FormSaveResult => ({ok: false, fieldErrors: {title: ['Name is taken']}}))
      setup({renderRow: boundRow, rowForm: {save}}, {options: {fields: editable}})
      const row = entry('Check backup')
      await user.click(within(row).getByRole('button', {name: /^Edit Title/}))
      await user.type(within(row).getByRole('textbox', {name: 'Title'}), '!{Enter}')
      expect(await within(row).findByText('Name is taken')).toBeInTheDocument()
      expect(within(entry('Renew licence')).queryByText('Name is taken')).toBeNull()
    })

    it('keeps Space and Enter in the field: the row is neither selected nor opened', async () => {
      const user = userEvent.setup()
      const onRowOpen = vi.fn()
      const {collection} = setup({renderRow: boundRow, rowForm: {save: () => ({ok: true})}, onRowOpen, selectable: true}, {options: {fields: editable}})
      const row = entry('Move phone')
      await user.click(within(row).getByRole('button', {name: /^Edit Title/}))
      await user.type(within(row).getByRole('textbox', {name: 'Title'}), ' x{Enter}')
      expect(onRowOpen).not.toHaveBeenCalled()
      expect(collection().selection).toEqual([])
    })

    it('takes the fields of `rowForm` over those of the collection', () => {
      const own = ticketFields.map(field => (field.id === 'estimate' ? {...field, editable: true} : field))
      setup({renderRow: boundRow, rowForm: {fields: own, save: () => ({ok: true})}}, {options: {fields: editable}})
      const row = entry('Unlock account')
      expect(within(row).getByRole('button', {name: /^Edit Estimate/})).toBeInTheDocument()
      expect(within(row).queryByRole('button', {name: /^Edit Title/})).toBeNull()
    })

    it('holds forms only for the rows in view of a virtualised list', () => {
      // jsdom lays nothing out: the scroll area reports 400 px and every row 40 px.
      vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400)
      vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40)
      const many: Ticket[] = Array.from({length: 1000}, (_, index) => ({id: `T${index}`, title: `Ticket ${index}`, status: 'new', estimate: index, cost: 0}))
      const {container} = setup({renderRow: ticket => ({title: ticket.id, description: <RecordField name="title" />}), rowForm: {save: () => ({ok: true})}, maxHeight: 400}, {options: {rows: many, fields: editable}})
      const shown = container.querySelectorAll('[data-slot="record-field"]').length
      expect(shown).toBeGreaterThan(5)
      expect(shown).toBeLessThan(60)
      vi.restoreAllMocks()
    })
  })
})
