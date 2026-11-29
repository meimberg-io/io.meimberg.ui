import {describe, expect, it, vi} from 'vitest'
import type {FilterCondition} from '../../lib/collection'
import {defaultFilterOperatorLabels} from '../../lib/collection'
import {defineFields} from '../../lib/fields'
import {defaultDatePresetLabels} from './labels'
import {
  descriptionText,
  dropDependentFilters,
  filterableFields,
  filterDescriber,
  filterWriter,
  lockingField,
  operatorChoiceLabel,
  rememberReferences,
} from './filters'

interface Row {
  id: string
  country: string
  city: string
  district: string
  owner: {id: string; label: string} | null
}

const fields = defineFields<Row>([
  {id: 'id', label: 'Number', type: 'text', filterable: false},
  {id: 'country', label: 'Country', type: 'select', options: [{value: 'a', label: 'Aland'}, {value: 'b', label: 'Borduria'}]},
  {id: 'city', label: 'City', type: 'select', options: [{value: 'x', label: 'Xanth'}], dependsOn: 'country'},
  {id: 'district', label: 'District', type: 'text', dependsOn: 'city'},
  {id: 'owner', label: 'Owner', type: 'person'},
  {id: 'tags', label: 'Tags', type: 'multiSelect', options: []},
  {id: 'due', label: 'Due', type: 'date'},
])

const country: FilterCondition = {field: 'country', operator: 'in', values: ['a']}
const city: FilterCondition = {field: 'city', operator: 'in', values: ['x']}
const district: FilterCondition = {field: 'district', operator: 'contains', values: ['north']}

describe('filterableFields and lockingField', () => {
  it('leaves out a field that is not filterable', () => {
    expect(filterableFields(fields).map(field => field.id)).not.toContain('id')
  })

  it('locks a dependent field until the field it depends on carries a filter', () => {
    const cityField = fields[2]
    expect(lockingField(cityField, fields, [])?.id).toBe('country')
    expect(lockingField(cityField, fields, [country])).toBeNull()
    expect(lockingField(fields[1], fields, [])).toBeNull()
  })
})

describe('dropDependentFilters', () => {
  it('keeps a dependent filter while the filter it depends on is unchanged', () => {
    const filters = [country, city]
    expect(dropDependentFilters(fields, filters, [...filters, district])).toEqual([country, city, district])
  })

  it('removes the dependent filter when the filter it depends on changes or goes', () => {
    expect(dropDependentFilters(fields, [country, city], [{...country, values: ['a', 'b']}, city])).toEqual([{...country, values: ['a', 'b']}])
    expect(dropDependentFilters(fields, [country, city], [city])).toEqual([])
  })

  it('follows a chain of dependencies', () => {
    expect(dropDependentFilters(fields, [country, city, district], [{...country, values: ['b']}, city, district])).toEqual([{...country, values: ['b']}])
  })
})

describe('filterWriter', () => {
  function setup(filters: FilterCondition[]) {
    const setFilters = vi.fn()
    return {setFilters, writer: filterWriter({fields, state: {filters}, setFilters})}
  }

  it('toggles a value and removes the filters that depend on the field', () => {
    const {writer, setFilters} = setup([country, city])
    writer.toggle('country', 'b')
    expect(setFilters).toHaveBeenCalledWith([{...country, values: ['a', 'b']}])
  })

  it('keeps a toggled value to the limit of the field', () => {
    const limitedTo = (maxValues: number) => fields.map(field => (field.id === 'country' ? {...field, maxValues} : field))
    const setFilters = vi.fn()
    const one = filterWriter({fields: limitedTo(1), state: {filters: [{field: 'country', operator: 'in', values: ['a']}]}, setFilters})
    one.toggle('country', 'b')
    expect(setFilters).toHaveBeenLastCalledWith([{field: 'country', operator: 'in', values: ['b']}])
    one.toggle('country', 'a')
    expect(setFilters).toHaveBeenLastCalledWith([])
    setFilters.mockClear()
    const full = filterWriter({fields: limitedTo(2), state: {filters: [{field: 'country', operator: 'in', values: ['a', 'b']}]}, setFilters})
    full.toggle('country', 'c')
    expect(setFilters).not.toHaveBeenCalled()
  })

  it('puts a condition in the place of the one it replaces', () => {
    const {writer, setFilters} = setup([country, {field: 'due', operator: 'eq', values: ['2026-05-20']}, district])
    writer.put({field: 'due', operator: 'gt', values: ['2026-05-20']}, {field: 'due', operator: 'eq', values: ['2026-05-20']})
    expect(setFilters).toHaveBeenCalledWith([country, {field: 'due', operator: 'gt', values: ['2026-05-20']}, district])
  })

  it('appends a new condition and replaces the one of the same operator group', () => {
    const {writer, setFilters} = setup([country])
    writer.put({field: 'due', operator: 'eq', values: ['2026-05-20']})
    expect(setFilters).toHaveBeenLastCalledWith([country, {field: 'due', operator: 'eq', values: ['2026-05-20']}])
    writer.put({field: 'country', operator: 'notIn', values: ['b']})
    expect(setFilters).toHaveBeenLastCalledWith([{field: 'country', operator: 'notIn', values: ['b']}])
  })

  it('removes a condition', () => {
    const {writer, setFilters} = setup([country, city])
    writer.remove(country)
    expect(setFilters).toHaveBeenCalledWith([])
  })
})

describe('operatorChoiceLabel', () => {
  it('names the operator for the field type', () => {
    const labels = defaultFilterOperatorLabels
    expect(operatorChoiceLabel(fields[1], 'in', labels)).toBe('is one of')
    expect(operatorChoiceLabel(fields[1], 'notIn', labels)).toBe('is none of')
    expect(operatorChoiceLabel(fields[5], 'in', labels)).toBe('has any of')
    expect(operatorChoiceLabel(fields[6], 'lt', labels)).toBe('before')
    expect(operatorChoiceLabel(fields[6], 'lte', labels)).toBe('on or before')
    expect(operatorChoiceLabel(fields[6], 'gte', labels)).toBe('on or after')
    expect(operatorChoiceLabel(fields[3], 'contains', labels)).toBe('contains')
  })
})

describe('filterDescriber', () => {
  const rows: Row[] = [{id: '1', country: 'a', city: 'x', district: '', owner: {id: 'p-1', label: 'Ada Brandt'}}]
  const describe_ = filterDescriber({
    collectionId: 'describer-test',
    fields,
    rows,
    locale: 'en-US',
    labels: defaultFilterOperatorLabels,
    presetLabels: defaultDatePresetLabels,
  })

  it('describes a condition as a sentence', () => {
    expect(descriptionText(describe_({field: 'country', operator: 'in', values: ['a', 'b']})!)).toBe('Country is one of Aland, Borduria')
    expect(descriptionText(describe_({field: 'due', operator: 'between', values: ['@thisWeek']})!)).toBe('Due is This week')
    expect(descriptionText(describe_({field: 'owner', operator: 'empty', values: []})!)).toBe('Owner is empty')
  })

  it('names a reference by the rows, then by what an editor has shown, else by its id', () => {
    expect(describe_({field: 'owner', operator: 'in', values: ['p-1']})?.value).toBe('Ada Brandt')
    expect(describe_({field: 'owner', operator: 'in', values: ['p-2']})?.value).toBe('p-2')
    rememberReferences('describer-test', 'owner', [{id: 'p-2', label: 'Jonas Keller'}])
    expect(describe_({field: 'owner', operator: 'in', values: ['p-2']})?.value).toBe('Jonas Keller')
  })

  it('answers null for a condition on an unknown field', () => {
    expect(describe_({field: 'gone', operator: 'eq', values: ['1']})).toBeNull()
  })
})
