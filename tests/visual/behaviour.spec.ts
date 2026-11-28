// Behaviour that jsdom cannot show: virtualisation against real layout and the
// keyboard of the table. The stories come from the built Storybook; a story is
// found by its title and export name, not by a hard-coded id.

import {readFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {expect, test, type Locator, type Page} from '@playwright/test'

interface StoryEntry {
  id: string
  type: string
  title: string
  name: string
  exportName?: string
}

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '../..')
const INDEX_FILE = process.env.STORY_INDEX ?? path.join(ROOT, 'storybook-static/index.json')

const index = JSON.parse(readFileSync(INDEX_FILE, 'utf8')) as {entries: Record<string, StoryEntry>}
const stories = Object.values(index.entries).filter(entry => entry.type === 'story')

const TITLE = '04 Organisms/DataTable'

function kebab(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

function storyId(title: string, exportName: string): string {
  const story = stories.find(entry => entry.title === title && (entry.exportName === exportName || entry.id.endsWith(`--${kebab(exportName)}`)))
  if (!story) throw new Error(`No story "${exportName}" in "${title}"`)
  return story.id
}

// A story that needs the network would render differently from run to run.
test.beforeEach(async ({context}) => {
  await context.route(url => url.hostname !== '127.0.0.1', route => route.abort())
})

async function openStory(page: Page, exportName: string) {
  await page.goto(`/iframe.html?id=${storyId(TITLE, exportName)}&viewMode=story`)
  await page.waitForSelector('body.sb-show-main:not(.sb-show-preparing-story)')
  await expect(page.locator('body.sb-show-errordisplay')).toHaveCount(0)
}

/** The data rows, without header, group headers, spacers and footer. */
const dataRows = (page: Page) => page.locator('tbody tr[data-key^="row:"]')
const groupRows = (page: Page) => page.locator('tbody tr[data-key^="group:"]')
/** The scroll area of the table; it has the region role. */
const scrollArea = (page: Page) => page.getByRole('region', {name: 'Data table'})

const MAX_RENDERED_ROWS = 80
const TOTAL_ROWS = 10_000
// The comfortable row height of the density tier is 40 px; the tolerance covers a different tier or rounding.
const ROW_HEIGHT = 40
const HEIGHT_TOLERANCE = 0.05

async function scrollTo(page: Page, position: 'middle' | 'end') {
  await scrollArea(page).evaluate((element, target) => {
    element.scrollTop = target === 'end' ? element.scrollHeight : (element.scrollHeight - element.clientHeight) / 2
  }, position)
}

async function firstCellText(row: Locator) {
  return (await row.locator('td').first().textContent())?.trim()
}

test.describe('virtualisation', () => {
  test('Virtualised: renders a window, keeps its bound while scrolling and ends on the last row', async ({page}) => {
    await openStory(page, 'Virtualised')
    await expect(dataRows(page).first()).toBeVisible()
    expect(await dataRows(page).count()).toBeLessThan(MAX_RENDERED_ROWS)

    const scrollHeight = await scrollArea(page).evaluate(element => element.scrollHeight)
    expect(scrollHeight).toBeGreaterThanOrEqual(TOTAL_ROWS * ROW_HEIGHT * (1 - HEIGHT_TOLERANCE))

    await scrollTo(page, 'middle')
    await expect.poll(() => scrollArea(page).evaluate(element => element.scrollTop)).toBeGreaterThan(scrollHeight / 4)
    await expect(dataRows(page).first()).toBeVisible()
    expect(await dataRows(page).count()).toBeLessThan(MAX_RENDERED_ROWS)
    expect(await firstCellText(dataRows(page).first())).not.toBe('WO-1001')

    await scrollTo(page, 'end')
    // The data set numbers its work orders from WO-1001: the 10,000th is WO-11000.
    await expect(page.getByRole('cell', {name: 'WO-11000', exact: true})).toBeVisible()
    expect(await dataRows(page).count()).toBeLessThan(MAX_RENDERED_ROWS)
  })

  test('Virtualised, grouped: keeps its bound and drops the rows of a collapsed group', async ({page}) => {
    await openStory(page, 'VirtualisedGrouped')
    await expect(groupRows(page).first()).toBeVisible()
    expect(await dataRows(page).count()).toBeLessThan(MAX_RENDERED_ROWS)
    const expanded = await scrollArea(page).evaluate(element => element.scrollHeight)

    await scrollTo(page, 'middle')
    await expect.poll(() => scrollArea(page).evaluate(element => element.scrollTop)).toBeGreaterThan(0)
    expect(await dataRows(page).count()).toBeLessThan(MAX_RENDERED_ROWS)
    await scrollArea(page).evaluate(element => {
      element.scrollTop = 0
    })

    // The first group is on screen: its rows follow its header.
    const firstRowKey = await dataRows(page).first().getAttribute('data-key')
    expect(firstRowKey).not.toBeNull()
    await groupRows(page).first().getByRole('button', {name: 'Collapse group'}).click()

    await expect(page.locator(`tbody tr[data-key="${firstRowKey}"]`)).toHaveCount(0)
    await expect(groupRows(page).first().getByRole('button', {name: 'Expand group'})).toBeVisible()
    await expect.poll(() => scrollArea(page).evaluate(element => element.scrollHeight)).toBeLessThan(expanded)
    expect(await dataRows(page).count()).toBeLessThan(MAX_RENDERED_ROWS)
  })
})

test.describe('keyboard', () => {
  /** Presses Tab until `target` has the focus; the scroll area and the sort buttons of the header come first. */
  async function tabTo(page: Page, target: Locator) {
    for (let press = 0; press < 40; press += 1) {
      await page.keyboard.press('Tab')
      if (await target.evaluate(element => element === document.activeElement)) return
    }
    throw new Error('The focus did not reach the target')
  }

  test('Selection: one tab stop, arrow keys move the row, Space selects, End jumps to the last row', async ({page}) => {
    await openStory(page, 'Selection')
    const rows = dataRows(page)
    await expect(rows.first()).toBeVisible()

    // One tab stop in the body: the first row is it, the others are only reachable with the arrow keys.
    await expect(page.locator('tbody tr[tabindex="0"]')).toHaveCount(1)
    await tabTo(page, rows.first())
    await expect(rows.first()).toBeFocused()

    await page.keyboard.press('ArrowDown')
    await expect(rows.nth(1)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    const third = rows.nth(2)
    await expect(third).toBeFocused()
    await expect(third).toHaveAttribute('aria-selected', 'false')

    await page.keyboard.press(' ')
    await expect(third).toHaveAttribute('aria-selected', 'true')

    await page.keyboard.press('End')
    await expect(rows.last()).toBeFocused()
    await expect(page.locator('tbody tr[tabindex="0"]')).toHaveCount(1)

    // The table is left with the next Tab: the body is one stop, not one per row.
    await page.keyboard.press('Tab')
    await expect(page.locator('tbody tr:focus-within')).toHaveCount(0)
  })

  test('Editable: F2 opens the editor in the focused cell, typing and Enter commit the value', async ({page}) => {
    await openStory(page, 'Editable')
    const grid = page.getByRole('grid')
    const firstRow = dataRows(page).first()
    await expect(firstRow).toBeVisible()

    // The cell with the tab stop is the first one, a number that cannot be edited; the title is next to it.
    const first = firstRow.getByRole('gridcell').first()
    await tabTo(page, first)
    await page.keyboard.press('ArrowRight')
    const title = firstRow.getByRole('gridcell').nth(1)
    await expect(title).toBeFocused()

    await page.keyboard.press('F2')
    const editor = grid.getByRole('textbox', {name: 'Edit Title'})
    await expect(editor).toBeFocused()

    await page.keyboard.type('Renamed order')
    await page.keyboard.press('Enter')
    await expect(editor).toHaveCount(0)
    await expect(title).toContainText('Renamed order')
    // The save resolves after a short delay and the parent writes the value into the rows.
    await expect(title).not.toHaveAttribute('aria-busy', 'true')
    await expect(title).toContainText('Renamed order')
  })
})
