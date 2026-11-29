import {beforeEach, describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {expectDataOnly, expectNoOwnMechanics, listEntries} from '../test-support'
import {undertakings} from './data'
import {undertakingRecord, undertakingRecords} from './detail-data'
import {countTasks, openHistory, weightedProgress} from './detail-fields'
import {openTasks} from './fields'
import {VorhabenDetail} from './VorhabenDetail'

vi.mock('../../hooks/use-mobile', () => ({useIsMobile: () => false}))

const record = undertakingRecord('v-01')!
const section = (id: string) => document.querySelector<HTMLElement>(`[data-section="${id}"]`)!
const rowOf = (sectionId: string, text: string) => listEntries(section(sectionId)).find(entry => entry.textContent?.includes(text))!

beforeEach(() => {
  window.localStorage.clear()
})

describe('Vorhaben-Detail data', () => {
  it('has a detail for every undertaking that agrees with its tile', () => {
    expect(undertakingRecords).toHaveLength(undertakings.length)
    for (const entry of undertakingRecords) {
      // The objectives give the progress of the tile, and their number is the number of goals on it.
      expect(Math.round(weightedProgress(entry.objectives) * 100), entry.id).toBe(Math.round(entry.progress * 100))
      expect(entry.objectives, entry.id).toHaveLength(entry.goals)
      expect(entry.buckets, entry.id).toHaveLength(entry.lists)
      // Objectives and lists count the same open tasks, the lists priority by priority.
      expect(entry.objectives.reduce((total, objective) => total + objective.open, 0), entry.id).toBe(openTasks(entry))
      for (const priority of ['urgent', 'high', 'normal', 'low'] as const) {
        expect(entry.buckets.reduce((total, bucket) => total + bucket.tasks[priority], 0), `${entry.id} ${priority}`).toBe(entry.tasks[priority])
      }
      for (const objective of entry.objectives) {
        expect(objective.status === 'reached', objective.id).toBe(objective.progress === 1)
        expect(objective.weight, objective.id).toBeGreaterThanOrEqual(1)
        expect(objective.weight, objective.id).toBeLessThanOrEqual(5)
      }
      expect(openHistory(openTasks(entry), entry.opened, entry.done).every(value => value >= 0), entry.id).toBe(true)
    }
    expect(new Set(undertakingRecords.flatMap(entry => [...entry.objectives, ...entry.buckets].map(child => child.id))).size).toBe(
      undertakingRecords.reduce((total, entry) => total + entry.objectives.length + entry.buckets.length, 0),
    )
  })
})

describe('Vorhaben-Detail', () => {
  it('shows back link, header with mark, title, badges and four actions', () => {
    render(<VorhabenDetail />)
    expect(document.querySelector('[data-record-nav="back"]')).toHaveAttribute('href', '/vorhaben')
    expect(screen.getByRole('heading', {level: 1, name: record.title})).toBeInTheDocument()
    // Title block, then the row of the mark and the title block, then the header with its actions.
    const header = screen.getByRole('heading', {level: 1}).parentElement!.parentElement!.parentElement!
    expect(header).toHaveTextContent('Läuft')
    expect(header).toHaveTextContent('Qualität')
    expect(header).toHaveTextContent('Im Fokus')
    expect(header).toHaveTextContent(record.description)
    // The first action is the main button, two more are buttons, the fourth stands in the menu of the header.
    expect(within(header).getByRole('button', {name: 'Erfassen'})).toBeInTheDocument()
    expect(within(header).getByRole('button', {name: 'Bearbeiten'})).toBeInTheDocument()
    expect(within(header).getByRole('button', {name: 'Synchronisieren'})).toBeInTheDocument()
    expect(within(header).queryByRole('button', {name: 'Aufgabe anlegen'})).toBeNull()
  })

  it('shows three KPI tiles', () => {
    render(<VorhabenDetail />)
    const kpis = document.querySelector<HTMLElement>('[data-slot="kpis"]')!
    expect(kpis).toHaveTextContent(`Offene Aufgaben${openTasks(record)}`)
    expect(kpis).toHaveTextContent(`Erledigt${record.done.reduce((total, week) => total + week, 0)}`)
    expect(kpis).toHaveTextContent(`Ziele erreicht1von ${record.objectives.length} Zielen`)
  })

  it('shows the weighted progress with a legend that counts the objectives by status', () => {
    render(<VorhabenDetail />)
    expect(section('progress').querySelector('[data-slot="weighted-progress"]')).toHaveTextContent('45 %')
    const legend = within(section('progress')).getByRole('list', {name: 'Ziele nach Status'})
    expect(legend).toHaveTextContent('Erreicht1')
    expect(legend).toHaveTextContent('Gefährdet2')
    expect(within(section('progress')).getByRole('list', {name: 'Stufen'})).toHaveTextContent('Ein Viertel: erreicht')
  })

  it('shows the objectives and the linked lists as two child collections', () => {
    render(<VorhabenDetail />)
    expect(listEntries(section('objectives'))).toHaveLength(record.objectives.length)
    expect(listEntries(section('buckets'))).toHaveLength(record.buckets.length)

    const risk = rowOf('objectives', 'Risikoanalyse abgeschlossen')
    expect(risk).toHaveTextContent(record.objectives[1]!.description)
    expect(within(risk).getByRole('progressbar')).toHaveAccessibleName(/^Fortschritt 65\s%$/)
    expect(within(risk).getByRole('group', {name: 'Gewichtung 5 von 5'})).toBeInTheDocument()
    expect(risk).toHaveTextContent('4 offene Aufgaben')
    expect(risk).toHaveTextContent('Im Plan')

    const audit = rowOf('buckets', 'Audit-Vorbereitung')
    expect(audit).toHaveTextContent('Aufgabenliste · vor 12 Minuten')
    expect(audit).toHaveTextContent('Dringend: 1')
    expect(section('buckets')).toHaveTextContent(`${record.buckets.reduce((total, bucket) => total + countTasks(bucket.tasks), 0)} offene Aufgaben`)
  })

  it('changes the progress of an objective through its row: the status and the weighted progress follow', async () => {
    const user = userEvent.setup()
    render(<VorhabenDetail />)
    await user.click(within(rowOf('objectives', 'Internes Audit')).getByRole('button', {name: 'Fortschritt ändern'}))
    const dialog = await screen.findByRole('dialog', {name: 'Fortschritt: Internes Audit'})
    const input = within(dialog).getByLabelText('Fortschritt')
    await user.clear(input)
    await user.type(input, '100')
    await user.click(within(dialog).getByRole('button', {name: 'Speichern'}))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(rowOf('objectives', 'Internes Audit')).toHaveTextContent('Erreicht')
    // 12,95 of 29 weighted points become 15,95.
    expect(section('progress').querySelector('[data-slot="weighted-progress"]')).toHaveTextContent('55 %')
  })

  it('refuses a weight outside one to five at its field', async () => {
    const user = userEvent.setup()
    render(<VorhabenDetail />)
    const row = rowOf('objectives', 'Internes Audit')
    await user.click(within(row).getByRole('button', {name: 'Weitere Aktionen'}))
    await user.click(await screen.findByRole('menuitem', {name: 'Gewichtung ändern'}))
    const dialog = await screen.findByRole('dialog', {name: 'Gewichtung: Internes Audit'})
    const input = within(dialog).getByLabelText('Gewichtung')
    await user.clear(input)
    await user.type(input, '7')
    await user.click(within(dialog).getByRole('button', {name: 'Speichern'}))
    expect(await within(dialog).findAllByText('Die Gewichtung ist eine ganze Zahl von 1 bis 5.')).not.toHaveLength(0)
    await user.clear(input)
    await user.type(input, '1')
    await user.click(within(dialog).getByRole('button', {name: 'Speichern'}))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(within(rowOf('objectives', 'Internes Audit')).getByRole('group', {name: 'Gewichtung 1 von 5'})).toBeInTheDocument()
  })

  it('edits the undertaking through the action with input of the header', async () => {
    const user = userEvent.setup()
    render(<VorhabenDetail />)
    await user.click(screen.getByRole('button', {name: 'Bearbeiten'}))
    const dialog = await screen.findByRole('dialog', {name: 'Vorhaben bearbeiten'})
    const title = within(dialog).getByLabelText('Titel')
    await user.clear(title)
    await user.type(title, 'Audit Informationssicherheit')
    await user.click(within(dialog).getByRole('button', {name: 'Speichern'}))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByRole('heading', {level: 1, name: 'Audit Informationssicherheit'})).toBeInTheDocument()
  })

  it('synchronises a linked list from its row', async () => {
    const user = userEvent.setup()
    render(<VorhabenDetail />)
    await user.click(within(rowOf('buckets', 'Schulungsplanung')).getByRole('button', {name: 'Abgleichen'}))
    await waitFor(() => expect(rowOf('buckets', 'Schulungsplanung')).toHaveTextContent('Board · gerade eben'))
  })

  it('goes back to the list through its back link', async () => {
    const user = userEvent.setup()
    const back = vi.fn()
    render(<VorhabenDetail back={{label: 'Vorhaben', onClick: back}} />)
    await user.click(document.querySelector<HTMLElement>('[data-record-nav="back"]')!)
    expect(back).toHaveBeenCalled()
  })

  it('keeps fields and data free of React, so a server imports them', () => {
    for (const file of ['detail-fields.ts', 'detail-data.ts']) expectDataOnly(`src/examples/vorhaben/${file}`)
  })

  it('holds no list, form or saving mechanics of its own', () => {
    // `record` is the undertaking as the server of the example keeps it.
    expectNoOwnMechanics('src/examples/vorhaben', 'VorhabenDetail.tsx', ['record'])
  })
})
