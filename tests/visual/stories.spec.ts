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
const THEMED_LAYERS = ['06 Organisms/', '07 Templates/']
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

// The examples are whole pages. Besides the two shots every story gets, each
// renders in both themes, light and dark, in both density tiers, and once on
// a narrow screen.
const EXAMPLES = '08 Beispiele/'
const EXAMPLE_SCHEMES = [
  {suffix: 'light', theme: 'light'},
  {suffix: 'dark', theme: 'dark'},
  ...DEMO_SCHEMES,
] as const
const DENSITIES = ['comfortable', 'compact'] as const
const NARROW_VIEWPORT = {width: 390, height: 844}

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
  const component = story.title
    .split('/')
    .pop()!
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .toLowerCase()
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

/** `args` sets story args in the notation of the address, e.g. `density:compact`. */
async function openStory(page: Page, story: StoryEntry, scheme: string, density = 'comfortable', args?: string) {
  await page.clock.setFixedTime(FIXED_NOW)
  const globals = `theme:${encodeURIComponent(scheme)};density:${density}`
  await page.goto(`/iframe.html?id=${story.id}&viewMode=story&globals=${globals}${args ? `&args=${args}` : ''}`)
  await page.waitForSelector('body.sb-show-main:not(.sb-show-preparing-story)')
  await expect(page.locator('body.sb-show-errordisplay')).toHaveCount(0)
  // A play function moves focus and scrolls after the story renders; the picture is taken once it has run.
  await page.waitForFunction(() => {
    const phase = (window as unknown as {__STORYBOOK_PREVIEW__?: {currentRender?: {phase?: string}}}).__STORYBOOK_PREVIEW__?.currentRender?.phase
    return phase === undefined || ['completed', 'finished', 'errored', 'aborted'].includes(phase)
  })
  await page.evaluate(() => document.fonts.ready)
  // Text measured before a web font arrived is measured again once it has: two frames let that render land.
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
  await finiteAnimationsDone(page)
  await scrollingSettled(page)
}

/**
 * Resolves once no element has changed its scroll position for ten frames: focus and a component's own scrolling
 * may land in either order after a play function, and the picture is taken where they end.
 */
async function scrollingSettled(page: Page, maxMs = 2000) {
  await page.evaluate(async max => {
    const positions = () =>
      Array.from(document.querySelectorAll<HTMLElement>('*'))
        .filter(element => element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth)
        .map(element => `${element.scrollTop},${element.scrollLeft}`)
        .join(';') + `;${window.scrollY}`
    let expired = false
    setTimeout(() => {
      expired = true
    }, max)
    let last = positions()
    let still = 0
    while (still < 10 && !expired) {
      await new Promise(resolve => requestAnimationFrame(resolve))
      const now = positions()
      still = now === last ? still + 1 : 0
      last = now
    }
  }, maxMs)
}

/**
 * Resolves once every finite CSS animation and transition has ended, such as
 * the fade of a page or the colours of a theme that was just set. Screenshots
 * and axe otherwise catch a frame in between. Endless animations (a spinner,
 * a loading line) are left running.
 */
async function finiteAnimationsDone(page: Page, maxMs = 3000) {
  // The page clock is fixed (`Date.now()` does not move), so the limit is one timer, not a comparison of times.
  await page.evaluate(async max => {
    const finite = () =>
      document.getAnimations().filter(animation => animation.playState === 'running' && animation.effect?.getComputedTiming().endTime !== Infinity)
    let expired = false
    const limit = new Promise<void>(resolve =>
      setTimeout(() => {
        expired = true
        resolve()
      }, max),
    )
    for (let running = finite(); running.length > 0 && !expired; running = finite()) {
      await Promise.race([Promise.all(running.map(animation => animation.finished.catch(() => undefined))), limit])
    }
  }, maxMs)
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

  if (story.title.startsWith(EXAMPLES)) {
    for (const density of DENSITIES) {
      for (const {suffix, theme} of EXAMPLE_SCHEMES) {
        test(`${story.title} › ${story.name} › ${density}-${suffix}`, async ({page}) => {
          // The density of a list belongs to its collection: the global sets the tier of the frame around
          // it, the story arg `density` the tier of the collection, whatever the example's own tier is.
          await openStory(page, story, theme, density, `density:${density}`)
          await settle(page)
          await expect(page).toHaveScreenshot(`${key}--${density}-${suffix}.png`, {fullPage: true})
        })
      }
    }

    test(`${story.title} › ${story.name} › narrow-light`, async ({page}) => {
      await page.setViewportSize(NARROW_VIEWPORT)
      await openStory(page, story, 'light')
      await settle(page)
      await expect(page).toHaveScreenshot(`${key}--narrow-light.png`, {fullPage: true})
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
