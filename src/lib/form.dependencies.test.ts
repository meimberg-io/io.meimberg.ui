// A field that depends on several fields: in a form (lock, context, clearing) and in the filters of a collection
// (lock, context, dropping the dependent filter).

import {describe, expect, it} from 'vitest'
import {dropDependentFilters, lockingField} from '../internal/collection/filters'
import type {FilterCondition} from './collection'
import {filterDependencyContext} from './collection-state'
import {defineFields, dependencyIdsOf, type FieldOption} from './fields'
import {dependencyContextOf, isFieldLocked, lockingDependencies, resolveDependentChange} from './form'

type Values = Record<string, unknown>

const SOURCES: FieldOption[] = [
  {value: 'north-mail', label: 'North mail'},
  {value: 'south-mail', label: 'South mail'},
]

const fields = defineFields<Values>([
  {id: 'account', label: 'Account', type: 'select', options: []},
  {id: 'scope', label: 'Scope', type: 'select', options: []},
  {
    id: 'source',
    label: 'Source',
    type: 'select',
    dependsOn: ['account', 'scope'],
    options: SOURCES,
    optionsFor: context => SOURCES.filter(option => option.value === `${context.account}-${context.scope}`),
  },
  {id: 'folder', label: 'Folder', type: 'text', dependsOn: 'source'},
])
const source = fields[2]!

describe('dependencies in a form', () => {
  it('names every field depended on, one alone as a list of one', () => {
    expect(dependencyIdsOf(source)).toEqual(['account', 'scope'])
    expect(dependencyIdsOf(fields[3]!)).toEqual(['source'])
    expect(dependencyIdsOf(fields[0]!)).toEqual([])
  })

  it('holds the value of each in the context', () => {
    expect(dependencyContextOf(source, {account: 'north', scope: 'mail', other: 1})).toEqual({account: 'north', scope: 'mail'})
  })

  it('is locked until each has a value, and tells which are missing', () => {
    expect(lockingDependencies(source, {account: null, scope: ''})).toEqual(['account', 'scope'])
    expect(lockingDependencies(source, {account: 'north', scope: null})).toEqual(['scope'])
    expect(isFieldLocked(source, {account: 'north', scope: null})).toBe(true)
    expect(isFieldLocked(source, {account: 'north', scope: 'mail'})).toBe(false)
  })

  it('checks the value against a change of either and clears it on, through the chain', () => {
    const start = {account: 'north', scope: 'mail', source: 'north-mail', folder: 'Inbox'}
    const kept = resolveDependentChange(fields, start, 'scope')
    expect(kept.cleared).toEqual([])
    const byAccount = resolveDependentChange(fields, {...start, account: 'south', scope: 'board'}, 'account')
    expect(byAccount.values).toMatchObject({source: null, folder: ''})
    expect(byAccount.cleared).toEqual([
      {name: 'source', cause: 'account'},
      {name: 'folder', cause: 'source'},
    ])
    const byScope = resolveDependentChange(fields, {...start, scope: 'board'}, 'scope')
    expect(byScope.cleared[0]).toEqual({name: 'source', cause: 'scope'})
  })
})

describe('dependencies in the filters of a collection', () => {
  const on = (field: string, ...values: string[]): FilterCondition => ({field, operator: 'in', values})

  it('waits for the first field depended on that carries no condition', () => {
    expect(lockingField(source, fields, [])?.id).toBe('account')
    expect(lockingField(source, fields, [on('account', 'north')])?.id).toBe('scope')
    expect(lockingField(source, fields, [on('account', 'north'), on('scope', 'mail')])).toBeNull()
  })

  it('narrows by what each of them selects', () => {
    expect(filterDependencyContext(['account', 'scope'], [on('account', 'north'), on('scope', 'mail', 'board')])).toEqual({account: ['north'], scope: ['mail', 'board']})
    expect(filterDependencyContext(['account', 'scope'], [on('scope', 'mail')])).toEqual({scope: ['mail']})
    expect(filterDependencyContext(['account', 'scope'], [])).toBeNull()
  })

  it('drops the dependent filter when the condition of either changes', () => {
    const previous = [on('account', 'north'), on('scope', 'mail'), on('source', 'north-mail')]
    const next = [on('account', 'north'), on('scope', 'board'), on('source', 'north-mail')]
    expect(dropDependentFilters(fields, previous, next).map(condition => condition.field)).toEqual(['account', 'scope'])
    expect(dropDependentFilters(fields, previous, previous)).toBe(previous)
  })
})
