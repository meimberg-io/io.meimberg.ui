import {describe, expect, it} from 'vitest'
import {screen, within} from '@testing-library/react'
import {renderZone, type ZoneOptions} from '../internal/collection/test-harness'
import {serviceRequestFields} from './collection-story-data'
import {DisplayMenu, type DisplayMenuProps} from './DisplayMenu'

const ALL_COLUMNS = serviceRequestFields.map(field => field.id)

async function openMenu(options: ZoneOptions = {}, props: DisplayMenuProps = {}) {
  const zone = renderZone(<DisplayMenu {...props} />, options)
  await zone.user.click(screen.getByRole('button', {name: options.german ? 'Anzeige' : 'Display'}))
  const dialog = await screen.findByRole('dialog')
  return {...zone, dialog}
}

type User = ReturnType<typeof renderZone>['user']

async function choose(user: User, combobox: string, option: string) {
  await user.click(screen.getByRole('combobox', {name: combobox}))
  await user.click(await screen.findByRole('option', {name: option}))
}

describe('DisplayMenu', () => {
  it('opens with the sections of a collection with one view type', async () => {
    const {dialog} = await openMenu()
    expect(within(dialog).getAllByRole('heading').map(heading => heading.textContent)).toEqual(['Grouping', 'Sorting', 'Columns', 'Density', 'Duration format'])
  })

  describe('view type', () => {
    const viewTypes = [
      {key: 'table', label: 'Table'},
      {key: 'cards', label: 'Cards'},
    ]

    it('offers the view types of the collection with the labels of the prop', async () => {
      const {user, dialog, collection} = await openMenu({viewTypes: ['table', 'list', 'cards']}, {viewTypes})
      const group = within(dialog).getByRole('radiogroup', {name: 'View as'})
      // A view type without an entry shows its key.
      expect(within(group).getAllByRole('radio').map(radio => radio.textContent)).toEqual(['Table', 'list', 'Cards'])
      expect(within(group).getByRole('radio', {name: 'Table'})).toBeChecked()
      await user.click(within(group).getByRole('radio', {name: 'Cards'}))
      expect(collection().state.viewType).toBe('cards')
      expect(collection().dirty).toBe(true)
    })

    it('is left out with a single view type', async () => {
      const {dialog} = await openMenu({}, {viewTypes})
      expect(within(dialog).queryByRole('radiogroup', {name: 'View as'})).not.toBeInTheDocument()
    })
  })

  describe('grouping', () => {
    it('offers the groupable fields and "None"', async () => {
      const {user, dialog, collection} = await openMenu()
      expect(within(dialog).getByRole('combobox', {name: 'Grouping'})).toHaveTextContent('None')
      await user.click(within(dialog).getByRole('combobox', {name: 'Grouping'}))
      const options = (await screen.findAllByRole('option')).map(option => option.textContent)
      expect(options).toEqual(['None', 'Status', 'Priority', 'Team', 'Owner', 'Due', 'Billable'])
      await user.click(screen.getByRole('option', {name: 'Status'}))
      expect(collection().state.grouping).toBe('status')

      await choose(user, 'Grouping', 'None')
      expect(collection().state.grouping).toBeNull()
    })
  })

  describe('sorting', () => {
    it('sets a field and its direction', async () => {
      const {user, dialog, collection} = await openMenu()
      expect(within(dialog).queryByRole('radiogroup', {name: 'Direction of sort level 1'})).not.toBeInTheDocument()
      await choose(user, 'Sort level 1', 'Cost')
      expect(collection().state.sort).toEqual([{field: 'cost', direction: 'asc'}])
      await user.click(within(dialog).getByRole('radio', {name: 'Descending'}))
      expect(collection().state.sort).toEqual([{field: 'cost', direction: 'desc'}])
    })

    it('adds a second level, changes it and removes a level with "None"', async () => {
      const {user, dialog, collection} = await openMenu({initialView: 'open'})
      expect(collection().state.sort).toEqual([{field: 'due', direction: 'asc'}])
      await user.click(within(dialog).getByRole('button', {name: 'Add a second level'}))
      expect(collection().state.sort).toEqual([
        {field: 'due', direction: 'asc'},
        {field: 'id', direction: 'asc'},
      ])
      expect(within(dialog).queryByRole('button', {name: 'Add a second level'})).not.toBeInTheDocument()

      await choose(user, 'Sort level 2', 'Cost')
      await user.click(within(within(dialog).getByRole('radiogroup', {name: 'Direction of sort level 2'})).getByRole('radio', {name: 'Descending'}))
      expect(collection().state.sort).toEqual([
        {field: 'due', direction: 'asc'},
        {field: 'cost', direction: 'desc'},
      ])

      await choose(user, 'Sort level 1', 'None')
      expect(collection().state.sort).toEqual([{field: 'cost', direction: 'desc'}])
      await choose(user, 'Sort level 1', 'None')
      expect(collection().state.sort).toEqual([])
    })

    it('does not offer a field that another level sorts by', async () => {
      const {user} = await openMenu({initialState: {sort: [{field: 'due', direction: 'asc'}, {field: 'cost', direction: 'desc'}]}})
      await user.click(screen.getByRole('combobox', {name: 'Sort level 2'}))
      const options = (await screen.findAllByRole('option')).map(option => option.textContent)
      expect(options).toContain('Cost')
      expect(options).not.toContain('Due')
    })
  })

  describe('columns', () => {
    it('lists the fields in order and hides and shows a column', async () => {
      const {user, dialog, collection} = await openMenu()
      const group = within(dialog).getByRole('group', {name: 'Columns'})
      expect(within(group).getAllByRole('checkbox')).toHaveLength(10)
      expect(within(dialog).getByRole('button', {name: 'Show all'})).toBeDisabled()

      await user.click(within(group).getByRole('checkbox', {name: 'Team'}))
      await user.click(within(group).getByRole('checkbox', {name: 'Billable'}))
      expect(collection().state.columns).toEqual(ALL_COLUMNS.filter(id => id !== 'team' && id !== 'billable'))
      expect(within(group).getByRole('checkbox', {name: 'Team'})).not.toBeChecked()

      // A column comes back at its place in the definition.
      await user.click(within(group).getByRole('checkbox', {name: 'Team'}))
      expect(collection().state.columns).toEqual(ALL_COLUMNS.filter(id => id !== 'billable'))
      await user.click(within(group).getByRole('checkbox', {name: 'Billable'}))
      expect(collection().state.columns).toBeNull()
      expect(collection().dirty).toBe(false)
    })

    it('leaves a field that is never a column out of the list, also when a stored view names it', async () => {
      const fields = [...serviceRequestFields, {id: 'dueMonth', label: 'Due month', type: 'month' as const, column: false as const}]
      const {user, dialog, collection} = await openMenu({fields, initialState: {columns: ['title', 'dueMonth', 'status']}})
      const group = within(dialog).getByRole('group', {name: 'Columns'})
      expect(within(group).queryByRole('checkbox', {name: 'Due month'})).toBeNull()
      expect(within(group).getAllByRole('checkbox')).toHaveLength(10)
      // The field stays available where it is no column.
      await user.click(screen.getByRole('combobox', {name: 'Grouping'}))
      expect(await screen.findByRole('option', {name: 'Due month'})).toBeInTheDocument()
      await user.keyboard('{Escape}')

      // The hidden field does not count as a visible column: the last two real ones cannot both be switched off.
      await user.click(within(group).getByRole('checkbox', {name: 'Status'}))
      expect(collection().state.columns).toEqual(['title'])
      expect(within(group).getByRole('checkbox', {name: 'Title'})).toBeDisabled()
    })

    it('shows all columns again', async () => {
      const {user, dialog, collection} = await openMenu({initialState: {columns: ['title', 'status']}})
      const group = within(dialog).getByRole('group', {name: 'Columns'})
      // The visible columns come first, in the order of the view.
      expect(within(group).getAllByRole('checkbox').slice(0, 2).map(box => box.closest('label')?.textContent)).toEqual(['Title', 'Status'])
      await user.click(within(dialog).getByRole('button', {name: 'Show all'}))
      expect(collection().state.columns).toBeNull()
    })

    it('has a search over the labels from ten fields on and toggles what it finds (gap 49)', async () => {
      const {user, dialog, collection} = await openMenu()
      const group = within(dialog).getByRole('group', {name: 'Columns'})
      await user.type(within(dialog).getByRole('textbox', {name: 'Search columns…'}), 'te')
      expect(within(group).getAllByRole('checkbox').map(box => box.closest('label')?.textContent)).toEqual(['Team', 'Estimate'])
      await user.click(within(group).getByRole('checkbox', {name: 'Team'}))
      expect(collection().state.columns).toEqual(ALL_COLUMNS.filter(id => id !== 'team'))
      await user.clear(within(dialog).getByRole('textbox', {name: 'Search columns…'}))
      await user.type(within(dialog).getByRole('textbox', {name: 'Search columns…'}), 'xyz')
      expect(within(group).queryAllByRole('checkbox')).toHaveLength(0)
      expect(within(group).getByText('No column matches')).toBeInTheDocument()
    })

    it('has no search with fewer than ten fields', async () => {
      const {dialog} = await openMenu({fields: serviceRequestFields.slice(0, 9)})
      expect(within(dialog).queryByRole('textbox', {name: 'Search columns…'})).toBeNull()
      expect(within(within(dialog).getByRole('group', {name: 'Columns'})).getAllByRole('checkbox')).toHaveLength(9)
    })

    it('appends a column to a custom order and keeps the last column', async () => {
      const {user, dialog, collection} = await openMenu({initialState: {columns: ['status', 'title']}})
      const group = within(dialog).getByRole('group', {name: 'Columns'})
      await user.click(within(group).getByRole('checkbox', {name: 'Number'}))
      expect(collection().state.columns).toEqual(['status', 'title', 'id'])
      await user.click(within(group).getByRole('checkbox', {name: 'Number'}))
      await user.click(within(group).getByRole('checkbox', {name: 'Title'}))
      expect(collection().state.columns).toEqual(['status'])
      expect(within(group).getByRole('checkbox', {name: 'Status'})).toBeDisabled()
    })
  })

  describe('columns by view type', () => {
    const headings = (dialog: HTMLElement) => within(dialog).getAllByRole('heading').map(heading => heading.textContent)

    it('offers the columns for the table and leaves them out for a view type without columns', async () => {
      const {user, dialog} = await openMenu({viewTypes: ['table', 'list']}, {viewTypes: [{key: 'table', label: 'Table'}, {key: 'list', label: 'List'}]})
      expect(headings(dialog)).toContain('Columns')
      await user.click(within(dialog).getByRole('radio', {name: 'List'}))
      expect(headings(dialog)).not.toContain('Columns')
      expect(within(dialog).queryByRole('group', {name: 'Columns'})).not.toBeInTheDocument()
      await user.click(within(dialog).getByRole('radio', {name: 'Table'}))
      expect(within(dialog).getByRole('group', {name: 'Columns'})).toBeInTheDocument()
    })

    it('follows `columns` of the view type', async () => {
      const viewTypes = [
        {key: 'table', label: 'Table', columns: false},
        {key: 'matrix', label: 'Matrix', columns: true},
      ]
      const {user, dialog} = await openMenu({viewTypes: ['table', 'matrix']}, {viewTypes})
      expect(headings(dialog)).not.toContain('Columns')
      await user.click(within(dialog).getByRole('radio', {name: 'Matrix'}))
      expect(headings(dialog)).toContain('Columns')
    })

    it('leaves the columns out for a view type other than `table` that the prop does not name', async () => {
      const {dialog} = await openMenu({viewTypes: ['cards']})
      expect(headings(dialog)).toEqual(['Grouping', 'Sorting', 'Density', 'Duration format'])
    })
  })

  describe('duration format', () => {
    it('is offered while a visible field is a duration and writes the display option `duration`', async () => {
      const {user, dialog, collection} = await openMenu()
      const format = within(dialog).getByRole('radiogroup', {name: 'Duration format'})
      // The fields show hours and minutes until the view stores a format.
      expect(within(format).getByRole('radio', {name: 'Hours:minutes'})).toBeChecked()
      expect(collection().state.display).toEqual({})
      await user.click(within(format).getByRole('radio', {name: 'Decimal'}))
      expect(collection().state.display).toEqual({duration: 'decimal'})
      expect(collection().dirty).toBe(true)
      await user.click(within(format).getByRole('radio', {name: 'Hours:minutes'}))
      expect(collection().state.display).toEqual({duration: 'hm'})
    })

    it('marks the format of the first visible duration field while the view stores none', async () => {
      const fields = serviceRequestFields.map(field => (field.type === 'duration' ? {...field, display: 'decimal' as const} : field))
      const {dialog} = await openMenu({fields})
      expect(within(within(dialog).getByRole('radiogroup', {name: 'Duration format'})).getByRole('radio', {name: 'Decimal'})).toBeChecked()
    })

    it('is left out while no visible field is a duration', async () => {
      const {user, dialog} = await openMenu({initialState: {columns: ['title', 'status']}})
      expect(within(dialog).queryByRole('radiogroup', {name: 'Duration format'})).not.toBeInTheDocument()
      await user.click(within(dialog).getByRole('button', {name: 'Show all'}))
      expect(within(dialog).getByRole('radiogroup', {name: 'Duration format'})).toBeInTheDocument()
    })

    it('gives way to an option of the app with the key `duration`', async () => {
      const options = [{key: 'duration', label: 'Durations', choices: [{value: 'decimal', label: 'Decimal hours'}, {value: 'hm', label: 'Hours and minutes'}]}]
      const {dialog} = await openMenu({}, {options})
      expect(within(dialog).queryByRole('radiogroup', {name: 'Duration format'})).not.toBeInTheDocument()
      expect(within(within(dialog).getByRole('radiogroup', {name: 'Durations'})).getByRole('radio', {name: 'Decimal hours'})).toBeChecked()
    })
  })

  describe('density and display options', () => {
    it('sets the density', async () => {
      const {user, dialog, collection} = await openMenu()
      const group = within(dialog).getByRole('radiogroup', {name: 'Density'})
      expect(within(group).getByRole('radio', {name: 'Comfortable'})).toBeChecked()
      await user.click(within(group).getByRole('radio', {name: 'Compact'}))
      expect(collection().state.density).toBe('compact')
    })

    it('stores the display options of the app with the state', async () => {
      const options = [
        {key: 'duration', label: 'Durations', choices: [{value: 'hm', label: 'Hours and minutes'}, {value: 'decimal', label: 'Decimal hours'}]},
        {
          key: 'rows',
          label: 'Row height',
          choices: [{value: 's', label: 'Small'}, {value: 'm', label: 'Medium'}, {value: 'l', label: 'Large'}, {value: 'xl', label: 'Extra large'}],
        },
      ]
      const {user, dialog, collection} = await openMenu({}, {options})
      const durations = within(dialog).getByRole('radiogroup', {name: 'Durations'})
      // The first choice applies while the view stores none.
      expect(within(durations).getByRole('radio', {name: 'Hours and minutes'})).toBeChecked()
      await user.click(within(durations).getByRole('radio', {name: 'Decimal hours'}))
      expect(collection().state.display).toEqual({duration: 'decimal'})

      await choose(user, 'Row height', 'Large')
      expect(collection().state.display).toEqual({duration: 'decimal', rows: 'l'})
    })
  })

  it('takes the German labels from the language package', async () => {
    const {dialog} = await openMenu({german: true})
    expect(within(dialog).getAllByRole('heading').map(heading => heading.textContent)).toEqual(['Gruppierung', 'Sortierung', 'Spalten', 'Dichte', 'Zeitformat'])
    expect(within(within(dialog).getByRole('radiogroup', {name: 'Zeitformat'})).getAllByRole('radio').map(radio => radio.textContent)).toEqual(['Stunden:Minuten', 'Dezimal'])
    expect(within(dialog).getByRole('combobox', {name: 'Gruppierung'})).toHaveTextContent('Keine')
    expect(within(dialog).getByRole('radio', {name: 'Dicht'})).toBeInTheDocument()
  })
})
