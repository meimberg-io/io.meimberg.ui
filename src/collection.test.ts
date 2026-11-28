import {existsSync, readFileSync} from 'node:fs'
import path from 'node:path'
import {describe, expect, it} from 'vitest'
import * as collection from './collection'

const SOURCE = path.resolve(process.cwd(), 'src')

/** The source file a relative import of `from` names. */
function resolve(from: string, specifier: string): string {
  const base = path.resolve(path.dirname(from), specifier)
  const found = [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')].find(candidate => existsSync(candidate))
  if (found === undefined) throw new Error(`Cannot resolve "${specifier}" from ${from}`)
  return found
}

/** Every module the entry loads at run time: relative imports and re-exports, without type-only ones. */
function runtimeModules(entry: string): {files: string[]; packages: string[]} {
  const files = new Set<string>()
  const packages = new Set<string>()
  const queue = [entry]
  while (queue.length > 0) {
    const file = queue.pop()!
    if (files.has(file)) continue
    files.add(file)
    const source = readFileSync(file, 'utf8')
    for (const match of source.matchAll(/^(?:import|export)\s+(?!type\b)[^'"]*?from\s+['"]([^'"]+)['"]/gm)) {
      const specifier = match[1]!
      if (specifier.startsWith('.')) queue.push(resolve(file, specifier))
      else packages.add(specifier)
    }
  }
  return {files: [...files], packages: [...packages]}
}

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
    expect(collection.formatFieldAggregate(fields[1]!, 195, {locale: 'en-US'})).toBe('3:15')
    expect(collection.formatFieldText(fields[0]!, 'a', {locale: 'en-US'})).toBe('Amber')
  })

  it('loads no client module and no React', () => {
    const {files, packages} = runtimeModules(path.join(SOURCE, 'collection.ts'))
    expect(files.length).toBeGreaterThan(5)
    for (const file of files) {
      expect(readFileSync(file, 'utf8'), path.relative(SOURCE, file)).not.toMatch(/^\s*['"]use client['"]/m)
      expect(path.extname(file), path.relative(SOURCE, file)).toBe('.ts')
    }
    expect(packages.filter(name => name === 'react' || name.startsWith('react/') || name.startsWith('next'))).toEqual([])
  })
})
