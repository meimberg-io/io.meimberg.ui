import {describe, expect, it} from 'vitest'
import {render, screen, within} from '@testing-library/react'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import type {RecordArea, RecordHistoryEntry, RecordSection} from '../lib/record'
import {RecordPage} from './RecordPage'

interface Item {
  id: string
  title: string
  a: string
  b: string
  c: string
}

type Values = Omit<Item, 'id'>

const fields = defineFields<Item>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {id: 'a', label: 'Alpha', type: 'text', editable: true},
  {id: 'b', label: 'Beta', type: 'text', editable: true},
  {id: 'c', label: 'Gamma', type: 'text', editable: true},
])

const item: Item = {id: 'I-1', title: 'First', a: 'one', b: 'two', c: 'three'}

const NOW = new Date('2026-11-29T12:00:00+01:00')
const entries: RecordHistoryEntry[] = [{id: 'h1', kind: 'message', at: '2026-11-29T09:30:00+01:00', author: {id: 'u1', label: 'Mia'}, text: 'Ordered a drum.'}]

function Harness({sections, areas}: {sections: RecordSection[]; areas?: RecordArea[]}) {
  const form = useRecordForm<Item, Values>({fields, record: item, recordKey: item.id, save: {mode: 'explicit', submit: () => ({ok: true})}})
  return <RecordPage form={form} title={item.title} sections={sections} areas={areas} />
}

const section = (id: string) => document.querySelector<HTMLElement>(`[data-section="${id}"]`)!

describe('RecordPage areas', () => {
  it('renders without areas as before: no area headings', () => {
    const {container} = render(<Harness sections={[{id: 's1', title: 'One', fields: ['a']}]} />)
    expect(container.querySelector('[data-slot="record-area"]')).toBeNull()
    expect(screen.getByRole('heading', {level: 2, name: 'One'})).toBeInTheDocument()
  })

  it('renders an area as a heading with its description, without a card, and its cards below', () => {
    render(
      <Harness
        areas={[{id: 'content', title: 'Content', description: 'What the ticket is about'}, {id: 'data', title: 'Data'}]}
        sections={[
          {id: 's1', area: 'content', title: 'Text', fields: ['a']},
          {id: 's2', area: 'data', title: 'Base', fields: ['b']},
        ]}
      />,
    )
    const area = screen.getByRole('region', {name: 'Content'})
    expect(area).toHaveAttribute('data-area', 'content')
    expect(within(area).getByRole('heading', {level: 2, name: 'Content'})).toBeInTheDocument()
    expect(within(area).getByText('What the ticket is about')).toBeInTheDocument()
    expect(area).not.toHaveClass('surface-card')
    expect(within(area).getByRole('heading', {level: 3, name: 'Text'})).toBeInTheDocument()
    expect(within(area).queryByText('Base')).toBeNull()
    expect(within(area).queryByRole('button')).toBeNull()
    expect(section('s1').compareDocumentPosition(section('s2')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('keeps the rows of twelve columns inside an area without columns', () => {
    render(
      <Harness
        areas={[{id: 'x', title: 'X'}]}
        sections={[
          {id: 's1', area: 'x', title: 'One', width: 'half', fields: ['a']},
          {id: 's2', area: 'x', title: 'Two', width: 'half', fields: ['b']},
        ]}
      />,
    )
    expect(section('s1')).toHaveClass('lg:col-span-6')
    expect(section('s1').parentElement).toHaveClass('lg:grid-cols-12')
  })

  it('sets an area with columns in columns, each section in the one it names, the last card of a column growing', () => {
    render(
      <Harness
        areas={[{id: 'w', title: 'Workflow', columns: ['fill', 'side']}]}
        sections={[
          {id: 's1', area: 'w', title: 'One', column: 1, fields: ['a']},
          {id: 's2', area: 'w', title: 'Two', column: 2, fields: ['b']},
          {id: 's3', area: 'w', title: 'Three', column: 1, fields: ['c']},
          {id: 's4', area: 'w', title: 'Four', fields: ['a']},
        ]}
      />,
    )
    const columns = document.querySelector<HTMLElement>('[data-slot="record-columns"]')!
    expect(columns.style.getPropertyValue('--area-columns')).toBe('minmax(0,1fr) minmax(0,var(--record-side-width))')
    expect(columns).toHaveClass('lg:grid-cols-(--area-columns)', '[--record-side-width:22rem]', 'xl:[--record-side-width:24rem]')
    const column = (index: number) => [...columns.querySelectorAll<HTMLElement>(`[data-column="${index}"] > [data-slot="record-section"]`)].map(element => element.dataset.section)
    expect(column(1)).toEqual(['s1', 's3', 's4'])
    expect(column(2)).toEqual(['s2'])
    expect(section('s4')).toHaveClass('lg:flex-1')
    expect(section('s3')).not.toHaveClass('lg:flex-1')
    expect(section('s2')).toHaveClass('lg:flex-1')
    // Below lg the columns give way and the cards stack in section order.
    expect(columns.querySelector('[data-column="1"]')).toHaveClass('max-lg:contents')
    expect([1, 2, 3, 4].map(index => section(`s${index}`).style.getPropertyValue('--section-order'))).toEqual(['0', '1', '2', '3'])
  })

  it('divides a number of columns equally', () => {
    render(<Harness areas={[{id: 'd', title: 'Data', columns: 3}]} sections={[{id: 's1', area: 'd', title: 'One', fields: ['a']}]} />)
    expect(document.querySelector<HTMLElement>('[data-slot="record-columns"]')!.style.getPropertyValue('--area-columns')).toBe('minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)')
  })

  it('counts areas for tabs: many sections in few areas stay one page', () => {
    const areas: RecordArea[] = [1, 2, 3, 4].map(index => ({id: `a${index}`, title: `Area ${index}`}))
    const sections: RecordSection[] = Array.from({length: 13}, (_, index) => ({id: `s${index}`, area: `a${(index % 4) + 1}`, title: `Card ${index}`, content: `Content ${index}`}))
    render(<Harness areas={areas} sections={sections} />)
    expect(screen.queryByRole('tablist')).toBeNull()
    expect(document.querySelectorAll('[data-slot="record-section"]')).toHaveLength(13)
  })

  it('turns eight areas into tabs labelled by the area, areas with the same label sharing one tab', () => {
    const areas: RecordArea[] = Array.from({length: 8}, (_, index) => ({id: `a${index + 1}`, title: `Area ${index + 1}`, tab: index === 3 ? 'Shared' : index === 1 ? 'Shared' : undefined}))
    const sections: RecordSection[] = areas.map(area => ({id: `s-${area.id}`, area: area.id, title: `Card of ${area.id}`, content: area.id}))
    render(<Harness areas={areas} sections={sections} />)
    const tabs = screen.getAllByRole('tab').map(tab => tab.textContent)
    expect(tabs).toEqual(['Area 1', 'Shared', 'Area 3', 'Area 5', 'Area 6', 'Area 7', 'Area 8'])
    const panel = document.querySelector<HTMLElement>('[data-record-tab="a2"]')!
    expect(within(panel).getAllByRole('region', {hidden: true}).map(region => region.getAttribute('data-area') ?? region.dataset.section)).toEqual(['a2', 's-a2', 'a4', 's-a4'])
  })

  it('throws for a section that names no area of the page', () => {
    const error = console.error
    console.error = () => {}
    try {
      expect(() => render(<Harness areas={[{id: 'x', title: 'X'}]} sections={[{id: 's1', title: 'One', fields: ['a']}]} />)).toThrow('names no area')
    } finally {
      console.error = error
    }
  })
})

describe('RecordPage history as a section', () => {
  it('renders a history section like any other card, with the section title as its heading', () => {
    render(
      <Harness
        areas={[{id: 'log', title: 'Log'}]}
        sections={[{id: 'history', area: 'log', title: 'Historie', history: {entries, timeZone: 'Europe/Berlin', now: () => NOW}}]}
      />,
    )
    const card = screen.getByRole('region', {name: 'Historie'})
    expect(card).toHaveAttribute('data-slot', 'record-history')
    expect(within(card).getByRole('heading', {level: 3, name: 'Historie'})).toBeInTheDocument()
    expect(within(card).getByText('Ordered a drum.')).toBeInTheDocument()
    expect(section('history')).toContainElement(card)
  })

  it('keeps the level 2 heading without areas', () => {
    render(<Harness sections={[{id: 'history', title: 'Historie', history: {entries, timeZone: 'Europe/Berlin', now: () => NOW}}]} />)
    expect(screen.getByRole('heading', {level: 2, name: 'Historie'})).toBeInTheDocument()
  })
})
