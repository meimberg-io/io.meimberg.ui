import {describe, expect, it} from 'vitest'
import {screen, within} from '@testing-library/react'
import {renderZone, type ZoneOptions} from '../internal/collection/test-harness'
import type {CollectionView} from '../lib/collection'
import {defineFields, type FieldDefinition} from '../lib/fields'
import {chipServiceRequestFields, serviceRequestFields, type ServiceRequest} from '../organisms/collection-story-data'
import {FilterChips} from './FilterChips'
import {FilterMenu} from './FilterMenu'
import {Toolbar} from '../organisms/Toolbar'

/** The story fields with the given definitions in place of theirs. */
function withFields(base: FieldDefinition<ServiceRequest>[], overrides: Partial<Record<string, object>>): FieldDefinition<ServiceRequest>[] {
  return base.map(field => (overrides[field.id] === undefined ? field : ({...field, ...overrides[field.id]} as FieldDefinition<ServiceRequest>)))
}

async function openEditor(field: string, options: ZoneOptions) {
  const zone = renderZone(<FilterMenu />, options)
  await zone.user.click(screen.getByRole('button', {name: /^Filter/}))
  const dialog = await screen.findByRole('dialog', {name: 'Filter'})
  await zone.user.click(within(dialog).getByRole('button', {name: new RegExp(`^${field}`)}))
  return {...zone, dialog}
}

describe('the filter menu keeps to the restrictions of a field', () => {
  it('offers only the operators of the field', async () => {
    const fields = withFields(serviceRequestFields, {status: {operators: ['in', 'empty']}})
    const {user, dialog} = await openEditor('Status', {fields, views: []})
    await user.click(within(dialog).getByRole('combobox', {name: 'Condition'}))
    expect(screen.getAllByRole('option').map(option => option.textContent)).toEqual(['is one of', 'is empty'])
  })

  it('offers only the values of the field, and a yes/no field one choice', async () => {
    const fields = withFields(serviceRequestFields, {status: {filterValues: ['new', 'done']}, billable: {filterValues: ['true']}})
    const {user, dialog} = await openEditor('Status', {fields, views: []})
    expect(within(within(dialog).getByRole('group', {name: 'Status'})).getAllByRole('checkbox')).toHaveLength(2)
    expect(within(dialog).getByText('New')).toBeInTheDocument()
    expect(within(dialog).queryByText('Planned')).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', {name: 'Back to the fields'}))
    await user.click(within(dialog).getByRole('button', {name: /^Billable/}))
    expect(within(dialog).getAllByRole('radio').map(radio => radio.closest('div')?.textContent)).toEqual(['Yes'])
  })

  it('lists the values of a field with a limit of one as a choice of one, which takes the place of the value', async () => {
    const fields = withFields(serviceRequestFields, {status: {maxValues: 1}})
    const {user, dialog, collection} = await openEditor('Status', {fields, views: []})
    expect(within(dialog).queryByRole('checkbox')).not.toBeInTheDocument()
    // The filter menu clears with its button; "All" belongs to the quick filter.
    expect(within(dialog).queryByRole('menuitemradio', {name: 'All'})).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('menuitemradio', {name: 'New'}))
    await user.click(within(dialog).getByRole('menuitemradio', {name: 'Done'}))
    expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['done']}])
    expect(within(dialog).getByRole('menuitemradio', {name: 'Done'})).toHaveAttribute('aria-checked', 'true')
    expect(within(dialog).getByRole('menuitemradio', {name: 'New'})).toHaveAttribute('aria-checked', 'false')
  })

  it('disables the other values once a higher limit is reached, and says so', async () => {
    const fields = withFields(serviceRequestFields, {status: {maxValues: 2}})
    const {user, dialog, collection} = await openEditor('Status', {fields, views: []})
    expect(within(dialog).getByText('At most 2')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('checkbox', {name: 'New'}))
    await user.click(within(dialog).getByRole('checkbox', {name: 'Planned'}))
    expect(within(dialog).getByRole('checkbox', {name: 'Done'})).toBeDisabled()
    expect(within(dialog).getByRole('checkbox', {name: 'New'})).toBeEnabled()
    expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['new', 'planned']}])
  })

  it('offers "has all of" for a multi-select field and writes it', async () => {
    const fields = defineFields<ServiceRequest>([
      {
        id: 'labels',
        label: 'Labels',
        type: 'multiSelect',
        value: row => (row.billable ? ['billable', 'offer'] : ['offer']),
        options: [
          {value: 'billable', label: 'Billable'},
          {value: 'offer', label: 'Offer'},
        ],
      },
    ])
    const {user, dialog, collection} = await openEditor('Labels', {fields, views: []})
    await user.click(within(dialog).getByRole('combobox', {name: 'Condition'}))
    expect(screen.getAllByRole('option').map(option => option.textContent)).toEqual(['has any of', 'has all of', 'has none of', 'is empty', 'is not empty'])
    await user.click(screen.getByRole('option', {name: 'has all of'}))
    await user.click(within(dialog).getByRole('checkbox', {name: 'Billable'}))
    await user.click(within(dialog).getByRole('checkbox', {name: 'Offer'}))
    expect(collection().state.filters).toEqual([{field: 'labels', operator: 'all', values: ['billable', 'offer']}])
    expect(collection().rows.every(row => row.billable)).toBe(true)
  })
})

describe('base filters in the filter menu', () => {
  const views: CollectionView[] = [{id: 'open', label: 'Open', readonly: true, state: {}, baseFilters: [{field: 'status', operator: 'notIn', values: ['done']}]}]

  it('lists the conditions of the view as text, beside no filter count', async () => {
    const zone = renderZone(<FilterMenu />, {views})
    expect(screen.getByRole('button', {name: /^Filter/}).textContent).toBe('Filter')
    await zone.user.click(screen.getByRole('button', {name: /^Filter/}))
    const section = await screen.findByRole('region', {name: 'Always in "Open"'})
    expect(within(section).getByRole('listitem').textContent).toBe('Status is not Done')
    expect(within(section).queryByRole('button')).not.toBeInTheDocument()
    expect(zone.collection().rows.some(row => row.status === 'done')).toBe(false)
  })

  it('names the view in German', async () => {
    const zone = renderZone(<FilterMenu />, {views, german: true})
    await zone.user.click(screen.getByRole('button', {name: /^Filter/}))
    expect(await screen.findByRole('region', {name: 'Immer in „Open“'})).toBeInTheDocument()
  })
})

describe('chips that keep to the restrictions of a field', () => {
  it('offer only the values of the field', () => {
    const fields = withFields(chipServiceRequestFields, {billable: {filterValues: ['true']}, status: {filterValues: ['new', 'active']}})
    renderZone(
      <>
        <FilterChips field="billable" />
        <FilterChips field="status" />
      </>,
      {fields, views: []},
    )
    // A yes/no field that offers one value is one chip named by the field, without "Yes" beside its label.
    expect(within(screen.getByRole('group', {name: 'Billable'})).getAllByRole('button').map(button => button.textContent)).toEqual(['Billable'])
    expect(document.querySelector('[data-slot="filter-chips-label"]')).toBeNull()
    expect(within(screen.getByRole('group', {name: 'Status'})).getAllByRole('button').map(button => button.textContent)).toEqual(['New', 'In progress'])
  })

  it('switch to the chip with a limit of one, and disable the rest at a higher limit', async () => {
    const one = renderZone(<FilterChips field="status" />, {fields: withFields(chipServiceRequestFields, {status: {maxValues: 1}}), views: []})
    await one.user.click(screen.getByRole('button', {name: 'New'}))
    await one.user.click(screen.getByRole('button', {name: 'Done'}))
    expect(one.collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['done']}])
    one.unmount()

    const two = renderZone(<FilterChips field="status" />, {fields: withFields(chipServiceRequestFields, {status: {maxValues: 2}}), views: []})
    await two.user.click(screen.getByRole('button', {name: 'New'}))
    await two.user.click(screen.getByRole('button', {name: 'Done'}))
    expect(screen.getByRole('button', {name: 'Planned'})).toBeDisabled()
    expect(screen.getByRole('group', {name: 'Status'})).toHaveAccessibleDescription('At most 2')
    await two.user.click(screen.getByRole('button', {name: 'Planned'}))
    expect(two.collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['new', 'done']}])
  })
})

describe('filterWhen', () => {
  // Only requests of the applications team are urgent; the priority filter makes sense where such rows are.
  const fields = withFields(chipServiceRequestFields, {priority: {filterWhen: 'matches'}})
  const views: CollectionView[] = [{id: 'all', label: 'All', readonly: true, state: {}, pinnedFilters: ['priority', 'team']}]

  it('leaves out a chip without rows instead of showing 0, and keeps a pressed one', () => {
    // Among the requests about toner no request is urgent.
    const shown = () => within(screen.getByRole('group', {name: 'Priority'})).getAllByRole('button').map(button => button.dataset.value)
    const plain = renderZone(<FilterChips field="priority" counts />, {fields, views, initialState: {search: 'toner'}})
    expect(shown()).toEqual(['low', 'normal', 'high'])
    expect(screen.getByRole('button', {name: 'Normal, 3 rows'})).toBeInTheDocument()
    plain.unmount()
    renderZone(<FilterChips field="priority" />, {fields, views, initialState: {search: 'toner', filters: [{field: 'priority', operator: 'in', values: ['urgent']}]}})
    expect(shown()).toEqual(['low', 'normal', 'high', 'urgent'])
  })

  it('hides a pinned filter that keeps no row, and shows it again while it carries a condition', () => {
    const nothing = withFields(chipServiceRequestFields, {priority: {filterWhen: () => false}})
    const {container, rerender} = renderZone(<Toolbar />, {fields: nothing, views})
    expect(container.querySelector('[data-field="priority"]')).toBeNull()
    expect(container.querySelector('[data-field="team"], [data-slot="filter-control"]')).not.toBeNull()
    rerender(<></>)
    const kept = renderZone(<Toolbar />, {fields: nothing, views, initialState: {filters: [{field: 'priority', operator: 'in', values: ['high']}]}})
    expect(kept.container.querySelector('[data-field="priority"]')).not.toBeNull()
  })

  it('reads the rows the filter would narrow and the filters', () => {
    const seen: number[] = []
    const watching = withFields(chipServiceRequestFields, {
      priority: {
        filterWhen: ({rows, filters}: {rows: readonly ServiceRequest[]; filters: readonly unknown[]}) => {
          seen.push(rows.length, filters.length)
          return rows.some(row => row.priority === 'urgent')
        },
      },
    })
    const {container} = renderZone(<Toolbar />, {fields: watching, views, initialState: {filters: [{field: 'team', operator: 'in', values: ['workplace']}]}})
    expect(seen.slice(0, 2)).toEqual([expect.any(Number), 1])
    expect(container.querySelector('[data-field="priority"]') !== null).toBe(seen[0]! > 0)
  })

  it('reads the numbers of server mode and leaves out a chip with 0', () => {
    renderZone(<FilterChips field="priority" />, {
      fields,
      views,
      mode: 'server',
      filterCounts: {priority: {low: 0, normal: 4, high: 0, urgent: 2}},
    })
    expect(within(screen.getByRole('group', {name: 'Priority'})).getAllByRole('button').map(button => button.dataset.value)).toEqual(['normal', 'urgent'])
  })

  it('hides the pinned filter in server mode when every number is 0', () => {
    const {container} = renderZone(<Toolbar />, {fields, views, mode: 'server', filterCounts: {priority: {low: 0, normal: 0, high: 0, urgent: 0}}})
    expect(container.querySelector('[data-field="priority"]')).toBeNull()
  })
})
