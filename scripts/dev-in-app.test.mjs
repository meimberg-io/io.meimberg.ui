// @vitest-environment node
import {existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {afterEach, beforeEach, expect, test} from 'vitest'
import {findInstalled, start} from './dev-in-app.mjs'

let app
let installed

beforeEach(() => {
  app = realpathSync(mkdtempSync(path.join(tmpdir(), 'dev-in-app-')))
  installed = path.join(app, 'node_modules/@meimberg/ui')
  mkdirSync(path.join(installed, 'src'), {recursive: true})
  writeFileSync(path.join(app, 'store.ts'), 'release')
  linkSync(path.join(app, 'store.ts'), path.join(installed, 'src/index.ts'))
  writeFileSync(path.join(installed, 'package.json'), '{}')
})

afterEach(() => rmSync(app, {recursive: true, force: true}))

test('finds the library at the root of the app, and nothing where it is not installed', () => {
  expect(findInstalled(app)).toBe(installed)
  expect(findInstalled(path.join(app, 'elsewhere'))).toBeUndefined()
})

test('shows the checkout while it runs, restores the release and leaves the store of pnpm alone', () => {
  const stop = start(installed)
  const index = path.join(installed, 'src/index.ts')
  expect(readFileSync(index, 'utf8')).toBe(readFileSync('src/index.ts', 'utf8'))
  stop()
  expect(readFileSync(index, 'utf8')).toBe('release')
  expect(readFileSync(path.join(app, 'store.ts'), 'utf8')).toBe('release')
  expect(existsSync(`${installed}.release`)).toBe(false)
})
