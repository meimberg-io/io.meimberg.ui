// @vitest-environment node
import {describe, expect, it} from 'vitest'
import {defaultFilterOperatorLabels, describeFilter, FILTER_OPERATORS, ME_TOKEN} from './collection'
import type {FilterCondition, FilterOperator, FilterOperatorLabels} from './collection'
import {defineFields} from './fields'

interface Task {
  id: string
}

const fields = defineFields<Task>([
  {id: 'title', label: 'Title', type: 'text'},
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    options: [
      {value: 'new', label: 'Open'},
      {value: 'active', label: 'In progress'},
    ],
  },
  {id: 'tags', label: 'Tags', type: 'multiSelect', options: [{value: 'hw', label: 'Hardware'}, {value: 'sw', label: 'Software'}]},
  {id: 'owner', label: 'Owner', type: 'person'},
  {id: 'due', label: 'Due', type: 'date'},
  {id: 'month', label: 'Month', type: 'month'},
  {id: 'start', label: 'Start', type: 'time'},
  {id: 'period', label: 'Period', type: 'dateRange'},
  {id: 'count', label: 'Count', type: 'number', unit: 'pcs'},
  {id: 'plain', label: 'Plain', type: 'number', decimals: 1},
  {id: 'amount', label: 'Amount', type: 'currency', currency: 'EUR'},
  {id: 'share', label: 'Share', type: 'percent'},
  {id: 'rate', label: 'Rate', type: 'percent', basis: 'percent', decimals: 1},
  {id: 'estimate', label: 'Estimate', type: 'duration'},
  {id: 'spent', label: 'Spent', type: 'duration', display: 'decimal'},
  {id: 'billable', label: 'Billable', type: 'boolean'},
  {id: 'urgent', label: 'Urgent', type: 'boolean', labels: {true: 'Urgent', false: 'Normal'}},
])

const labels = defaultFilterOperatorLabels
const describeIt = (field: string, operator: FilterOperator, values: string[], options: Partial<Parameters<typeof describeFilter>[2]> = {}) => {
  const condition: FilterCondition = {field, operator, values}
  const result = describeFilter(condition, fields.find(entry => entry.id === field)!, {locale: 'en-US', labels, ...options})
  return [result.field, result.operator, result.value]
}

describe('describeFilter', () => {
  it('names the options of a select', () => {
    expect(describeIt('status', 'in', ['new', 'active'])).toEqual(['Status', 'is one of', 'Open, In progress'])
    expect(describeIt('status', 'in', ['new'])).toEqual(['Status', 'is', 'Open'])
    expect(describeIt('status', 'notIn', ['new'])).toEqual(['Status', 'is not', 'Open'])
    expect(describeIt('status', 'notIn', ['new', 'active'])).toEqual(['Status', 'is none of', 'Open, In progress'])
  })

  it('shows a value without an option as it is', () => {
    expect(describeIt('status', 'in', ['retired'])).toEqual(['Status', 'is', 'retired'])
  })

  it('words a multi-select as having values', () => {
    expect(describeIt('tags', 'in', ['hw'])).toEqual(['Tags', 'has', 'Hardware'])
    expect(describeIt('tags', 'in', ['hw', 'sw'])).toEqual(['Tags', 'has any of', 'Hardware, Software'])
    expect(describeIt('tags', 'notIn', ['hw'])).toEqual(['Tags', 'does not have', 'Hardware'])
    expect(describeIt('tags', 'notIn', ['hw', 'sw'])).toEqual(['Tags', 'has none of', 'Hardware, Software'])
  })

  it('resolves reference ids through the label lookup', () => {
    const people: Record<string, string> = {u1: 'Ada Example'}
    expect(describeIt('owner', 'in', ['u1', 'u2'], {valueLabel: id => people[id]})).toEqual(['Owner', 'is one of', 'Ada Example, u2'])
    expect(describeIt('owner', 'in', ['u1'])).toEqual(['Owner', 'is', 'u1'])
  })

  it('leaves the value empty for the presence operators', () => {
    expect(describeIt('owner', 'empty', [])).toEqual(['Owner', 'is empty', ''])
    expect(describeIt('period', 'notEmpty', [])).toEqual(['Period', 'is not empty', ''])
  })

  it('shows text as typed', () => {
    expect(describeIt('title', 'contains', ['Printer, old'])).toEqual(['Title', 'contains', 'Printer, old'])
    expect(describeIt('title', 'notContains', ['x'])).toEqual(['Title', 'does not contain', 'x'])
    expect(describeIt('title', 'eq', ['x'])).toEqual(['Title', 'is', 'x'])
  })

  it('formats numbers in the locale', () => {
    expect(describeIt('count', 'gt', ['1200'])).toEqual(['Count', 'greater than', '1,200 pcs'])
    expect(describeIt('count', 'gt', ['1200'], {locale: 'de-DE'})).toEqual(['Count', 'greater than', '1.200 pcs'])
    expect(describeIt('plain', 'lte', ['2'])).toEqual(['Plain', 'at most', '2.0'])
    expect(describeIt('plain', 'gte', ['2.25'])).toEqual(['Plain', 'at least', '2.3'])
    expect(describeIt('plain', 'lt', ['2'])).toEqual(['Plain', 'less than', '2.0'])
    expect(describeIt('plain', 'neq', ['2'])).toEqual(['Plain', 'is not', '2.0'])
  })

  it('formats currency, percent and duration like the cells do', () => {
    expect(describeIt('amount', 'gte', ['1500'])).toEqual(['Amount', 'at least', '€1,500.00'])
    expect(describeIt('share', 'lt', ['0.25'])).toEqual(['Share', 'less than', '25%'])
    expect(describeIt('rate', 'eq', ['12.5'])).toEqual(['Rate', 'is', '12.5%'])
    expect(describeIt('estimate', 'gt', ['90'])).toEqual(['Estimate', 'greater than', '1:30'])
    expect(describeIt('spent', 'gt', ['90'])).toEqual(['Spent', 'greater than', '1.50'])
  })

  it('joins the bounds of a range', () => {
    expect(describeIt('estimate', 'between', ['30', '90'])).toEqual(['Estimate', 'between', '0:30 – 1:30'])
    expect(describeIt('due', 'between', ['2026-05-01', '2026-05-31'])).toEqual(['Due', 'between', '05/01/2026 – 05/31/2026'])
  })

  it('formats dates, months and times and words their comparisons as before and after', () => {
    expect(describeIt('due', 'eq', ['2026-05-19'])).toEqual(['Due', 'is', '05/19/2026'])
    expect(describeIt('due', 'lt', ['2026-05-19'], {locale: 'de-DE'})).toEqual(['Due', 'before', '19.05.2026'])
    expect(describeIt('due', 'gt', ['2026-05-19'])).toEqual(['Due', 'after', '05/19/2026'])
    expect(describeIt('month', 'gt', ['2026-05'])).toEqual(['Month', 'after', 'May 2026'])
    expect(describeIt('start', 'lt', ['14:30'], {locale: 'de-DE'})).toEqual(['Start', 'before', '14:30'])
  })

  it('words the comparisons that include their day as on or before and on or after', () => {
    expect(describeIt('due', 'lte', ['2026-05-19'])).toEqual(['Due', 'on or before', '05/19/2026'])
    expect(describeIt('due', 'gte', ['2026-05-19'])).toEqual(['Due', 'on or after', '05/19/2026'])
    expect(describeIt('due', 'lte', ['@today'], {presetLabels: {today: 'Today'}})).toEqual(['Due', 'on or before', 'Today'])
    expect(describeIt('month', 'gte', ['2026-05'])).toEqual(['Month', 'on or after', 'May 2026'])
    expect(describeIt('start', 'lte', ['14:30'], {locale: 'de-DE'})).toEqual(['Start', 'on or before', '14:30'])
    // A number keeps its own words.
    expect(describeIt('estimate', 'lte', ['90'])[1]).toBe('at most')
  })

  it('names the current user by the word for it, next to other people', () => {
    const people: Record<string, string> = {u2: 'Ben Sample'}
    expect(describeIt('owner', 'in', [ME_TOKEN])).toEqual(['Owner', 'is', 'Me'])
    expect(describeIt('owner', 'notIn', [ME_TOKEN, 'u2'], {valueLabel: id => people[id]})).toEqual(['Owner', 'is none of', 'Me, Ben Sample'])
    expect(describeIt('owner', 'in', [ME_TOKEN], {labels: {...labels, me: 'Ich'}})).toEqual(['Owner', 'is', 'Ich'])
    // The token means the user on fields that hold a reference only.
    expect(describeIt('status', 'in', [ME_TOKEN])).toEqual(['Status', 'is', '@me'])
  })

  it('names a preset by its label, or by its id without one', () => {
    const presetLabels = {thisWeek: 'This week', lastMonth: 'Last month'}
    expect(describeIt('due', 'eq', ['@thisWeek'], {presetLabels})).toEqual(['Due', 'is', 'This week'])
    expect(describeIt('due', 'between', ['@lastMonth'], {presetLabels})).toEqual(['Due', 'is', 'Last month'])
    expect(describeIt('due', 'gt', ['@thisWeek'], {presetLabels})).toEqual(['Due', 'after', 'This week'])
    expect(describeIt('due', 'eq', ['@today'], {presetLabels})).toEqual(['Due', 'is', 'today'])
    expect(describeIt('due', 'eq', ['@today'])).toEqual(['Due', 'is', 'today'])
  })

  it('names a boolean by the labels of the field, else by the shared ones', () => {
    expect(describeIt('billable', 'is', ['true'])).toEqual(['Billable', 'is', 'Yes'])
    expect(describeIt('billable', 'is', ['false'])).toEqual(['Billable', 'is', 'No'])
    expect(describeIt('urgent', 'is', ['true'])).toEqual(['Urgent', 'is', 'Urgent'])
    expect(describeIt('urgent', 'is', ['false'])).toEqual(['Urgent', 'is', 'Normal'])
  })

  it('uses the labels it is given', () => {
    const german: FilterOperatorLabels = {...labels, inMany: 'ist eines von', before: 'vor', true: 'Ja'}
    expect(describeIt('status', 'in', ['new', 'active'], {labels: german})[1]).toBe('ist eines von')
    expect(describeIt('due', 'lt', ['2026-05-19'], {labels: german})[1]).toBe('vor')
    expect(describeIt('billable', 'is', ['true'], {labels: german})[2]).toBe('Ja')
  })

  it('has a default label for every operator', () => {
    const operators = new Set(Object.values(FILTER_OPERATORS).flat())
    for (const operator of operators) expect(labels[operator], operator).toEqual(expect.any(String))
    expect(Object.values(labels).every(text => text.length > 0)).toBe(true)
  })
})

describe('describeFilter for the types of S-04', () => {
  const recordFields = defineFields<Task>([
    {id: 'notes', label: 'Notes', type: 'richText'},
    {id: 'files', label: 'Attachments', type: 'files'},
    {id: 'labels', label: 'Labels', type: 'multiSelect', options: [{value: 'urgent', label: 'Urgent'}], create: label => ({value: label, label})},
  ])
  const sentence = (field: string, operator: FilterOperator, values: string[]) => {
    const result = describeFilter({field, operator, values}, recordFields.find(entry => entry.id === field)!, {locale: 'en-US', labels})
    return [result.field, result.operator, result.value]
  }

  it('words rich text like text, with the text that was searched for', () => {
    expect(sentence('notes', 'contains', ['pump'])).toEqual(['Notes', 'contains', 'pump'])
    expect(sentence('notes', 'notContains', ['pump'])).toEqual(['Notes', 'does not contain', 'pump'])
    expect(sentence('notes', 'empty', [])).toEqual(['Notes', 'is empty', ''])
  })

  it('words files by whether there are any', () => {
    expect(sentence('files', 'empty', [])).toEqual(['Attachments', 'is empty', ''])
    expect(sentence('files', 'notEmpty', [])).toEqual(['Attachments', 'is not empty', ''])
  })

  it('names an option of a multi-select with `create` and shows a created value as it is', () => {
    expect(sentence('labels', 'in', ['urgent', 'night shift'])).toEqual(['Labels', 'has any of', 'Urgent, night shift'])
  })
})
