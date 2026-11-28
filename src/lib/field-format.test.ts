// @vitest-environment node
import {describe, expect, it} from 'vitest'
import {findFieldOption, formatFieldAggregate, formatFieldText} from './collection'
import {isMissingFieldValue} from './field-format'
import {defineFields} from './fields'
import {EMPTY_VALUE} from './format'

const fields = defineFields<Record<string, unknown>>([
  {id: 'name', label: 'Name', type: 'text'},
  {id: 'count', label: 'Count', type: 'number', unit: 'pcs', aggregate: 'count'},
  {id: 'price', label: 'Price', type: 'currency', currency: 'EUR', aggregate: 'sum'},
  {id: 'time', label: 'Time', type: 'duration', aggregate: rows => rows.length * 45},
  {id: 'day', label: 'Day', type: 'date'},
  {id: 'state', label: 'State', type: 'select', options: [{value: 'ok', label: 'Okay'}]},
  {id: 'who', label: 'Who', type: 'person'},
  {id: 'flag', label: 'Flag', type: 'boolean'},
])
const field = (id: string) => fields.find(entry => entry.id === id)!

describe('formatFieldText', () => {
  it('needs nothing but the locale', () => {
    expect(formatFieldText(field('name'), 'First', {locale: 'en-US'})).toBe('First')
    expect(formatFieldText(field('count'), 12, {locale: 'en-US'})).toBe('12 pcs')
    expect(formatFieldText(field('price'), 1234.5, {locale: 'de-DE'})).toBe('1.234,50\u00a0€')
    expect(formatFieldText(field('day'), '2026-05-19', {locale: 'de-DE'})).toBe('19.05.2026')
    expect(formatFieldText(field('state'), 'ok', {locale: 'en-US'})).toBe('Okay')
    expect(formatFieldText(field('who'), {id: 'p', label: 'Ada Example'}, {locale: 'en-US'})).toBe('Ada Example')
  })

  it('words a boolean in English unless it is given labels', () => {
    expect(formatFieldText(field('flag'), true, {locale: 'en-US'})).toBe('Yes')
    expect(formatFieldText(field('flag'), false, {locale: 'de-DE', labels: {no: 'Nein'}})).toBe('Nein')
    expect(formatFieldText(field('flag'), true, {locale: 'de-DE', labels: {no: 'Nein'}})).toBe('Yes')
  })

  it('shows the placeholder for a missing value', () => {
    for (const value of [null, undefined, '', Number.NaN, []]) {
      expect(isMissingFieldValue(value)).toBe(true)
      expect(formatFieldText(field('name'), value, {locale: 'en-US'})).toBe(EMPTY_VALUE)
    }
    expect(isMissingFieldValue(0)).toBe(false)
    expect(isMissingFieldValue(false)).toBe(false)
  })

  it('applies the view option for durations', () => {
    expect(formatFieldText(field('time'), 90, {locale: 'en-US'})).toBe('1:30')
    expect(formatFieldText(field('time'), 90, {locale: 'en-US', durationDisplay: 'decimal'})).toBe('1.50')
  })
})

describe('formatFieldAggregate', () => {
  it('formats a sum like the field, a count as a number, and the result of a function like the field', () => {
    expect(formatFieldAggregate(field('price'), 300, {locale: 'en-US'})).toBe('€300.00')
    expect(formatFieldAggregate(field('count'), 3, {locale: 'en-US'})).toBe('3')
    expect(formatFieldAggregate(field('time'), 90, {locale: 'en-US'})).toBe('1:30')
    expect(formatFieldAggregate(field('price'), null, {locale: 'en-US'})).toBe(EMPTY_VALUE)
  })
})

describe('findFieldOption', () => {
  it('finds the option of a select value', () => {
    expect(findFieldOption(field('state'), 'ok')?.label).toBe('Okay')
    expect(findFieldOption(field('state'), 'gone')).toBeUndefined()
    expect(findFieldOption(field('name'), 'ok')).toBeUndefined()
  })
})
