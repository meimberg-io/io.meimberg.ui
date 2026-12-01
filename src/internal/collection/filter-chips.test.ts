import {describe, expect, it, vi} from 'vitest'
import type {FilterCondition} from '../../lib/collection'
import {defineFields, type FieldDefinition} from '../../lib/fields'
import {expressesCondition, filterChipSet, filterOptionsOf, isChipActive, toggleChip, type FilterChipContext, type FilterChipModel} from './filter-chips'
import {filterWriter} from './filters'

interface Task {
  id: string
  status: string
  owner: {id: string; label: string} | null
  due: string | null
  done: boolean
}

const rows: Task[] = [
  {id: '1', status: 'open', owner: {id: 'p-2', label: 'Mira'}, due: '2026-05-01', done: false},
  {id: '2', status: 'done', owner: {id: 'p-1', label: 'Ada'}, due: null, done: true},
  {id: '3', status: 'open', owner: {id: 'p-2', label: 'Mira'}, due: '2026-05-20', done: false},
]

const context: FilterChipContext<Task> = {rows, locale: 'en', labels: {overdue: 'Overdue', noDate: 'No date', yes: 'Yes', no: 'No', presets: {today: 'Today', thisWeek: 'This week', thisMonth: 'This month'}}}

const STATUS_OPTIONS = [
  {value: 'open', label: 'Open'},
  {value: 'done', label: 'Done', tone: 'success' as const},
]

function field(definition: FieldDefinition<Task>): FieldDefinition<Task> {
  return defineFields<Task>([definition])[0]!
}

/** A collection of one field whose filters the writer changes in place. */
function writable(definition: FieldDefinition<Task>, filters: FilterCondition[] = []) {
  const collection = {fields: [definition], state: {filters}, setFilters: vi.fn((next: FilterCondition[]) => (collection.state = {filters: next}))}
  return collection
}

describe('filterChipSet', () => {
  it('is null for a field that does not ask for chips', () => {
    expect(filterChipSet(field({id: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS}), context)).toBeNull()
    expect(filterChipSet(field({id: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS, filterAs: 'menu'}), context)).toBeNull()
  })

  it('is null for a field that cannot be filtered', () => {
    expect(filterChipSet(field({id: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS, filterAs: 'chips', filterable: false}), context)).toBeNull()
  })

  it('offers one chip per option of a choice, each an `in` condition', () => {
    const set = filterChipSet(field({id: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS, filterAs: 'chips'}), context)!
    expect(set.kind).toBe('many')
    expect(set.chips).toEqual([
      {key: 'open', label: 'Open', tone: undefined, condition: {field: 'status', operator: 'in', values: ['open']}},
      {key: 'done', label: 'Done', tone: 'success', condition: {field: 'status', operator: 'in', values: ['done']}},
    ])
  })

  it('is null with more options than a row of chips holds', () => {
    const options = Array.from({length: 9}, (_, index) => ({value: `v${index}`, label: `Value ${index}`}))
    expect(filterChipSet(field({id: 'status', label: 'Status', type: 'select', options, filterAs: 'chips'}), context)).toBeNull()
    expect(filterChipSet(field({id: 'status', label: 'Status', type: 'select', options: options.slice(0, 8), filterAs: 'chips'}), context)?.chips).toHaveLength(8)
  })

  it('offers the records the rows carry for a person field, by label', () => {
    const set = filterChipSet(field({id: 'owner', label: 'Owner', type: 'person', filterAs: 'chips'}), context)!
    expect(set.chips.map(chip => [chip.key, chip.label])).toEqual([
      ['p-1', 'Ada'],
      ['p-2', 'Mira'],
    ])
  })

  it('orders the records of a person field in the locale it is given, not in that of the runtime', () => {
    const people: Task[] = [
      {...rows[0]!, id: 'a', owner: {id: 'p-z', label: 'Zoe'}},
      {...rows[0]!, id: 'b', owner: {id: 'p-a', label: 'Ärlig'}},
    ]
    const owner = field({id: 'owner', label: 'Owner', type: 'person', filterAs: 'chips'})
    const labelsIn = (locale: string) => filterChipSet(owner, {...context, rows: people, locale})!.chips.map(chip => chip.label)
    expect(labelsIn('de')).toEqual(['Ärlig', 'Zoe'])
    // Swedish sorts Ä after Z.
    expect(labelsIn('sv')).toEqual(['Zoe', 'Ärlig'])
  })

  it('offers the options of a reference field in their order when it declares them', () => {
    const options = [
      {id: 'p-9', label: 'Zoe'},
      {id: 'p-1', label: 'Ada'},
    ]
    const set = filterChipSet(field({id: 'owner', label: 'Owner', type: 'reference', filterAs: 'chips', options}), context)!
    expect(set.chips.map(chip => chip.key)).toEqual(['p-9', 'p-1'])
  })

  it('adds the records the app counts and names them through the lookup', () => {
    const set = filterChipSet(field({id: 'owner', label: 'Owner', type: 'person', filterAs: 'chips'}), {
      ...context,
      rows: [],
      countedIds: ['p-7', ''],
      referenceLabel: id => (id === 'p-7' ? 'Noah' : undefined),
    })!
    expect(set.chips.map(chip => chip.label)).toEqual(['Noah'])
  })

  it('offers a yes and a no chip for a yes/no field, with the labels of the field where it names them', () => {
    const set = filterChipSet(field({id: 'done', label: 'Done', type: 'boolean', filterAs: 'chips'}), context)!
    expect(set).toEqual({
      kind: 'either',
      chips: [
        {key: 'true', label: 'Yes', condition: {field: 'done', operator: 'is', values: ['true']}},
        {key: 'false', label: 'No', condition: {field: 'done', operator: 'is', values: ['false']}},
      ],
    })
    const named = filterChipSet(field({id: 'done', label: 'Done', type: 'boolean', filterAs: 'chips', labels: {true: 'Done', false: 'Open'}}), context)!
    expect(named.chips.map(chip => chip.label)).toEqual(['Done', 'Open'])
  })

  it('offers one toggle for a yes/no field that asks for no chips, named by the field', () => {
    expect(filterChipSet(field({id: 'done', label: 'Done', type: 'boolean'}), context)).toEqual({
      kind: 'either',
      chips: [{key: 'true', label: 'Done', condition: {field: 'done', operator: 'is', values: ['true']}}],
    })
    const onlyOpen = filterChipSet(field({id: 'done', label: 'Done', type: 'boolean', filterValues: ['false'], labels: {true: 'Done', false: 'Open'}}), context)!
    expect(onlyOpen.chips.map(chip => [chip.key, chip.label])).toEqual([['false', 'Open']])
    const unnamed = filterChipSet(field({id: 'done', label: 'Done', type: 'boolean', filterValues: ['false']}), context)!
    expect(unnamed.chips.map(chip => chip.label)).toEqual(['Done: No'])
  })

  it('carries the icon of an option to its chip', () => {
    const Glyph = () => null
    const set = filterChipSet(field({id: 'status', label: 'Status', type: 'select', filterAs: 'chips', options: [{value: 'open', label: 'Open', icon: Glyph}]}), context)!
    expect(set.chips[0]!.icon).toBe(Glyph)
  })

  it('offers the date chips of the field, with overdue for a field grouped by due', () => {
    const due = filterChipSet(field({id: 'due', label: 'Due', type: 'date', groupBy: 'due', filterAs: 'chips'}), context)!
    expect(due.kind).toBe('one')
    expect(due.chips.map(chip => [chip.key, chip.label, chip.condition.operator, chip.condition.values])).toEqual([
      ['overdue', 'Overdue', 'lt', ['@today']],
      ['today', 'Today', 'between', ['@today']],
      ['thisWeek', 'This week', 'between', ['@thisWeek']],
    ])
    const plain = filterChipSet(field({id: 'due', label: 'Due', type: 'date', filterAs: 'chips'}), context)!
    expect(plain.chips.map(chip => chip.key)).toEqual(['today', 'thisWeek', 'thisMonth'])
    const listed = filterChipSet(field({id: 'due', label: 'Due', type: 'date', filterAs: 'chips', filterChips: ['none', 'overdue', 'none']}), context)!
    expect(listed.chips.map(chip => [chip.key, chip.condition.operator])).toEqual([
      ['none', 'empty'],
      ['overdue', 'lt'],
    ])
  })

  it('is null for a field type without chips', () => {
    expect(filterChipSet(field({id: 'id', label: 'Id', type: 'text'}), context)).toBeNull()
    expect(filterChipSet(field({id: 'due', label: 'Month', type: 'month', filterAs: 'chips'}), context)).toBeNull()
  })
})

describe('toggleChip', () => {
  const status = field({id: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS, filterAs: 'chips'})
  const statusSet = filterChipSet(status, context)!

  it('adds and removes the values of one `in` condition', () => {
    const collection = writable(status)
    const press = (index: number) => toggleChip(statusSet, statusSet.chips[index]!, {filters: collection.state.filters}, filterWriter(collection))
    press(0)
    expect(collection.state.filters).toEqual([{field: 'status', operator: 'in', values: ['open']}])
    expect(isChipActive(statusSet, statusSet.chips[0]!, collection.state.filters)).toBe(true)
    expect(isChipActive(statusSet, statusSet.chips[1]!, collection.state.filters)).toBe(false)
    press(1)
    expect(collection.state.filters).toEqual([{field: 'status', operator: 'in', values: ['open', 'done']}])
    press(0)
    press(1)
    expect(collection.state.filters).toEqual([])
  })

  it('takes the place of "is empty" and "is not empty" when a chip is switched on', () => {
    const empty = writable(status, [{field: 'status', operator: 'empty', values: []}])
    toggleChip(statusSet, statusSet.chips[0]!, {filters: empty.state.filters}, filterWriter(empty))
    expect(empty.state.filters).toEqual([{field: 'status', operator: 'in', values: ['open']}])

    const both = writable(status, [{field: 'status', operator: 'in', values: ['open']}, {field: 'status', operator: 'notEmpty', values: []}])
    toggleChip(statusSet, statusSet.chips[1]!, {filters: both.state.filters}, filterWriter(both))
    expect(both.state.filters).toEqual([{field: 'status', operator: 'in', values: ['open', 'done']}])

    // Switching a chip off names no value and leaves the other conditions of the field alone.
    const off = writable(status, [{field: 'status', operator: 'in', values: ['open', 'done']}, {field: 'status', operator: 'notEmpty', values: []}])
    toggleChip(statusSet, statusSet.chips[0]!, {filters: off.state.filters}, filterWriter(off))
    expect(off.state.filters).toEqual([{field: 'status', operator: 'in', values: ['done']}, {field: 'status', operator: 'notEmpty', values: []}])
  })

  it('takes the place of a "none of" condition with the first value', () => {
    const collection = writable(status, [{field: 'status', operator: 'notIn', values: ['done']}])
    toggleChip(statusSet, statusSet.chips[0]!, {filters: collection.state.filters}, filterWriter(collection))
    expect(collection.state.filters).toEqual([{field: 'status', operator: 'in', values: ['open']}])
  })

  it('keeps the place of the field among the filters of other fields', () => {
    const before: FilterCondition = {field: 'owner', operator: 'in', values: ['p-1']}
    const after: FilterCondition = {field: 'done', operator: 'is', values: ['true']}
    const collection = writable(status, [before, {field: 'status', operator: 'in', values: ['open']}, after])
    toggleChip(statusSet, statusSet.chips[1]!, {filters: collection.state.filters}, filterWriter(collection))
    expect(collection.state.filters).toEqual([before, {field: 'status', operator: 'in', values: ['open', 'done']}, after])
  })

  it("reads and switches off the token of the current user through that user's chip", () => {
    const owner = field({id: 'owner', label: 'Owner', type: 'person', filterAs: 'chips'})
    const set = filterChipSet(owner, context)!
    const mira = set.chips.find(chip => chip.key === 'p-2')!
    const collection = writable(owner, [{field: 'owner', operator: 'in', values: ['@me']}])
    expect(isChipActive(set, mira, collection.state.filters, 'p-2')).toBe(true)
    expect(isChipActive(set, mira, collection.state.filters, 'p-1')).toBe(false)
    toggleChip(set, mira, {filters: collection.state.filters, me: 'p-2'}, filterWriter(collection))
    expect(collection.state.filters).toEqual([])
  })

  it('lets the yes and the no chip of a yes/no field exclude each other', () => {
    const done = field({id: 'done', label: 'Done', type: 'boolean', filterAs: 'chips'})
    const set = filterChipSet(done, context)!
    const [yes, no] = set.chips as [FilterChipModel, FilterChipModel]
    const collection = writable(done, [{field: 'done', operator: 'is', values: ['false']}])
    const press = (chip: FilterChipModel) => toggleChip(set, chip, {filters: collection.state.filters}, filterWriter(collection))
    expect(isChipActive(set, no, collection.state.filters)).toBe(true)
    expect(isChipActive(set, yes, collection.state.filters)).toBe(false)
    press(yes)
    expect(collection.state.filters).toEqual([{field: 'done', operator: 'is', values: ['true']}])
    expect(isChipActive(set, no, collection.state.filters)).toBe(false)
    press(yes)
    expect(collection.state.filters).toEqual([])
    press(no)
    expect(collection.state.filters).toEqual([{field: 'done', operator: 'is', values: ['false']}])
  })

  describe('date chips', () => {
    const due = field({id: 'due', label: 'Due', type: 'date', filterAs: 'chips', filterChips: ['overdue', 'today', 'thisWeek', 'nextWeek', 'none']})
    const set = filterChipSet(due, {...context, labels: {...context.labels, presets: {...context.labels.presets, nextWeek: 'Next week'}}})!
    const chipOf = (key: string) => set.chips.find(chip => chip.key === key)!
    const pressedIn = (filters: FilterCondition[]) => set.chips.filter(chip => isChipActive(set, chip, filters)).map(chip => chip.key)

    function setup(filters: FilterCondition[] = []) {
      const collection = writable(due, filters)
      const press = (key: string) => toggleChip(set, chipOf(key), {filters: collection.state.filters}, filterWriter(collection))
      return {collection, press, pressed: () => pressedIn(collection.state.filters)}
    }

    it('offers next week among the periods', () => {
      expect(chipOf('nextWeek')).toEqual({key: 'nextWeek', label: 'Next week', condition: {field: 'due', operator: 'between', values: ['@nextWeek']}})
    })

    it('writes overdue alone as "before today" and a period alone as that period', () => {
      const {collection, press, pressed} = setup()
      press('overdue')
      expect(collection.state.filters).toEqual([{field: 'due', operator: 'lt', values: ['@today']}])
      expect(pressed()).toEqual(['overdue'])
      press('overdue')
      expect(collection.state.filters).toEqual([])
      press('thisWeek')
      expect(collection.state.filters).toEqual([{field: 'due', operator: 'between', values: ['@thisWeek']}])
      expect(pressed()).toEqual(['thisWeek'])
    })

    it('writes overdue together with a period as one condition up to the end of that period', () => {
      const {collection, press, pressed} = setup()
      press('overdue')
      press('today')
      expect(collection.state.filters).toEqual([{field: 'due', operator: 'lte', values: ['@today']}])
      expect(pressed()).toEqual(['overdue', 'today'])
      // The other order leads to the same condition.
      const other = setup()
      other.press('today')
      other.press('overdue')
      expect(other.collection.state.filters).toEqual(collection.state.filters)
    })

    it('lets the period chips exclude each other and keeps overdue next to a period that contains today', () => {
      const {collection, press, pressed} = setup([{field: 'due', operator: 'lte', values: ['@today']}])
      press('thisWeek')
      expect(collection.state.filters).toEqual([{field: 'due', operator: 'lte', values: ['@thisWeek']}])
      expect(pressed()).toEqual(['overdue', 'thisWeek'])
      press('overdue')
      expect(collection.state.filters).toEqual([{field: 'due', operator: 'between', values: ['@thisWeek']}])
      press('today')
      expect(pressed()).toEqual(['today'])
      press('today')
      expect(collection.state.filters).toEqual([])
    })

    it('lets overdue and a period that does not contain today exclude each other', () => {
      // "Up to the end of next week" would keep today and the rest of this week, which neither chip names.
      const {collection, press, pressed} = setup([{field: 'due', operator: 'lt', values: ['@today']}])
      press('nextWeek')
      expect(collection.state.filters).toEqual([{field: 'due', operator: 'between', values: ['@nextWeek']}])
      expect(pressed()).toEqual(['nextWeek'])
      press('overdue')
      expect(collection.state.filters).toEqual([{field: 'due', operator: 'lt', values: ['@today']}])
      expect(pressed()).toEqual(['overdue'])
      // From overdue together with a period that contains today as well.
      const both = setup([{field: 'due', operator: 'lte', values: ['@thisWeek']}])
      both.press('nextWeek')
      expect(both.collection.state.filters).toEqual([{field: 'due', operator: 'between', values: ['@nextWeek']}])
    })

    it('combines overdue with every period that contains today and with no other', () => {
      const periods = ['today', 'thisWeek', 'nextWeek', 'lastWeek', 'thisMonth', 'lastMonth', 'thisQuarter', 'thisYear', 'last30Days'] as const
      const combined: string[] = []
      for (const period of periods) {
        const wide = field({id: 'due', label: 'Due', type: 'date', filterAs: 'chips', filterChips: ['overdue', period]})
        const wideSet = filterChipSet(wide, context)!
        const collection = writable(wide, [{field: 'due', operator: 'lt', values: ['@today']}])
        toggleChip(wideSet, wideSet.chips[1]!, {filters: collection.state.filters}, filterWriter(collection))
        if (collection.state.filters[0]!.operator === 'lte') combined.push(period)
        else expect(collection.state.filters).toEqual([{field: 'due', operator: 'between', values: [`@${period}`]}])
      }
      expect(combined).toEqual(['today', 'thisWeek', 'thisMonth', 'thisQuarter', 'thisYear', 'last30Days'])
    })

    it('reads a condition up to the end of a period as both chips, from a view or the address', () => {
      expect(pressedIn([{field: 'due', operator: 'lte', values: ['@today']}])).toEqual(['overdue', 'today'])
      expect(pressedIn([{field: 'due', operator: 'lte', values: ['@thisWeek']}])).toEqual(['overdue', 'thisWeek'])
      expect(pressedIn([{field: 'due', operator: 'eq', values: ['@today']}])).toEqual(['today'])
      expect(pressedIn([{field: 'due', operator: 'lt', values: ['@today']}])).toEqual(['overdue'])
    })

    it('leaves every chip off for a condition the chips cannot express', () => {
      expect(pressedIn([{field: 'due', operator: 'lte', values: ['@thisYear']}])).toEqual([])
      // Up to the end of next week is neither "overdue" nor "next week", nor the two together.
      expect(pressedIn([{field: 'due', operator: 'lte', values: ['@nextWeek']}])).toEqual([])
      expect(pressedIn([{field: 'due', operator: 'lte', values: ['2026-05-20']}])).toEqual([])
      expect(pressedIn([{field: 'due', operator: 'lt', values: ['@thisWeek']}])).toEqual([])
      expect(pressedIn([{field: 'due', operator: 'gt', values: ['2026-01-01']}, {field: 'due', operator: 'lt', values: ['@today']}])).toEqual([])
    })

    it('sets "no date" alone, in place of whatever the field carried', () => {
      const {collection, press, pressed} = setup([{field: 'due', operator: 'lte', values: ['@today']}])
      press('none')
      expect(collection.state.filters).toEqual([{field: 'due', operator: 'empty', values: []}])
      expect(pressed()).toEqual(['none'])
      press('overdue')
      expect(collection.state.filters).toEqual([{field: 'due', operator: 'lt', values: ['@today']}])
    })

    it('takes the place of a condition the chips cannot express', () => {
      const {collection, press} = setup([{field: 'due', operator: 'gt', values: ['2026-01-01']}])
      press('overdue')
      expect(collection.state.filters).toEqual([{field: 'due', operator: 'lt', values: ['@today']}])
    })
  })

  describe('the conditions of the active view', () => {
    const done = field({id: 'done', label: 'Done', type: 'boolean', filterAs: 'chips'})
    const doneSet = filterChipSet(done, context)!
    const notDone: FilterCondition = {field: 'done', operator: 'is', values: ['false']}

    it('returns a yes/no field to the condition of the view when its chip is switched off', () => {
      const collection = writable(done, [notDone])
      const press = () => toggleChip(doneSet, doneSet.chips[0]!, {filters: collection.state.filters, viewFilters: [notDone]}, filterWriter(collection))
      expect(isChipActive(doneSet, doneSet.chips[1]!, collection.state.filters)).toBe(true)
      press()
      expect(collection.state.filters).toEqual([{field: 'done', operator: 'is', values: ['true']}])
      expect(isChipActive(doneSet, doneSet.chips[0]!, collection.state.filters)).toBe(true)
      press()
      expect(collection.state.filters).toEqual([notDone])
      expect(isChipActive(doneSet, doneSet.chips[0]!, collection.state.filters)).toBe(false)
      expect(isChipActive(doneSet, doneSet.chips[1]!, collection.state.filters)).toBe(true)
    })

    it('writes the conditions of the view in the order of the view, so nothing deviates', () => {
      const other: FilterCondition = {field: 'owner', operator: 'in', values: ['p-1']}
      const base = [notDone, other]
      const collection = {...writable(done, [other, {field: 'done', operator: 'is', values: ['true']}]), baseState: {filters: base}}
      toggleChip(doneSet, doneSet.chips[0]!, {filters: collection.state.filters, viewFilters: base}, filterWriter(collection))
      expect(collection.setFilters).toHaveBeenLastCalledWith(base)
      expect(collection.setFilters.mock.lastCall![0]).toBe(base)
    })

    it('returns the values of a choice to those of the view when the last chip is switched off', () => {
      const ofView: FilterCondition = {field: 'status', operator: 'in', values: ['open', 'done']}
      const collection = writable(status, [{field: 'status', operator: 'in', values: ['open']}])
      toggleChip(statusSet, statusSet.chips[0]!, {filters: collection.state.filters, viewFilters: [ofView]}, filterWriter(collection))
      expect(collection.state.filters).toEqual([ofView])
    })

    it('removes the condition when switching off would only restore what was there: a click always changes something', () => {
      const ofView: FilterCondition = {field: 'status', operator: 'in', values: ['open']}
      const collection = writable(status, [ofView])
      toggleChip(statusSet, statusSet.chips[0]!, {filters: collection.state.filters, viewFilters: [ofView]}, filterWriter(collection))
      expect(collection.state.filters).toEqual([])
      const yes: FilterCondition = {field: 'done', operator: 'is', values: ['true']}
      const yesNo = writable(done, [yes])
      toggleChip(doneSet, doneSet.chips[0]!, {filters: yesNo.state.filters, viewFilters: [yes]}, filterWriter(yesNo))
      expect(yesNo.state.filters).toEqual([])
    })

    it('returns the date chips to the period of the view', () => {
      const due = field({id: 'due', label: 'Due', type: 'date', groupBy: 'due', filterAs: 'chips'})
      const set = filterChipSet(due, context)!
      const ofView: FilterCondition = {field: 'due', operator: 'lte', values: ['@today']}
      const collection = writable(due, [{field: 'due', operator: 'lt', values: ['@today']}])
      toggleChip(set, set.chips[0]!, {filters: collection.state.filters, viewFilters: [ofView]}, filterWriter(collection))
      expect(collection.state.filters).toEqual([ofView])
    })

    it('removes the condition of a field the view does not filter', () => {
      const collection = writable(done, [{field: 'done', operator: 'is', values: ['true']}])
      toggleChip(doneSet, doneSet.chips[0]!, {filters: collection.state.filters, viewFilters: [{field: 'status', operator: 'in', values: ['open']}]}, filterWriter(collection))
      expect(collection.state.filters).toEqual([])
    })
  })
})

describe('the chips of a dependent choice (R-04)', () => {
  const BY_AREA: Record<string, {value: string; label: string}[]> = {
    north: [{value: 'n1', label: 'North 1'}, {value: 'n2', label: 'North 2'}],
    south: [{value: 's1', label: 'South 1'}],
  }
  const ALL = Object.values(BY_AREA).flat()
  const list = field({
    id: 'list',
    label: 'List',
    type: 'select',
    dependsOn: 'area',
    options: ALL,
    optionsFor: ({area}) => (area as string[]).flatMap(entry => BY_AREA[entry] ?? []),
    filterAs: 'chips',
  })
  const keys = (filters: FilterCondition[]) => filterChipSet(list, {...context, filters})?.chips.map(chip => chip.key)

  it('offers the options for what the other field selects', () => {
    expect(keys([{field: 'area', operator: 'in', values: ['north']}])).toEqual(['n1', 'n2'])
    expect(keys([{field: 'area', operator: 'in', values: ['north', 'south']}])).toEqual(['n1', 'n2', 's1'])
    expect(keys([{field: 'area', operator: 'eq', values: ['south']}])).toEqual(['s1'])
  })

  it('offers every option while the other field selects nothing', () => {
    expect(keys([])).toEqual(['n1', 'n2', 's1'])
    expect(keys([{field: 'area', operator: 'notIn', values: ['north']}])).toEqual(['n1', 'n2', 's1'])
    expect(keys([{field: 'area', operator: 'empty', values: []}])).toEqual(['n1', 'n2', 's1'])
    expect(keys([{field: 'area', operator: 'notEmpty', values: []}])).toEqual(['n1', 'n2', 's1'])
  })

  it('keeps a chip that is switched on and no longer offered at the end, so it can be switched off', () => {
    const filters: FilterCondition[] = [
      {field: 'area', operator: 'in', values: ['south']},
      {field: 'list', operator: 'in', values: ['n2']},
    ]
    const set = filterChipSet(list, {...context, filters})!
    expect(set.chips.map(chip => chip.label)).toEqual(['South 1', 'North 2'])
    expect(isChipActive(set, set.chips[1]!, filters)).toBe(true)
  })

  it('is the same list the filter editor offers', () => {
    expect(filterOptionsOf(list as Extract<typeof list, {type: 'select'}>, [{field: 'area', operator: 'in', values: ['north']}], ['s1']).map(option => option.value)).toEqual([
      'n1',
      'n2',
      's1',
    ])
  })
})

describe('the switch of a field with role done', () => {
  const done = field({id: 'done', label: 'Done', type: 'boolean', role: 'done'})
  const withLabel = {...context, labels: {...context.labels, done: 'Finished'}}

  it('is one inverted chip, named by the labels of the language', () => {
    const set = filterChipSet(done, withLabel)!
    expect(set.chips.map(chip => [chip.label, chip.inverted])).toEqual([['Finished', true]])
  })

  it('is off while the field carries "is false" and on without it', () => {
    const set = filterChipSet(done, withLabel)!
    const chip = set.chips[0]!
    expect(isChipActive(set, chip, [{field: 'done', operator: 'is', values: ['false']}])).toBe(false)
    expect(isChipActive(set, chip, [])).toBe(true)
  })

  it('writes no condition when it is switched on, and "is false" when it is switched off, whatever the view sets', () => {
    const set = filterChipSet(done, withLabel)!
    const chip = set.chips[0]!
    const off = writable(done, [{field: 'done', operator: 'is', values: ['false']}])
    toggleChip(set, chip, {filters: off.state.filters, viewFilters: off.state.filters}, filterWriter(off))
    expect(off.state.filters).toEqual([])
    const on = writable(done)
    toggleChip(set, chip, {filters: [], viewFilters: [{field: 'done', operator: 'is', values: ['false']}]}, filterWriter(on))
    expect(on.state.filters).toEqual([{field: 'done', operator: 'is', values: ['false']}])
  })

  it('expresses "is false" and nothing else', () => {
    const set = filterChipSet(done, withLabel)!
    expect(expressesCondition(set, {field: 'done', operator: 'is', values: ['false']}, [])).toBe(true)
    expect(expressesCondition(set, {field: 'done', operator: 'is', values: ['true']}, [])).toBe(false)
  })

  it('is no switch of its own for a field without the role', () => {
    const plain = field({id: 'done', label: 'Done', type: 'boolean'})
    expect(filterChipSet(plain, context)!.chips[0]!.inverted).toBeUndefined()
  })
})
