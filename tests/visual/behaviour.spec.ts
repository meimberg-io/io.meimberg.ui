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
// The comfortable row height of the density tier is 40 px; the tolerance covers rounding only. The compact tier is
// 20 % lower and would fail this check, so the stories here run in the comfortable tier.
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
    // The window follows the scroll position after a render, not at once.
    await expect.poll(() => firstCellText(dataRows(page).first())).not.toBe('WO-1001')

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
    // The window has moved on when the first group header has left it.
    await expect(page.locator('tbody tr[data-key^="group:"][data-index="0"]')).toHaveCount(0)
    expect(await dataRows(page).count()).toBeLessThan(MAX_RENDERED_ROWS)
    await scrollArea(page).evaluate(element => {
      element.scrollTop = 0
    })
    // Back at the top the first group header is rendered again, with its rows after it.
    const firstGroup = page.locator('tbody tr[data-key^="group:"][data-index="0"]')
    await expect(firstGroup).toBeVisible()
    await expect(firstGroup.getByRole('button', {name: 'Collapse group'})).toBeVisible()
    const nextKey = (row: Locator) => row.evaluate(element => element.nextElementSibling?.getAttribute('data-key') ?? null)
    expect(await nextKey(firstGroup)).toMatch(/^row:/)

    await firstGroup.getByRole('button', {name: 'Collapse group'}).click()

    // Whatever the window shows: the group's rows are gone, the next group header follows its header directly.
    await expect(firstGroup.getByRole('button', {name: 'Expand group'})).toBeVisible()
    await expect(firstGroup).toHaveAttribute('data-state', 'collapsed')
    await expect.poll(() => nextKey(firstGroup)).toMatch(/^group:/)
    await expect.poll(() => scrollArea(page).evaluate(element => element.scrollHeight)).toBeLessThan(expanded)
    expect(await dataRows(page).count()).toBeLessThan(MAX_RENDERED_ROWS)
  })
})

test.describe('keyboard', () => {
  test('Selection: one tab stop, arrow keys move the row, Space selects, End jumps to the last row', async ({page}) => {
    await openStory(page, 'Selection')
    const rows = dataRows(page)
    await expect(rows.first()).toBeVisible()

    // One tab stop in the body: the first row is it, the others are only reachable with the arrow keys.
    await expect(page.locator('tbody tr[tabindex="0"]')).toHaveCount(1)
    await expect(rows.first()).toHaveAttribute('tabindex', '0')
    await rows.first().focus()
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

  test('Virtualised: End and Home reach rows outside the rendered window, Page Down moves by a page', async ({page}) => {
    await openStory(page, 'Virtualised')
    const rows = dataRows(page)
    await expect(rows.first()).toBeVisible()
    await expect(page.locator('tbody tr[data-key="row:WO-11000"]')).toHaveCount(0)

    await rows.first().focus()
    await expect(rows.first()).toBeFocused()

    await page.keyboard.press('End')
    const last = page.locator('tbody tr[data-key="row:WO-11000"]')
    await expect(last).toBeFocused()
    expect(await rows.count()).toBeLessThan(MAX_RENDERED_ROWS)

    await page.keyboard.press('Home')
    const first = page.locator('tbody tr[data-key="row:WO-1001"]')
    await expect(first).toBeFocused()

    await page.keyboard.press('PageDown')
    // Ten rows on: the eleventh work order.
    await expect(page.locator('tbody tr[data-key="row:WO-1011"]')).toBeFocused()
    expect(await rows.count()).toBeLessThan(MAX_RENDERED_ROWS)
  })

  test('Editable: F2 opens the editor in the focused cell, typing and Enter commit the value', async ({page}) => {
    await openStory(page, 'Editable')
    const grid = page.getByRole('grid')
    const firstRow = dataRows(page).first()
    await expect(firstRow).toBeVisible()

    // The cell with the tab stop is the first one, a number that cannot be edited; the title is next to it.
    const first = firstRow.getByRole('gridcell').first()
    await first.focus()
    await expect(first).toBeFocused()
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

test.describe('context menu', () => {
  test('RowActions: a right click opens the actions of the row, Escape gives the focus back', async ({page}) => {
    await openStory(page, 'RowActions')
    const row = dataRows(page).nth(1)
    await expect(row).toBeVisible()
    await row.focus()
    await row.click({button: 'right'})
    const menu = page.getByRole('menu', {name: 'More actions'})
    await expect(menu).toBeVisible()
    const labels = await menu.getByRole('menuitem').allTextContents()
    expect(labels[0]).toMatch(/^Open WO-/)
    expect(labels.slice(1).map(label => label.trim().replace(/\s+/g, ' '))).toEqual([expect.stringMatching(/^Edit/), expect.stringMatching(/^Archive/), expect.stringMatching(/^Delete/)])
    await page.keyboard.press('Escape')
    await expect(menu).toHaveCount(0)
    await expect(row).toBeFocused()
  })

  test('RowActions: the context menu key and Shift+F10 open the menu of the focused row', async ({page}) => {
    await openStory(page, 'RowActions')
    const row = dataRows(page).first()
    await row.focus()
    await page.keyboard.press('ContextMenu')
    await expect(page.getByRole('menu', {name: 'More actions'})).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await page.keyboard.press('Shift+F10')
    await expect(page.getByRole('menu', {name: 'More actions'})).toBeVisible()
  })
})

test.describe('layout', () => {
  test('Thresholds: a table narrower than its container keeps the widths of its columns and fills the rest', async ({page}) => {
    await openStory(page, 'Thresholds')
    const head = page.locator('thead th[data-column]')
    await expect(head.first()).toBeVisible()
    const widths = await head.evaluateAll(cells => cells.map(cell => Math.round(cell.getBoundingClientRect().width)))
    // Title 280, then three columns of 112 to 128 px: no column is stretched.
    expect(widths[0]).toBe(280)
    for (const width of widths.slice(1)) expect(width).toBeLessThanOrEqual(128)
    const filler = page.locator('thead th[aria-hidden="true"]')
    expect(await filler.evaluate(cell => cell.getBoundingClientRect().width)).toBeGreaterThan(100)
  })
})
