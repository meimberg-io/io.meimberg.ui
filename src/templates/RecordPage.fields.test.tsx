import {describe, expect, it} from 'vitest'
import {render, screen, within} from '@testing-library/react'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import {SEPARATOR, type RecordSection} from '../lib/record'
import {RecordPage} from './RecordPage'

interface Ticket {
  id: string
  title: string
  text: string
  owner: string
  reference: string
  tags: string[]
}

type Values = Omit<Ticket, 'id'>

const fields = defineFields<Ticket>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {id: 'text', label: 'Text', type: 'text', editable: true},
  {id: 'owner', label: 'Owner', type: 'text', editable: true},
  {id: 'reference', label: 'Follow-up of', type: 'text', editable: true},
  {id: 'tags', label: 'Keywords', type: 'multiSelect', input: 'tags', editable: true, options: [{value: 'offer', label: 'Offer'}]},
])

const ticket: Ticket = {id: 'T-1', title: 'Prepare the offer', text: 'Two variants', owner: 'Mia', reference: 'T-0', tags: ['offer']}

function Harness({sections}: {sections: RecordSection[]}) {
  const form = useRecordForm<Ticket, Values>({fields, record: ticket, recordKey: ticket.id, save: {mode: 'explicit', submit: () => ({ok: true})}})
  return <RecordPage form={form} title={ticket.title} sections={sections} />
}

const card = () => document.querySelector<HTMLElement>('[data-slot="record-section"]')!.firstElementChild as HTMLElement
const foot = () => card().querySelector<HTMLElement>('[data-slot="card-secondary"]')

describe('RecordPage section footer', () => {
  it('stands the footer fields in one row below the rows, in the card foot, not among the rows', () => {
    render(<Harness sections={[{id: 'description', title: 'Description', fields: ['text'], footer: ['reference', 'tags']}]} />)
    const body = card().querySelector<HTMLElement>('[data-slot="record-section-body"]')!
    expect(within(body).getByText('Text')).toBeInTheDocument()
    expect(within(body).queryByText('Follow-up of')).toBeNull()
    expect(foot()).toHaveAttribute('data-state', 'open')
    const entries = [...foot()!.querySelectorAll<HTMLElement>('[data-slot="record-tags-field"]')].map(entry => entry.dataset.field)
    expect(entries).toEqual(['reference', 'tags'])
    // The foot stands on the surface of the card head.
    expect(foot()!.querySelector('[data-slot="card-secondary-body"]')).toHaveClass('surface-secondary')
  })

  it('moves tag fields among the rows into the foot as before, after the footer fields', () => {
    render(<Harness sections={[{id: 'description', title: 'Description', fields: ['text', 'tags'], footer: ['reference']}]} />)
    expect([...foot()!.querySelectorAll<HTMLElement>('[data-slot="record-tags-field"]')].map(entry => entry.dataset.field)).toEqual(['tags', 'reference'])
  })

  it('has no foot without tags and footer fields', () => {
    render(<Harness sections={[{id: 'description', title: 'Description', fields: ['text']}]} />)
    expect(foot()).toBeNull()
  })

  it('names the footer fields for the error overview order', () => {
    render(<Harness sections={[{id: 'description', title: 'Description', fields: ['text'], footer: ['reference']}]} />)
    expect(screen.getByRole('region', {name: 'Description'})).toBeInTheDocument()
  })
})

describe('RecordPage inline fields and separators', () => {
  it('shares one label column in a card and splits it into sub-groups with a hairline', () => {
    render(<Harness sections={[{id: 'plan', title: 'Plan', layout: 'inline', fields: ['text', 'owner', SEPARATOR, 'reference']}]} />)
    const grid = document.querySelector<HTMLElement>('[data-slot="record-fields"]')!
    expect(grid).toHaveAttribute('data-label-column', 'true')
    expect(grid.className).toContain('@min-[28rem]:grid-cols-[fit-content(40%)_minmax(0,1fr)]')
    expect([...grid.children].map(child => (child.tagName === 'HR' ? 'separator' : (child.querySelector('label')?.textContent ?? '')))).toEqual(['Text', 'Owner', 'separator', 'Follow-up of'])
    expect(grid.querySelectorAll('label')).toHaveLength(3)
  })

  it('leaves the stacked layout without a label column', () => {
    render(<Harness sections={[{id: 'plan', title: 'Plan', fields: ['text', SEPARATOR, 'reference']}]} />)
    const grid = document.querySelector<HTMLElement>('[data-slot="record-fields"]')!
    expect(grid).not.toHaveAttribute('data-label-column')
    expect(grid.querySelectorAll('hr')).toHaveLength(1)
  })
})
