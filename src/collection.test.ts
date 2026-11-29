import {readFileSync} from 'node:fs'
import path from 'node:path'
import {describe, expect, it} from 'vitest'
import {z} from 'zod'
import * as collection from './collection'
import {runtimeModules} from './internal/module-graph'

const SOURCE = path.resolve(process.cwd(), 'src')

describe('@meimberg/ui/collection', () => {
  it('exports what a server needs to answer the state of a list', () => {
    for (const name of ['defineFields', 'parseCollection', 'serializeCollection', 'applyFilters', 'applySearch', 'resolveViewState', 'aggregateField', 'formatDuration']) {
      expect(collection).toHaveProperty(name)
    }
  })

  it('exports the functions that order, group, sum, page and format rows, and the one that resolves filter tokens', () => {
    for (const name of ['sortRows', 'groupRows', 'aggregateRows', 'pageRows', 'pageCountOf', 'getGroupKey', 'formatGroupLabel', 'formatFieldText', 'formatFieldAggregate', 'resolveFilterTokens', 'getFieldTone']) {
      expect(collection, name).toHaveProperty(name)
      expect(typeof (collection as Record<string, unknown>)[name], name).toBe('function')
    }
    expect(collection.ME_TOKEN).toBe('@me')
  })

  it('answers a grouped, sorted page the way the table shows it', () => {
    interface Item {
      id: string
      team: string
      hours: number
    }
    const fields = collection.defineFields<Item>([
      {id: 'team', label: 'Team', type: 'select', options: [{value: 'b', label: 'Blue'}, {value: 'a', label: 'Amber'}]},
      {id: 'hours', label: 'Hours', type: 'duration', aggregate: 'sum'},
    ])
    const all: Item[] = [
      {id: '1', team: 'a', hours: 30},
      {id: '2', team: 'b', hours: 90},
      {id: '3', team: 'a', hours: 60},
      {id: '4', team: 'b', hours: 15},
    ]
    const sorted = collection.sortRows(all, fields, [{field: 'hours', direction: 'desc'}], {locale: 'en-US'})
    const groups = collection.groupRows(sorted, fields, 'team', {locale: 'en-US'})
    expect(groups.map(group => [group.key, group.label, group.count, group.aggregates.hours])).toEqual([
      ['b', 'Blue', 2, 105],
      ['a', 'Amber', 2, 90],
    ])
    const page = collection.pageRows(groups.flatMap(group => group.rows), 2, 3)
    expect(page.map(item => item.id)).toEqual(['1'])
    expect(collection.aggregateRows(all, fields)).toEqual({hours: 195})
    expect(collection.formatFieldAggregate(fields[1]!, 195, {locale: 'en-US'})).toBe('3 hr 15 min')
    expect(collection.formatFieldText(fields[0]!, 'a', {locale: 'en-US'})).toBe('Amber')
  })

  it('exports what a server action of a form and a record page need', () => {
    for (const name of [
      'validateSchema',
      'formErrorsFromIssues',
      'formErrorsFor',
      'nestFieldErrors',
      'normalizeSaveResult',
      'saveFailure',
      'orderFormErrors',
      'formValuesOf',
      'emptyFieldValue',
      'resolveDependentChange',
      'isFieldLocked',
      'fieldOptionsFor',
      'fieldActionPresetValue',
      'resolveFieldEntries',
      'actionInput',
      'recordSectionLayout',
      'sectionOfField',
      'recordPaging',
      'idAfter',
      'historyDays',
    ]) {
      expect(typeof (collection as Record<string, unknown>)[name], name).toBe('function')
    }
  })

  it('keeps the helpers of the form state and the leave guard out', () => {
    for (const name of ['issueName', 'isWithin', 'dependencyContextOf', 'fieldPlacementOf', 'tabOfSection', 'requestLeave', 'registerLeaveGuard', 'useRecordForm']) {
      expect(collection, name).not.toHaveProperty(name)
    }
  })

  it('answers a field-wise save as a server action does', async () => {
    interface Request {
      id: string
      title: string
      hours: number | null
    }
    const fields = collection.defineFields<Request>([
      {id: 'title', label: 'Titel', type: 'text', editable: true},
      {id: 'hours', label: 'Stunden', type: 'duration', editable: true},
    ])
    const schema = z.object({title: z.string().min(1, 'Titel fehlt'), hours: z.number().nullable()})
    const current: Request = {id: 'r-1', title: 'Drucker', hours: 30}

    async function saveField(name: string, value: unknown): Promise<collection.FormSaveResult> {
      const parsed = await collection.validateSchema(schema, {...collection.formValuesOf(fields, current), [name]: value})
      if (!parsed.ok) return {ok: false, ...collection.formErrorsFor(collection.formErrorsFromIssues(parsed.issues), name)}
      return {ok: true, record: {...current, [name]: value}}
    }

    expect(collection.normalizeSaveResult(await saveField('title', ''))).toEqual({ok: false, errors: {formErrors: [], fieldErrors: {title: ['Titel fehlt']}}})
    expect(collection.normalizeSaveResult(await saveField('hours', 45))).toEqual({ok: true, record: {id: 'r-1', title: 'Drucker', hours: 45}})
    const failed: collection.FormSaveResult = collection.saveFailure(new Error('Gesperrt'), 'Speichern fehlgeschlagen')
    expect(collection.normalizeSaveResult(failed)).toEqual({ok: false, errors: {formErrors: ['Gesperrt'], fieldErrors: {}}})
  })

  it('pages through the list a record was opened from', () => {
    const paging = collection.recordPaging(['a', 'b', 'c'], 'b', {href: id => `/requests/${id}`})
    expect(paging).toEqual({position: 2, total: 3, previous: {id: 'a', href: '/requests/a'}, next: {id: 'c', href: '/requests/c'}})
    expect(collection.idAfter(['a', 'b', 'c'], 'b', ['a', 'c'])).toBe('c')
  })

  it('loads no client module and no React', () => {
    const {files, packages} = runtimeModules(path.join(SOURCE, 'collection.ts'))
    expect(files.length).toBeGreaterThan(5)
    for (const module of ['lib/form.ts', 'lib/record.ts']) expect(files, module).toContain(path.join(SOURCE, module))
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), path.relative(SOURCE, file)).not.toMatch(/^\s*['"]use client['"]/m)
      expect(path.extname(file), path.relative(SOURCE, file)).toBe('.ts')
    }
    expect(packages.filter(name => name === 'react' || name.startsWith('react/') || name.startsWith('next'))).toEqual([])
  })
})
