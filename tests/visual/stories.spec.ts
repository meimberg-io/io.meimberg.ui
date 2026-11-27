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

const knownA11y: Record<string, string[]> = JSON.parse(readFileSync(KNOWN_A11Y_FILE, 'utf8'))
const updateA11y = process.env.A11Y_UPDATE === '1'

// `region` asks for page landmarks; an isolated component has none by design.
const DISABLED_A11Y_RULES = ['region']

// A story that needs the network would render differently from run to run.
test.beforeEach(async ({context}) => {
  await context.route(url => url.hostname !== '127.0.0.1', route => route.abort())
})

async function openStory(page: Page, story: StoryEntry, scheme: string) {
  await page.clock.setFixedTime(FIXED_NOW)
  await page.goto(`/iframe.html?id=${story.id}&viewMode=story&globals=theme:${encodeURIComponent(scheme)}`)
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

  test(`${story.title} › ${story.name} › a11y`, async ({page}) => {
    await openStory(page, story, 'light')
    await settle(page)
    const result = await new AxeBuilder({page}).include('body').disableRules(DISABLED_A11Y_RULES).analyze()
    const rules = [...new Set(result.violations.map(violation => violation.id))].sort()
    if (updateA11y) {
      // One file per story: safe with parallel workers and worker restarts;
      // `merge-a11y.mjs` folds them into a11y-known.json afterwards.
      mkdirSync(FOUND_A11Y_DIR, {recursive: true})
      writeFileSync(path.join(FOUND_A11Y_DIR, `${key}.json`), JSON.stringify(rules))
      return
    }
    const known = knownA11y[key] ?? []
    expect(rules.filter(rule => !known.includes(rule)), 'new accessibility violations').toEqual([])
    expect(known.filter(rule => !rules.includes(rule)), 'fixed violations still listed in a11y-known.json').toEqual([])
  })
}
