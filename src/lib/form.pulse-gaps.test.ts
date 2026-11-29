import {describe, expect, it} from 'vitest'
import {formatFieldText} from './collection'
import {parseHexColor, SECRET_MASK} from './field-format'
import {defineFields, isSearchableField, multilineMaxRowsOf, multilineRowsOf, type FieldOption} from './fields'
import {isDependentValueValid, isFieldVisible, resolveDependentChange, visibleFormValues} from './form'

type Task = {area: string | null; list: string | null}

const LISTS: Record<string, FieldOption[]> = {
  sales: [{value: 'leads', label: 'Leads'}],
  ops: [
    {value: 'tickets', label: 'Tickets'},
    {value: 'releases', label: 'Releases'},
  ],
}

const ALL_LISTS = Object.values(LISTS).flat()

describe('selectOnlyOption', () => {
  const fields = defineFields<Task>([
    {id: 'area', label: 'Area', type: 'select', options: [{value: 'sales', label: 'Sales'}, {value: 'ops', label: 'Operations'}]},
    {id: 'list', label: 'List', type: 'select', dependsOn: 'area', options: ALL_LISTS, optionsFor: context => LISTS[String(context.area)] ?? [], selectOnlyOption: true},
  ])

  it('chooses the only option left once a change clears the field', () => {
    const result = resolveDependentChange(fields, {area: 'sales', list: 'tickets'}, 'area')
    expect(result.values.list).toBe('leads')
    expect(result.chosen).toEqual([{name: 'list', cause: 'area'}])
    expect(result.cleared).toEqual([])
  })

  it('chooses it for an empty field as well', () => {
    expect(resolveDependentChange(fields, {area: 'sales', list: null}, 'area').values.list).toBe('leads')
  })

  it('keeps a value that still holds, and clears where more than one option is left', () => {
    expect(resolveDependentChange(fields, {area: 'sales', list: 'leads'}, 'area').chosen).toEqual([])
    const result = resolveDependentChange(fields, {area: 'ops', list: 'leads'}, 'area')
    expect(result.values.list).toBeNull()
    expect(result.cleared).toEqual([{name: 'list', cause: 'area'}])
  })

  it('chooses nothing without the option', () => {
    const plain = fields.map(field => (field.id === 'list' ? {...field, selectOnlyOption: false} : field)) as typeof fields
    expect(resolveDependentChange(plain, {area: 'sales', list: 'tickets'}, 'area').values.list).toBeNull()
  })
})

describe('loadOptionsFor and dependent values', () => {
  it('clears a loaded value once the field it depends on changes', () => {
    const [field] = defineFields<Task>([
      {id: 'list', label: 'List', type: 'select', dependsOn: 'area', options: [], loadOptionsFor: async () => []},
    ])
    expect(isDependentValueValid(field, 'leads', {area: 'ops'})).toBe(false)
    expect(isDependentValueValid({...field, isValidFor: () => true}, 'leads', {area: 'ops'})).toBe(true)
  })
})

describe('visibleWhen', () => {
  const fields = defineFields<Record<string, unknown>>([
    {id: 'provider', label: 'Provider', type: 'select', options: [{value: 'mail', label: 'Mail'}, {value: 'chat', label: 'Chat'}]},
    {id: 'mailbox', label: 'Mailbox', type: 'text', visibleWhen: values => values.provider === 'mail'},
    {id: 'channel', label: 'Channel', type: 'text', visibleWhen: values => values.provider === 'chat'},
  ])

  it('leaves out the values of the fields that do not stand', () => {
    expect(visibleFormValues(fields, {provider: 'mail', mailbox: 'desk', channel: 'general'})).toEqual({provider: 'mail', mailbox: 'desk'})
    expect(isFieldVisible(fields[2], {provider: 'chat'})).toBe(true)
  })

  it('returns the same values when every field stands', () => {
    const values = {provider: 'mail', mailbox: 'desk'}
    expect(visibleFormValues(fields.slice(0, 2), values)).toBe(values)
  })
})

describe('multiline that grows', () => {
  it('starts at min rows and grows up to max rows', () => {
    const [grows, fixed, open] = defineFields<Task>([
      {id: 'note', label: 'Note', type: 'text', multiline: {min: 2, max: 8}},
      {id: 'memo', label: 'Memo', type: 'text', multiline: 4},
      {id: 'body', label: 'Body', type: 'text', multiline: {}},
    ])
    expect(multilineRowsOf(grows)).toBe(2)
    expect(multilineMaxRowsOf(grows)).toBe(8)
    expect(multilineRowsOf(fixed)).toBe(4)
    expect(multilineMaxRowsOf(fixed)).toBeNull()
    expect(multilineMaxRowsOf(open)).toBe(12)
  })
})

describe('secret and colour values', () => {
  const [secret, color] = defineFields<Task>([
    {id: 'token', label: 'Token', type: 'text', secret: true, searchable: true},
    {id: 'tint', label: 'Tint', type: 'color'},
  ])

  it('masks a secret and keeps it out of the search', () => {
    expect(formatFieldText(secret, 's3cr3t', {locale: 'en'})).toBe(SECRET_MASK)
    expect(isSearchableField(secret)).toBe(false)
  })

  it('reads a colour as its hex code and parses the ways it is typed', () => {
    expect(formatFieldText(color, '#1a2b3c', {locale: 'en'})).toBe('#1A2B3C')
    expect(parseHexColor('#ABC')).toBe('#aabbcc')
    expect(parseHexColor(' 1a2B3c ')).toBe('#1a2b3c')
    expect(parseHexColor('#12')).toBeNull()
    expect(parseHexColor('red')).toBeNull()
  })
})
