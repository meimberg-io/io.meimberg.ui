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

test.describe('rows of different height', () => {
  test('VirtualisedWrapping: wrapping titles keep the window bounded, and scrolling and End reach the last row', async ({page}) => {
    await openStory(page, 'VirtualisedWrapping')
    const rows = dataRows(page)
    await expect(rows.first()).toBeVisible()
    expect(await rows.count()).toBeLessThan(MAX_RENDERED_ROWS)

    // A title of one line leaves the row at the height of the tier, a wrapped one makes it higher.
    const heights = await rows.evaluateAll(elements => elements.map(element => Math.round(element.getBoundingClientRect().height)))
    expect(Math.min(...heights)).toBe(ROW_HEIGHT)
    expect(Math.max(...heights)).toBeGreaterThan(ROW_HEIGHT)
    // No cell shows more than the two lines the field allows: at most one line height above the tier.
    expect(Math.max(...heights)).toBeLessThan(ROW_HEIGHT * 2)

    await scrollTo(page, 'middle')
    await expect.poll(() => rows.first().getAttribute('data-key')).not.toBe('row:WO-1001')
    expect(await rows.count()).toBeLessThan(MAX_RENDERED_ROWS)

    await scrollTo(page, 'end')
    // Measured rows are higher than the estimate, so the end moves while the last rows render: scroll again.
    await scrollTo(page, 'end')
    await expect(page.locator('tbody tr[data-key="row:WO-11000"]')).toBeVisible()
    expect(await rows.count()).toBeLessThan(MAX_RENDERED_ROWS)

    await scrollArea(page).evaluate(element => {
      element.scrollTop = 0
    })
    const first = page.locator('tbody tr[data-key="row:WO-1001"]')
    await expect(first).toBeVisible()
    await first.focus()
    await page.keyboard.press('End')
    await expect(page.locator('tbody tr[data-key="row:WO-11000"]')).toBeFocused()
    await page.keyboard.press('Home')
    await expect(first).toBeFocused()
    // The story starts with WO-1002 and WO-1005 selected; the third row is not.
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    const third = page.locator('tbody tr[data-key="row:WO-1003"]')
    await expect(third).toBeFocused()
    await expect(third).toHaveAttribute('aria-selected', 'false')
    await page.keyboard.press(' ')
    await expect(third).toHaveAttribute('aria-selected', 'true')
  })

  // The title of these stories opens the row, so the cell holds a button: its row must not be higher for that.
  for (const [exportName, tier] of [
    ['WrappingCells', 40],
    ['WrappingCellsCompact', 32],
  ] as const) {
    test(`${exportName}: a one-line row has the ${tier} px of its density tier and every further line adds one line height`, async ({page}) => {
      await openStory(page, exportName)
      const rows = dataRows(page)
      await expect(rows.first()).toBeVisible()
      await expect(rows.first().getByRole('button').first()).toBeVisible()
      const measured = await rows.evaluateAll(elements =>
        elements.map(element => {
          const title = element.querySelector('td button')!
          const lineHeight = parseFloat(getComputedStyle(title.closest('td')!).lineHeight)
          return {height: element.getBoundingClientRect().height, lines: Math.round(title.getBoundingClientRect().height / lineHeight), lineHeight}
        }),
      )
      expect(measured.some(row => row.lines === 1)).toBe(true)
      expect(measured.some(row => row.lines > 1)).toBe(true)
      for (const row of measured) expect(row.height).toBeCloseTo(tier + (row.lines - 1) * row.lineHeight, 0)
    })
  }

  test('VirtualisedWrappingGrouped: the label of a group header stays in view while the columns scroll', async ({page}) => {
    // Wide enough for the table, too narrow for its columns: the table scrolls sideways.
    await page.setViewportSize({width: 900, height: 720})
    await openStory(page, 'VirtualisedWrappingGrouped')
    const header = groupRows(page).first()
    await expect(header).toBeVisible()
    const label = header.getByRole('button', {name: 'Collapse group'})
    const before = await label.evaluate(element => element.getBoundingClientRect().left)
    await scrollArea(page).evaluate(element => {
      element.scrollLeft = element.scrollWidth
    })
    await expect.poll(() => scrollArea(page).evaluate(element => element.scrollLeft)).toBeGreaterThan(0)
    expect(await label.evaluate(element => element.getBoundingClientRect().left)).toBe(before)
    expect(await dataRows(page).count()).toBeLessThan(MAX_RENDERED_ROWS)
  })
})

test.describe('narrow screens', () => {
  const NARROW_VIEWPORT = {width: 390, height: 844}
  const MAX_RENDERED_CARDS = 60
  // 10,000 cards of about 25 elements each would be a quarter of a million.
  const MAX_ELEMENTS = 3000
  /** The story itself, without the placeholders Storybook keeps in the page. */
  const story = (page: Page) => page.locator('#storybook-root')
  const cards = (page: Page) => story(page).locator('[data-slot="card-window"] [data-key^="row:"]')
  const elementCount = (page: Page) => page.evaluate(() => document.querySelectorAll('#storybook-root *').length)

  test('NarrowCards: 10,000 rows keep a bounded number of cards in the DOM, at the top, in the middle and at the end', async ({page}) => {
    await page.setViewportSize(NARROW_VIEWPORT)
    await openStory(page, 'NarrowCards')
    await expect(cards(page).first()).toBeVisible()
    await expect(story(page).locator('table')).toHaveCount(0)
    expect(await cards(page).count()).toBeLessThan(MAX_RENDERED_CARDS)
    expect(await elementCount(page)).toBeLessThan(MAX_ELEMENTS)

    // The list stands for all of its rows: the page is far higher than the cards in the DOM.
    const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight)
    expect(pageHeight).toBeGreaterThan(TOTAL_ROWS * 100)

    // The frame of a card and the heading of its group are there.
    const firstCard = cards(page).first()
    await expect(firstCard.getByRole('checkbox', {name: 'Select row'})).toBeVisible()
    await expect(firstCard.getByRole('button', {name: 'More actions'})).toBeVisible()
    await expect(story(page).getByRole('heading', {level: 3}).first()).toContainText('Open')
    // The story starts with its first card, WO-1002, selected.
    await expect(firstCard).toHaveAttribute('data-key', 'row:WO-1002')
    await expect(firstCard).toHaveAttribute('data-selected', 'true')
    await firstCard.getByRole('checkbox', {name: 'Select row'}).click()
    await expect(firstCard).not.toHaveAttribute('data-selected')

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2))
    await expect.poll(() => cards(page).first().getAttribute('data-key')).not.toBe('row:WO-1002')
    expect(await cards(page).count()).toBeLessThan(MAX_RENDERED_CARDS)
    expect(await elementCount(page)).toBeLessThan(MAX_ELEMENTS)

    // Measured cards differ from the estimate, so the end moves while the last cards render: scroll until it holds.
    await expect
      .poll(async () => {
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
        return story(page).locator('[data-key="row:WO-11000"]').count()
      })
      .toBe(1)
    await expect(story(page).getByText('10000 rows')).toBeVisible()
    expect(await cards(page).count()).toBeLessThan(MAX_RENDERED_CARDS)
    expect(await elementCount(page)).toBeLessThan(MAX_ELEMENTS)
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

test.describe('app frame', () => {
  const pages = stories.filter(story => story.title.startsWith('06 Beispiele/') && story.id.endsWith('--default'))
  const VIEWPORTS = [
    {width: 1280, height: 800},
    {width: 390, height: 844},
  ]

  for (const story of pages) {
    for (const viewport of VIEWPORTS) {
      test(`${story.title} at ${viewport.width} px: the main area scrolls, the document never does`, async ({page}) => {
        await page.setViewportSize(viewport)
        await page.goto(`/iframe.html?id=${encodeURIComponent(story.id)}&viewMode=story`)
        await page.waitForSelector('body.sb-show-main:not(.sb-show-preparing-story)')
        const main = page.locator('main')
        await expect(main).toBeVisible()
        const overflow = () =>
          page.evaluate(() => ({
            height: document.documentElement.scrollHeight - window.innerHeight,
            width: document.documentElement.scrollWidth - window.innerWidth,
          }))
        expect(await overflow()).toEqual({height: 0, width: 0})
        await main.evaluate(element => {
          element.scrollTop = element.scrollHeight
        })
        // Scrolling brings rows into the window that were not rendered before.
        await page.waitForTimeout(300)
        expect(await overflow()).toEqual({height: 0, width: 0})
      })
    }
  }
})
