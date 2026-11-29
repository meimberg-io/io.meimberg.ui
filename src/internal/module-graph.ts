// The modules an entry of the package loads at run time, read from the source
// for the tests of the entries: static relative imports and re-exports are
// followed, type-only ones and dynamic `import()` are not, since neither loads
// a module when the entry loads.

import {existsSync, readFileSync} from 'node:fs'
import path from 'node:path'

/** The source file a relative import of `from` names. */
function resolve(from: string, specifier: string): string {
  const base = path.resolve(path.dirname(from), specifier)
  const found = [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), path.join(base, 'index.tsx')].find(candidate => existsSync(candidate))
  if (found === undefined) throw new Error(`Cannot resolve "${specifier}" from ${from}`)
  return found
}

/** Every source file and every package the entry loads at run time. */
export function runtimeModules(entry: string): {files: string[]; packages: string[]} {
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
