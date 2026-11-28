import {describe, expect, it} from 'vitest'
import {screen, waitFor, within} from '@testing-library/react'
import {renderZone} from '../internal/collection/test-harness'
import {defineFields} from '../lib/fields'
import {CollectionBreakdown} from './CollectionBreakdown'
import {dependentServiceRequestFields, serviceRequests, type ServiceRequest} from './collection-story-data'

/** The rows of the breakdown as "label count". */
const rows = (name: string) => within(screen.getByRole('list', {name})).getAllByRole('listitem').map(item => item.textContent)
const countBy = (pick: (row: ServiceRequest) => string | undefined, list = serviceRequests) => {
  const counts = new Map<string, number>()
  for (const row of list) {
    const key = pick(row)
    if (key !== undefined) counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return counts
}

describe('CollectionBreakdown', () => {
  it('counts the rows per option in the order of the definition', () => {
    renderZone(<CollectionBreakdown field="status" />)
    const counts = countBy(row => row.status)
    expect(rows('Status')).toEqual([
      `New${counts.get('new')}`,
      `Planned${counts.get('planned')}`,
      `In progress${counts.get('active')}`,
      `Waiting${counts.get('waiting')}`,
      `Done${counts.get('done')}`,
    ])
  })

  it('lists references by frequency and counts the rows without a value', () => {
    renderZone(<CollectionBreakdown field="owner" />)
    const listed = rows('Owner')
    const unassigned = serviceRequests.filter(row => row.owner === null).length
    expect(listed).toHaveLength(7)
    expect(listed[6]).toBe(`No value${unassigned}`)
    const counts = countBy(row => row.owner?.label)
    expect(listed.slice(0, 6).sort()).toEqual([...counts].map(([label, count]) => `${label}${count}`).sort())
  })

  it('follows the filters on other fields and the search', async () => {
    const {collection} = renderZone(<CollectionBreakdown field="status" />)
    collection().setFilters([{field: 'priority', operator: 'in', values: ['urgent']}])
    const urgent = serviceRequests.filter(row => row.priority === 'urgent')
    const counts = countBy(row => row.status, urgent)
    await waitFor(() => expect(rows('Status').join(' ')).toContain(`New${counts.get('new')}`))
    expect(rows('Status').reduce((total, text) => total + Number(text?.match(/\d+$/)?.[0]), 0)).toBe(urgent.length)
  })

  it('toggles a value in the filter of the field', async () => {
    const {user, collection} = renderZone(<CollectionBreakdown field="status" />)
    await user.click(screen.getByRole('button', {name: /^Waiting/}))
    expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['waiting']}])
    expect(screen.getByRole('button', {name: /^Waiting/})).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', {name: /^Waiting/}))
    expect(collection().state.filters).toEqual([])
    expect(rows('Status')).toHaveLength(5)
  })

  it('counts without the filter on its own field: every value keeps its count and the chosen ones are marked', async () => {
    const {user, collection} = renderZone(<CollectionBreakdown field="status" />)
    const before = rows('Status')
    await user.click(screen.getByRole('button', {name: /^Waiting/}))
    await user.click(screen.getByRole('button', {name: /^Done/}))
    expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['waiting', 'done']}])
    expect(collection().rows.every(row => row.status === 'waiting' || row.status === 'done')).toBe(true)
    expect(rows('Status')).toEqual(before)
    const pressed = within(screen.getByRole('list', {name: 'Status'})).getAllByRole('button').map(button => button.getAttribute('aria-pressed'))
    expect(pressed).toEqual(['false', 'false', 'false', 'true', 'true'])
  })

  it('counts the rows the other filters leave, also while its own field is filtered', () => {
    renderZone(<CollectionBreakdown field="status" />, {
      initialState: {
        filters: [
          {field: 'status', operator: 'in', values: ['new']},
          {field: 'priority', operator: 'in', values: ['urgent']},
        ],
      },
    })
    const urgent = serviceRequests.filter(row => row.priority === 'urgent')
    const counts = countBy(row => row.status, urgent)
    expect(rows('Status').reduce((total, text) => total + Number(text?.match(/\d+$/)?.[0]), 0)).toBe(urgent.length)
    expect(rows('Status')).toContain(`New${counts.get('new')}`)
  })

  describe('server mode', () => {
    const page = serviceRequests.slice(0, 5)

    it('shows the counts of the app instead of counting the loaded page', () => {
      renderZone(<CollectionBreakdown field="status" counts={{new: 40, done: 7, waiting: 0, '': 3}} />, {mode: 'server', rows: page, total: 50})
      expect(rows('Status')).toEqual(['New40', 'Waiting0', 'Done7', 'No value3'])
    })

    it('names references by the loaded rows and marks the values of the filter', () => {
      const owner = page.find(row => row.owner !== null)!.owner!
      renderZone(<CollectionBreakdown field="owner" counts={{[owner.id]: 9, 'p-unknown': 2}} />, {
        mode: 'server',
        rows: page,
        total: 50,
        initialState: {filters: [{field: 'owner', operator: 'in', values: [owner.id]}]},
      })
      expect(rows('Owner')).toEqual([`${owner.label}9`, 'p-unknown2'])
      expect(screen.getByRole('button', {name: new RegExp(`^${owner.label}`)})).toHaveAttribute('aria-pressed', 'true')
    })

    it('counts the loaded rows without counts', () => {
      renderZone(<CollectionBreakdown field="billable" />, {mode: 'server', rows: page, total: 50})
      const billable = page.filter(row => row.billable).length
      expect(rows('Billable')).toEqual([`Yes${billable}`, `No${page.length - billable}`])
    })
  })

  it('keeps a value of the filter in the list although no row carries it', () => {
    renderZone(<CollectionBreakdown field="status" />, {
      initialState: {filters: [{field: 'status', operator: 'in', values: ['done']}, {field: 'title', operator: 'contains', values: ['no such request']}]},
    })
    expect(rows('Status')).toEqual(['Done0'])
    expect(screen.getByRole('button', {name: /^Done/})).toHaveAttribute('aria-pressed', 'true')
  })

  it('sets a single value for a boolean field', async () => {
    const {user, collection} = renderZone(<CollectionBreakdown field="billable" />)
    const billable = serviceRequests.filter(row => row.billable).length
    expect(rows('Billable')).toEqual([`Yes${billable}`, `No${60 - billable}`])
    await user.click(screen.getByRole('button', {name: /^No/}))
    expect(collection().state.filters).toEqual([{field: 'billable', operator: 'is', values: ['false']}])
    await user.click(screen.getByRole('button', {name: /^No/}))
    expect(collection().state.filters).toEqual([])
  })

  it('sets the day for a date field', async () => {
    const {user, collection} = renderZone(<CollectionBreakdown field="due" />, {rows: serviceRequests.slice(0, 3)})
    await user.click(within(screen.getByRole('list', {name: 'Due'})).getAllByRole('button')[0])
    expect(collection().state.filters).toEqual([{field: 'due', operator: 'eq', values: [expect.stringMatching(/^2026-\d\d-\d\d$/)]}])
    expect(collection().rows).toHaveLength(1)
  })

  it('marks the current user for a filter that names the user by the token, and lists no token', async () => {
    const {user, collection} = renderZone(<CollectionBreakdown field="owner" />, {
      currentUser: {id: 'p-01', label: 'Ada Brandt'},
      initialState: {filters: [{field: 'owner', operator: 'in', values: ['@me']}]},
    })
    const list = screen.getByRole('list', {name: 'Owner'})
    expect(within(list).queryByText('@me')).toBeNull()
    expect(within(list).getAllByRole('button', {pressed: true}).map(button => button.textContent?.replace(/\d+$/, ''))).toEqual(['Ada Brandt'])
    expect(rows('Owner')).toHaveLength(7)

    // Switching the user off removes the token; a second click sets the plain id.
    await user.click(screen.getByRole('button', {name: /^Ada Brandt/}))
    expect(collection().state.filters).toEqual([])
    await user.click(screen.getByRole('button', {name: /^Ada Brandt/}))
    expect(collection().state.filters).toEqual([{field: 'owner', operator: 'in', values: ['p-01']}])
  })

  it('lists no row for the token without a current user', () => {
    renderZone(<CollectionBreakdown field="owner" />, {initialState: {filters: [{field: 'owner', operator: 'in', values: ['@me']}]}})
    const list = screen.getByRole('list', {name: 'Owner'})
    expect(within(list).queryByText('@me')).toBeNull()
    expect(within(list).queryAllByRole('button', {pressed: true})).toEqual([])
  })

  it('marks the day a date preset of one day stands for, and lists no preset', async () => {
    const {user, collection} = renderZone(<CollectionBreakdown field="due" />, {initialState: {filters: [{field: 'due', operator: 'eq', values: ['@today']}]}})
    const list = screen.getByRole('list', {name: 'Due'})
    expect(within(list).queryByText(/@/)).toBeNull()
    // The story collection resolves presets against 20 May 2026.
    const marked = within(list).getAllByRole('button', {pressed: true})
    expect(marked).toHaveLength(1)
    expect(marked[0]).toHaveTextContent(/^05\/20\/2026/)
    await user.click(within(list).getByRole('button', {pressed: true}))
    expect(collection().state.filters).toEqual([])
  })

  it('marks nothing for a preset that is a period', () => {
    renderZone(<CollectionBreakdown field="due" />, {initialState: {filters: [{field: 'due', operator: 'eq', values: ['@thisWeek']}]}})
    const list = screen.getByRole('list', {name: 'Due'})
    expect(within(list).queryByText(/@/)).toBeNull()
    expect(within(list).queryAllByRole('button', {pressed: true})).toEqual([])
  })

  it('removes the filter that depends on the field', async () => {
    const {user, collection} = renderZone(<CollectionBreakdown field="team" />, {
      fields: dependentServiceRequestFields,
      initialState: {filters: [{field: 'team', operator: 'in', values: ['infrastructure']}, {field: 'owner', operator: 'in', values: ['p-03']}]},
    })
    await user.click(screen.getByRole('button', {name: /^Infrastructure/}))
    expect(collection().state.filters).toEqual([])
  })

  it('says so when there is nothing to break down, and renders nothing for an unknown field', () => {
    const {unmount} = renderZone(<CollectionBreakdown field="status" />, {rows: []})
    expect(screen.getByText('Nothing to break down')).toBeInTheDocument()
    unmount()
    const {container} = renderZone(<CollectionBreakdown field="gone" />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows a numeric field without toggles', () => {
    const fields = defineFields<ServiceRequest>([{id: 'estimate', label: 'Estimate', type: 'duration', groupable: true}])
    renderZone(<CollectionBreakdown field="estimate" />, {fields, views: [], rows: serviceRequests.slice(0, 2)})
    expect(within(screen.getByRole('list', {name: 'Estimate'})).getAllByRole('button').every(button => (button as HTMLButtonElement).disabled)).toBe(true)
  })

  it('takes the German labels from the language package', () => {
    renderZone(<CollectionBreakdown field="billable" />, {german: true})
    expect(rows('Billable')[0]).toMatch(/^Ja\d+$/)
    expect(rows('Billable')[1]).toMatch(/^Nein\d+$/)
  })
})
