import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {formatCurrency, formatDuration, formatPercent} from '../../lib/format'
import {CURRENT_USER} from '../directory'
import {expectDataOnly, expectNoOwnMechanics, footerCount, tableGroupLabels, tableRows, toolbar} from '../test-support'
import {Auftragsliste} from './Auftragsliste'
import {orders} from './data'
import {RUNNING_STATUSES, TYPE_OPTIONS, hoursLeft, productivity, productivityOf, type Order} from './fields'

vi.mock('../../hooks/use-mobile', () => ({useIsMobile: () => false}))

const running = orders.filter(order => RUNNING_STATUSES.includes(order.status))
const mine = running.filter(order => order.owner.id === CURRENT_USER.id)
// `toHaveTextContent` reads the text with plain spaces; the formats separate with no-break spaces.
const plain = (text: string) => text.replace(/\s+/g, ' ')
const euro = (value: number) => plain(formatCurrency(value, {locale: 'de-DE', currency: 'EUR', decimals: 0}))
const percent = (value: number) => plain(formatPercent(value, {locale: 'de-DE'}))
const sum = (rows: Order[], value: (order: Order) => number) => rows.reduce((total, order) => total + value(order), 0)
const header = (column: string) => document.querySelector<HTMLElement>(`thead th[data-column="${column}"]`)!
const rowOf = (order: Order) => tableRows().find(row => row.textContent?.includes(order.id))!
const cell = (row: HTMLElement, column: string) => row.children[Array.from(header(column).parentElement!.children).indexOf(header(column))] as HTMLElement
const toneOf = (element: HTMLElement) => /text-(destructive|warning|success)/.exec(element.innerHTML)?.[1]

beforeEach(() => {
  window.localStorage.clear()
})

/** The tab of a view; its name ends with the number of its rows and, when its state was changed, says so. */
const viewTab = (label: string, changed = false) => screen.getByRole('tab', {name: new RegExp(`^${label}, \\d+ Zeilen?${changed ? ', geändert' : ''}$`)})

describe('Auftragsliste', () => {
  it('has 60 orders, most of them running and a share of them the signed-in user\'s', () => {
    expect(orders).toHaveLength(60)
    expect(new Set(orders.map(order => order.id)).size).toBe(60)
    expect(running.length).toBeGreaterThan(20)
    expect(mine.length).toBeGreaterThan(5)
  })

  it('opens with my running orders, grouped by order type, in the compact density', () => {
    render(<Auftragsliste />)
    expect(screen.getByRole('heading', {level: 1, name: 'Aufträge'})).toBeInTheDocument()
    expect(viewTab('Meine laufenden')).toHaveAttribute('aria-selected', 'true')
    expect(tableRows()).toHaveLength(mine.length)
    expect(footerCount()).toBe(`${mine.length} von 60 Zeilen`)
    expect(tableGroupLabels()).toEqual(TYPE_OPTIONS.filter(option => mine.some(order => order.type === option.value)).map(option => option.label))
    expect(document.querySelector('[data-slot="collection-table"]')).toHaveAttribute('data-density', 'compact')
    // The pinned control shows the condition, so the filter row does not repeat it.
    expect(toolbar().getByRole('button', {name: 'Verantwortlich: Ich'})).toBeInTheDocument()
    expect(document.querySelector('[data-slot="filter-row"]')?.textContent ?? '').not.toContain('Verantwortlich')
  })

  it('pins the number and shows short labels with the full label as the name of the column', () => {
    render(<Auftragsliste />)
    expect(header('id')).toHaveStyle({position: 'sticky'})
    expect(header('customer')).not.toHaveStyle({position: 'sticky'})
    expect(header('productivity')).toHaveTextContent('Produktiv.')
    expect(screen.getByRole('columnheader', {name: /Produktivität/})).toBe(header('productivity'))
    expect(header('type')).toBeNull()
  })

  it('shows sums per group and under the columns, a quota as the ratio of its sums', () => {
    render(<Auftragsliste />)
    const sums = document.querySelector<HTMLElement>('tfoot')!
    expect(sums).toHaveTextContent(euro(sum(mine, order => order.value)))
    expect(sums).toHaveTextContent(formatDuration(sum(mine, order => order.hoursBooked), {locale: 'de-DE', display: 'units'}))
    expect(sums).toHaveTextContent(percent(productivityOf(mine)!))
    expect(document.querySelector('[data-slot="list-footer"]')).not.toHaveTextContent(euro(sum(mine, order => order.value)))

    const first = TYPE_OPTIONS.find(option => mine.some(order => order.type === option.value))!
    const ofType = mine.filter(order => order.type === first.value)
    const group = document.querySelector<HTMLElement>('tbody > tr[data-state="expanded"]')!
    expect(group).toHaveTextContent(first.label)
    expect(group).toHaveTextContent(euro(sum(ofType, order => order.value)))
  })

  it('colours a value against its limit and a quota against the target of its row', async () => {
    const user = userEvent.setup()
    render(<Auftragsliste />)
    await user.click(viewTab('Alle laufenden'))

    const overrun = running.find(order => hoursLeft(order) < 0)!
    const inBudget = running.find(order => hoursLeft(order) > 0)!
    expect(toneOf(cell(rowOf(overrun), 'hoursLeft'))).toBe('destructive')
    expect(toneOf(cell(rowOf(inBudget), 'hoursLeft'))).toBeUndefined()

    const reached = (order: Order) => productivity(order)
    const met = running.find(order => reached(order) !== null && reached(order)! >= order.target)!
    const missed = running.find(order => reached(order) !== null && reached(order)! < order.target * 0.9)!
    expect(toneOf(cell(rowOf(met), 'productivity'))).toBe('success')
    expect(toneOf(cell(rowOf(missed), 'productivity'))).toBe('destructive')
  })

  it('applies a view', async () => {
    const user = userEvent.setup()
    render(<Auftragsliste />)
    await user.click(viewTab('Alle Aufträge'))
    expect(tableRows()).toHaveLength(60)
    expect(footerCount()).toBe('60 Zeilen')

    await user.click(viewTab('Nicht abgerechnet'))
    expect(tableRows()).toHaveLength(orders.filter(order => order.delivered - order.billed > 0).length)
  })

  it('filters through a pinned filter of the toolbar', async () => {
    const user = userEvent.setup()
    render(<Auftragsliste />)
    await user.click(viewTab('Alle laufenden'))
    await user.click(toolbar().getByRole('button', {name: 'Auftragsart'}))
    const options = await screen.findByRole('group', {name: 'Auftragsart'})
    await user.click(within(options).getByRole('checkbox', {name: 'Wartung'}))
    const maintenance = running.filter(order => order.type === 'maintenance')
    expect(maintenance.length).toBeGreaterThan(0)
    expect(tableRows()).toHaveLength(maintenance.length)
    expect(tableGroupLabels()).toEqual(['Wartung'])
  })

  it('offers one direct action and the jumps to related lists in the menu', async () => {
    const user = userEvent.setup()
    render(<Auftragsliste />)
    const row = tableRows()[0]!
    expect(within(row).getByRole('button', {name: 'Positionen'})).toBeInTheDocument()
    await user.click(within(row).getByRole('button', {name: 'Weitere Aktionen'}))
    const menu = await screen.findByRole('menu')
    for (const name of ['Tickets anzeigen', 'Zeitbuchungen der letzten 14 Tage', 'Auswertung öffnen', /^Abrechnung anlegen/]) {
      expect(within(menu).getByRole('menuitem', {name})).toBeInTheDocument()
    }
  })

  it('opens an order also from its number', async () => {
    const user = userEvent.setup()
    render(<Auftragsliste />)
    const order = mine[0]!
    await user.click(within(cell(rowOf(order), 'id')).getByRole('button', {name: new RegExp(order.id)}))
    expect(await screen.findByText(`Hier öffnet ${order.id}: ${order.title}`)).toBeInTheDocument()
  })

  it('leaves hours of 0 empty and keeps them in the sums', async () => {
    const user = userEvent.setup()
    render(<Auftragsliste />)
    await user.click(viewTab('Alle Aufträge'))
    const unbooked = orders.find(order => order.hoursBooked === 0)!
    expect(cell(rowOf(unbooked), 'hoursBooked')).toBeEmptyDOMElement()
    const booked = orders.find(order => order.hoursBooked > 0)!
    expect(cell(rowOf(booked), 'hoursBooked')).toHaveTextContent(formatDuration(booked.hoursBooked, {locale: 'de-DE'}))
    expect(document.querySelector('tfoot')).toHaveTextContent(formatDuration(sum(orders, order => order.hoursBooked), {locale: 'de-DE', display: 'units'}))
  })

  it('tints the column of the hours left', () => {
    render(<Auftragsliste />)
    expect(header('hoursLeft')).toHaveAttribute('data-emphasis', 'true')
    expect(cell(tableRows()[0]!, 'hoursLeft')).toHaveAttribute('data-emphasis', 'true')
    expect(header('hoursBooked')).not.toHaveAttribute('data-emphasis')
  })

  it('offers a search in the column choice of its 22 columns', async () => {
    const user = userEvent.setup()
    render(<Auftragsliste />)
    await user.click(within(document.querySelector<HTMLElement>('[data-slot="view-bar"]')!).getByRole('button', {name: 'Anzeige'}))
    const dialog = await screen.findByRole('dialog', {name: 'Anzeige'})
    await user.type(within(dialog).getByRole('textbox', {name: 'Spalten durchsuchen…'}), 'stunden')
    const columns = within(within(dialog).getByRole('group', {name: 'Spalten'})).getAllByRole('checkbox')
    expect(columns.map(box => box.closest('label')?.textContent)).toEqual([
      'Stunden verkauft',
      'Stunden verplant',
      'Stunden Rest',
      'Stunden gebucht',
      'Stunden unverplant',
      'Stunden fakturiert',
    ])
  })

  it('keeps fields, views and data free of React, so a server imports them', () => {
    for (const file of ['fields.ts', 'views.ts', 'data.ts']) expectDataOnly(`src/examples/auftragsliste/${file}`)
  })

  it('holds no state and no list mechanics of its own', () => {
    expectNoOwnMechanics('src/examples/auftragsliste', 'Auftragsliste.tsx', [])
  })

  it('shows the delivered share under the number as the thin bar of the library, passive beside the number', () => {
    render(<Auftragsliste />)
    const bar = tableRows()[0]!.querySelector('[data-slot="percent-bar"]')
    expect(bar).toHaveAttribute('data-size', 'sm')
    expect(bar).not.toHaveAttribute('role')
    expect(screen.queryByRole('progressbar')).toBeNull()
  })
})
