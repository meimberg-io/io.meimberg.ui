#!/usr/bin/env node
/**
 * Runs an app against this checkout instead of the installed release, until Ctrl+C.
 *
 *   pnpm dev:app ../io.meimberg.pulse
 *
 * The published files are copied into the app's node_modules and every change follows. A link would
 * not do: the library would resolve its own React next to the app's, and Next does not read files
 * outside the app's root.
 */
import {cpSync, existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, watch} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const manifest = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))
const published = ['package.json', ...manifest.files]

/** The installed library of an app, at its root or in the workspace package `app/`. */
export function findInstalled(app) {
  const found = [app, path.join(app, 'app')]
    .map((dir) => path.join(dir, 'node_modules', manifest.name))
    .find((dir) => existsSync(path.join(dir, 'package.json')))
  return found && realpathSync(found)
}

/**
 * Copies one path of the checkout. The target goes first: pnpm hard-links installed files to its
 * store, and writing into them would change the store for every project.
 */
export function copyPath(source, target) {
  rmSync(target, {recursive: true, force: true})
  if (!existsSync(source)) return
  mkdirSync(path.dirname(target), {recursive: true})
  cpSync(source, target, {recursive: true})
}

export function start(installed) {
  const release = `${installed}.release`
  if (!existsSync(release)) renameSync(installed, release)
  for (const entry of published) copyPath(path.join(root, entry), path.join(installed, entry))

  const watchers = published.map((entry) => {
    const source = path.join(root, entry)
    const directory = statSync(source).isDirectory()
    return watch(source, {recursive: directory}, (_event, file) => {
      const changed = directory ? path.join(entry, file ?? '') : entry
      copyPath(path.join(root, changed), path.join(installed, changed))
      console.log(`${new Date().toLocaleTimeString()}  ${changed}`)
    })
  })

  return function stop() {
    watchers.forEach((watcher) => watcher.close())
    rmSync(installed, {recursive: true, force: true})
    renameSync(release, installed)
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const app = process.argv[2]
  const installed = app && findInstalled(path.resolve(app))
  if (!installed) {
    console.error(app ? `${manifest.name} is not installed in ${app}; run pnpm install there first.` : 'Usage: pnpm dev:app <path of the app>')
    process.exit(1)
  }
  const stop = start(installed)
  console.log(`${app} now uses this checkout. Ctrl+C restores the installed release.`)
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      stop()
      console.log('Installed release restored.')
      process.exit(0)
    })
  }
}
