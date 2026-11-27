// Folds the per-story findings of an `A11Y_UPDATE=1` run into a11y-known.json.
import {readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const foundDir = path.join(here, 'results-a11y')

// `--reset` clears leftovers of an interrupted update run before a new one starts.
if (process.argv.includes('--reset')) {
  rmSync(foundDir, {recursive: true, force: true})
  process.exit(0)
}

const known = {}

for (const file of readdirSync(foundDir).sort()) {
  const rules = JSON.parse(readFileSync(path.join(foundDir, file), 'utf8'))
  if (rules.length > 0) known[path.basename(file, '.json')] = rules
}

writeFileSync(path.join(here, 'a11y-known.json'), `${JSON.stringify(known, null, 2)}\n`)
rmSync(foundDir, {recursive: true})
console.log(`a11y-known.json: ${Object.keys(known).length} stories with known findings`)
