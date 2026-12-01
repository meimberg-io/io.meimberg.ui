import type {ReactNode} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {screen, waitFor, within} from '@testing-library/react'
import {CollectionProvider, useCollectionContext} from '../hooks/collection-context'
import {renderZone, type ZoneOptions} from '../internal/collection/test-harness'
import {defineFields} from '../lib/fields'
import {AppWindow, Headset, Monitor, Server} from '../particles/icons'
import {dependentServiceRequestFields, recordServiceRequestFields, serviceRequestFields, serviceRequests, type ServiceRequest} from '../organisms/collection-story-data'
import {FilterChips} from './FilterChips'
import {FilterControl, FilterMenu} from './FilterMenu'
import {FilterRow} from './FilterRow'

/** Adds what a collection may provide beyond its state to the collection around the zone. */
function WithCollectionParts({parts, children}: {parts: object; children: ReactNode}) {
  const collection = useCollectionContext<ServiceRequest>()
  return <CollectionProvider collection={{...collection, ...parts}}>{children}</CollectionProvider>
}

/** Opens the filter menu and, with `field`, the editor of that field. */
async function openMenu(options: ZoneOptions = {}, field?: string) {
  const zone = renderZone(<FilterMenu />, options)
  await zone.user.click(screen.getByRole('button', {name: /^Filter/}))
  const dialog = await screen.findByRole('dialog', {name: 'Filter'})
  if (field !== undefined) await zone.user.click(within(dialog).getByRole('button', {name: new RegExp(`^${field}`)}))
  return {...zone, dialog}
}

async function chooseOperator(user: ReturnType<typeof renderZone>['user'], name: string) {
  await user.click(screen.getByRole('combobox', {name: 'Condition'}))
  await user.click(await screen.findByRole('option', {name}))
}

describe('FilterMenu', () => {
  describe('field list', () => {
    it('lists the filterable fields', async () => {
      const {dialog} = await openMenu()
      const list = within(dialog).getByRole('list', {name: 'Fields'})
      expect(within(list).getAllByRole('button').map(button => button.textContent)).toEqual([
        'Number', 'Title', 'Status', 'Priority', 'Team', 'Owner', 'Due', 'Estimate', 'Cost', 'Billable',
      ])
    })

    it('searches the fields when there are more than eight', async () => {
      const {user, dialog} = await openMenu()
      await user.type(within(dialog).getByRole('textbox', {name: 'Search fields…'}), 'st')
      expect(within(dialog).getAllByRole('listitem').map(item => item.textContent)).toEqual(['Status', 'Estimate', 'Cost'])
      await user.type(within(dialog).getByRole('textbox', {name: 'Search fields…'}), 'xyz')
      expect(within(dialog).getByText('No field matches')).toBeInTheDocument()
    })

    it('opens the one field the search leaves on Enter', async () => {
      const {user, dialog} = await openMenu()
      const search = within(dialog).getByRole('textbox', {name: 'Search fields…'})
      await user.type(search, 'st{Enter}')
      expect(within(dialog).getByRole('list', {name: 'Fields'})).toBeInTheDocument()
      await user.type(search, 'at{Enter}')
      expect(within(dialog).getByRole('button', {name: 'Back to the fields'})).toBeInTheDocument()
      expect(within(dialog).getByText('Status')).toBeInTheDocument()
      expect(within(dialog).queryByRole('list', {name: 'Fields'})).not.toBeInTheDocument()
    })

    it('has no search for a short list and leaves out fields that are not filterable', async () => {
      const fields = defineFields<ServiceRequest>([
        {id: 'id', label: 'Number', type: 'text', filterable: false},
        {id: 'title', label: 'Title', type: 'text'},
        {id: 'billable', label: 'Billable', type: 'boolean'},
      ])
      const {dialog} = await openMenu({fields, views: []})
      expect(within(dialog).queryByRole('textbox')).not.toBeInTheDocument()
      expect(within(dialog).getAllByRole('listitem').map(item => item.textContent)).toEqual(['Title', 'Billable'])
    })

    it('counts the conditions on the trigger and on the field', async () => {
      const {dialog} = await openMenu({initialView: 'open', initialState: {filters: [
        {field: 'status', operator: 'in', values: ['new']},
        {field: 'cost', operator: 'gt', values: ['100']},
        {field: 'cost', operator: 'lt', values: ['900']},
      ]}})
      // jsdom has no layout: the hidden text follows the label without the space a browser reads.
      expect(screen.getByRole('button', {name: /^Filter ?3 active$/, hidden: true})).toBeInTheDocument()
      expect(within(dialog).getByRole('button', {name: /^Cost ?2 active$/})).toBeInTheDocument()
    })

    it('returns from the editor to the list', async () => {
      const {user, dialog} = await openMenu({}, 'Status')
      expect(within(dialog).queryByRole('list', {name: 'Fields'})).not.toBeInTheDocument()
      await user.click(within(dialog).getByRole('button', {name: 'Back to the fields'}))
      expect(within(dialog).getByRole('list', {name: 'Fields'})).toBeInTheDocument()
      expect(within(dialog).getByRole('button', {name: 'Status'})).toHaveFocus()
    })

    it('takes the German labels from the language package', async () => {
      const {user} = renderZone(<FilterMenu />, {german: true})
      await user.click(screen.getByRole('button', {name: 'Filter'}))
      const dialog = await screen.findByRole('dialog', {name: 'Filter'})
      expect(within(dialog).getByRole('textbox', {name: 'Felder durchsuchen…'})).toBeInTheDocument()
      await user.click(within(dialog).getByRole('button', {name: 'Status'}))
      expect(within(dialog).getByRole('combobox', {name: 'Bedingung'})).toHaveTextContent('ist eines von')
    })
  })

  describe('choice fields', () => {
    it('starts with the first operator of the type and takes several values', async () => {
      const {user, dialog, collection} = await openMenu({}, 'Status')
      expect(within(dialog).getByRole('combobox', {name: 'Condition'})).toHaveTextContent('is one of')
      const options = within(dialog).getByRole('group', {name: 'Status'})
      expect(within(options).getAllByRole('checkbox')).toHaveLength(5)

      await user.click(within(options).getByRole('checkbox', {name: 'New'}))
      expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['new']}])
      await user.click(within(options).getByRole('checkbox', {name: 'In progress'}))
      expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['new', 'active']}])
      expect(collection().rows.every(row => row.status === 'new' || row.status === 'active')).toBe(true)
      expect(within(options).getByRole('checkbox', {name: 'New'})).toBeChecked()

      await user.click(within(options).getByRole('checkbox', {name: 'New'}))
      await user.click(within(options).getByRole('checkbox', {name: 'In progress'}))
      expect(collection().state.filters).toEqual([])
    })

    it('opens with the condition the field carries', async () => {
      const {dialog} = await openMenu({initialView: 'open'}, 'Status')
      const options = within(dialog).getByRole('group', {name: 'Status'})
      expect(within(options).getAllByRole('checkbox').map(box => box.getAttribute('aria-checked'))).toEqual(['true', 'true', 'true', 'true', 'false'])
    })

    it('keeps the values when the operator changes', async () => {
      const {user, collection} = await openMenu({initialState: {filters: [{field: 'status', operator: 'in', values: ['new', 'done']}]}}, 'Status')
      await chooseOperator(user, 'is none of')
      expect(collection().state.filters).toEqual([{field: 'status', operator: 'notIn', values: ['new', 'done']}])
    })

    it('sets a condition without values for "is empty" and removes it with clear', async () => {
      const {user, dialog, collection} = await openMenu({}, 'Status')
      await chooseOperator(user, 'is empty')
      expect(collection().state.filters).toEqual([{field: 'status', operator: 'empty', values: []}])
      expect(within(dialog).queryByRole('group', {name: 'Status'})).not.toBeInTheDocument()
      await user.click(within(dialog).getByRole('button', {name: 'Clear filter'}))
      expect(collection().state.filters).toEqual([])
    })
  })

  describe('value editors by field type', () => {
    it('text: writes what was typed', async () => {
      const {user, dialog, collection} = await openMenu({}, 'Title')
      expect(within(dialog).getByRole('combobox', {name: 'Condition'})).toHaveTextContent('contains')
      await user.type(within(dialog).getByRole('textbox', {name: 'Title'}), 'printer{Enter}')
      expect(collection().state.filters).toEqual([{field: 'title', operator: 'contains', values: ['printer']}])
      expect(collection().rows.length).toBeGreaterThan(0)
      expect(collection().rows.every(row => row.title.toLowerCase().includes('printer'))).toBe(true)
    })

    it('text: writes a moment after the last keystroke and removes the filter when the text is emptied', async () => {
      const {user, dialog, collection} = await openMenu({}, 'Title')
      const input = within(dialog).getByRole('textbox', {name: 'Title'})
      await user.type(input, 'toner')
      await waitFor(() => expect(collection().state.filters).toEqual([{field: 'title', operator: 'contains', values: ['toner']}]))
      await user.clear(input)
      await waitFor(() => expect(collection().state.filters).toEqual([]))
    })

    it('text: writes at once when the popover closes right after typing', async () => {
      const {user, dialog, collection} = await openMenu({}, 'Title')
      await user.type(within(dialog).getByRole('textbox', {name: 'Title'}), 'toner')
      await user.keyboard('{Escape}')
      expect(collection().state.filters).toEqual([{field: 'title', operator: 'contains', values: ['toner']}])
      // Once: the moment after the last keystroke writes nothing on top.
      await new Promise(resolve => setTimeout(resolve, 400))
      expect(collection().state.filters).toEqual([{field: 'title', operator: 'contains', values: ['toner']}])
    })

    it('text: writes at once when the field loses the focus', async () => {
      const {user, dialog, collection} = await openMenu({}, 'Title')
      await user.type(within(dialog).getByRole('textbox', {name: 'Title'}), 'router')
      await user.tab()
      expect(collection().state.filters).toEqual([{field: 'title', operator: 'contains', values: ['router']}])
    })

    it('text: hands text that is typed and not written yet to the operator chosen next', async () => {
      const {user, dialog, collection} = await openMenu({}, 'Title')
      await user.type(within(dialog).getByRole('textbox', {name: 'Title'}), 'toner')
      await chooseOperator(user, 'does not contain')
      expect(collection().state.filters).toEqual([{field: 'title', operator: 'notContains', values: ['toner']}])
      await chooseOperator(user, 'is empty')
      await user.keyboard('{Escape}')
      await new Promise(resolve => setTimeout(resolve, 400))
      expect(collection().state.filters).toEqual([{field: 'title', operator: 'empty', values: []}])
    })

    it('number: one value for a comparison', async () => {
      const {user, dialog, collection} = await openMenu({}, 'Estimate')
      await chooseOperator(user, 'at least')
      await user.type(within(dialog).getByRole('textbox', {name: 'Estimate'}), '1:30{Enter}')
      expect(collection().state.filters).toEqual([{field: 'estimate', operator: 'gte', values: ['90']}])
    })

    it('number: "between" shows two bounds and writes once both are set', async () => {
      const {user, dialog, collection} = await openMenu({}, 'Cost')
      await chooseOperator(user, 'between')
      await user.type(within(dialog).getByRole('textbox', {name: 'From'}), '250{Enter}')
      expect(collection().state.filters).toEqual([])
      await user.type(within(dialog).getByRole('textbox', {name: 'To'}), '1200{Enter}')
      expect(collection().state.filters).toEqual([{field: 'cost', operator: 'between', values: ['250', '1200']}])
      expect(collection().rows.every(row => row.cost >= 250 && row.cost <= 1200)).toBe(true)

      // Emptying a bound takes the filter away again; the other bound stays in the editor.
      await user.clear(within(dialog).getByRole('textbox', {name: 'To'}))
      await user.keyboard('{Enter}')
      expect(collection().state.filters).toEqual([])
      expect(within(dialog).getByRole('textbox', {name: 'From'})).toHaveValue('250.00')
    })

    it('number: a single value becomes the lower bound of "between"', async () => {
      const {user, dialog, collection} = await openMenu({initialState: {filters: [{field: 'cost', operator: 'eq', values: ['250']}]}}, 'Cost')
      await chooseOperator(user, 'between')
      expect(collection().state.filters).toEqual([])
      expect(within(dialog).getByRole('textbox', {name: 'From'})).toHaveValue('250.00')
      await user.type(within(dialog).getByRole('textbox', {name: 'To'}), '300{Enter}')
      expect(collection().state.filters).toEqual([{field: 'cost', operator: 'between', values: ['250', '300']}])
    })

    it('date: a preset writes its token and filters against the day of the collection', async () => {
      const {user, dialog, collection} = await openMenu({}, 'Due')
      expect(within(dialog).getByRole('combobox', {name: 'Condition'})).toHaveTextContent('between')
      const presets = within(dialog).getByRole('group', {name: 'Quick ranges'})
      expect(within(presets).getAllByRole('button')).toHaveLength(9)
      await user.click(within(presets).getByRole('button', {name: 'This week'}))
      expect(collection().state.filters).toEqual([{field: 'due', operator: 'between', values: ['@thisWeek']}])
      expect(within(presets).getByRole('button', {name: 'This week'})).toHaveAttribute('aria-pressed', 'true')
      const expected = serviceRequests.filter(row => row.due !== null && row.due >= '2026-05-17' && row.due <= '2026-05-23')
      expect(collection().rows.map(row => row.id)).toEqual(expected.map(row => row.id))

      await user.click(within(presets).getByRole('button', {name: 'This week'}))
      expect(collection().state.filters).toEqual([])
    })

    it('date: "on or before" and "on or after" include the day or the period they name', async () => {
      const {user, dialog, collection} = await openMenu({}, 'Due')
      await chooseOperator(user, 'on or before')
      const presets = within(dialog).getByRole('group', {name: 'Quick ranges'})
      await user.click(within(presets).getByRole('button', {name: 'This week'}))
      expect(collection().state.filters).toEqual([{field: 'due', operator: 'lte', values: ['@thisWeek']}])
      // Up to the last day of the week, which starts on Sunday in this locale: Saturday, 23 May.
      const upTo = serviceRequests.filter(row => row.due !== null && row.due <= '2026-05-23')
      expect(collection().rows.map(row => row.id)).toEqual(upTo.map(row => row.id))

      await chooseOperator(user, 'on or after')
      expect(collection().state.filters).toEqual([{field: 'due', operator: 'gte', values: ['@thisWeek']}])
      const from = serviceRequests.filter(row => row.due !== null && row.due >= '2026-05-17')
      expect(collection().rows.map(row => row.id)).toEqual(from.map(row => row.id))

      await user.click(within(presets).getByRole('button', {name: 'Next week'}))
      expect(collection().state.filters).toEqual([{field: 'due', operator: 'gte', values: ['@nextWeek']}])
    })

    it('date: offers a range picker for "between" and a day picker for the other operators', async () => {
      const {user, dialog} = await openMenu({}, 'Due')
      expect(within(dialog).getByRole('button', {name: /^Due Pick a date range/})).toBeInTheDocument()
      await chooseOperator(user, 'before')
      expect(within(dialog).getByRole('button', {name: /^Due /})).toBeInTheDocument()
      expect(within(dialog).queryByRole('button', {name: /date range/})).not.toBeInTheDocument()
    })

    it('boolean: yes or no', async () => {
      const {user, dialog, collection} = await openMenu({}, 'Billable')
      expect(within(dialog).queryByRole('combobox', {name: 'Condition'})).not.toBeInTheDocument()
      await user.click(within(dialog).getByRole('radio', {name: 'Yes'}))
      expect(collection().state.filters).toEqual([{field: 'billable', operator: 'is', values: ['true']}])
      await user.click(within(dialog).getByRole('radio', {name: 'No'}))
      expect(collection().state.filters).toEqual([{field: 'billable', operator: 'is', values: ['false']}])
      expect(collection().rows.every(row => !row.billable)).toBe(true)
    })

    it('month and time: their pickers', async () => {
      const fields = defineFields<ServiceRequest>([
        {id: 'period', label: 'Period', type: 'month', value: row => row.due?.slice(0, 7)},
        {id: 'slot', label: 'Slot', type: 'time', value: () => '09:30'},
      ])
      const {user, dialog, collection} = await openMenu({fields, views: []}, 'Slot')
      await user.type(within(dialog).getByRole('textbox', {name: 'Slot'}), '0930{Enter}')
      expect(collection().state.filters).toEqual([{field: 'slot', operator: 'eq', values: ['09:30']}])
      await user.click(within(dialog).getByRole('button', {name: 'Back to the fields'}))
      await user.click(within(dialog).getByRole('button', {name: 'Period'}))
      expect(within(dialog).getByRole('button', {name: /^Period /})).toHaveAttribute('aria-haspopup', 'dialog')
    })
  })

  describe('reference fields', () => {
    it('loads the candidates through the field and writes their ids', async () => {
      const {user, dialog, collection} = await openMenu({}, 'Owner')
      const ada = await within(dialog).findByRole('checkbox', {name: 'Ada Brandt'})
      expect(within(dialog).getAllByRole('checkbox')).toHaveLength(6)
      await user.click(ada)
      await user.click(within(dialog).getByRole('checkbox', {name: 'Mira Solberg'}))
      expect(collection().state.filters).toEqual([{field: 'owner', operator: 'in', values: ['p-01', 'p-03']}])
      expect(collection().rows.every(row => row.owner?.id === 'p-01' || row.owner?.id === 'p-03')).toBe(true)
    })

    it('passes the search on to the field', async () => {
      const loadOptions = vi.fn(async (query: string) => (query === '' ? [{id: 'p-01', label: 'Ada Brandt'}, {id: 'p-05', label: 'Lena Voss'}] : [{id: 'p-05', label: 'Lena Voss'}]))
      const fields = serviceRequestFields.map(field => (field.id === 'owner' ? {...field, loadOptions} : field))
      const {user, dialog} = await openMenu({fields}, 'Owner')
      await within(dialog).findByRole('checkbox', {name: 'Ada Brandt'})
      await user.type(within(dialog).getByRole('textbox', {name: 'Search…'}), 'len')
      await waitFor(() => expect(within(dialog).queryByRole('checkbox', {name: 'Ada Brandt'})).not.toBeInTheDocument())
      expect(within(dialog).getByRole('checkbox', {name: 'Lena Voss'})).toBeInTheDocument()
      expect(loadOptions).toHaveBeenLastCalledWith('len', {})
    })

    it('shows a failed load with a way to try again', async () => {
      let fail = true
      const loadOptions = vi.fn(async () => {
        if (fail) throw new Error('offline')
        return [{id: 'p-01', label: 'Ada Brandt'}]
      })
      const fields = serviceRequestFields.map(field => (field.id === 'owner' ? {...field, loadOptions} : field))
      const {user, dialog} = await openMenu({fields}, 'Owner')
      expect(await within(dialog).findByRole('alert')).toHaveTextContent('The values could not be loaded')
      fail = false
      await user.click(within(dialog).getByRole('button', {name: 'Try again'}))
      expect(await within(dialog).findByRole('checkbox', {name: 'Ada Brandt'})).toBeInTheDocument()
    })

    it('offers the references the rows carry when the field has no loader', async () => {
      const fields = serviceRequestFields.map(field => (field.id === 'owner' ? {id: 'owner', label: 'Owner', type: 'person' as const} : field))
      const {dialog} = await openMenu({fields}, 'Owner')
      expect(within(dialog).getAllByRole('checkbox')).toHaveLength(6)
      expect(within(dialog).getByRole('checkbox', {name: 'Tariq Hale'})).toBeInTheDocument()
    })
  })

  describe('the current user', () => {
    const me = {currentUser: {id: 'p-03', label: 'Mira Solberg'}}

    async function openOwner(parts: object, options: ZoneOptions = {}) {
      const zone = renderZone(
        <WithCollectionParts parts={parts}>
          <FilterMenu />
          <FilterRow />
        </WithCollectionParts>,
        options,
      )
      await zone.user.click(screen.getByRole('button', {name: /^Filter/}))
      const dialog = await screen.findByRole('dialog', {name: 'Filter'})
      await zone.user.click(within(dialog).getByRole('button', {name: /^Owner/}))
      await within(dialog).findByRole('checkbox', {name: 'Ada Brandt'})
      return {...zone, dialog}
    }

    it('offers "Me" first for a person field and writes the token, not an id', async () => {
      const {user, dialog, collection} = await openOwner(me)
      const boxes = within(dialog).getAllByRole('checkbox')
      expect(boxes).toHaveLength(7)
      expect(boxes[0]).toHaveAccessibleName('Me')
      await user.click(boxes[0])
      expect(collection().state.filters).toEqual([{field: 'owner', operator: 'in', values: ['@me']}])
      expect(within(dialog).getByRole('checkbox', {name: 'Me'})).toBeChecked()
      expect(within(screen.getByRole('group', {name: 'Active filters'})).getByText('Me')).toBeInTheDocument()

      await user.click(within(dialog).getByRole('checkbox', {name: 'Ada Brandt'}))
      expect(collection().state.filters).toEqual([{field: 'owner', operator: 'in', values: ['@me', 'p-01']}])
      await user.click(within(dialog).getByRole('checkbox', {name: 'Me'}))
      expect(collection().state.filters).toEqual([{field: 'owner', operator: 'in', values: ['p-01']}])
    })

    it('does not offer "Me" while the collection knows no current user', async () => {
      const {dialog} = await openOwner({})
      expect(within(dialog).getAllByRole('checkbox')).toHaveLength(6)
      expect(within(dialog).queryByRole('checkbox', {name: 'Me'})).not.toBeInTheDocument()
    })

    it('leaves "Me" out while the search does not match it', async () => {
      const {user, dialog} = await openOwner(me)
      await user.type(within(dialog).getByRole('textbox', {name: 'Search…'}), 'ada')
      await waitFor(() => expect(within(dialog).queryByRole('checkbox', {name: 'Me'})).not.toBeInTheDocument())
      await user.clear(within(dialog).getByRole('textbox', {name: 'Search…'}))
      await user.type(within(dialog).getByRole('textbox', {name: 'Search…'}), 'm')
      expect(within(dialog).getByRole('checkbox', {name: 'Me'})).toBeInTheDocument()
    })

    it('says "Ich" with the German language package', async () => {
      const {dialog} = await openOwner(me, {german: true})
      expect(within(dialog).getAllByRole('checkbox')[0]).toHaveAccessibleName('Ich')
    })
  })

  describe('reference labels of the collection', () => {
    const filters = [{field: 'owner', operator: 'in' as const, values: ['p-99']}]

    it('names a reference in chip and pinned control through the lookup of the collection', () => {
      const referenceLabel = vi.fn((fieldId: string, id: string) => (fieldId === 'owner' && id === 'p-99' ? 'Jonas Reuter' : undefined))
      renderZone(
        <WithCollectionParts parts={{referenceLabel}}>
          <FilterControl field="owner" />
          <FilterRow />
        </WithCollectionParts>,
        {initialState: {filters}},
      )
      expect(screen.getByRole('button', {name: 'Owner: Jonas Reuter'})).toBeInTheDocument()
      expect(within(screen.getByRole('group', {name: 'Active filters'})).getByText('Jonas Reuter')).toBeInTheDocument()
      expect(referenceLabel).toHaveBeenCalledWith('owner', 'p-99')
    })

    it('falls back to the rows, then to the id, without a lookup or without an answer', () => {
      const {unmount} = renderZone(<FilterControl field="owner" />, {initialState: {filters}})
      expect(screen.getByRole('button', {name: 'Owner: p-99'})).toBeInTheDocument()
      unmount()
      renderZone(
        <WithCollectionParts parts={{referenceLabel: () => undefined}}>
          <FilterControl field="owner" />
        </WithCollectionParts>,
        {initialState: {filters: [{field: 'owner', operator: 'in', values: ['p-01']}]}},
      )
      expect(screen.getByRole('button', {name: 'Owner: Ada Brandt'})).toBeInTheDocument()
    })
  })

  describe('dependent fields', () => {
    const dependent = {fields: dependentServiceRequestFields}

    it('lists a dependent field as locked with a hint until the other field carries a filter', async () => {
      const {user, dialog} = await openMenu(dependent)
      const owner = within(dialog).getByRole('button', {name: /^Owner/})
      expect(owner).toHaveAttribute('aria-disabled', 'true')
      expect(owner).toHaveTextContent('Set Team first')
      await user.click(owner)
      expect(within(dialog).getByRole('list', {name: 'Fields'})).toBeInTheDocument()
      await user.type(within(dialog).getByRole('textbox', {name: 'Search fields…'}), 'owner{Enter}')
      expect(within(dialog).getByRole('list', {name: 'Fields'})).toBeInTheDocument()
    })

    it('unlocks the field and narrows its values by the filter it depends on', async () => {
      const {user, dialog} = await openMenu({...dependent, initialState: {filters: [{field: 'team', operator: 'in', values: ['infrastructure']}]}})
      const owner = within(dialog).getByRole('button', {name: /^Owner/})
      expect(owner).not.toHaveAttribute('aria-disabled')
      await user.click(owner)
      await within(dialog).findByRole('checkbox', {name: 'Mira Solberg'})
      expect(within(dialog).getAllByRole('checkbox').map(box => box.closest('label')?.textContent)).toEqual(['Mira Solberg', 'Tariq Hale'])
    })

    it('removes the dependent filter when the filter it depends on changes', async () => {
      const {user, dialog, collection} = await openMenu(
        {
          ...dependent,
          initialState: {
            filters: [
              {field: 'team', operator: 'in', values: ['infrastructure']},
              {field: 'owner', operator: 'in', values: ['p-03']},
              {field: 'status', operator: 'in', values: ['new']},
            ],
          },
        },
        'Team',
      )
      await user.click(within(dialog).getByRole('checkbox', {name: 'Workplace'}))
      expect(collection().state.filters).toEqual([
        {field: 'team', operator: 'in', values: ['infrastructure', 'workplace']},
        {field: 'status', operator: 'in', values: ['new']},
      ])
    })
  })
})

describe('the field types of S-04', () => {
  const fields = recordServiceRequestFields
  const listed = (dialog: HTMLElement) => within(dialog).getAllByRole('checkbox').map(box => box.closest('label')?.textContent)

  it('rich text: filters by the text it reads, not by its Markdown', async () => {
    const {user, dialog, collection} = await openMenu({fields, views: []}, 'Notes')
    expect(within(dialog).getByRole('combobox', {name: 'Condition'})).toHaveTextContent('contains')
    await user.type(within(dialog).getByRole('textbox', {name: 'Notes'}), 'visit for{Enter}')
    expect(collection().state.filters).toEqual([{field: 'notes', operator: 'contains', values: ['visit for']}])
    expect(collection().rows).toHaveLength(serviceRequests.length)
    await user.clear(within(dialog).getByRole('textbox', {name: 'Notes'}))
    await user.type(within(dialog).getByRole('textbox', {name: 'Notes'}), 'example.com{Enter}')
    expect(collection().rows).toHaveLength(0)
  })

  it('files: offers whether there are any as the choice itself, with nothing to fill in', async () => {
    const {user, dialog, collection} = await openMenu({fields, views: []}, 'Files')
    const choice = within(dialog).getByRole('radiogroup', {name: 'Condition'})
    expect(within(choice).getAllByRole('radio').map(radio => radio.closest('div')?.textContent)).toEqual(['is empty', 'is not empty'])
    expect(within(choice).getAllByRole('radio').map(radio => radio.getAttribute('aria-checked'))).toEqual(['false', 'false'])
    expect(within(dialog).queryByRole('combobox')).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('textbox')).not.toBeInTheDocument()
    expect(collection().state.filters).toEqual([])

    await user.click(within(choice).getByRole('radio', {name: 'is empty'}))
    const withFiles = (row: ServiceRequest) => row.billable || Number(row.id.slice(3)) % 5 === 0
    expect(collection().state.filters).toEqual([{field: 'files', operator: 'empty', values: []}])
    expect(collection().rows.length).toBeGreaterThan(0)
    expect(collection().rows.some(withFiles)).toBe(false)
    await user.click(within(choice).getByRole('radio', {name: 'is not empty'}))
    expect(collection().state.filters).toEqual([{field: 'files', operator: 'notEmpty', values: []}])
    expect(collection().rows.every(withFiles)).toBe(true)
    await user.click(within(dialog).getByRole('button', {name: 'Clear filter'}))
    expect(collection().state.filters).toEqual([])
  })

  it('files: opens with the condition the field carries', async () => {
    const {dialog} = await openMenu({fields, views: [], initialState: {filters: [{field: 'files', operator: 'notEmpty', values: []}]}}, 'Files')
    expect(within(dialog).getByRole('radio', {name: 'is not empty'})).toBeChecked()
  })

  it('a dependent choice is locked until the field it depends on carries a filter', async () => {
    const {dialog} = await openMenu({fields, views: []})
    const category = within(dialog).getByRole('button', {name: /^Category/})
    expect(category).toHaveAttribute('aria-disabled', 'true')
    expect(category).toHaveTextContent('Set Team first')
  })

  it('a dependent choice lists only the options for the values of the filter it depends on', async () => {
    const {user, dialog, collection} = await openMenu(
      {fields, views: [], initialState: {filters: [{field: 'team', operator: 'in', values: ['workplace']}]}},
      'Category',
    )
    expect(listed(dialog)).toEqual(['Desks', 'Printers'])
    await user.click(within(dialog).getByRole('checkbox', {name: 'Desks'}))
    expect(collection().state.filters).toEqual([
      {field: 'team', operator: 'in', values: ['workplace']},
      {field: 'category', operator: 'in', values: ['desks']},
    ])
    expect(collection().rows.length).toBeGreaterThan(0)
    expect(collection().rows.every(row => row.team === 'workplace')).toBe(true)
  })

  it('a dependent choice offers the options of every value of the filter it depends on', async () => {
    const {dialog} = await openMenu(
      {fields, views: [], initialState: {filters: [{field: 'team', operator: 'in', values: ['infrastructure', 'workplace']}]}},
      'Category',
    )
    expect(listed(dialog)).toEqual(['Network', 'Servers', 'Desks', 'Printers'])
  })

  it('a dependent choice keeps a value that is set and no longer offered, so it can be cleared', async () => {
    const {user, dialog, collection} = await openMenu(
      {
        fields,
        views: [],
        initialState: {
          filters: [
            {field: 'team', operator: 'in', values: ['workplace']},
            {field: 'category', operator: 'in', values: ['network']},
          ],
        },
      },
      'Category',
    )
    expect(listed(dialog)).toEqual(['Desks', 'Printers', 'Network'])
    expect(within(dialog).getByRole('checkbox', {name: 'Network'})).toBeChecked()
    await user.click(within(dialog).getByRole('checkbox', {name: 'Network'}))
    expect(collection().state.filters).toEqual([{field: 'team', operator: 'in', values: ['workplace']}])
  })

  it('a dependent choice is unlocked and unrestricted while the other field selects nothing', async () => {
    for (const condition of [
      {field: 'team', operator: 'notIn', values: ['workplace']},
      {field: 'team', operator: 'empty', values: []},
      {field: 'team', operator: 'notEmpty', values: []},
    ] as const) {
      const {dialog, unmount} = await openMenu({fields, views: [], initialState: {filters: [{...condition, values: [...condition.values]}]}}, 'Category')
      expect(listed(dialog)).toEqual(['Accounts', 'Phones', 'Network', 'Servers', 'Desks', 'Printers', 'ERP', 'CRM'])
      unmount()
    }
  })

  it('pinned chips of a dependent choice are locked until the other field carries a filter, then narrowed by it', async () => {
    const {collection} = renderZone(<FilterChips field="category" />, {fields, views: []})
    const control = screen.getByRole('button', {name: 'Category'})
    expect(control).toHaveAttribute('aria-disabled', 'true')
    expect(screen.queryByRole('group', {name: 'Category'})).not.toBeInTheDocument()

    collection().setFilters([{field: 'team', operator: 'in', values: ['workplace']}])
    const chips = await screen.findByRole('group', {name: 'Category'})
    expect(within(chips).getAllByRole('button').map(chip => chip.textContent)).toEqual(['Desks', 'Printers'])

    collection().setFilters([{field: 'team', operator: 'notIn', values: ['workplace']}])
    await waitFor(() => expect(within(screen.getByRole('group', {name: 'Category'})).getAllByRole('button')).toHaveLength(8))
  })

  it('pinned chips keep a value that is set and no longer offered, and write like the editor', async () => {
    const {user, collection} = renderZone(<FilterChips field="category" />, {
      fields,
      views: [],
      initialState: {filters: [{field: 'team', operator: 'in', values: ['workplace']}, {field: 'category', operator: 'in', values: ['network']}]},
    })
    const chips = screen.getByRole('group', {name: 'Category'})
    expect(within(chips).getAllByRole('button').map(chip => chip.textContent)).toEqual(['Desks', 'Printers', 'Network'])
    await user.click(within(chips).getByRole('button', {name: 'Network'}))
    expect(collection().state.filters).toEqual([{field: 'team', operator: 'in', values: ['workplace']}])
    await user.click(within(screen.getByRole('group', {name: 'Category'})).getByRole('button', {name: 'Printers'}))
    expect(collection().state.filters).toEqual([
      {field: 'team', operator: 'in', values: ['workplace']},
      {field: 'category', operator: 'in', values: ['printers']},
    ])
  })

  it('a choice without `optionsFor` lists all its options', async () => {
    const {dialog} = await openMenu({fields, views: []}, 'Team')
    expect(listed(dialog)).toEqual(['Service desk', 'Infrastructure', 'Workplace', 'Applications'])
  })
})

describe('FilterControl', () => {
  it('names the field and what is set', () => {
    renderZone(
      <>
        <FilterControl field="status" />
        <FilterControl field="team" />
        <FilterControl field="due" />
        <FilterControl field="cost" />
      </>,
      {
        initialState: {
          filters: [
            {field: 'status', operator: 'in', values: ['new', 'active']},
            {field: 'due', operator: 'lt', values: ['@today']},
            {field: 'cost', operator: 'gt', values: ['100']},
            {field: 'cost', operator: 'lt', values: ['900']},
          ],
        },
      },
    )
    expect(screen.getByRole('button', {name: 'Status: New, In progress'})).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('button', {name: 'Team'})).toHaveAttribute('data-active', 'false')
    expect(screen.getByRole('button', {name: 'Due: before Today'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Cost: 2 conditions'})).toBeInTheDocument()
  })

  it('opens the editor of its field and writes the filter', async () => {
    const {user, collection} = renderZone(<FilterControl field="team" />)
    await user.click(screen.getByRole('button', {name: 'Team'}))
    const dialog = await screen.findByRole('dialog', {name: 'Team'})
    await user.click(within(dialog).getByRole('checkbox', {name: 'Workplace'}))
    await user.click(within(dialog).getByRole('checkbox', {name: 'Applications'}))
    expect(collection().state.filters).toEqual([{field: 'team', operator: 'in', values: ['workplace', 'applications']}])
    expect(screen.getByRole('button', {name: 'Team: Workplace, Applications', hidden: true})).toBeInTheDocument()
  })

  it('is locked with a hint while the field it depends on carries no filter', async () => {
    const {user, collection} = renderZone(<FilterControl field="owner" />, {fields: dependentServiceRequestFields})
    const control = screen.getByRole('button', {name: 'Owner'})
    expect(control).toHaveAttribute('aria-disabled', 'true')
    await user.hover(control)
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Set Team first')
    await user.click(control)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    collection().setFilters([{field: 'team', operator: 'in', values: ['workplace']}])
    await waitFor(() => expect(screen.getByRole('button', {name: 'Owner'})).not.toHaveAttribute('aria-disabled'))
  })

  it('renders nothing for an unknown field and for one that cannot be filtered', () => {
    const fields = defineFields<ServiceRequest>([{id: 'id', label: 'Number', type: 'text', filterable: false}])
    const {container} = renderZone(
      <>
        <FilterControl field="gone" />
        <FilterControl field="id" />
      </>,
      {fields, views: []},
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('takes the German texts from the language package', () => {
    renderZone(<FilterControl field="due" />, {german: true, initialState: {filters: [{field: 'due', operator: 'between', values: ['@thisWeek']}]}})
    // A quick filter names its values without the operator.
    expect(screen.getByRole('button', {name: 'Due: Diese Woche'})).toBeInTheDocument()
  })
})

describe('FilterControl as a quick filter', () => {
  const teamIcons = {'service-desk': Headset, infrastructure: Server, workplace: Monitor, applications: AppWindow} as const
  /** The team as a field that takes one value, with an icon per option. */
  const oneTeam = serviceRequestFields.map(field =>
    field.id === 'team' && field.type === 'select'
      ? {...field, maxValues: 1, options: field.options.map(option => ({...option, icon: teamIcons[option.value as keyof typeof teamIcons]}))}
      : field,
  )

  it('lists the options in their groups, each under its head, and searches them from nine on', async () => {
    const grouped = serviceRequestFields.map(field =>
      field.id === 'team' && field.type === 'select'
        ? {
            ...field,
            groups: [
              {id: 'front', label: 'Front'},
              {id: 'back', label: 'Back'},
            ],
            options: [
              ...field.options.map((option, index) => ({...option, group: index < 2 ? 'back' : 'front'})),
              ...Array.from({length: 5}, (_, index) => ({value: `extra-${index}`, label: `Extra ${index}`})),
            ],
          }
        : field,
    )
    const {user} = renderZone(<FilterControl field="team" />, {fields: grouped, views: []})
    await user.click(screen.getByRole('button', {name: 'Team'}))
    const dialog = await screen.findByRole('dialog', {name: 'Team'})
    const heads = within(dialog).getAllByRole('group').filter(group => group.dataset.slot === 'list-group')
    expect(heads.map(group => group.dataset.group)).toEqual(['front', 'back'])
    expect(within(heads[1]!).getAllByRole('checkbox')).toHaveLength(2)
    await user.type(within(dialog).getByRole('textbox'), 'infra')
    expect(within(dialog).getAllByRole('checkbox')).toHaveLength(1)
    expect(within(dialog).getAllByRole('group').filter(group => group.dataset.slot === 'list-group').map(group => group.dataset.group)).toEqual(['back'])
  })

  it('opens a field that takes one value as a menu with "All", an icon per option and a check mark at the chosen one', async () => {
    const {user, collection} = renderZone(<FilterControl field="team" />, {fields: oneTeam, views: []})
    const trigger = screen.getByRole('button', {name: 'Team'})
    expect(trigger).toHaveAttribute('data-form', 'choice')
    await user.click(trigger)
    const dialog = await screen.findByRole('dialog', {name: 'Team'})
    expect(within(dialog).queryByRole('combobox', {name: 'Condition'})).not.toBeInTheDocument()
    const menu = within(dialog).getByRole('menu', {name: 'Team'})
    expect(within(menu).getAllByRole('menuitemradio').map(item => item.textContent)).toEqual(['All', 'Service desk', 'Infrastructure', 'Workplace', 'Applications'])
    expect(within(menu).getByRole('menuitemradio', {name: 'All'})).toHaveAttribute('aria-checked', 'true')
    expect(within(menu).getByRole('menuitemradio', {name: 'Workplace'}).querySelector('[data-slot="option-icon"]')).not.toBeNull()

    await user.click(within(menu).getByRole('menuitemradio', {name: 'Workplace'}))
    expect(collection().state.filters).toEqual([{field: 'team', operator: 'in', values: ['workplace']}])
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    // The pill shows the chosen value with its icon instead of the field; its name keeps the field.
    const chosen = screen.getByRole('button', {name: 'Team: Workplace'})
    expect(chosen).toHaveTextContent(/^Workplace$/)
    expect(chosen.querySelector('[data-slot="option-icon"]')).not.toBeNull()
    expect(chosen).toHaveAttribute('data-active', 'true')
    // A choice trigger: the option's icon in a square well flush at the left, the pill itself neutral.
    expect(chosen.querySelector('[data-slot="choice-well"] [data-slot="option-icon"]')).not.toBeNull()
    expect(chosen.querySelector('[data-slot="choice-well"]')).toHaveClass('size-6.5', 'aspect-square', 'shrink-0', 'surface-sunken')
    expect(chosen).toHaveClass('pl-0', 'overflow-hidden', 'surface-control')
    expect(chosen).not.toHaveClass('state-tinted')

    await user.click(chosen)
    const again = await screen.findByRole('menu', {name: 'Team'})
    expect(within(again).getByRole('menuitemradio', {name: 'Workplace'})).toHaveAttribute('aria-checked', 'true')
    await user.click(within(again).getByRole('menuitemradio', {name: 'All'}))
    expect(collection().state.filters).toEqual([])
    expect(await screen.findByRole('button', {name: 'Team'})).toHaveAttribute('data-active', 'false')
  })

  it('moves through the menu with the arrow keys without choosing, and chooses with Enter', async () => {
    const {user, collection} = renderZone(<FilterControl field="team" />, {fields: oneTeam, views: []})
    await user.click(screen.getByRole('button', {name: 'Team'}))
    const menu = await screen.findByRole('menu', {name: 'Team'})
    within(menu).getByRole('menuitemradio', {name: 'All'}).focus()
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(within(menu).getByRole('menuitemradio', {name: 'Infrastructure'})).toHaveFocus()
    expect(collection().state.filters).toEqual([])
    await user.keyboard('{End}')
    expect(within(menu).getByRole('menuitemradio', {name: 'Applications'})).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(within(menu).getByRole('menuitemradio', {name: 'All'})).toHaveFocus()
    await user.keyboard('{ArrowUp}{Enter}')
    expect(collection().state.filters).toEqual([{field: 'team', operator: 'in', values: ['applications']}])
  })

  it('opens a field that takes several values as a list without a choice of operator', async () => {
    const {user, collection} = renderZone(<FilterControl field="status" />, {views: []})
    const trigger = screen.getByRole('button', {name: 'Status'})
    expect(trigger).toHaveAttribute('data-form', 'options')
    await user.click(trigger)
    const dialog = await screen.findByRole('dialog', {name: 'Status'})
    expect(within(dialog).queryByRole('combobox', {name: 'Condition'})).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('checkbox', {name: 'New'}))
    await user.click(within(dialog).getByRole('checkbox', {name: 'Done'}))
    expect(collection().state.filters).toEqual([{field: 'status', operator: 'in', values: ['new', 'done']}])
    expect(screen.getByRole('button', {name: 'Status: New, Done', hidden: true})).toBeInTheDocument()
  })

  it('shows the numbers of rows behind the values where the collection counts them', async () => {
    const {user} = renderZone(<FilterControl field="status" />, {views: [], filterCounts: true})
    await user.click(screen.getByRole('button', {name: 'Status'}))
    const dialog = await screen.findByRole('dialog', {name: 'Status'})
    const counted = serviceRequests.filter(request => request.status === 'new').length
    expect(within(dialog).getByRole('checkbox', {name: `New, ${counted} rows`})).toBeInTheDocument()
  })

  it('opens any other field with the value editor of its first operator', async () => {
    const {user, collection} = renderZone(<FilterControl field="due" />, {views: []})
    const trigger = screen.getByRole('button', {name: 'Due'})
    expect(trigger).toHaveAttribute('data-form', 'editor')
    await user.click(trigger)
    const dialog = await screen.findByRole('dialog', {name: 'Due'})
    expect(within(dialog).queryByRole('combobox', {name: 'Condition'})).not.toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', {name: 'This week'}))
    expect(collection().state.filters).toEqual([{field: 'due', operator: 'between', values: ['@thisWeek']}])
  })

  it('names a condition of another operator and opens the filter menu at its field to edit it', async () => {
    const {user, collection} = renderZone(<FilterControl field="status" />, {
      views: [],
      initialState: {filters: [{field: 'status', operator: 'notIn', values: ['done']}]},
    })
    const pill = screen.getByRole('button', {name: 'Status: is not Done'})
    expect(pill).toHaveAttribute('data-form', 'condition')
    expect(pill).toHaveAttribute('data-active', 'true')
    await user.click(pill)
    const dialog = await screen.findByRole('dialog', {name: 'Status'})
    expect(within(dialog).getByRole('combobox', {name: 'Condition'})).toHaveTextContent('is none of')
    await user.click(within(dialog).getByRole('checkbox', {name: 'New'}))
    expect(collection().state.filters).toEqual([{field: 'status', operator: 'notIn', values: ['done', 'new']}])
    await user.click(within(dialog).getByRole('button', {name: 'Back to the fields'}))
    expect(within(dialog).getByRole('list', {name: 'Fields'})).toBeInTheDocument()
  })

  it('names two conditions on its field as a condition and a choice of one by its value in German', () => {
    renderZone(
      <>
        <FilterControl field="cost" />
        <FilterControl field="team" />
      </>,
      {
        german: true,
        fields: oneTeam,
        views: [],
        initialState: {
          filters: [
            {field: 'cost', operator: 'gt', values: ['100']},
            {field: 'cost', operator: 'lt', values: ['900']},
            {field: 'team', operator: 'in', values: ['infrastructure']},
          ],
        },
      },
    )
    expect(screen.getByRole('button', {name: 'Cost: 2 Bedingungen'})).toHaveAttribute('data-form', 'condition')
    expect(screen.getByRole('button', {name: 'Team: Infrastructure'})).toHaveAttribute('data-form', 'choice')
  })

  it('names the field while it carries nothing and the field with its values once it does, never the operator', () => {
    renderZone(
      <>
        <FilterControl field="title" />
        <FilterControl field="due" />
        <FilterControl field="team" />
      </>,
      {
        views: [],
        initialState: {
          filters: [
            {field: 'title', operator: 'contains', values: ['toner']},
            {field: 'due', operator: 'between', values: ['@thisWeek']},
          ],
        },
      },
    )
    expect(screen.getByRole('button', {name: 'Title: toner'})).toHaveAttribute('data-form', 'editor')
    expect(screen.getByRole('button', {name: 'Due: This week'})).toBeInTheDocument()
    expect(screen.getByRole('button', {name: 'Team'})).toBeInTheDocument()
  })

  it('offers "Alle" with the German language package', async () => {
    const {user} = renderZone(<FilterControl field="team" />, {german: true, fields: oneTeam, views: []})
    await user.click(screen.getByRole('button', {name: 'Team'}))
    expect(await screen.findByRole('menuitemradio', {name: 'Alle'})).toBeInTheDocument()
  })
})
