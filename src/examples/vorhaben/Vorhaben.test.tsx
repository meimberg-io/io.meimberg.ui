import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {axeFindings} from '../../internal/axe'
import {expectDataOnly, expectNoOwnMechanics, footerCount, listEntries, listGroupLabels, toolbar, toolbarCount} from '../test-support'
import {undertakings} from './data'
import {openTasks} from './fields'
import {Vorhaben} from './Vorhaben'

vi.mock('../../hooks/use-mobile', () => ({useIsMobile: () => false}))

const inFocus = undertakings.filter(undertaking => undertaking.focus)
const active = undertakings.filter(undertaking => undertaking.status === 'active')
const tile = (name: string) => within(document.querySelector<HTMLElement>('[data-slot="intro"]')!).getByRole('button', {name: new RegExp(`^${name}`)})
const groups = () => Array.from(document.querySelectorAll<HTMLElement>('[data-slot="tiles"] [role="group"][aria-labelledby]'))

beforeEach(() => {
  window.localStorage.clear()
})

describe('Vorhaben', () => {
  it('has twelve undertakings, four of them in focus', () => {
    expect(undertakings).toHaveLength(12)
    expect(new Set(undertakings.map(undertaking => undertaking.id)).size).toBe(12)
    expect(inFocus).toHaveLength(4)
  })

  it('shows every undertaking as a tile in two groups, the ones in focus first', () => {
    render(<Vorhaben />)
    expect(screen.getByRole('heading', {level: 1, name: 'Vorhaben'})).toBeInTheDocument()
    expect(document.querySelector('[data-view-type]')).toHaveAttribute('data-view-type', 'tiles')
    expect(listEntries()).toHaveLength(12)
    // The number of matches stands in the toolbar; the footer keeps the sums.
    expect(toolbarCount()).toBe('12 Treffer')
    expect(footerCount()).toBe('')
    expect(document.querySelector('[data-slot="list-footer"]')).toHaveTextContent('Offene Aufgaben')
    expect(listGroupLabels()).toEqual(['Im Fokus', 'Weitere Vorhaben'])
    const [focus, further] = Array.from(document.querySelectorAll<HTMLElement>('[data-slot="group-header"]'))
    expect(focus).toHaveTextContent('Daran wird in diesem Quartal zuerst gearbeitet.')
    expect(focus).toHaveTextContent(`${inFocus.filter(undertaking => undertaking.status === 'active').length} laufen`)
    expect(further).toHaveTextContent('Laufen mit, wenn Zeit bleibt.')
    expect(listEntries(groups()[0]!)).toHaveLength(4)
    for (const undertaking of inFocus) expect(groups()[0]).toHaveTextContent(undertaking.title)
  })

  it('keeps the outline of its headings without a skipped level', async () => {
    render(<Vorhaben />)
    expect(screen.getAllByRole('heading', {level: 2}).map(heading => heading.textContent)).toEqual(['Im Fokus', 'Weitere Vorhaben'])
    expect((await axeFindings(document.body)).filter(finding => finding.id === 'heading-order')).toEqual([])
  })

  it('marks the group in focus with a star before the label of the field and gives it wider tiles', () => {
    render(<Vorhaben />)
    const [focus, further] = groups()
    expect(focus!.querySelector('[data-slot="group-header"] svg')).not.toBeNull()
    expect(within(focus!).getByRole('list').style.gridTemplateColumns).toContain('26rem')
    expect(within(further!).getByRole('list').style.gridTemplateColumns).toContain('19rem')
  })

  it('gives every tile the tone of its status as a bar on its leading edge', () => {
    render(<Vorhaben />)
    const first = listEntries().find(entry => entry.textContent?.includes(active[0]!.title))!
    expect(first).toHaveAttribute('data-tone', 'success')
    expect(first.querySelector('[data-slot="tile-tone"]')).toHaveClass('bg-success')
  })

  it('counts undertakings and open tasks in the header line', () => {
    render(<Vorhaben />)
    const header = screen.getByRole('heading', {level: 1, name: 'Vorhaben'}).parentElement!
    expect(header).toHaveTextContent(`12 Vorhaben · ${undertakings.reduce((total, undertaking) => total + openTasks(undertaking), 0)} offene Aufgaben`)
  })

  it('has one view and therefore no view tabs', () => {
    render(<Vorhaben />)
    expect(screen.queryByRole('tab')).toBeNull()
  })

  it('shows what a tile is made of', () => {
    render(<Vorhaben />)
    const first = listEntries().find(entry => entry.textContent?.includes(inFocus[0]!.title))!
    // Under the page's `h1` the group is an `h2`, so the title of a tile under it is an `h3`.
    expect(within(first).getByRole('heading', {level: 3, name: inFocus[0]!.title})).toBeInTheDocument()
    expect(first).toHaveTextContent(inFocus[0]!.description)
    expect(first).toHaveTextContent('Läuft')
    expect(first).toHaveTextContent('Qualität')
    expect(first).toHaveTextContent(`Hoch: ${inFocus[0]!.tasks.high}`)
    const progress = within(first).getByRole('progressbar', {name: 'Fortschritt'})
    expect(progress).toHaveAttribute('aria-valuenow', String(Math.round(inFocus[0]!.progress * 100)))
    expect(progress).toHaveAttribute('data-slot', 'percent-bar')
    expect(first).toHaveTextContent(`${inFocus[0]!.goals} Ziele`)
  })

  it('filters through a tile of the intro: the tile sets the status filter of the toolbar', async () => {
    const user = userEvent.setup()
    render(<Vorhaben />)
    expect(tile('Läuft')).toHaveTextContent(`Läuft${active.length}`)
    await user.click(tile('Läuft'))
    expect(tile('Läuft')).toHaveAttribute('aria-pressed', 'true')
    expect(listEntries()).toHaveLength(active.length)
    expect(toolbarCount()).toBe(`${active.length} von 12`)
    expect(toolbar().getByRole('button', {name: 'Status: Läuft'})).toBeInTheDocument()
  })

  it('shows every undertaking again through the tile "Alle", which is pressed while no status is filtered', async () => {
    const user = userEvent.setup()
    render(<Vorhaben />)
    expect(tile('Alle')).toHaveAttribute('aria-pressed', 'true')
    await user.click(tile('Läuft'))
    await user.click(tile('Geplant'))
    expect(tile('Alle')).toHaveAttribute('aria-pressed', 'false')
    await user.click(tile('Alle'))
    expect(tile('Alle')).toHaveAttribute('aria-pressed', 'true')
    expect(tile('Läuft')).toHaveAttribute('aria-pressed', 'false')
    expect(listEntries()).toHaveLength(undertakings.length)
    expect(toolbar().queryByRole('button', {name: /^Status: /})).toBeNull()
  })

  it('filters through the second pinned filter of the toolbar', async () => {
    const user = userEvent.setup()
    render(<Vorhaben />)
    await user.click(toolbar().getByRole('button', {name: 'Bereich'}))
    const menu = await screen.findByRole('menu', {name: 'Bereich'})
    await user.click(within(menu).getByRole('menuitemradio', {name: 'Vertrieb'}))
    expect(listEntries()).toHaveLength(undertakings.filter(undertaking => undertaking.context === 'sales').length)
    expect(toolbar().getByRole('button', {name: 'Bereich: Vertrieb'})).toBeInTheDocument()
  })

  it('searches', async () => {
    const user = userEvent.setup()
    render(<Vorhaben />)
    await user.click(toolbar().getByRole('button', {name: 'Suche'}))
    await user.type(screen.getByRole('textbox', {name: 'Vorhaben durchsuchen'}), 'Herbstmesse')
    await waitFor(() => expect(listEntries()).toHaveLength(1))
    expect(toolbarCount()).toBe('1 von 12')
  })

  it('moves a tile into the first group through its menu', async () => {
    const user = userEvent.setup()
    render(<Vorhaben />)
    const other = undertakings.find(undertaking => !undertaking.focus)!
    const entry = listEntries().find(candidate => candidate.textContent?.includes(other.title))!
    await user.click(within(entry).getByRole('button', {name: 'Weitere Aktionen'}))
    await user.click(await screen.findByRole('menuitem', {name: 'In den Fokus nehmen'}))
    expect(listEntries(groups()[0]!)).toHaveLength(5)
    expect(groups()[0]).toHaveTextContent(other.title)
  })

  it('keeps the group in focus with a hint when the last undertaking leaves it', async () => {
    const user = userEvent.setup()
    render(<Vorhaben />)
    for (const undertaking of inFocus) {
      const entry = listEntries().find(candidate => candidate.textContent?.includes(undertaking.title))!
      await user.click(within(entry).getByRole('button', {name: 'Weitere Aktionen'}))
      await user.click(await screen.findByRole('menuitem', {name: 'Aus dem Fokus nehmen'}))
    }
    expect(listGroupLabels()).toEqual(['Im Fokus', 'Weitere Vorhaben'])
    expect(listEntries(groups()[0]!)).toHaveLength(0)
    expect(groups()[0]).toHaveTextContent('Noch kein Vorhaben im Fokus.')
  })

  it('lets the tiles in focus stand out in a grouping other than the focus', async () => {
    const user = userEvent.setup()
    render(<Vorhaben />)
    expect(listEntries().filter(entry => entry.hasAttribute('data-emphasis'))).toHaveLength(0)
    await user.click(screen.getByRole('button', {name: /Anzeige/}))
    const grouping = await screen.findByRole('combobox', {name: 'Gruppierung'})
    await user.click(grouping)
    await user.click(await screen.findByRole('option', {name: 'Keine'}))
    const emphasised = listEntries().filter(entry => entry.hasAttribute('data-emphasis'))
    expect(emphasised).toHaveLength(inFocus.length)
  })

  it('keeps fields, views and data free of React, so a server imports them', () => {
    for (const file of ['fields.ts', 'views.ts', 'data.ts']) expectDataOnly(`src/examples/vorhaben/${file}`)
  })

  it('holds no list mechanics of its own', () => {
    // `items` are the undertakings of the example, which has no server.
    expectNoOwnMechanics('src/examples/vorhaben', 'Vorhaben.tsx', ['items'])
  })
})
