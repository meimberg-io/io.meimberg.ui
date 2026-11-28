import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {expectDataOnly, expectNoOwnMechanics, footerCount, listEntries, listGroupLabels, toolbar} from '../test-support'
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
    expect(footerCount()).toBe('12 Zeilen')
    expect(listGroupLabels()).toEqual(['Im Fokus', 'Weitere Vorhaben'])
    const [focus, further] = Array.from(document.querySelectorAll<HTMLElement>('[data-slot="group-header"]'))
    expect(focus).toHaveTextContent('Daran wird in diesem Quartal zuerst gearbeitet.')
    expect(focus).toHaveTextContent(`${inFocus.filter(undertaking => undertaking.status === 'active').length} laufen`)
    expect(further).toHaveTextContent('Laufen mit, wenn Zeit bleibt.')
    expect(listEntries(groups()[0]!)).toHaveLength(4)
    for (const undertaking of inFocus) expect(groups()[0]).toHaveTextContent(undertaking.title)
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
    // The group is an `h3`, so the title of a tile under it is an `h4`.
    expect(within(first).getByRole('heading', {level: 4, name: inFocus[0]!.title})).toBeInTheDocument()
    expect(first).toHaveTextContent(inFocus[0]!.description)
    expect(first).toHaveTextContent('Läuft')
    expect(first).toHaveTextContent('Qualität')
    expect(first).toHaveTextContent(`Hoch: ${inFocus[0]!.tasks.high}`)
    expect(within(first).getByRole('progressbar')).toHaveAccessibleName(/^Fortschritt/)
    expect(first).toHaveTextContent(`${inFocus[0]!.goals} Ziele`)
  })

  it('filters through a tile of the intro: the tile sets the status filter of the toolbar', async () => {
    const user = userEvent.setup()
    render(<Vorhaben />)
    expect(tile('Läuft')).toHaveTextContent(`Läuft${active.length}`)
    await user.click(tile('Läuft'))
    expect(tile('Läuft')).toHaveAttribute('aria-pressed', 'true')
    expect(listEntries()).toHaveLength(active.length)
    expect(footerCount()).toBe(`${active.length} von 12 Zeilen`)
    expect(toolbar().getByRole('button', {name: 'Status: Läuft'})).toBeInTheDocument()
  })

  it('filters through the second pinned filter of the toolbar', async () => {
    const user = userEvent.setup()
    render(<Vorhaben />)
    await user.click(toolbar().getByRole('button', {name: 'Bereich'}))
    const options = await screen.findByRole('group', {name: 'Bereich'})
    await user.click(within(options).getByRole('checkbox', {name: 'Vertrieb'}))
    expect(listEntries()).toHaveLength(undertakings.filter(undertaking => undertaking.context === 'sales').length)
  })

  it('searches', async () => {
    const user = userEvent.setup()
    render(<Vorhaben />)
    await user.type(toolbar().getByRole('textbox', {name: 'Vorhaben durchsuchen'}), 'Herbstmesse')
    await waitFor(() => expect(listEntries()).toHaveLength(1))
    expect(footerCount()).toBe('1 von 12 Zeilen')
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

  it('keeps fields, views and data free of React, so a server imports them', () => {
    for (const file of ['fields.ts', 'views.ts', 'data.ts']) expectDataOnly(`src/examples/vorhaben/${file}`)
  })

  it('holds no list mechanics of its own', () => {
    // `items` are the undertakings of the example, which has no server.
    expectNoOwnMechanics('src/examples/vorhaben', 'Vorhaben.tsx', ['items'])
  })
})
