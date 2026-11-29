// @vitest-environment node
import {describe, expect, it} from 'vitest'
import type {FilterCondition} from '../../lib/collection'
import {defineFields, type FieldDefinition} from '../../lib/fields'
import {expressesConditions, quickFilterOf, type QuickFilter} from './quick-filter'

interface Task {
  id: string
}

function field(definition: FieldDefinition<Task>): FieldDefinition<Task> {
  return defineFields<Task>([definition])[0]!
}

const OPTIONS = [{value: 'open', label: 'Open'}]

describe('quickFilterOf', () => {
  it('makes a choice field that takes one value a choice, and one that takes several a list of options', () => {
    expect(quickFilterOf(field({id: 'context', label: 'Context', type: 'select', options: OPTIONS, maxValues: 1}))).toEqual({form: 'choice', operator: 'in'})
    expect(quickFilterOf(field({id: 'status', label: 'Status', type: 'select', options: OPTIONS}))).toEqual({form: 'options', operator: 'in'})
    expect(quickFilterOf(field({id: 'tags', label: 'Tags', type: 'multiSelect', options: OPTIONS}))).toEqual({form: 'options', operator: 'in'})
    expect(quickFilterOf(field({id: 'owner', label: 'Owner', type: 'person', maxValues: 1}))).toEqual({form: 'choice', operator: 'in'})
    expect(quickFilterOf(field({id: 'project', label: 'Project', type: 'reference'}))).toEqual({form: 'options', operator: 'in'})
  })

  it('keeps to the operators of the field', () => {
    expect(quickFilterOf(field({id: 'status', label: 'Status', type: 'select', options: OPTIONS, operators: ['notIn', 'empty']}))).toEqual({form: 'options', operator: 'notIn'})
    // Without a set operator a choice field edits its first operator.
    expect(quickFilterOf(field({id: 'status', label: 'Status', type: 'select', options: OPTIONS, operators: ['notEmpty', 'empty']}))).toEqual({form: 'editor', operator: undefined})
  })

  it('gives any other field the editor of its first operator, and none to a field that cannot be filtered', () => {
    expect(quickFilterOf(field({id: 'due', label: 'Due', type: 'date'}))).toEqual({form: 'editor', operator: 'between'})
    expect(quickFilterOf(field({id: 'title', label: 'Title', type: 'text'}))).toEqual({form: 'editor', operator: 'contains'})
    expect(quickFilterOf(field({id: 'files', label: 'Files', type: 'files'}))).toEqual({form: 'editor', operator: undefined})
    expect(quickFilterOf(field({id: 'note', label: 'Note', type: 'text', filterable: false}))).toBeNull()
  })
})

describe('expressesConditions', () => {
  const choice: QuickFilter = {form: 'choice', operator: 'in'}
  const condition = (operator: FilterCondition['operator'], values: string[] = ['open']): FilterCondition => ({field: 'status', operator, values})

  it('expresses no condition and one of its operator', () => {
    expect(expressesConditions(choice, [])).toBe(true)
    expect(expressesConditions(choice, [condition('in')])).toBe(true)
  })

  it('does not express another operator or two conditions', () => {
    expect(expressesConditions(choice, [condition('notIn')])).toBe(false)
    expect(expressesConditions(choice, [condition('in'), condition('empty', [])])).toBe(false)
  })

  it('expresses either operator of a field that only knows whether it has a value', () => {
    const presence: QuickFilter = {form: 'editor', operator: undefined}
    expect(expressesConditions(presence, [condition('empty', [])])).toBe(true)
    expect(expressesConditions(presence, [condition('notEmpty', [])])).toBe(true)
  })
})
