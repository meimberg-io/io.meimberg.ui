// Behaviour that jsdom cannot show: virtualisation against real layout, the
// keyboard of the table, and the rules of the look measured in a real browser.
// The stories come from the built Storybook; a story is found by its title and
// export name, not by a hard-coded id.

import {readFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {expect, test, type Locator, type Page} from '@playwright/test'
import {makeWorkOrders, workOrderFields} from '../../src/internal/data-table/story-data'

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

const TITLE = '06 Organisms/DataTable'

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

async function openStory(page: Page, exportName: string, title = TITLE) {
  await page.goto(`/iframe.html?id=${encodeURIComponent(storyId(title, exportName))}&viewMode=story`)
  await page.waitForSelector('body.sb-show-main:not(.sb-show-preparing-story)')
  await expect(page.locator('body.sb-show-errordisplay')).toHaveCount(0)
}

/** Collects the errors React reports for an update loop while `run` works. */
async function updateLoops(page: Page, run: () => Promise<void>): Promise<string[]> {
  const loops: string[] = []
  const listen = (text: string) => {
    if (/Maximum update depth/.test(text)) loops.push(text)
  }
  page.on('console', message => listen(message.text()))
  page.on('pageerror', error => listen(error.message))
  await run()
  return loops
}

/** The data rows, without header, group headers, spacers and footer. */
const dataRows = (page: Page) => page.locator('tbody tr[data-key^="row:"]')
const groupRows = (page: Page) => page.locator('tbody tr[data-key^="group:"]')
/** The scroll area of the table: a named group, not a landmark, so two tables on a page do not repeat a landmark. */
const scrollArea = (page: Page) => page.getByRole('group', {name: 'Data table'})

const MAX_RENDERED_ROWS = 80
const TOTAL_ROWS = 10_000
// The row height is 40 px; the tolerance covers rounding only.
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
  for (const [exportName, tier] of [['WrappingCells', 40]] as const) {
    test(`${exportName}: a one-line row has the ${tier} px of a row and every further line adds one line height`, async ({page}) => {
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

    // The cards stand in groups by status, in the order of the options: the end is the last row of the last group.
    const orders = makeWorkOrders(TOTAL_ROWS)
    const statusField = workOrderFields.find(field => field.id === 'status')
    if (statusField?.type !== 'select') throw new Error('The work orders have no status choice')
    const lastStatus = statusField.options.map(option => option.value).filter(status => orders.some(order => order.status === status)).at(-1)
    const lastOrder = orders.filter(order => order.status === lastStatus).at(-1)!
    // Measured cards differ from the estimate, so the end moves while the last cards render: scroll until it holds.
    await expect
      .poll(async () => {
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
        return story(page).locator(`[data-key="row:${lastOrder.id}"]`).count()
      })
      .toBe(1)
    await expect(cards(page).last()).toHaveAttribute('data-key', `row:${lastOrder.id}`)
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

  test('Dashlet: the actions stand under the title in a narrow card and beside it in a wide one', async ({page}) => {
    const title = page.locator('[data-slot="dashlet-head"] [data-slot="heading"]')
    const actions = page.locator('[data-slot="dashlet-actions"]')

    await openStory(page, 'NarrowHead', '06 Organisms/Dashlet')
    await expect(actions).toBeVisible()
    const narrowTitle = (await title.boundingBox())!
    const narrowActions = (await actions.boundingBox())!
    expect(narrowTitle.height).toBeLessThan(30)
    expect(narrowActions.y).toBeGreaterThanOrEqual(narrowTitle.y + narrowTitle.height)
    expect(Math.abs(narrowActions.x - narrowTitle.x)).toBeLessThan(1)

    await openStory(page, 'MetaAndActions', '06 Organisms/Dashlet')
    await expect(actions).toBeVisible()
    const wideTitle = (await title.boundingBox())!
    const wideActions = (await actions.boundingBox())!
    expect(wideActions.y).toBeLessThan(wideTitle.y + wideTitle.height)
    expect(wideActions.x).toBeGreaterThan(wideTitle.x + wideTitle.width)
  })
})

test.describe('app frame', () => {
  const pages = stories.filter(story => story.title.startsWith('08 Beispiele/') && story.id.endsWith('--default'))
  const VIEWPORTS = [
    {width: 1280, height: 800},
    {width: 390, height: 844},
  ]

  for (const story of pages) {
    for (const viewport of VIEWPORTS) {
      test(`${story.title} at ${viewport.width} px: the main area scrolls, the document never does, the end of the page is reachable`, async ({page}) => {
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
        const scrolls = await main.evaluate(element => element.scrollHeight > element.clientHeight + 1)
        if (viewport.width < 768) {
          // A phone shows every page as it flows: the main area scrolls it.
          expect(scrolls).toBe(true)
          expect(await main.getAttribute('tabindex')).toBe('0')
        }
        await main.evaluate(element => {
          element.scrollTop = element.scrollHeight
        })
        // Scrolling brings rows into the window that were not rendered before.
        await page.waitForTimeout(300)
        expect(await overflow()).toEqual({height: 0, width: 0})
        if (scrolls) expect(await main.evaluate(element => element.scrollTop)).toBeGreaterThan(0)
        // The footer of a list page, the end of the page, stands inside the main area once it is scrolled to the end.
        const footer = page.locator('main [data-slot="list-footer"]').last()
        if ((await footer.count()) > 0) {
          const [footerBox, mainBox] = await Promise.all([footer.boundingBox(), main.boundingBox()])
          expect(footerBox!.y + footerBox!.height).toBeLessThanOrEqual(mainBox!.y + mainBox!.height + 1)
          expect(footerBox!.y).toBeGreaterThanOrEqual(mainBox!.y)
        }
      })
    }
  }

  test('a filling list page keeps 320 px for its content in a low window and lets the main area scroll', async ({page}) => {
    const ticketList = stories.find(story => story.title === '08 Beispiele/Ticketliste' && story.id.endsWith('--default'))!
    const open = async (height: number) => {
      await page.setViewportSize({width: 1280, height})
      await page.goto(`/iframe.html?id=${encodeURIComponent(ticketList.id)}&viewMode=story`)
      await page.waitForSelector('body.sb-show-main:not(.sb-show-preparing-story)')
      await expect(page.locator('main [data-slot="content"][data-view-type]')).toBeVisible()
      return page.evaluate(() => {
        const main = document.querySelector('main')!
        const content = document.querySelector<HTMLElement>('main [data-slot="content"][data-view-type]')!
        return {content: content.clientHeight, mainScrolls: main.scrollHeight > main.clientHeight + 1, low: document.querySelector('[data-too-low]') !== null}
      })
    }
    const low = await open(700)
    expect(low).toEqual({content: 320, mainScrolls: true, low: true})
    const tall = await open(1000)
    expect(tall.low).toBe(false)
    expect(tall.mainScrolls).toBe(false)
    expect(tall.content).toBeGreaterThan(320)
  })
})

test.describe('focus in a virtualised list', () => {
  test('Virtualised: the focused row keeps the focus when the wheel scrolls it out of the window', async ({page}) => {
    await openStory(page, 'Virtualised')
    const first = page.locator('tbody tr[data-key="row:WO-1001"]')
    await first.focus()
    await page.keyboard.press('ArrowDown')
    const second = page.locator('tbody tr[data-key="row:WO-1002"]')
    await expect(second).toBeFocused()
    const box = (await scrollArea(page).boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    for (let step = 0; step < 10; step += 1) await page.mouse.wheel(0, 800)
    await expect.poll(() => scrollArea(page).evaluate(element => element.scrollTop)).toBeGreaterThan(4000)
    await expect(second).toBeFocused()
    expect(await dataRows(page).count()).toBeLessThan(MAX_RENDERED_ROWS)
    await page.keyboard.press('ArrowDown')
    await expect(page.locator('tbody tr[data-key="row:WO-1003"]')).toBeFocused()
  })

  test('RowList, virtualised: the focused entry keeps the focus when the wheel scrolls it out of the window', async ({page}) => {
    await openStory(page, 'Virtualised', '06 Organisms/RowList')
    const entries = page.locator('[data-slot="entry"]')
    await entries.first().focus()
    await page.keyboard.press('ArrowDown')
    const second = entries.nth(1)
    const key = await second.getAttribute('data-key')
    await expect(second).toBeFocused()
    const box = (await second.boundingBox())!
    await page.mouse.move(box.x + 100, box.y + 10)
    for (let step = 0; step < 10; step += 1) await page.mouse.wheel(0, 800)
    await page.waitForTimeout(300)
    await expect(page.locator(`[data-slot="entry"][data-key="${key}"]`)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(page.locator('[data-slot="entry"]:focus')).not.toHaveAttribute('data-key', key!)
  })
})

test.describe('list page zones', () => {
  test('WithBulkActions: "Clear selection" gives the focus back to the active row', async ({page}) => {
    await openStory(page, 'WithBulkActions', '07 Templates/ListPage')
    const row = page.locator('tbody tr[data-key^="row:"]').first()
    await row.focus()
    await page.keyboard.press(' ')
    const clear = page.getByRole('button', {name: 'Clear selection'})
    await clear.focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('[data-slot="bulk-action-bar"]')).toHaveCount(0)
    await expect(row).toBeFocused()
  })

  test('the bulk action bar settles at every width between 330 and 460 px', async ({page}) => {
    await page.setViewportSize({width: 460, height: 844})
    const unsettled: number[] = []
    const loops = await updateLoops(page, async () => {
      await openStory(page, 'WithBulkActions', '07 Templates/ListPage')
      await page.getByRole('checkbox', {name: 'Select row'}).first().click()
      const bar = page.locator('[data-slot="bulk-action-bar"]')
      await expect(bar).toBeVisible()
      // The bar measures again whenever its width changes: every width from 460 down to 330 px, one by one.
      for (let width = 460; width >= 330; width -= 1) {
        await page.setViewportSize({width, height: 844})
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        if (!(await bar.isVisible())) unsettled.push(width)
      }
    })
    expect(loops).toEqual([])
    expect(unsettled).toEqual([])
  })

  test('BulkActionBar, selected, at 390 px: the bar renders and leaves out what does not fit', async ({page}) => {
    await page.setViewportSize({width: 390, height: 844})
    const loops = await updateLoops(page, () => openStory(page, 'Selected', '06 Organisms/BulkActionBar'))
    expect(loops).toEqual([])
    const bar = page.locator('[data-slot="bulk-action-bar"]')
    await expect(bar).toBeVisible()
    await expect(bar.getByRole('button', {name: 'Clear selection'})).toBeVisible()
    const box = (await bar.boundingBox())!
    expect(box.x + box.width).toBeLessThanOrEqual(390)
  })

  /**
   * The quick filters in the row of the toolbar: their fields, on how many lines their chips sit, whether one overlaps
   * another group or sticks out of the card, and whether "More filters" stands at the end of the row. The row is one
   * line: its height is that of the controls plus the padding of the card.
   */
  const toolbarRow = (page: Page) =>
    page.evaluate(() => {
      const toolbar = document.querySelector('#storybook-root [data-slot="toolbar"]')!
      const frame = toolbar.getBoundingClientRect()
      const row = toolbar.querySelector('[data-slot="toolbar-row"]')!
      const filters = row.querySelector('[data-slot="filters"]')!
      const items = [...filters.children].map(child => child.getBoundingClientRect())
      const others = [...row.children].filter(child => child !== filters).map(child => child.getBoundingClientRect())
      const overlap = items.some(item => others.some(other => item.right > other.left + 0.5 && item.left < other.right - 0.5 && item.bottom > other.top && item.top < other.bottom))
      const outside = [...toolbar.querySelectorAll('*')].some(element => element.getBoundingClientRect().right > frame.right + 0.5)
      const lines = new Set([...filters.querySelectorAll('[data-slot="filter-choice"]')].map(chip => Math.round(chip.getBoundingClientRect().top)))
      const fields = [...filters.querySelectorAll('[data-slot="filter-chips"]')].map(group => group.getAttribute('data-field'))
      const last = filters.lastElementChild
      const rowHeight = Math.round(row.getBoundingClientRect().height)
      return {fields, lines: lines.size, overlap, outside, moreLast: last?.getAttribute('data-slot') === 'more-filters', rowHeight}
    })

  /** Opens "More filters" and reads the fields it holds and on how many lines the chips of each one sit. */
  async function moreFilters(page: Page) {
    await page.locator('#storybook-root [data-slot="more-filters"]').click()
    const menu = page.getByRole('dialog', {name: 'More filters'})
    await expect(menu).toBeVisible()
    return menu.evaluate(element =>
      [...element.querySelectorAll('[data-slot="filter-chips"]')].map(group => ({
        field: group.getAttribute('data-field'),
        lines: new Set([...group.querySelectorAll('[data-slot="filter-choice"]')].map(chip => Math.round(chip.getBoundingClientRect().top))).size,
      })),
    )
  }

  const PINNED = ['status', 'due', 'billable']

  test('QuickFiltersInOneRow: the quick filters keep to one row beside the other groups and the rest stands in "More filters"', async ({page}) => {
    await openStory(page, 'QuickFiltersInOneRow', '06 Organisms/Toolbar')
    const row = await toolbarRow(page)
    expect(row).toMatchObject({lines: 1, overlap: false, outside: false, moreLast: true})
    expect(row.fields.length).toBeGreaterThan(0)
    const menu = await moreFilters(page)
    expect([...row.fields, ...menu.map(group => group.field)]).toEqual(PINNED)
  })

  test('ChipGroupInMoreFilters: a chip group wider than the room of the row moves into "More filters" with the groups after it and wraps there', async ({page}) => {
    await openStory(page, 'ChipGroupInMoreFilters', '06 Organisms/Toolbar')
    const row = await toolbarRow(page)
    expect(row).toMatchObject({overlap: false, outside: false, moreLast: true})
    expect(row.lines).toBeLessThanOrEqual(1)
    const menu = await moreFilters(page)
    expect([...row.fields, ...menu.map(group => group.field)]).toEqual(PINNED)
    expect(menu[0]!.lines).toBeGreaterThan(1)
  })

  test('GroupsByProximity: grouped quick filters keep to one row at 820 px too, and the rest stands in "More filters"', async ({page}) => {
    await openStory(page, 'GroupsByProximity', '06 Organisms/Toolbar')
    const toolbars = page.locator('#storybook-root [data-slot="toolbar"]')
    await expect(toolbars).toHaveCount(2)
    for (const index of [0, 1]) {
      const rowHeight = await toolbars.nth(index).locator('[data-slot="toolbar-row"]').evaluate(element => Math.round(element.getBoundingClientRect().height))
      // 28 px of controls inside 12 px of padding at each side.
      expect(rowHeight).toBe(52)
    }
    const narrow = toolbars.nth(1)
    await expect(narrow.locator('[data-slot="more-filters"]')).toBeVisible()
    const outside = await narrow.evaluate(toolbar => {
      const frame = toolbar.getBoundingClientRect()
      return [...toolbar.querySelectorAll('*')].some(element => element.getBoundingClientRect().right > frame.right + 0.5)
    })
    expect(outside).toBe(false)
    // No caption stands in the row: a group is named for assistive technology only.
    await expect(toolbars.first().locator('[data-slot="quick-filter-caption"]')).toHaveCount(0)
  })

  test('SearchOpen: the field stands at the right edge of the secondary area, and Escape in an empty one closes it', async ({page}) => {
    await openStory(page, 'SearchOpen', '06 Organisms/Toolbar')
    const toolbar = page.locator('#storybook-root [data-slot="toolbar"]')
    const field = toolbar.locator('[data-slot="card-secondary"] [data-slot="search"]')
    await expect(field).toBeVisible()
    const edge = await toolbar.evaluate(element => element.getBoundingClientRect().right)
    const fieldRight = await field.evaluate(element => element.getBoundingClientRect().right)
    // The padding of the secondary area and the 1 px edge of the card lie between the field and the edge.
    expect(edge - fieldRight).toBeLessThanOrEqual(16)
    await field.getByRole('textbox').fill('')
    await page.keyboard.press('Escape')
    await expect(field).toHaveCount(0)
    await expect(toolbar.locator('[data-slot="search-toggle"]')).toBeFocused()
  })
})

test.describe('rows and headers', () => {
  test('CollectionTable: a row with row actions keeps the 40 px of a row', async ({page}) => {
    await openStory(page, 'RowActions', '06 Organisms/CollectionTable')
    const rows = page.locator('tbody tr[data-key^="row:"]')
    await expect(rows.first().locator('[data-slot="row-actions"] button').first()).toBeAttached()
    const heights = await rows.evaluateAll(elements => [...new Set(elements.map(element => Math.round(element.getBoundingClientRect().height)))])
    expect(heights).toEqual([40])
  })

  test('Default: a header label keeps its width when the column is sorted', async ({page}) => {
    await openStory(page, 'Default')
    const label = page.locator('th[data-column="due"] [data-slot="header-label"]')
    const before = await label.evaluate(element => element.getBoundingClientRect().width)
    await page.locator('th[data-column="due"] button').click()
    await expect(page.locator('th[data-column="due"]')).toHaveAttribute('aria-sort', 'ascending')
    expect(await label.evaluate(element => element.getBoundingClientRect().width)).toBe(before)
    await expect(page.locator('th[data-column="due"] [data-slot="sort-indicator"]')).toBeVisible()
  })
})

// The rules of the look, measured in the browser: each states how a part must stand, not how it stood last time.
test.describe('rules of the look', () => {
  const TASKS = '08 Beispiele/Aufgabenliste'

  test('Toolbar: the row is 48 px high and a control stands 10 px from every edge of the card, in the cells of the end too', async ({page}) => {
    await openStory(page, 'Default', TASKS)
    const frame = await page.locator('[data-slot="toolbar"]').first().evaluate(card => {
      const inner = card.getBoundingClientRect()
      const border = parseFloat(getComputedStyle(card).borderLeftWidth)
      const row = card.querySelector<HTMLElement>('[data-slot="toolbar-row"]')!.getBoundingClientRect()
      const first = card.querySelector<HTMLElement>('[data-slot="filters"] button')!.getBoundingClientRect()
      const cells = Array.from(card.querySelectorAll<HTMLElement>('[data-slot="end"] > *')).flatMap(cell => {
        const control = cell.querySelector('button')?.getBoundingClientRect()
        if (control === undefined) return []
        const box = cell.getBoundingClientRect()
        const hairline = parseFloat(getComputedStyle(cell).borderLeftWidth)
        return [{left: Math.round(control.left - box.left - hairline), right: Math.round(box.right - control.right)}]
      })
      return {
        row: Math.round(row.height),
        left: Math.round(first.left - inner.left - border),
        top: Math.round(first.top - row.top),
        bottom: Math.round(row.bottom - first.bottom),
        cells,
      }
    })
    expect(frame).toMatchObject({row: 48, left: 10, top: 10, bottom: 10})
    expect(frame.cells.length).toBeGreaterThan(0)
    for (const cell of frame.cells) expect(cell).toEqual({left: 10, right: 10})
  })

  test('List: an entry has a title of 13 px in regular weight and a circle of 16 px, and 16 px stand between two groups', async ({page}) => {
    await openStory(page, 'Default', TASKS)
    const look = await page.locator('[data-slot="collection-list"]').evaluate(list => {
      const title = getComputedStyle(list.querySelector('[data-slot="row-title"]')!)
      const check = list.querySelector('[data-slot="priority-check"]')!.getBoundingClientRect()
      // Heads and entries in the order of the list: the gap is measured from the entry above a head to its band.
      const items = Array.from(list.querySelectorAll<HTMLElement>('[data-key]'))
      const gaps = items.flatMap((item, position) => {
        if (item.dataset.slot !== 'group-header' || position === 0) return []
        const above = items[position - 1]!.getBoundingClientRect()
        const band = item.getBoundingClientRect().top + parseFloat(getComputedStyle(item).borderTopWidth)
        return [Math.round(band - above.bottom)]
      })
      return {size: title.fontSize, weight: title.fontWeight, check: Math.round(check.width), gaps}
    })
    expect(look).toMatchObject({size: '13px', weight: '400', check: 16})
    expect(look.gaps.length).toBeGreaterThan(0)
    expect(new Set(look.gaps)).toEqual(new Set([16]))
  })

  test('Dialog: the toolbar of a rich text field stands in one line in a dialog of the default size', async ({page}) => {
    await openStory(page, 'Default', TASKS)
    await page.locator('[data-slot="row-title"]').first().click()
    const dialog = page.getByRole('dialog')
    // The editor loads on its own after the dialog opens.
    await expect(dialog.locator('[data-slot="markdown-editor"] button').first()).toBeVisible()
    const lines = await dialog.locator('[data-slot="markdown-editor"]').evaluateAll(editors =>
      editors.map(editor => new Set(Array.from(editor.querySelectorAll('button')).slice(0, 17).map(button => Math.round(button.getBoundingClientRect().top))).size),
    )
    expect(lines.length).toBeGreaterThan(0)
    expect(lines.every(count => count === 1)).toBe(true)
  })
})
