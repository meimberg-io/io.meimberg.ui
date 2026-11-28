// What the tests of the examples share: reading the zones of a list page from
// the DOM, and the yardstick "no mechanics of its own" as a check on the
// source of a page.

import {existsSync, readFileSync, readdirSync} from 'node:fs'
import path from 'node:path'
import {within} from '@testing-library/react'
import {expect, vi} from 'vitest'

/**
 * The parts a list page brings for filtering, display, views and search. A
 * page that imports one of them builds list mechanics of its own.
 */
const MECHANICS = ['Toolbar', 'FilterMenu', 'FilterControl', 'DisplayMenu', 'ViewTabs', 'FilterRow', 'SearchInput', 'SegmentedControl']

function importedNames(source: string): string[] {
  return [...source.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s+from/g)].flatMap(match =>
    match[1]!
      .split(',')
      .map(name => name.replace(/^\s*type\s+/, '').trim().split(/\s+as\s+/)[0]!)
      .filter(Boolean),
  )
}

/**
 * Asserts the yardstick on an example. `folder` is its path from the root of
 * the repository, `page` the file of its page component in it.
 *
 * - The page keeps no state besides the named variables.
 * - No file of the example, apart from stories and tests, imports a mechanics
 *   component, uses a pill select or carries a lint exception.
 */
export function expectNoOwnMechanics(folder: string, page: string, allowedState: string[]): void {
  const directory = path.resolve(process.cwd(), folder)
  const source = readFileSync(path.join(directory, page), 'utf8')

  const declared = [...source.matchAll(/const \[(\w+), set\w+\] = useState\b/g)].map(match => match[1]!)
  expect(declared.sort(), 'state variables of the page').toEqual([...allowedState].sort())
  // Every use of `useState` is one of the declarations above, and nothing keeps state another way.
  expect(source.match(/\buseState\s*[<(]/g) ?? []).toHaveLength(declared.length)
  expect(source).not.toMatch(/\buse(Reducer|Ref|SyncExternalStore)\s*[<(]/)

  const files = readdirSync(directory).filter(name => /\.tsx?$/.test(name) && !/\.(test|stories)\.tsx?$/.test(name))
  expect(files).toContain(page)
  for (const name of files) {
    const text = readFileSync(path.join(directory, name), 'utf8')
    expect(importedNames(text).filter(imported => MECHANICS.includes(imported)), `mechanics components imported by ${name}`).toEqual([])
    expect(text, name).not.toMatch(/variant=["']pill["']/)
    expect(text, name).not.toContain('eslint-disable')
  }
}

/**
 * jsdom has no layout, so a virtualised table measures a scroll area of no
 * height and renders no rows. This gives every scroll area room for all of
 * its rows and each row the height of a compact row.
 */
export function giveVirtualRowsRoom(): void {
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(20000)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(32)
}

const GROUP_ROW = '[data-state="expanded"], [data-state="collapsed"]'

/** The data rows of the table on the page, without group headers. */
export function tableRows(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('tbody > tr[data-key]')).filter(row => !row.matches(GROUP_ROW))
}

/** The labels of the group headers of the table on the page, in order. */
export function tableGroupLabels(): string[] {
  return Array.from(document.querySelectorAll<HTMLElement>('tbody > tr[data-key]'))
    .filter(row => row.matches(GROUP_ROW))
    .map(row => row.querySelector('span.truncate')?.textContent ?? '')
}

/** The entries of the row list on the page. */
export function listEntries(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[data-slot="entry"]'))
}

/** The labels of the group headers of the row list on the page, in order. */
export function listGroupLabels(): string[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[data-slot="group-header"]')).map(
    header => header.querySelector('span[id]')?.textContent ?? '',
  )
}

/** The count the footer of the list page shows, e.g. "25 von 120 Zeilen". */
export function footerCount(): string {
  return document.querySelector('[data-slot="list-footer"] [data-slot="count"]')?.textContent ?? ''
}

/** Queries inside the toolbar of the list page: pinned filters, "Filter", "Anzeige", search and actions. */
export function toolbar(): ReturnType<typeof within> {
  return within(document.querySelector<HTMLElement>('[data-slot="toolbar"]')!)
}

function resolveImport(from: string, specifier: string): string {
  const base = path.resolve(path.dirname(from), specifier)
  const found = [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')].find(candidate => existsSync(candidate))
  if (found === undefined) throw new Error(`Cannot resolve "${specifier}" from ${from}`)
  return found
}

/**
 * Asserts that a module is data only: neither it nor a module it loads at run
 * time is a client module, a component file or an import of React. `file` is
 * the path from the root of the repository.
 */
export function expectDataOnly(file: string): void {
  const seen = new Set<string>()
  const queue = [path.resolve(process.cwd(), file)]
  while (queue.length > 0) {
    const current = queue.pop()!
    if (seen.has(current)) continue
    seen.add(current)
    const source = readFileSync(current, 'utf8')
    const name = path.relative(process.cwd(), current)
    expect(source, name).not.toMatch(/^\s*['"]use client['"]/m)
    expect(path.extname(current), name).toBe('.ts')
    for (const match of source.matchAll(/^(?:import|export)\s+(?!type\b)[^'"]*?from\s+['"]([^'"]+)['"]/gm)) {
      const specifier = match[1]!
      if (specifier.startsWith('.')) queue.push(resolveImport(current, specifier))
      else expect(specifier, `${name} imports`).not.toMatch(/^(react|react-dom|next)(\/|$)/)
    }
  }
}
