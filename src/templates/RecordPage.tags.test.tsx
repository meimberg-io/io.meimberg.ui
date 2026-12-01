import {describe, expect, it} from 'vitest'
import {render, within} from '@testing-library/react'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import type {FieldEntry} from '../lib/form'
import {RecordPage} from './RecordPage'

interface Ticket {
  id: string
  title: string
  note: string
  tags: string[]
  labels: string[]
}

type Values = Omit<Ticket, 'id'>

const fields = defineFields<Ticket>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {id: 'note', label: 'Note', type: 'text', editable: true},
  {
    id: 'tags',
    label: 'Keywords',
    type: 'multiSelect',
    input: 'tags',
    editable: true,
    options: [
      {value: 'offer', label: 'Offer', tint: 'teal'},
      {value: 'relaunch', label: 'Relaunch'},
    ],
  },
  {id: 'labels', label: 'Labels', type: 'multiSelect', input: 'list', editable: true, options: [{value: 'a', label: 'Alpha'}]},
])

const ticket: Ticket = {id: 'T-1', title: 'Prepare the offer', note: 'Two variants', tags: ['offer', 'relaunch'], labels: ['a']}

function Harness({sectionFields, propertyFields, editable = true}: {sectionFields: FieldEntry[]; propertyFields?: FieldEntry[]; editable?: boolean}) {
  const form = useRecordForm<Ticket, Values>({
    fields: editable ? fields : fields.map(field => ({...field, editable: false}) as typeof field),
    record: ticket,
    recordKey: ticket.id,
    save: {mode: 'explicit', submit: () => ({ok: true})},
  })
  return (
    <RecordPage
      form={form}
      title={ticket.title}
      titleField="title"
      sections={[{id: 'details', title: 'Details', fields: sectionFields}]}
      properties={propertyFields === undefined ? undefined : {fields: propertyFields}}
    />
  )
}

const slot = (name: string, root: ParentNode = document) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`)

describe('RecordPage: the tags of a section in the secondary area of its card', () => {
  it('shows a field with input tags as tags in the card\'s secondary area, not as a row', () => {
    render(<Harness sectionFields={['note', 'tags']} />)
    const card = slot('record-section')!.firstElementChild as HTMLElement
    const secondary = slot('card-secondary', card)!
    expect(secondary).toHaveAttribute('data-state', 'open')
    expect(secondary).not.toHaveAttribute('inert')
    const label = secondary.querySelector('[data-slot="record-tags-field"] > span')!
    expect(label).toHaveTextContent('Keywords')
    expect(label).toHaveClass('text-muted-foreground')
    const tags = [...secondary.querySelectorAll('[data-slot="tag"]')].map(tag => tag.textContent)
    expect(tags).toEqual(['Offer', 'Relaunch'])
    expect(secondary.querySelector('[data-slot="tag"]')).toHaveAttribute('data-tint', 'teal')
    // The field stands no more among the rows of the section.
    expect(slot('record-section-body')!.querySelector('[data-slot="tag"]')).toBeNull()
    expect(within(slot('record-section-body')!).queryByText('Keywords')).toBeNull()
  })

  it('offers the dashed tag that adds one while the field is editable, and none while it only reads', () => {
    const {unmount} = render(<Harness sectionFields={['note', 'tags']} />)
    const add = slot('tag-add')!
    expect(add).toHaveClass('border-dashed', 'rounded-full')
    unmount()
    render(<Harness sectionFields={['note', 'tags']} editable={false} />)
    expect(slot('tag-add')).toBeNull()
    expect(slot('card-secondary')!.querySelectorAll('[data-slot="tag"]')).toHaveLength(2)
  })

  it('keeps the secondary area out of a section without a tag field', () => {
    render(<Harness sectionFields={['note', 'labels']} />)
    expect(slot('card-secondary')).toBeNull()
    expect(slot('record-section-body')!.querySelector('[data-slot="field-chip-values"], [data-slot="record-fields"]')).not.toBeNull()
  })

  it('keeps a field that is shown on request among the rows', () => {
    render(<Harness sectionFields={['note', {field: 'tags', collapsed: true}]} />)
    expect(slot('card-secondary')).toBeNull()
  })

  it('takes the tag field of the property column into the secondary area of that card', () => {
    render(<Harness sectionFields={['note']} propertyFields={['labels', 'tags']} />)
    const aside = slot('record-properties')!
    const secondary = slot('card-secondary', aside)!
    expect(secondary.querySelector('[data-slot="record-tags-field"] > span')).toHaveTextContent('Keywords')
    expect(secondary.querySelectorAll('[data-slot="tag"]')).toHaveLength(2)
    expect(slot('record-fields', aside)!.querySelector('[data-slot="tag"]')).toBeNull()
  })

  it('leaves the secondary area closed while no tag field stands: a field with visibleWhen that does not hold shows nothing', () => {
    const hidden = fields.map(field => (field.id === 'tags' ? {...field, visibleWhen: () => false} : field))
    function Hidden() {
      const form = useRecordForm<Ticket, Values>({fields: hidden, record: ticket, recordKey: ticket.id, save: {mode: 'explicit', submit: () => ({ok: true})}})
      return <RecordPage form={form} title={ticket.title} titleField="title" sections={[{id: 'details', title: 'Details', fields: ['note', 'tags']}]} />
    }
    render(<Hidden />)
    expect(slot('card-secondary')).toBeNull()
    expect(document.querySelector('[data-slot="record-tags-field"]')).toBeNull()
  })
})
