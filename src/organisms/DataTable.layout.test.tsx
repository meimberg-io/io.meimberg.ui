// What the table does with its room: text that wraps, the control columns,
// what a group header says besides its label, and the windowed card list of a
// narrow screen.

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {act, render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {Badge} from '../atoms/Badge'
import {findScrollParent} from '../internal/data-table/CardWindow'
import {getWorkOrderId, makeWorkOrder, makeWorkOrders, workOrderFields, type WorkOrder} from '../internal/data-table/story-data'
import type {FieldDefinition} from '../lib/fields'
import {FieldValue} from '../molecules/FieldValue'
import {DataTable, type DataTableProps} from './DataTable'

const isMobile = vi.hoisted(() => ({value: false}))
vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => isMobile.value}))

beforeEach(() => {
  isMobile.value = false
})
afterEach(() => {
  vi.restoreAllMocks()
})

const LONG_TITLE = 'Inspect the valve unit, replace the seals, calibrate the sensor array and document every reading for the audit'

function order(id: string, overrides: Partial<WorkOrder> = {}): WorkOrder {
  return {...makeWorkOrder(0), id, title: `Order ${id}`, ...overrides}
}

const rows: WorkOrder[] = [
  order('A', {status: 'done', title: LONG_TITLE}),
  order('B', {status: 'open'}),
  order('C', {status: 'done'}),
]

const wrapFields = (wrap: boolean | number): FieldDefinition<WorkOrder>[] =>
  workOrderFields.map(field => (field.id === 'title' && field.type === 'text' ? {...field, wrap} : field))

function Table(props: Partial<DataTableProps<WorkOrder>>) {
  return <DataTable<WorkOrder> fields={workOrderFields} rows={rows} getRowId={getWorkOrderId} {...props} />
}

const rowOf = (id: string) => document.querySelector<HTMLElement>(`tr[data-key="row:${id}"]`)!
const cellOf = (id: string, column: number) => rowOf(id).querySelectorAll<HTMLElement>('td')[column]!
const groupRow = (key: string) => document.querySelector<HTMLElement>(`tr[data-key="group:${key}"]`)!

/** A media query list that says whether the pointer is coarse. */
function mockPointer(coarse: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches: coarse && query === '(pointer: coarse)',
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  )
}

describe('wrapping cells', () => {
  it('cuts a text off on one line unless the field wraps', () => {
    render(<Table columns={['title', 'status']} />)
    const cell = cellOf('A', 0)
    expect(cell).toHaveClass('truncate')
    expect(cell.querySelector('[data-lines]')).toBeNull()
  })

  it('lets a wrapping field break into two lines and clamps the rest', () => {
    render(<Table fields={wrapFields(true)} columns={['title', 'status']} />)
    const cell = cellOf('A', 0)
    expect(cell).not.toHaveClass('truncate')
    expect(cell).toHaveClass('whitespace-normal', 'break-words')
    // The padding is what the row height of the tier leaves around one line and the border: a one-line row keeps that height.
    expect(cell).toHaveClass('py-[calc((var(--density-row-height)_-_1lh_-_1px)_/_2)]')
    const text = within(cell).getByText(LONG_TITLE)
    expect(text).toHaveAttribute('data-lines', '2')
    expect(text.style.webkitLineClamp).toBe('2')
    expect(text.style.overflow).toBe('hidden')
    // The other columns keep their single line.
    expect(cellOf('A', 1)).toHaveClass('truncate')
  })

  it('keeps the button of a title that does not wrap in its one line', () => {
    render(<Table columns={['title']} onRowOpen={() => {}} />)
    const button = within(cellOf('A', 0)).getByRole('button', {name: LONG_TITLE})
    expect(button).toHaveClass('truncate')
    expect(button).not.toHaveClass('block')
  })

  it('clamps to the number of lines the field names', () => {
    render(<Table fields={wrapFields(4)} columns={['title']} />)
    expect(within(cellOf('A', 0)).getByText(LONG_TITLE).style.webkitLineClamp).toBe('4')
  })

  it('wraps the text inside the button that opens the row', () => {
    render(<Table fields={wrapFields(3)} columns={['title']} onRowOpen={() => {}} />)
    const button = within(cellOf('A', 0)).getByRole('button', {name: LONG_TITLE})
    expect(button).not.toHaveClass('truncate')
    // A block: an inline button would make its line higher than the text, and the row higher than the tier.
    expect(button).toHaveClass('block', 'whitespace-normal')
    expect(cellOf('A', 0)).toHaveClass('py-[calc((var(--density-row-height)_-_1lh_-_1px)_/_2)]')
    // A short title in the same column is laid out the same way.
    expect(within(cellOf('B', 0)).getByRole('button', {name: 'Order B'})).toHaveClass('block')
    expect(within(button).getByText(LONG_TITLE).style.webkitLineClamp).toBe('3')
  })

  it('wraps in a table with editing in the cell', () => {
    const fields = wrapFields(true).map(field => (field.id === 'title' ? {...field, editable: true} : field))
    render(<Table fields={fields} columns={['title']} onCellCommit={() => {}} />)
    const cell = within(rowOf('A')).getAllByRole('gridcell')[0]!
    expect(cell).not.toHaveClass('truncate')
    expect(within(cell).getByText(LONG_TITLE).style.webkitLineClamp).toBe('2')
  })

  it('shows the whole text on the card of a narrow screen', () => {
    isMobile.value = true
    render(<Table fields={wrapFields(true)} onRowOpen={() => {}} />)
    const button = screen.getByRole('button', {name: LONG_TITLE})
    expect(button).not.toHaveClass('truncate')
    const text = within(button).getByText(LONG_TITLE)
    expect(text).toHaveAttribute('data-lines', 'all')
    expect(text.style.webkitLineClamp).toBe('')
  })

  it('lets a custom cell clamp its own text with FieldValue', () => {
    const fields = wrapFields(3)
    render(<Table fields={fields} columns={['title']} cells={{title: ({field, row}) => <FieldValue field={field} row={row} wrap />}} />)
    expect(within(cellOf('A', 0)).getByText(LONG_TITLE).style.webkitLineClamp).toBe('3')
  })
})

describe('control columns', () => {
  const actions = () => ({primary: {id: 'open', label: 'Open'}, menu: [{id: 'x', label: 'X'}]})
  const widths = () => Array.from(document.querySelectorAll('col')).map(col => col.style.width)

  it('are 40 and 80 px wide with a fine pointer', () => {
    mockPointer(false)
    render(<Table columns={['title']} selection={[]} onSelectionChange={() => {}} rowActions={actions} />)
    expect(widths()).toEqual(['40px', '280px', '', '80px'])
  })

  it('make room for tap targets of 44 px with a coarse pointer', () => {
    mockPointer(true)
    render(<Table columns={['title']} selection={[]} onSelectionChange={() => {}} rowActions={actions} />)
    expect(widths()).toEqual(['44px', '280px', '', '104px'])
  })

  it('give the select cell no padding and the height of a tap target on touch, the actions cell a narrow one', () => {
    render(<Table columns={['title']} selection={[]} onSelectionChange={() => {}} rowActions={actions} />)
    const select = cellOf('A', 0)
    expect(select).toHaveClass('px-0', 'pointer-coarse:h-tap')
    expect(select).not.toHaveClass('px-cell-x')
    const actionCell = rowOf('A').querySelector<HTMLElement>('td:last-child')!
    expect(actionCell).toHaveClass('px-1.5')
    expect(document.querySelector('th[data-column="__select"]')).toHaveClass('px-0')
    expect(document.querySelector('th[data-column="__actions"]')).toHaveClass('px-1.5')
    // A field column keeps the padding of the density tier.
    expect(cellOf('A', 1)).toHaveClass('px-cell-x')
  })

  it('toggle the row with a click anywhere in its select cell, once', async () => {
    const user = userEvent.setup()
    const onSelectionChange = vi.fn()
    render(<Table selection={[]} onSelectionChange={onSelectionChange} />)
    await user.click(cellOf('B', 0))
    expect(onSelectionChange).toHaveBeenCalledTimes(1)
    expect(onSelectionChange).toHaveBeenLastCalledWith(['B'])
    await user.click(within(cellOf('A', 0)).getByRole('checkbox'))
    expect(onSelectionChange).toHaveBeenCalledTimes(2)
    expect(onSelectionChange).toHaveBeenLastCalledWith(['A'])
  })

  it('toggle all rows and the rows of a group through their cells', async () => {
    const user = userEvent.setup()
    const onSelectionChange = vi.fn()
    render(<Table grouping="status" selection={[]} onSelectionChange={onSelectionChange} />)
    await user.click(document.querySelector<HTMLElement>('th[data-column="__select"]')!)
    expect([...onSelectionChange.mock.lastCall![0]].sort()).toEqual(['A', 'B', 'C'])
    await user.click(groupRow('done').querySelector<HTMLElement>('td')!)
    expect([...onSelectionChange.mock.lastCall![0]].sort()).toEqual(['A', 'C'])
    expect(onSelectionChange).toHaveBeenCalledTimes(2)
  })
})

describe('group header', () => {
  const groupProps: Partial<DataTableProps<WorkOrder>> = {
    grouping: 'status',
    groupDescription: ({key, rows: groupRows}) => (key === 'done' ? `${groupRows.length} orders closed this month` : undefined),
    groupSummary: ({key, field}) => (key === 'done' ? <Badge compact>{`${field.label} ok`}</Badge> : null),
  }

  it('shows a description after label and count and describes the header with it', () => {
    render(<Table {...groupProps} />)
    const header = groupRow('done')
    const description = within(header).getByText('2 orders closed this month')
    expect(description).toHaveAttribute('data-slot', 'group-description')
    expect(header).toHaveAccessibleDescription('2 orders closed this month')
    expect(within(header).getByRole('button', {name: 'Collapse group'})).toHaveAccessibleDescription('2 orders closed this month')
    // Label, count, description: in this order.
    const label = within(header).getByText('Done')
    expect(label.compareDocumentPosition(description) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('leaves a group without a description undescribed', () => {
    render(<Table {...groupProps} />)
    const header = groupRow('open')
    expect(header.querySelector('[data-slot="group-description"]')).toBeNull()
    expect(header).not.toHaveAttribute('aria-describedby')
  })

  it('places the passive summary at the end of the label cell, before the sums', () => {
    render(<Table {...groupProps} />)
    const header = groupRow('done')
    const summary = header.querySelector<HTMLElement>('[data-slot="group-summary"]')!
    expect(summary).toHaveTextContent('Status ok')
    const cells = Array.from(header.querySelectorAll('td'))
    const labelCell = summary.closest('td')!
    expect(cells.indexOf(labelCell)).toBe(0)
    // Every sum of the group stands in a later cell.
    expect(cells.slice(1).some(cell => cell.textContent !== '')).toBe(true)
    expect(groupRow('open').querySelector('[data-slot="group-summary"]')).toBeNull()
  })

  it('shows description and summary in the group heading of a narrow screen', () => {
    isMobile.value = true
    render(<Table {...groupProps} />)
    const description = screen.getByText('2 orders closed this month')
    expect(description).toHaveAttribute('data-slot', 'group-description')
    const toggle = screen.getAllByRole('heading', {level: 3}).map(heading => within(heading).getByRole('button')).find(button => button.textContent?.includes('Done'))!
    expect(toggle).toHaveAccessibleDescription('2 orders closed this month')
    expect(document.querySelector('[data-slot="group-summary"]')).toHaveTextContent('Status ok')
  })
})

describe('card list of a narrow screen', () => {
  beforeEach(() => {
    isMobile.value = true
  })

  const cards = () => document.querySelectorAll('[data-key^="row:"]')

  it('renders every card of a short list', () => {
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800)
    render(<Table rows={makeWorkOrders(40)} />)
    expect(cards()).toHaveLength(40)
    expect(document.querySelector('[data-slot="card-window"]')).toBeNull()
  })

  it('renders every card where nothing is laid out', () => {
    render(<Table rows={makeWorkOrders(200)} />)
    expect(cards()).toHaveLength(200)
  })

  it('windows a long list: a bounded number of cards, with spacers for the rest', () => {
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800)
    // Without layout a card measures 0 px; the estimate stands in for every card.
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(300)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({width: 390, height: 300, top: 0, left: 0, right: 390, bottom: 300, x: 0, y: 0, toJSON: () => ({})}))
    render(<Table rows={makeWorkOrders(10_000)} selection={[]} onSelectionChange={() => {}} rowActions={() => ({menu: [{id: 'x', label: 'X'}]})} />)
    const list = document.querySelector<HTMLElement>('[data-slot="card-window"]')!
    expect(list).not.toBeNull()
    expect(cards().length).toBeGreaterThan(0)
    expect(cards().length).toBeLessThan(60)
    expect(parseFloat(list.style.paddingBottom)).toBeGreaterThan(100_000)
    // The frame of a card is the same as in a short list: checkbox and actions.
    const first = cards()[0] as HTMLElement
    expect(within(first).getByRole('checkbox', {name: 'Select row'})).toBeInTheDocument()
    expect(within(first).getByRole('button', {name: 'More actions'})).toBeInTheDocument()
    expect(screen.getByText('10000 rows')).toBeInTheDocument()
  })

  it('keeps the group headings in the window', () => {
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(300)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => ({width: 390, height: 300, top: 0, left: 0, right: 390, bottom: 300, x: 0, y: 0, toJSON: () => ({})}))
    render(<Table rows={makeWorkOrders(2000)} grouping="status" />)
    expect(document.querySelectorAll('[data-key^="group:"]').length).toBeGreaterThan(0)
    expect(screen.getAllByRole('heading', {level: 3})[0]).toHaveTextContent('Open')
    expect(cards().length).toBeLessThan(60)
  })
})

describe('findScrollParent', () => {
  it('finds the nearest ancestor that scrolls and passes one that does not overflow', () => {
    const outer = document.createElement('div')
    const inner = document.createElement('div')
    const list = document.createElement('div')
    outer.style.overflowY = 'auto'
    inner.style.overflowY = 'auto'
    outer.append(inner)
    inner.append(list)
    document.body.append(outer)
    try {
      expect(findScrollParent(list)).toEqual({kind: 'page'})
      vi.spyOn(outer, 'scrollHeight', 'get').mockReturnValue(4000)
      vi.spyOn(outer, 'clientHeight', 'get').mockReturnValue(600)
      // The inner element may scroll but is as high as its content.
      expect(findScrollParent(list)).toEqual({kind: 'element', element: outer})
    } finally {
      outer.remove()
    }
  })
})

describe('numbers and sums', () => {
  const budgetColumn = () => [...document.querySelectorAll<HTMLElement>('thead th')].findIndex(th => th.dataset.column === 'budget')
  const colWidth = () => document.querySelectorAll<HTMLElement>('colgroup col')[budgetColumn()]!.style.width

  it('keeps a number inline in its cell, which aligns it and cuts it off with an ellipsis', () => {
    render(<Table />)
    const cell = cellOf('A', budgetColumn())
    expect(cell).toHaveClass('text-right', 'truncate')
    const value = cell.querySelector('span')!
    expect(value).not.toHaveClass('block')
  })

  it('keeps the sums inline in cells that align them', () => {
    render(<Table grouping="status" />)
    for (const row of [groupRow('done'), document.querySelector<HTMLElement>('tfoot tr')!]) {
      const cell = [...row.querySelectorAll<HTMLElement>('td')].find(td => td.textContent?.startsWith('€'))!
      expect(cell).toHaveClass('text-right', 'truncate')
      expect(cell.querySelector('span')).not.toHaveClass('block')
    }
  })

  it('makes a column with sums at least as wide as its widest sum and the padding of its cells', () => {
    // 20 px per character of the text the probe holds; the padding of a cell is 16 px on either side.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this.dataset.slot === 'sum-probe' ? (this.textContent ?? '').length * 20 : 0
      return {width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0, toJSON: () => ({})} as DOMRect
    })
    render(<Table grouping="status" />)
    const sums = [...document.querySelectorAll<HTMLElement>('tfoot td, tbody tr[data-key^="group:"] td')].filter(td => td.textContent?.startsWith('€'))
    const widest = Math.max(...sums.map(td => (td.textContent ?? '').length))
    expect(widest * 20 + 32).toBeGreaterThan(128)
    expect(Number.parseFloat(colWidth())).toBe(widest * 20 + 32)
  })

  it('measures the sums again when a web font has loaded', async () => {
    // The fallback font is narrower than the web font: 10 px per character before the font arrives, 20 px after.
    let perCharacter = 10
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this.dataset.slot === 'sum-probe' ? (this.textContent ?? '').length * perCharacter : 0
      return {width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0, toJSON: () => ({})} as DOMRect
    })
    const fonts = Object.assign(new EventTarget(), {ready: new Promise<void>(() => {})})
    Object.defineProperty(document, 'fonts', {value: fonts, configurable: true})
    try {
      render(<Table grouping="status" />)
      const sums = [...document.querySelectorAll<HTMLElement>('tfoot td, tbody tr[data-key^="group:"] td')].filter(td => td.textContent?.startsWith('€'))
      const widest = Math.max(...sums.map(td => (td.textContent ?? '').length))
      expect(Number.parseFloat(colWidth())).toBe(Math.max(128, widest * 10 + 32))

      perCharacter = 20
      await act(async () => {
        fonts.dispatchEvent(new Event('loadingdone'))
      })
      expect(Number.parseFloat(colWidth())).toBe(widest * 20 + 32)
    } finally {
      Reflect.deleteProperty(document, 'fonts')
    }
  })
})

describe('focus across pinned cells', () => {
  it('draws the focus ring of a row across its pinned cells, the first one with its outer edge', () => {
    render(<Table selection={[]} onSelectionChange={() => {}} pinned={['title']} grouping="status" />)
    for (const row of [rowOf('A'), groupRow('done')]) {
      expect(row).toHaveClass('group', 'focus-visible:ring-2')
      const [first] = row.querySelectorAll<HTMLElement>('td')
      expect(first!.className).toContain('group-focus-visible:shadow-[inset_2px_0_0_var(--ring),inset_0_2px_0_var(--ring),inset_0_-2px_0_var(--ring)]')
    }
    const title = [...rowOf('A').querySelectorAll<HTMLElement>('td')].find(cell => cell.textContent?.startsWith(LONG_TITLE.slice(0, 10)))!
    expect(title.className).toContain('group-focus-visible:shadow-[inset_0_2px_0_var(--ring),inset_0_-2px_0_var(--ring)]')
  })
})

describe('header that explains its column', () => {
  const explained = workOrderFields.map(field => (field.id === 'owner' ? {...field, sortable: false, description: 'Who carries the order out'} : field))

  it('lets the keyboard and a tap reach the description of a column that does not sort', async () => {
    const user = userEvent.setup()
    render(<Table fields={explained} />)
    const header = document.querySelector<HTMLElement>('th[data-column="owner"]')!
    const trigger = within(header).getByRole('button', {name: 'Owner'})
    await user.click(trigger)
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Who carries the order out')
  })

  it('adds no control to the label of a column that neither sorts nor explains itself', () => {
    const plain = workOrderFields.map(field => (field.id === 'owner' ? {...field, sortable: false} : field))
    render(<Table fields={plain} />)
    expect(within(document.querySelector<HTMLElement>('th[data-column="owner"]')!).queryByRole('button')).toBeNull()
  })
})

describe('group header with a coarse pointer', () => {
  it('toggles the group with a tap anywhere in the header but on its controls', async () => {
    mockPointer(true)
    const user = userEvent.setup()
    const changes: string[][] = []
    render(<Table grouping="status" selection={[]} onSelectionChange={() => {}} onCollapsedGroupsChange={keys => changes.push(keys)} />)
    const header = groupRow('done')
    await user.click(within(header).getByText(/^Done$/))
    expect(changes.at(-1)).toEqual(['done'])
    const count = changes.length
    await user.click(header.querySelector<HTMLElement>('[data-slot="select-cell"]')!)
    await user.click(within(header).getByRole('checkbox'))
    expect(changes).toHaveLength(count)
    // The toggle keeps its name.
    expect(within(header).getByRole('button', {name: 'Expand group'})).toBeInTheDocument()
  })

  it('leaves the header to its toggle with a fine pointer', async () => {
    mockPointer(false)
    const user = userEvent.setup()
    const changes: string[][] = []
    render(<Table grouping="status" onCollapsedGroupsChange={keys => changes.push(keys)} />)
    await user.click(within(groupRow('done')).getByText(/^Done$/))
    expect(changes).toEqual([])
  })
})

describe('sort indicator', () => {
  it('stands outside the label, after a text label and before a number, sorted and unsorted', () => {
    render(<Table sort={[{field: 'title', direction: 'asc'}]} onSortChange={() => {}} />)
    const indicator = (column: string) => document.querySelector<HTMLElement>(`th[data-column="${column}"] [data-slot="sort-indicator"]`)!
    for (const column of ['title', 'due', 'budget']) {
      expect(indicator(column)).toHaveClass('absolute', 'pointer-events-none')
      expect(indicator(column).parentElement).toHaveAttribute('data-slot', 'header-label')
    }
    expect(indicator('title')).toHaveClass('left-full')
    expect(indicator('title')).not.toHaveClass('hover-reveal')
    expect(indicator('due')).toHaveClass('left-full', 'hover-reveal')
    expect(indicator('budget')).toHaveClass('right-full')
  })
})
