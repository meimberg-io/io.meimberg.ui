import {readFileSync, readdirSync} from 'node:fs'
import path from 'node:path'
import {describe, expect, it, vi} from 'vitest'
import {fireEvent, render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {formatCurrency} from '../../lib/format'
import {orders} from '../auftragsliste/data'
import {expectDataOnly, expectNoOwnMechanics} from '../test-support'
import {Auftrag} from './Auftrag'
import {ORDER_ID, listIds, order, orderWithFaultyPositions} from './data'
import {positionsHours, positionsValue} from './fields'

vi.mock('../../hooks/use-mobile', () => ({useIsMobile: () => false}))

// `toHaveTextContent` reads the text with plain spaces; the formats separate with no-break spaces.
const plain = (text: string) => text.replace(/\s+/g, ' ')
const euro = (value: number, decimals = 2) => plain(formatCurrency(value, {locale: 'de-DE', currency: 'EUR', decimals}))
const tile = (label: string) => screen.getByText(label, {selector: '[data-slot="kpi"] *'}).closest<HTMLElement>('[data-slot="kpi"]')!
// The table of positions is a grid, since its cells are edited.
const positionsTable = () => screen.getByRole('grid', {name: 'Positionen'})
const positionRows = () => Array.from(positionsTable().querySelectorAll<HTMLElement>('tbody > tr[data-key]'))
const save = () => fireEvent.keyDown(window, {key: 's', ctrlKey: true})

describe('Auftrag', () => {
  it('is the order of the order list, its positions adding up to the value and the sold hours', () => {
    const listed = orders.find(entry => entry.id === ORDER_ID)!
    expect(order.value).toBe(listed.value)
    expect(positionsValue(order.positions)).toBe(listed.value)
    expect(positionsHours(order.positions)).toBe(listed.hoursSold)
    expect(listIds).toContain(ORDER_ID)
  })

  it('shows back, paging, number, title, status and the actions in the header', () => {
    render(<Auftrag />)
    const heading = screen.getByRole('heading', {level: 1})
    expect(heading).toHaveTextContent(ORDER_ID)
    expect(heading).toHaveTextContent(order.title)
    expect(document.querySelector('[data-slot="meta"]')).toHaveTextContent('In Arbeit')
    const navigation = within(document.querySelector<HTMLElement>('[data-slot="record-navigation"]')!)
    expect(navigation.getByRole('link', {name: /Aufträge/})).toHaveAttribute('href', '/auftraege')
    expect(navigation.getByRole('link', {name: 'Nächster'})).toHaveAttribute('href', `/auftraege/${listIds[listIds.indexOf(ORDER_ID) + 1]}`)
    expect(document.querySelector('[data-slot="paging"]')).toHaveTextContent(`${listIds.indexOf(ORDER_ID) + 1} / ${listIds.length}`)
    expect(screen.getByRole('button', {name: 'Abrechnung anlegen'})).toBeInTheDocument()
  })

  it('shows the key figures of the order, coloured by their thresholds', () => {
    render(<Auftrag />)
    expect(tile('Stunden verplant')).toHaveTextContent('264:00')
    expect(tile('Stunden verplant')).toHaveTextContent('von 240:00 verkauft')
    // More is planned than sold.
    expect(tile('Stunden verplant')).toHaveAttribute('data-tone', 'warning')
    expect(tile('Stunden gebucht')).toHaveTextContent('96:00')
    expect(tile('Stunden Rest')).toHaveTextContent('144:00')
    expect(tile('Stunden Rest')).toHaveAttribute('data-tone', 'neutral')
    expect(tile('Auftragswert')).toHaveTextContent(euro(32400, 0))
    expect(tile('Auslastung')).toHaveTextContent('40 %')
    expect(tile('Auslastung')).toHaveAttribute('data-tone', 'neutral')
  })

  it('shows the order data in the property column beside the sections, the positions below both, and the history', () => {
    render(<Auftrag />)
    for (const title of ['Kunde', 'Vertrag', 'Positionen']) expect(screen.getByRole('heading', {name: title})).toBeInTheDocument()
    const section = (id: string) => within(document.querySelector<HTMLElement>(`[data-section="${id}"]`)!)
    const properties = within(screen.getByRole('complementary', {name: 'Auftragsdaten'}))
    for (const label of ['Auftragsart', 'Verantwortlich', 'Beauftragt am', 'Beginn', 'Ende']) expect(properties.getByText(label)).toBeInTheDocument()
    expect(section('customer').getByText('Ansprechpartner')).toBeInTheDocument()
    expect(section('contract').getByText('Zahlungsziel')).toBeInTheDocument()
    // Below the main area and the property column, over the whole width of the page.
    const positions = document.querySelector<HTMLElement>('[data-section="positions"]')!
    expect(screen.getByRole('complementary', {name: 'Auftragsdaten'}).contains(positions)).toBe(false)
    expect(document.querySelector('[data-section="customer"]')!.compareDocumentPosition(positions) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByText('Aus dem Angebot angelegt')).toBeInTheDocument()
  })

  it('shows the positions numbered, with their count and sum in the footer', () => {
    render(<Auftrag />)
    expect(positionRows()).toHaveLength(4)
    expect(positionRows().map(row => row.querySelector('td')?.textContent)).toEqual(['1', '2', '3', '4'])
    const footer = positionsTable().querySelector('tfoot')!
    expect(footer).toHaveTextContent('4 Positionen')
    expect(footer).toHaveTextContent(euro(32400))
  })

  it('moves a position down with Alt+Arrow down and saves the new order with the record', async () => {
    const user = userEvent.setup()
    render(<Auftrag />)
    const [first, second] = order.positions
    const title = (row: HTMLElement) => row.textContent ?? ''
    positionRows()[0]!.focus()
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}')
    await waitFor(() => expect(title(positionRows()[0]!)).toContain(second!.title))
    expect(title(positionRows()[1]!)).toContain(first!.title)
    const bar = screen.getByRole('region', {name: 'Ungespeicherte Änderungen'})
    await user.click(within(bar).getByRole('button', {name: 'Speichern'}))
    await waitFor(() => expect(screen.queryByRole('region', {name: 'Ungespeicherte Änderungen'})).not.toBeInTheDocument(), {timeout: 3000})
    expect(title(positionRows()[0]!)).toContain(second!.title)
  })

  it('saves a deleted position with the record and takes the new value into the key figures', async () => {
    const user = userEvent.setup()
    render(<Auftrag />)
    expect(screen.queryByRole('region', {name: 'Ungespeicherte Änderungen'})).not.toBeInTheDocument()

    await user.click(within(positionRows()[3]!).getByRole('button', {name: 'Weitere Aktionen'}))
    await user.click(await screen.findByRole('menuitem', {name: 'Position löschen'}))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', {name: 'Löschen'}))
    expect(positionRows()).toHaveLength(3)
    expect(positionsTable().querySelector('tfoot')).toHaveTextContent(euro(32400 - 24 * 135))
    // The figures are those of the stored order until it is saved.
    expect(tile('Auftragswert')).toHaveTextContent(euro(32400, 0))

    const bar = screen.getByRole('region', {name: 'Ungespeicherte Änderungen'})
    await user.click(within(bar).getByRole('button', {name: 'Speichern'}))
    await waitFor(() => expect(tile('Auftragswert')).toHaveTextContent(euro(32400 - 24 * 135, 0)), {timeout: 3000})
    expect(tile('Stunden verplant')).toHaveTextContent('von 216:00 verkauft')
    expect(screen.queryByRole('region', {name: 'Ungespeicherte Änderungen'})).not.toBeInTheDocument()
  })

  it('refuses positions without a quantity, with a negative price or without a name, and names their rows', async () => {
    render(<Auftrag record={orderWithFaultyPositions} />)
    save()
    const summary = await screen.findByRole('alert')
    expect(summary).toHaveTextContent('3 Angaben prüfen')
    expect(within(summary).getByRole('button', {name: /Umsetzung Händlerbereich und Bestellstrecke · Menge/})).toBeInTheDocument()
    expect(within(summary).getByRole('button', {name: /Test, Abnahme und Einführung · Einzelpreis/})).toBeInTheDocument()
    expect(within(summary).getByRole('button', {name: /Position 4 · Leistung/})).toBeInTheDocument()

    const rowErrors = document.querySelector<HTMLElement>('[data-slot="row-errors"]')!
    expect(rowErrors).toHaveTextContent('Umsetzung Händlerbereich und Bestellstrecke · Menge: Die Menge muss größer als 0 sein')
    expect(rowErrors).toHaveTextContent('Test, Abnahme und Einführung · Einzelpreis: Der Einzelpreis darf nicht negativ sein')
    expect(rowErrors).toHaveTextContent('Position 4 · Leistung: Benenne die Leistung')
    expect(positionRows()[1]!.querySelector('[data-invalid]')).not.toBeNull()
  })

  it('shows what the server refuses at the row it means', async () => {
    const belowRate = {...order, positions: order.positions.map((position, index) => (index === 0 ? {...position, price: 80} : position))}
    render(<Auftrag record={belowRate} />)
    save()
    const summary = await screen.findByRole('alert', {}, {timeout: 3000})
    expect(summary).toHaveTextContent('Der Auftrag wurde nicht gespeichert.')
    expect(within(summary).getByRole('button', {name: /Konzeption und Abstimmung der neuen Oberfläche · Einzelpreis/})).toBeInTheDocument()
    expect(document.querySelector('[data-slot="row-errors"]')).toHaveTextContent('Unter dem Mindestsatz von 95 € je Stunde')
  })

  it('asks for the day before it closes the order, apart from the form of the record', async () => {
    const user = userEvent.setup()
    render(<Auftrag />)
    await user.click(screen.getByRole('button', {name: 'Abschließen'}))
    const dialog = await screen.findByRole('dialog', {name: 'Auftrag abschließen'})
    expect(within(dialog).getByText('Abgeschlossen am')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', {name: 'Abschließen'}))
    expect(await screen.findByText(`${ORDER_ID} ist abgeschlossen.`, {}, {timeout: 3000})).toBeInTheDocument()
    expect(screen.queryByRole('region', {name: 'Ungespeicherte Änderungen'})).not.toBeInTheDocument()
  })

  it('keeps fields, data, schema and the server action free of React, so a server imports them', () => {
    for (const file of ['fields.ts', 'data.ts', 'schema.ts', 'server.ts']) expectDataOnly(`src/examples/auftrag/${file}`)
  })

  it('holds no state and no form mechanics of its own', () => {
    expectNoOwnMechanics('src/examples/auftrag', 'Auftrag.tsx', [])
    // The form state is the library's: no file of the example reaches into react-hook-form.
    for (const file of readdirSync('src/examples/auftrag').filter(name => !name.endsWith('.test.tsx'))) {
      expect(readFileSync(path.join('src/examples/auftrag', file), 'utf8'), file).not.toMatch(/react-hook-form|\.methods\b/)
    }
  })
})
