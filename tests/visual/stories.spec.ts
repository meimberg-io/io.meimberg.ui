import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import AxeBuilder from '@axe-core/playwright'
import {expect, test, type Page} from '@playwright/test'

interface StoryEntry {
  id: string
  type: string
  title: string
  name: string
}

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '../..')
const KNOWN_A11Y_FILE = path.join(HERE, 'a11y-known.json')
const FOUND_A11Y_DIR = path.join(HERE, 'results-a11y')
const FIXED_NOW = new Date('2026-06-15T09:00:00+02:00')
const SCHEMES = ['light', 'dark'] as const

// Compositions also render in the demo theme: that is where a component that
// ignores a token shows.
const THEMED_LAYERS = ['04 Organisms/', '05 Templates/']
// Components whose size follows the density tier also render compact.
const COMPACT_COMPONENTS = new Set([
  'TextField',
  'Select',
  'Combobox',
  'DatePicker',
  'FormField',
  'FormRow',
  'FormSection',
  'FormDialog',
  'DataTable',
  'Density',
])

const DEMO_SCHEMES = [
  {suffix: 'demo-light', theme: 'demo brand'},
  {suffix: 'demo-dark', theme: 'demo brand dark'},
] as const

const index = JSON.parse(readFileSync(path.join(ROOT, 'storybook-static/index.json'), 'utf8')) as {
  entries: Record<string, StoryEntry>
}
const stories = Object.values(index.entries).filter(entry => entry.type === 'story')

/**
 * Screenshot key without the layer: `Atoms/Avatar` + `atoms-avatar--sizes`
 * gives `avatar--sizes`. A component keeps its baseline when it moves to
 * another layer.
 */
function storyKey(story: StoryEntry): string {
  const component = story.title.split('/').pop()!.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()
  const exportName = story.id.split('--').pop()!
  return `${component}--${exportName}`
}

const keys = new Map<string, string>()
for (const story of stories) {
  const key = storyKey(story)
  const clash = keys.get(key)
  if (clash) throw new Error(`Screenshot key "${key}" is used by ${clash} and ${story.id}`)
  keys.set(key, story.id)
}

/** Affected nodes per axe rule. */
type A11yFindings = Record<string, number>

const knownA11y: Record<string, Partial<Record<(typeof SCHEMES)[number], A11yFindings>>> = JSON.parse(readFileSync(KNOWN_A11Y_FILE, 'utf8'))
const updateA11y = process.env.A11Y_UPDATE === '1'

// `region` asks for page landmarks; an isolated component has none by design.
const DISABLED_A11Y_RULES = ['region']

// A story that needs the network would render differently from run to run.
test.beforeEach(async ({context}) => {
  await context.route(url => url.hostname !== '127.0.0.1', route => route.abort())
})

async function openStory(page: Page, story: StoryEntry, scheme: string, density = 'comfortable') {
  await page.clock.setFixedTime(FIXED_NOW)
  const globals = `theme:${encodeURIComponent(scheme)};density:${density}`
  await page.goto(`/iframe.html?id=${story.id}&viewMode=story&globals=${globals}`)
  await page.waitForSelector('body.sb-show-main:not(.sb-show-preparing-story)')
  await expect(page.locator('body.sb-show-errordisplay')).toHaveCount(0)
  await page.evaluate(() => document.fonts.ready)
}

/**
 * Resolves once the DOM has not changed for `quietMs`. Screenshots wait for
 * two identical frames on their own; axe needs this so that it does not run
 * against a story that is still mounting.
 */
async function settle(page: Page, quietMs = 150, maxMs = 3000) {
  await page.evaluate(
    ([quiet, max]) =>
      new Promise<void>(resolve => {
        let timer = setTimeout(done, quiet)
        const observer = new MutationObserver(() => {
          clearTimeout(timer)
          timer = setTimeout(done, quiet)
        })
        const limit = setTimeout(done, max)
        function done() {
          observer.disconnect()
          clearTimeout(timer)
          clearTimeout(limit)
          resolve()
        }
        observer.observe(document.body, {subtree: true, childList: true, attributes: true, characterData: true})
      }),
    [quietMs, maxMs],
  )
}

for (const story of stories) {
  const key = storyKey(story)

  for (const scheme of SCHEMES) {
    test(`${story.title} › ${story.name} › ${scheme}`, async ({page}) => {
      await openStory(page, story, scheme)
      await expect(page).toHaveScreenshot(`${key}--${scheme}.png`, {fullPage: true})
    })
  }

  if (THEMED_LAYERS.some(layer => story.title.startsWith(layer))) {
    for (const {suffix, theme} of DEMO_SCHEMES) {
      test(`${story.title} › ${story.name} › ${suffix}`, async ({page}) => {
        await openStory(page, story, theme)
        await expect(page).toHaveScreenshot(`${key}--${suffix}.png`, {fullPage: true})
      })
    }
  }

  if (COMPACT_COMPONENTS.has(story.title.split('/').pop()!)) {
    test(`${story.title} › ${story.name} › compact-light`, async ({page}) => {
      await openStory(page, story, 'light', 'compact')
      await expect(page).toHaveScreenshot(`${key}--compact-light.png`, {fullPage: true})
    })
  }

  for (const scheme of SCHEMES) {
    test(`${story.title} › ${story.name} › a11y ${scheme}`, async ({page}) => {
      await openStory(page, story, scheme)
      await settle(page)
      const result = await new AxeBuilder({page}).include('body').disableRules(DISABLED_A11Y_RULES).analyze()
      const found: A11yFindings = {}
      for (const violation of result.violations) found[violation.id] = violation.nodes.length
      if (updateA11y) {
        // One file per story and scheme: safe with parallel workers and worker
        // restarts; `merge-a11y.mjs` folds them into a11y-known.json afterwards.
        mkdirSync(FOUND_A11Y_DIR, {recursive: true})
        writeFileSync(path.join(FOUND_A11Y_DIR, `${key}.${scheme}.json`), JSON.stringify(found))
        return
      }
      const known = knownA11y[key]?.[scheme] ?? {}
      const grown = Object.entries(found)
        .filter(([rule, count]) => count > (known[rule] ?? 0))
        .map(([rule, count]) => `${rule}: ${count} node(s), listed ${known[rule] ?? 0}`)
      expect(grown, 'new accessibility violations').toEqual([])
      const shrunk = Object.entries(known)
        .filter(([rule, count]) => (found[rule] ?? 0) < count)
        .map(([rule, count]) => `${rule}: ${found[rule] ?? 0} node(s), listed ${count}`)
      expect(shrunk, 'a11y-known.json lists more than was found; run make visual-a11y-update').toEqual([])
    })
  }
}
