import {describe, expect, expectTypeOf, it} from 'vitest'
import {z} from 'zod'
import {z as z3} from 'zod/v3'
import {toInstantValue} from './datetime'
import {defineFields, type FieldDefinition} from './fields'
import {
  actionInput,
  dependencyContextOf,
  emptyFieldValue,
  extendFields,
  fieldActionPresetValue,
  fieldAtPlacement,
  fieldOptionsFor,
  formErrorsFor,
  formErrorsFromIssues,
  formValuesOf,
  isDependentValueValid,
  isFieldActionPresetAvailable,
  isFieldLocked,
  issueName,
  MAX_FIELD_EDGE_ACTIONS,
  nestFieldErrors,
  normalizeSaveResult,
  orderFormErrors,
  resolveDependentChange,
  resolveFieldEntries,
  saveFailure,
  validateSchema,
  type FieldEdgeActions,
  type FormSaveResult,
  type SchemaInput,
  type SchemaOutput,
  type StandardSchema,
} from './form'

interface Order {
  id: string
  area: string | null
  list: string | null
  tags: string[]
  owner: {id: string; label: string} | null
  amount: number | null
  note: string
}

const AREAS = [
  {value: 'sales', label: 'Vertrieb'},
  {value: 'office', label: 'Büro'},
]
const LISTS = [
  {value: 'offers', label: 'Angebote', area: 'sales'},
  {value: 'fair', label: 'Messe', area: 'sales'},
  {value: 'accounting', label: 'Buchhaltung', area: 'office'},
]
const TAGS = [
  {value: 'call', label: 'Anruf', area: 'sales'},
  {value: 'mail', label: 'Mail', area: 'office'},
]

const fields = defineFields<Order>([
  {id: 'area', label: 'Bereich', type: 'select', options: AREAS},
  {
    id: 'list',
    label: 'Liste',
    type: 'select',
    dependsOn: 'area',
    options: LISTS,
    optionsFor: context => LISTS.filter(list => list.area === context.area),
  },
  {
    id: 'tags',
    label: 'Tags',
    type: 'multiSelect',
    dependsOn: 'area',
    options: TAGS,
    optionsFor: context => TAGS.filter(tag => tag.area === context.area),
  },
  {id: 'owner', label: 'Zuständig', type: 'person', dependsOn: 'list'},
  {id: 'amount', label: 'Betrag', type: 'currency', currency: 'EUR'},
  {id: 'note', label: 'Notiz', type: 'richText'},
])

const order: Order = {
  id: 'o-1',
  area: 'sales',
  list: 'offers',
  tags: ['call'],
  owner: {id: 'p-1', label: 'Mia Berg'},
  amount: 120,
  note: '**Wichtig**',
}

function schemas() {
  const v4 = z.object({title: z.string().min(1, 'Titel fehlt'), positions: z.array(z.object({amount: z.number().positive('Betrag fehlt')}))})
  const v3 = z3.object({title: z3.string().min(1, 'Titel fehlt'), positions: z3.array(z3.object({amount: z3.number().positive('Betrag fehlt')}))})
  return {v4, v3}
}

describe('validateSchema', () => {
  for (const [version, schema] of Object.entries(schemas())) {
    it(`returns the output of a valid value with zod ${version}`, async () => {
      const result = await validateSchema(schema, {title: 'Angebot', positions: [{amount: 3}]})
      expect(result).toEqual({ok: true, value: {title: 'Angebot', positions: [{amount: 3}]}})
    })

    it(`names each issue by its dotted path with zod ${version}`, async () => {
      const result = await validateSchema(schema, {title: '', positions: [{amount: 1}, {amount: 0}]})
      expect(result).toEqual({
        ok: false,
        issues: [
          {name: 'title', message: 'Titel fehlt'},
          {name: 'positions.1.amount', message: 'Betrag fehlt'},
        ],
      })
    })
  }

  it('waits for an asynchronous schema', async () => {
    const schema = z.object({code: z.string().refine(async code => code !== 'taken', 'Vergeben')})
    expect(await validateSchema(schema, {code: 'taken'})).toEqual({ok: false, issues: [{name: 'code', message: 'Vergeben'}]})
  })

  it('reads the input and output types of a zod 4 and a zod 3 schema', () => {
    const v4 = z.object({amount: z.string().transform(Number)})
    const v3 = z3.object({amount: z3.string().transform(Number)})
    expectTypeOf<SchemaInput<typeof v4>>().toEqualTypeOf<{amount: string}>()
    expectTypeOf<SchemaOutput<typeof v4>>().toEqualTypeOf<{amount: number}>()
    expectTypeOf<SchemaInput<typeof v3>>().toEqualTypeOf<{amount: string}>()
    expectTypeOf<SchemaOutput<typeof v3>>().toEqualTypeOf<{amount: number}>()
    expectTypeOf(v4).toExtend<StandardSchema<{amount: string}, {amount: number}>>()
    expectTypeOf(v3).toExtend<StandardSchema<{amount: string}, {amount: number}>>()
  })
})

describe('issues and errors', () => {
  it('joins path segments and keys of wrapped segments', () => {
    expect(issueName(['positions', 2, {key: 'amount'}])).toBe('positions.2.amount')
    expect(issueName(undefined)).toBe('')
    expect(issueName([])).toBe('')
  })

  it('splits issues into messages about the form and per field, each message once', () => {
    const errors = formErrorsFromIssues([
      {message: 'Zeitraum ungültig'},
      {message: 'Titel fehlt', path: ['title']},
      {message: 'Titel fehlt', path: ['title']},
      {name: 'positions.0.amount', message: 'Betrag fehlt'},
    ])
    expect(errors).toEqual({formErrors: ['Zeitraum ungültig'], fieldErrors: {title: ['Titel fehlt'], 'positions.0.amount': ['Betrag fehlt']}})
  })

  it('keeps the errors of one field and the fields inside it', () => {
    const errors = {formErrors: ['x'], fieldErrors: {positions: ['leer'], 'positions.0.amount': ['fehlt'], position: ['anders']}}
    expect(formErrorsFor(errors, 'positions')).toEqual({formErrors: [], fieldErrors: {positions: ['leer'], 'positions.0.amount': ['fehlt']}})
  })

  it('nests field errors in the shape of the values, arrays for numeric segments', () => {
    const nested = nestFieldErrors({title: ['Titel fehlt', 'zu kurz'], 'positions.1.amount': ['Betrag fehlt'], '': ['ignored']}, 'server')
    expect(nested).toEqual({title: {message: 'Titel fehlt', type: 'server'}, positions: [undefined, {amount: {message: 'Betrag fehlt', type: 'server'}}]})
    expect(Array.isArray(nested.positions)).toBe(true)
  })

  it('drops an error inside a field that carries one already', () => {
    expect(nestFieldErrors({owner: ['fehlt'], 'owner.id': ['ungültig']})).toEqual({owner: {message: 'fehlt', type: 'validate'}})
  })

  it('reads every form of a save result', () => {
    expect(normalizeSaveResult(undefined)).toEqual({ok: true, record: undefined})
    expect(normalizeSaveResult({ok: true, record: order})).toEqual({ok: true, record: order})
    expect(normalizeSaveResult({ok: false, message: 'Gesperrt', fieldErrors: {title: ['Titel fehlt']}})).toEqual({
      ok: false,
      errors: {formErrors: ['Gesperrt'], fieldErrors: {title: ['Titel fehlt']}},
    })
    expect(normalizeSaveResult({ok: false, message: 'Gesperrt', formErrors: ['Gesperrt']})).toEqual({ok: false, errors: {formErrors: ['Gesperrt'], fieldErrors: {}}})
  })

  it('turns a thrown save into the failed result a server action returns', () => {
    const failure: FormSaveResult = saveFailure(new Error('Offline'), 'Fehler')
    expect(failure).toEqual({ok: false, message: 'Offline'})
    expect(saveFailure('boom', 'Fehler')).toEqual({ok: false, message: 'Fehler'})
    // Through the wire as plain data, the form reads the message about the form.
    expect(normalizeSaveResult(structuredClone(failure))).toEqual({ok: false, errors: {formErrors: ['Offline'], fieldErrors: {}}})
  })

  it('orders the overview: form messages, then fields in page order, unknown names last', () => {
    const entries = orderFormErrors(
      {formErrors: ['Version veraltet'], fieldErrors: {extra: ['x'], amount: ['zu hoch', 'negativ'], 'positions.0.amount': ['fehlt'], title: ['fehlt']}},
      ['title', 'positions', 'amount'],
      name => name.toUpperCase(),
    )
    expect(entries).toEqual([
      {name: null, label: '', message: 'Version veraltet'},
      {name: 'title', label: 'TITLE', message: 'fehlt'},
      {name: 'positions.0.amount', label: 'POSITIONS.0.AMOUNT', message: 'fehlt'},
      {name: 'amount', label: 'AMOUNT', message: 'zu hoch'},
      {name: 'extra', label: 'EXTRA', message: 'x'},
    ])
  })
})

describe('values', () => {
  it('reads the values of a record and fills what is missing with the empty value', () => {
    const values = formValuesOf(fields, {...order, note: undefined as unknown as string})
    expect(values).toEqual({area: 'sales', list: 'offers', tags: ['call'], owner: {id: 'p-1', label: 'Mia Berg'}, amount: 120, note: ''})
  })

  it('starts empty without a record and limits to the names given', () => {
    expect(formValuesOf(fields, undefined, ['tags', 'amount'])).toEqual({tags: [], amount: null})
  })

  it('reads through a field’s value function', () => {
    const derived = defineFields<Order>([{id: 'total', label: 'Summe', type: 'number', value: row => (row.amount ?? 0) * 2}])
    expect(formValuesOf(derived, order)).toEqual({total: 240})
  })

  it('knows the empty value of each type', () => {
    const empty = (field: FieldDefinition<Order>) => emptyFieldValue(field)
    expect(empty({id: 'a', label: 'a', type: 'text'})).toBe('')
    expect(empty({id: 'a', label: 'a', type: 'files'})).toEqual([])
    expect(empty({id: 'a', label: 'a', type: 'boolean'})).toBe(false)
    expect(empty({id: 'a', label: 'a', type: 'dateRange'})).toEqual({from: null, to: null})
    expect(empty({id: 'a', label: 'a', type: 'date'})).toBeNull()
  })

  it('types the values so a form and a schema take them without a cast', async () => {
    const schema = z.object({area: z.string().nullable(), tags: z.array(z.string()), amount: z.number().nullable(), note: z.string()})
    const start: Partial<SchemaInput<typeof schema>> = formValuesOf(fields, order)
    const created: Partial<SchemaInput<typeof schema>> = {...formValuesOf(fields, undefined), note: 'neu'}
    expect((await validateSchema(schema, start)).ok).toBe(true)
    expect(created.note).toBe('neu')
    expectTypeOf(formValuesOf(fields, order).amount).toEqualTypeOf<number | null | undefined>()
    expectTypeOf(formValuesOf(fields, order)['other']).toEqualTypeOf<unknown>()
    expectTypeOf(emptyFieldValue({type: 'text'})).toEqualTypeOf<''>()
    expectTypeOf(emptyFieldValue({type: 'files'})).toEqualTypeOf<never[]>()
    expectTypeOf(emptyFieldValue({type: 'boolean'})).toEqualTypeOf<false>()
    expectTypeOf(emptyFieldValue({type: 'currency'})).toEqualTypeOf<null>()
    expectTypeOf(emptyFieldValue(fields[0]!)).toEqualTypeOf<'' | never[] | false | {from: null; to: null} | null>()
  })
})

describe('dependent fields (R-27)', () => {
  const [, list, tags, owner] = fields

  it('locks a field until the field it depends on holds a value', () => {
    expect(isFieldLocked(list, {area: null})).toBe(true)
    expect(isFieldLocked(list, {area: 'sales'})).toBe(false)
    expect(isFieldLocked(fields[0], {})).toBe(false)
    expect(dependencyContextOf(list, {area: 'office', list: 'x'})).toEqual({area: 'office'})
  })

  it('offers the options for the value of the field it depends on', () => {
    expect(fieldOptionsFor(list, {area: 'office'}).map(option => option.value)).toEqual(['accounting'])
    expect(fieldOptionsFor(fields[0], {}).map(option => option.value)).toEqual(['sales', 'office'])
  })

  it('keeps a value among the new options, an empty value, and what isValidFor accepts', () => {
    expect(isDependentValueValid(list, 'fair', {area: 'sales'})).toBe(true)
    expect(isDependentValueValid(list, 'fair', {area: 'office'})).toBe(false)
    expect(isDependentValueValid(list, null, {area: 'office'})).toBe(true)
    expect(isDependentValueValid(owner, {id: 'p-1', label: 'Mia'}, {list: 'fair'})).toBe(false)
    const keeping = {...owner, isValidFor: () => true}
    expect(isDependentValueValid(keeping, {id: 'p-1', label: 'Mia'}, {list: 'fair'})).toBe(true)
    expect(isDependentValueValid(tags, ['call'], {area: 'sales'})).toBe(true)
  })

  it('clears what no longer holds, in cascade, and keeps the entries of a multi select that still hold', () => {
    const values = {area: 'office', list: 'offers', tags: ['call', 'mail'], owner: {id: 'p-1', label: 'Mia'}}
    const result = resolveDependentChange(fields, values, 'area')
    expect(result.values).toEqual({area: 'office', list: null, tags: ['mail'], owner: null})
    expect(result.cleared).toEqual([
      {name: 'list', cause: 'area'},
      {name: 'tags', cause: 'area'},
      {name: 'owner', cause: 'list'},
    ])
  })

  it('returns the same values when everything still holds', () => {
    const values = {area: 'sales', list: 'fair', tags: [], owner: null}
    const result = resolveDependentChange(fields, values, 'area')
    expect(result.values).toBe(values)
    expect(result.cleared).toEqual([])
  })
})

describe('field actions (R-19)', () => {
  const date: FieldDefinition<Order> = {id: 'due', label: 'Termin', type: 'date'}
  const time: FieldDefinition<Order> = {id: 'from', label: 'Von', type: 'time'}
  const month: FieldDefinition<Order> = {id: 'period', label: 'Monat', type: 'month'}
  const now = new Date(2026, 10, 29, 9, 5)

  it('sets today, this month and the current time', () => {
    expect(fieldActionPresetValue('now', date, now)).toBe('2026-11-29')
    expect(fieldActionPresetValue('now', month, now)).toBe('2026-11')
    expect(fieldActionPresetValue('now', time, now)).toBe('09:05')
    expect(fieldActionPresetValue('now', fields[4], now)).toBeUndefined()
    expect(fieldActionPresetValue('clear', fields[2], now)).toEqual([])
  })

  it('offers now only on date, month and time fields', () => {
    expect(isFieldActionPresetAvailable('now', date)).toBe(true)
    expect(isFieldActionPresetAvailable('now', fields[4])).toBe(false)
    expect(isFieldActionPresetAvailable('clear', fields[4])).toBe(true)
  })

  it('sets tomorrow on a date and the same minute tomorrow on a datetime', () => {
    const datetime: FieldDefinition<Order> = {id: 'at', label: 'Termin', type: 'datetime'}
    expect(fieldActionPresetValue('tomorrow', date, now)).toBe('2026-11-30')
    expect(fieldActionPresetValue('tomorrow', date, new Date(2026, 11, 31, 23, 30))).toBe('2027-01-01')
    expect(fieldActionPresetValue('tomorrow', datetime, now)).toBe(toInstantValue(new Date(2026, 10, 30, 9, 5)))
    expect(fieldActionPresetValue('tomorrow', time, now)).toBeUndefined()
  })

  it('offers tomorrow on date and datetime fields and me on person fields only', () => {
    const person: FieldDefinition<Order> = {id: 'owner', label: 'Owner', type: 'person'}
    expect(isFieldActionPresetAvailable('tomorrow', date)).toBe(true)
    expect(isFieldActionPresetAvailable('tomorrow', time)).toBe(false)
    expect(isFieldActionPresetAvailable('me', person)).toBe(true)
    expect(isFieldActionPresetAvailable('me', date)).toBe(false)
    expect(fieldActionPresetValue('me', person, now)).toBeUndefined()
  })

  it('allows at most three actions beside the field', () => {
    const three: FieldEdgeActions = ['now', 'tomorrow', 'clear']
    expect(three).toHaveLength(3)
    // @ts-expect-error a fourth action belongs in `menuActions`
    const four: FieldEdgeActions = ['now', 'tomorrow', 'clear', 'clear']
    expect(four).toHaveLength(4)
    expect(MAX_FIELD_EDGE_ACTIONS).toBe(3)
  })
})

describe('field entries', () => {
  it('resolves ids and placements in order, every field without entries', () => {
    const resolved = resolveFieldEntries(fields, ['amount', {field: 'area', label: 'Sparte', span: 2}])
    expect(resolved.map(entry => [entry.field.id, entry.placement])).toEqual([
      ['amount', {field: 'amount'}],
      ['area', {field: 'area', label: 'Sparte', span: 2}],
    ])
    expect(resolveFieldEntries(fields).map(entry => entry.field.id)).toEqual(['area', 'list', 'tags', 'owner', 'amount', 'note'])
  })

  it('throws for an entry that names no field', () => {
    expect(() => resolveFieldEntries(fields, ['missing'])).toThrow('No field "missing"')
  })

  it('gives each entry the field as it stands at its place: the placement renders, the definition stays (gap 85)', () => {
    const renderValue = (reference: {label: string}) => reference.label.toUpperCase()
    const suffix = () => 'of 8 h'
    const [owner, amount, area] = resolveFieldEntries(fields, [{field: 'owner', renderValue}, {field: 'amount', suffix}, 'area'])
    expect(owner!.field).toMatchObject({id: 'owner', renderValue})
    expect(amount!.field.suffix).toBe(suffix)
    expect(area!.field).toBe(fields[0])
    expect(fields.find(field => field.id === 'owner')).not.toHaveProperty('renderValue')
  })
})

describe('fieldAtPlacement', () => {
  const owner = fields.find(field => field.id === 'owner')!
  const amount = fields.find(field => field.id === 'amount')!

  it('is the same definition while the placement renders nothing of its own', () => {
    expect(fieldAtPlacement(owner, {label: 'Owner'})).toBe(owner)
  })

  it('takes the renderers of a reference or person field and the suffix of any field', () => {
    const renderOption = () => 'option'
    expect(fieldAtPlacement(owner, {renderOption})).toMatchObject({type: 'person', renderOption})
    const suffix = () => '%'
    expect(fieldAtPlacement(amount, {suffix}).suffix).toBe(suffix)
  })

  it('ignores the renderers at a field that is no reference', () => {
    expect(fieldAtPlacement(amount, {renderOption: () => 'option'})).toBe(amount)
  })
})

describe('extendFields', () => {
  it('adds the rendering of a client module by id and keeps the rest and the order (gap 85)', () => {
    const renderValue = (reference: {label: string}) => `» ${reference.label}`
    const extended = extendFields(fields, {owner: {renderValue, renderOption: renderValue}, note: {suffix: value => String(value).length}})
    expect(extended.map(field => field.id)).toEqual(fields.map(field => field.id))
    expect(extended.find(field => field.id === 'owner')).toMatchObject({renderValue, renderOption: renderValue})
    expect(extended.find(field => field.id === 'note')!.suffix!('four', undefined)).toBe(4)
    expect(extended.find(field => field.id === 'area')).toBe(fields[0])
    expect(fields.find(field => field.id === 'owner')).not.toHaveProperty('renderValue')
  })

  it('throws for an id that names no field', () => {
    expect(() => extendFields(fields, {missing: {suffix: () => ''}})).toThrow('No field "missing" among the fields to extend.')
  })
})

describe('actionInput', () => {
  it('keeps the spec and marks it as an action input', () => {
    const submitted: unknown[] = []
    const input = actionInput<{status: string; comment: string}>({
      fields: [
        {id: 'status', label: 'Status', type: 'select', options: [{value: 'done', label: 'Erledigt'}]},
        {id: 'comment', label: 'Kommentar', type: 'text'},
      ],
      submit: values => {
        submitted.push(values)
      },
    })
    expect(input.kind).toBe('actionInput')
    void input.submit({status: 'done', comment: 'ok'})
    expect(submitted).toEqual([{status: 'done', comment: 'ok'}])
  })

  it('throws when the entries name a field it does not have', () => {
    expect(() => actionInput({fields: [{id: 'comment', label: 'Kommentar', type: 'text'}], entries: ['status'], submit: () => undefined})).toThrow('No field "status"')
  })
})
