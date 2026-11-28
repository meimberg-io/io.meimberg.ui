import {describe, expect, it} from 'vitest'
import {workOrderFields} from './story-data'
import {formatAggregate, formatFieldText, initialsOf, isMissingValue, type CellFormatOptions} from './cell-format'
import {fillLabel} from './labels'

const en: CellFormatOptions = {locale: 'en-US', labels: {yes: 'Yes', no: 'No'}}
const de: CellFormatOptions = {locale: 'de-DE', labels: {yes: 'Ja', no: 'Nein'}}
const field = (id: string) => workOrderFields.find(entry => entry.id === id)!

describe('formatFieldText', () => {
  it('formats duration, currency, percent and date per locale', () => {
    expect(formatFieldText(field('hoursPlanned'), 150, en)).toBe('2:30')
    expect(formatFieldText(field('budget'), 1234.5, en)).toBe('€1,234.50')
    expect(formatFieldText(field('budget'), 1234.5, de)).toBe('1.234,50 €')
    expect(formatFieldText(field('utilisation'), 0.82, en)).toBe('82%')
    expect(formatFieldText(field('due'), '2026-03-01', de)).toBe('01.03.2026')
  })

  it('uses the view option for the duration display before the field display', () => {
    expect(formatFieldText(field('hoursPlanned'), 90, {...en, durationDisplay: 'decimal'})).toBe('1.50')
  })

  it('shows option and reference labels', () => {
    expect(formatFieldText(field('status'), 'active', en)).toBe('In progress')
    expect(formatFieldText(field('owner'), {id: 'p', label: 'Ada Example'}, en)).toBe('Ada Example')
  })

  it('uses the labels of a boolean field when it has them', () => {
    const flag = {id: 'flag', label: 'Flag', type: 'boolean' as const, labels: {true: 'On', false: 'Off'}}
    expect(formatFieldText(flag, true, en)).toBe('On')
    expect(formatFieldText(flag, false, en)).toBe('Off')
    expect(formatFieldText({...flag, labels: undefined}, false, de)).toBe('Nein')
  })

  it('returns the placeholder for missing values', () => {
    expect(formatFieldText(field('budget'), null, en)).toBe('–')
    expect(formatFieldText(field('title'), '', en)).toBe('–')
    expect(formatFieldText(field('due'), undefined, en)).toBe('–')
  })
})

describe('formatAggregate', () => {
  it('formats like the field and shows the placeholder for no value', () => {
    expect(formatAggregate(field('budget'), 5000, en)).toBe('€5,000.00')
    expect(formatAggregate(field('budget'), null, en)).toBe('–')
  })

  it('formats a count as a plain integer', () => {
    const counted = {...field('budget'), aggregate: 'count' as const}
    expect(formatAggregate(counted, 1234, de)).toBe('1.234')
  })
})

describe('isMissingValue', () => {
  it('treats null, empty text, NaN and empty lists as missing but not false or zero', () => {
    expect([null, undefined, '', Number.NaN, []].every(isMissingValue)).toBe(true)
    expect([0, false, 'x', ['a']].some(isMissingValue)).toBe(false)
  })
})

describe('initialsOf', () => {
  it('takes the first letters of the first and last word', () => {
    expect(initialsOf('Ada Example')).toBe('AE')
    expect(initialsOf('Ada Maria Example')).toBe('AE')
    expect(initialsOf('ada')).toBe('A')
    expect(initialsOf('  ')).toBe('?')
  })
})

describe('fillLabel', () => {
  it('replaces known placeholders and keeps unknown ones', () => {
    expect(fillLabel('{count} rows of {total}', {count: 3})).toBe('3 rows of {total}')
  })
})
