import {describe, expect, it} from 'vitest'
import {render, screen, within} from '@testing-library/react'
import {de} from '../i18n/de'
import {UiI18nProvider} from '../i18n/context'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import type {RecordKpi} from '../lib/record'
import {RecordPage} from './RecordPage'

interface Item {
  id: string
  title: string
}

const fields = defineFields<Item>([{id: 'title', label: 'Title', type: 'text', editable: true}])
const item: Item = {id: 'I-1', title: 'First'}

const kpis: RecordKpi[] = [
  {label: 'Todos', value: 5, of: 12, progress: 5 / 12},
  {label: 'Booked', value: '4:30', tone: 'warning'},
]

function Harness({kpis: given, framed = false}: {kpis?: RecordKpi[]; framed?: boolean}) {
  const form = useRecordForm<Item, Omit<Item, 'id'>>({fields, record: item, recordKey: item.id, save: {mode: 'explicit', submit: () => ({ok: true})}})
  return <RecordPage form={form} title={item.title} kpis={given} framedHeader={framed} sections={[{id: 's', title: 'Section', fields: ['title']}]} />
}

describe('RecordPage key figures', () => {
  it('shows them as tiles above the sections without a framed header', () => {
    render(<Harness kpis={kpis} />)
    const zone = document.querySelector<HTMLElement>('[data-slot="kpis"]')!
    expect(zone).toHaveAttribute('data-variant', 'tiles')
    expect(document.querySelector('[data-slot="header-strip"]')).toBeNull()
    const [todos, booked] = [...zone.querySelectorAll<HTMLElement>('[data-slot="kpi"]')]
    expect(todos).toHaveTextContent('Todos')
    expect(todos).toHaveTextContent('5')
    expect(todos).toHaveTextContent('of 12')
    expect(todos.querySelector('[data-slot="bar"], [role="progressbar"], [style*="width"]')).not.toBeNull()
    expect(booked).toHaveTextContent('4:30')
    expect(booked).toHaveAttribute('data-tone', 'warning')
    expect(zone.compareDocumentPosition(screen.getByRole('region', {name: 'Section'})) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('shows them as a strip inside the framed header card, under the identity line, and not as tiles', () => {
    render(<Harness kpis={kpis} framed />)
    const header = document.querySelector<HTMLElement>('[data-framed]')!
    const strip = header.querySelector<HTMLElement>('[data-slot="header-strip"]')!
    expect(strip).toBeInTheDocument()
    const zone = within(strip).getByText('Todos').closest('[data-slot="kpis"]') as HTMLElement
    expect(zone).toHaveAttribute('data-variant', 'strip')
    expect(document.querySelectorAll('[data-slot="kpis"]')).toHaveLength(1)
    expect(header.querySelector('h1')!.compareDocumentPosition(strip) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(within(zone).getByText('of 12')).toBeInTheDocument()
    expect(zone.querySelector('[data-slot="kpi"][data-tone="warning"]')).toHaveTextContent('Booked')
  })

  it('reads the whole in German through the language pack', () => {
    render(
      <UiI18nProvider {...de}>
        <Harness kpis={kpis} framed />
      </UiI18nProvider>,
    )
    expect(screen.getByText('von 12')).toBeInTheDocument()
  })

  it('shows the hint, the trend and the change of a figure as tiles and as a strip', () => {
    const rich: RecordKpi[] = [
      {label: 'Throughput', value: 14, hint: 'done per day', trend: [1, 3, 2, 5], delta: {value: 3, direction: 'up'}, comparison: 'vs. last sprint'},
    ]
    for (const framed of [false, true]) {
      const {unmount} = render(<Harness kpis={rich} framed={framed} />)
      const kpi = document.querySelector<HTMLElement>('[data-slot="kpis"] [data-slot="kpi"]')!
      expect(kpi).toHaveTextContent('done per day')
      expect(kpi.querySelector('[data-slot="sparkline"] path, svg[data-slot="sparkline"] path')).not.toBeNull()
      const delta = kpi.querySelector<HTMLElement>('[data-slot="delta"]')!
      expect(delta).toHaveTextContent('+3')
      expect(delta).toHaveTextContent('vs. last sprint')
      unmount()
    }
  })

  it('takes the comparison of the language pack when a figure names none', () => {
    render(
      <UiI18nProvider {...de}>
        <Harness kpis={[{label: 'Signals', value: 4, delta: {value: -1, direction: 'down'}}]} framed />
      </UiI18nProvider>,
    )
    expect(document.querySelector('[data-slot="delta"]')).toHaveTextContent('vs. letzte Woche')
  })

  it('never edits a figure: no input, no button', () => {
    render(<Harness kpis={kpis} framed />)
    const zone = document.querySelector<HTMLElement>('[data-slot="kpis"]')!
    expect(within(zone).queryByRole('textbox')).toBeNull()
    expect(within(zone).queryByRole('button')).toBeNull()
  })

  it('renders no zone and no strip without figures', () => {
    render(<Harness kpis={[]} framed />)
    expect(document.querySelector('[data-slot="kpis"]')).toBeNull()
    expect(document.querySelector('[data-slot="header-strip"]')).toBeNull()
  })
})
