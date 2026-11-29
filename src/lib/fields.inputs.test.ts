import {describe, expect, it} from 'vitest'
import {multilineRowsOf, numericBoundsOf, numericInputOf, percentDisplayOf, type FieldDefinition} from './fields'

type Row = Record<string, unknown>

const text = (multiline?: boolean | number): FieldDefinition<Row> => ({id: 'notes', label: 'Notes', type: 'text', multiline})

describe('multilineRowsOf', () => {
  it('is 0 for a one-line text and for every other type', () => {
    expect(multilineRowsOf(text())).toBe(0)
    expect(multilineRowsOf(text(false))).toBe(0)
    expect(multilineRowsOf({id: 'n', label: 'N', type: 'number'})).toBe(0)
  })

  it('is 3 for true and the rows a number names, from 1 to 20', () => {
    expect(multilineRowsOf(text(true))).toBe(3)
    expect(multilineRowsOf(text(6))).toBe(6)
    expect(multilineRowsOf(text(0))).toBe(1)
    expect(multilineRowsOf(text(50))).toBe(20)
    expect(multilineRowsOf(text(2.7))).toBe(2)
    expect(multilineRowsOf(text(Number.NaN))).toBe(3)
  })
})

describe('numericInputOf', () => {
  it('is the input of a number or percent field, field by default', () => {
    expect(numericInputOf({id: 'n', label: 'N', type: 'number'})).toBe('field')
    expect(numericInputOf({id: 'n', label: 'N', type: 'number', input: 'rating'})).toBe('rating')
    expect(numericInputOf({id: 'p', label: 'P', type: 'percent', input: 'slider'})).toBe('slider')
    expect(numericInputOf({id: 'c', label: 'C', type: 'currency', currency: 'EUR'})).toBe('field')
  })

  it('takes no rating for a percent field', () => {
    expect(numericInputOf({id: 'p', label: 'P', type: 'percent', input: 'rating'} as unknown as FieldDefinition<Row>)).toBe('field')
  })
})

describe('numericBoundsOf', () => {
  it('is 0 to 100 in steps of 1 for a slider without bounds, in percent as shown', () => {
    expect(numericBoundsOf({id: 'p', label: 'P', type: 'percent', input: 'slider'})).toEqual({min: 0, max: 100, step: 1})
  })

  it('takes the bounds and the step of the field', () => {
    expect(numericBoundsOf({id: 'n', label: 'N', type: 'number', input: 'slider', min: -5, max: 5, step: 0.5})).toEqual({min: -5, max: 5, step: 0.5})
  })

  it('is 1 to max for a rating, 5 by default, in whole steps', () => {
    expect(numericBoundsOf({id: 'n', label: 'N', type: 'number', input: 'rating'})).toEqual({min: 1, max: 5, step: 1})
    expect(numericBoundsOf({id: 'n', label: 'N', type: 'number', input: 'rating', max: 3.6, min: 0})).toEqual({min: 1, max: 3, step: 1})
  })

  it('is null for bounds that hold no value and for every other type', () => {
    expect(numericBoundsOf({id: 'n', label: 'N', type: 'number', input: 'slider', min: 5, max: 5})).toBeNull()
    expect(numericBoundsOf({id: 'n', label: 'N', type: 'number', input: 'rating', max: 0})).toBeNull()
    expect(numericBoundsOf({id: 'd', label: 'D', type: 'duration'})).toBeNull()
  })

  it('falls back to a step of 1 for a step that does not move', () => {
    expect(numericBoundsOf({id: 'n', label: 'N', type: 'number', input: 'slider', step: 0})?.step).toBe(1)
  })
})

describe('percentDisplayOf', () => {
  it('is the display of a percent field, number by default and for every other type', () => {
    expect(percentDisplayOf({id: 'p', label: 'P', type: 'percent'})).toBe('number')
    expect(percentDisplayOf({id: 'p', label: 'P', type: 'percent', display: 'bar'})).toBe('bar')
    expect(percentDisplayOf({id: 'n', label: 'N', type: 'number'})).toBe('number')
  })
})
