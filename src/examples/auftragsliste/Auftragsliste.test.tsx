import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {formatCurrency, formatDuration} from '../../lib/format'
import {expectDataOnly, expectNoOwnMechanics, footerCount, giveVirtualRowsRoom, tableGroupLabels, tableRows, toolbar} from '../test-support'
import {Auftragsliste} from './Auftragsliste'
import {orders} from './data'
import {RUNNING_STATUSES, TYPE_OPTIONS, hoursLeft, type Order} from './fields'

vi.mock('../../hooks/use-mobile', () => ({useIsMobile: () => false}))

const running = orders.filter(order => RUNNING_STATUSES.includes(order.status))
// `toHaveTextContent` reads the text with plain spaces; the formats separate with no-break spaces.
const plain = (text: string) => text.replace(/\s+/g, ' ')
const euro = (value: number) => plain(formatCurrency(value, {locale: 'de-DE', currency: 'EUR', decimals: 0}))
const sum = (rows: Order[], value: (order: Order) => number) => rows.reduce((total, order) => total + value(order), 0)
const header = (column: string) => document.querySelector<HTMLElement>(`thead th[data-column="${column}"]`)!
const rowOf = (order: Order) => tableRows().find(row => row.textContent?.startsWith(order.id))!

beforeEach(() => {
  window.localStorage.clear()
  giveVirtualRowsRoom()
})

describe('Auftragsliste', () => {
  it('has 60 orders, most of them running', () => {
    expect(orders).toHaveLength(60)
    expect(new Set(orders.map(order => order.id)).size).toBe(60)
    expect(running.length).toBeGreaterThan(20)
  })

  it('opens with the running orders, grouped by order type, in the compact density', () => {
    render(<Auftragsliste />)
    expect(screen.getByRole('heading', {level: 1, name: 'Aufträge'})).toBeInTheDocument()
    expect(screen.getByRole('tab', {name: 'Laufende Aufträge'})).toHaveAttribute('aria-selected', 'true')
    expect(tableRows()).toHaveLength(running.length)
    expect(footerCount()).toBe(`${running.length} von 60 Zeilen`)
    expect(tableGroupLabels()).toEqual(TYPE_OPTIONS.filter(option => running.some(order => order.type === option.value)).map(option => option.label))
    expect(document.querySelector('[data-slot="collection-table"]')).toHaveAttribute('data-density', 'compact')
  })

  it('pins number and title and lets the other columns scroll', () => {
    render(<Auftragsliste />)
    expect(header('id')).toHaveStyle({position: 'sticky'})
    expect(header('title')).toHaveStyle({position: 'sticky'})
    expect(header('customer')).not.toHaveStyle({position: 'sticky'})
    expect(header('value')).toBeInTheDocument()
  })

  it('shows sums per group and under the columns', () => {
    render(<Auftragsliste />)
    const sums = document.querySelector<HTMLElement>('tfoot')!
    expect(sums).toHaveTextContent(euro(sum(running, order => order.value)))
    expect(sums).toHaveTextContent(formatDuration(sum(running, order => order.hoursBooked), {locale: 'de-DE'}))
    expect(document.querySelector('[data-slot="list-footer"]')).not.toHaveTextContent(euro(sum(running, order => order.value)))

    const projects = running.filter(order => order.type === 'project')
    const group = document.querySelector<HTMLElement>('tbody > tr[data-state="expanded"]')!
    expect(group).toHaveTextContent('Projekt')
    expect(group).toHaveTextContent(euro(sum(projects, order => order.value)))
  })

  it('colours a value by its threshold', () => {
    render(<Auftragsliste />)
    const overrun = running.find(order => hoursLeft(order) < 0)!
    const inBudget = running.find(order => hoursLeft(order) > 0)!
    const text = (order: Order) => formatDuration(hoursLeft(order), {locale: 'de-DE'})
    const cellOf = (order: Order) => Array.from(rowOf(order).querySelectorAll('td span')).find(cell => cell.textContent === text(order))!
    expect(cellOf(overrun)).toHaveClass('text-destructive')
    expect(cellOf(inBudget)).not.toHaveClass('text-destructive')
  })

  it('applies a view', async () => {
    const user = userEvent.setup()
    render(<Auftragsliste />)
    await user.click(screen.getByRole('tab', {name: 'Alle Aufträge'}))
    expect(tableRows()).toHaveLength(60)
    expect(footerCount()).toBe('60 Zeilen')

    await user.click(screen.getByRole('tab', {name: 'Nicht abgerechnet'}))
    const unbilled = orders.filter(order => order.delivered - order.billed > 0)
    expect(tableRows()).toHaveLength(unbilled.length)
  })

  it('filters through a pinned filter of the toolbar', async () => {
    const user = userEvent.setup()
    render(<Auftragsliste />)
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

  it('keeps fields, views and data free of React, so a server imports them', () => {
    for (const file of ['fields.ts', 'views.ts', 'data.ts']) expectDataOnly(`src/examples/auftragsliste/${file}`)
  })

  it('holds no state and no list mechanics of its own', () => {
    expectNoOwnMechanics('src/examples/auftragsliste', 'Auftragsliste.tsx', [])
  })
})
