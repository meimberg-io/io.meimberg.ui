// Folds the per-story findings of an `A11Y_UPDATE=1` run into a11y-known.json:
// `{"<story key>": {"light": {"<rule>": <nodes>}, "dark": {…}}}`.
// A new entry or a higher count fails the merge unless `--allow-new` is given;
// a lower count or a gone entry is always written.
import {existsSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const foundDir = path.join(here, 'results-a11y')
const knownFile = path.join(here, 'a11y-known.json')

// `--reset` clears leftovers of an interrupted update run before a new one starts.
if (process.argv.includes('--reset')) {
  rmSync(foundDir, {recursive: true, force: true})
  process.exit(0)
}

const allowNew = process.argv.includes('--allow-new')

const next = {}
for (const file of readdirSync(foundDir).sort()) {
  const findings = JSON.parse(readFileSync(path.join(foundDir, file), 'utf8'))
  if (Object.keys(findings).length === 0) continue
  // File name: `<story key>.<scheme>.json`.
  const [key, scheme] = path.basename(file, '.json').split(/\.(?=[^.]+$)/)
  next[key] ??= {}
  next[key][scheme] = Object.fromEntries(Object.entries(findings).sort(([a], [b]) => a.localeCompare(b)))
}

const previous = existsSync(knownFile) ? JSON.parse(readFileSync(knownFile, 'utf8')) : {}

const grown = []
for (const [key, schemes] of Object.entries(next)) {
  for (const [scheme, findings] of Object.entries(schemes)) {
    for (const [rule, count] of Object.entries(findings)) {
      const before = previous[key]?.[scheme]?.[rule]
      const listed = typeof before === 'number' ? before : 0
      if (count > listed) grown.push(`${key} (${scheme}): ${rule} ${listed === 0 ? 'is new' : `${listed} -> ${count}`} (${count} node(s))`)
    }
  }
}

if (grown.length > 0 && !allowNew) {
  console.error(`a11y-known.json not written: ${grown.length} new or grown finding(s):`)
  for (const line of grown) console.error(`  - ${line}`)
  console.error('Fix them, or run `make visual-a11y-update ALLOW_NEW=1` to accept them.')
  process.exit(1)
}

const sorted = Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b)))
writeFileSync(knownFile, `${JSON.stringify(sorted, null, 2)}\n`)
rmSync(foundDir, {recursive: true})
console.log(`a11y-known.json: ${Object.keys(sorted).length} stories with known findings`)
