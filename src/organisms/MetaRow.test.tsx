// The meta row (E-08): descriptions instead of elements, one height for every entry, values formatted and toned by
// their field, links through the app's link component, bound fields of the surrounding form as chips or open inputs.

import type {AnchorHTMLAttributes} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {fireEvent, screen, within} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {UiLinkProvider} from '../hooks/link-context'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import {Clock, Mail, Users} from '../particles/icons'
import {Form} from './Form'
import {MetaItems, MetaRow, type MetaItem} from './MetaRow'

type Task = {id: string; due: string | null; budget: number; priority: string; progress: number}

const fields = defineFields<Task>([
  {id: 'due', label: 'Due', type: 'date', tone: (value: string) => (value < '2026-05-01' ? 'destructive' : undefined)},
  {id: 'budget', label: 'Budget', type: 'currency', currency: 'EUR'},
  {id: 'priority', label: 'Priority', type: 'select', editable: true, options: [{value: 'high', label: 'High', tone: 'warning'}, {value: 'low', label: 'Low'}]},
  {id: 'progress', label: 'Progress', type: 'percent', editable: true, input: 'slider'},
])
const due = fields.find(field => field.id === 'due')!
const budget = fields.find(field => field.id === 'budget')!
const task: Task = {id: 't-1', due: '2026-04-20', budget: 1250, priority: 'high', progress: 0.4}

const entries = () => Array.from(document.querySelectorAll<HTMLElement>('[data-slot="meta-item"]'))

describe('MetaRow', () => {
  it('gives every kind of entry the height of the chip family', () => {
    renderWithUi(
      <MetaRow
        items={[
          {kind: 'text', text: 'Updated today', icon: Clock},
          {kind: 'badge', label: 'Active', tone: 'success', dot: true},
          {kind: 'count', count: 4, label: 'Members', icon: Users},
          {kind: 'link', label: 'Source', href: '/source'},
          {kind: 'person', person: {id: 'u-1', label: 'Ana Lima'}},
          {kind: 'mark', label: 'Sales', icon: Users, tone: 'info'},
        ]}
      />,
    )
    expect(entries().map(entry => entry.dataset.kind)).toEqual(['text', 'badge', 'count', 'link', 'person', 'mark'])
    for (const entry of entries()) expect(entry).toHaveClass('h-7', 'items-center')
    const [badge, count, mark] = [1, 2, 5].map(index => entries()[index]!.querySelector<HTMLElement>('.pill')!)
    for (const pill of [badge, count, mark]) expect(pill).toHaveClass('rounded-md')
    expect(badge).toHaveClass('h-7')
    expect(mark).toHaveClass('size-7')
  })

  it('sets the id of an entry as data-id, so an app can mark it', () => {
    renderWithUi(<MetaRow items={[{kind: 'badge', id: 'type', label: 'Invoice'}, {kind: 'text', text: 'One'}]} />)
    expect(entries().map(entry => entry.dataset.id)).toEqual(['type', undefined])
  })

  it('leaves out `false`, `null` and `undefined` and renders nothing without an entry', () => {
    const {container, rerender} = renderWithUi(<MetaRow items={[false, {kind: 'text', text: 'One'}, null, undefined]} />)
    expect(entries()).toHaveLength(1)
    rerender(<MetaRow items={[false, null]} />)
    expect(container.querySelector('[data-slot="meta-row"]')).toBeNull()
  })

  it('formats a value as its field says and colours it with the field’s tone', () => {
    renderWithUi(
      <MetaRow
        items={[
          {kind: 'value', field: due, row: task},
          {kind: 'value', field: budget, row: task},
          {kind: 'value', field: due, row: {...task, due: null}, empty: 'Unscheduled'},
          {kind: 'value', field: due, value: null},
        ]}
      />,
    )
    const [date, amount, empty, nothing] = entries()
    expect(date).toHaveTextContent('04/20/2026')
    expect(date!.firstElementChild).toHaveClass('text-destructive-text')
    expect(amount).toHaveTextContent('€1,250.00')
    expect(empty).toHaveTextContent('Unscheduled')
    expect(nothing).toBeEmptyDOMElement()
  })

  it('names a count by its label, for assistive technology and as a tooltip', () => {
    renderWithUi(<MetaRow items={[{kind: 'count', count: 3, label: 'Open tasks', tone: 'warning', solid: true}]} />)
    const pill = entries()[0]!.querySelector<HTMLElement>('.pill')!
    expect(pill).toHaveTextContent('Open tasks: 3')
    expect(pill).toHaveAttribute('title', 'Open tasks')
    expect(pill).toHaveClass('bg-warning')
  })

  it('renders a link through the link component of the providers, an external one in a new tab, without opening the row', () => {
    const AppLink = (props: AnchorHTMLAttributes<HTMLAnchorElement> & {href: string}) => <a data-app-link="" {...props} />
    const onRowClick = vi.fn()
    renderWithUi(
      <UiLinkProvider linkComponent={AppLink}>
        <div onClick={onRowClick}>
          <MetaRow
            items={[
              {kind: 'link', label: 'Mail', href: '/mail/1'},
              {kind: 'link', label: 'Ticket system', href: 'https://example.com/t/1', external: true},
            ]}
          />
        </div>
      </UiLinkProvider>,
    )
    const mail = screen.getByRole('link', {name: 'Mail'})
    expect(mail).toHaveAttribute('data-app-link')
    expect(mail).not.toHaveAttribute('target')
    const external = screen.getByRole('link', {name: /Ticket system/})
    expect(external).toHaveAttribute('target', '_blank')
    expect(external).toHaveAttribute('rel', 'noopener noreferrer')
    expect(external).toHaveTextContent('opens in a new tab')
    fireEvent.click(mail)
    expect(onRowClick).not.toHaveBeenCalled()
  })

  it('shows a person with the initials when there is no picture, only the picture on request', () => {
    renderWithUi(<MetaRow items={[{kind: 'person', person: {id: 'u-1', label: 'Ana Lima'}}, {kind: 'person', person: {id: 'u-2', label: 'Ben Ott'}, pictureOnly: true}]} />)
    const [ana, ben] = entries()
    expect(ana!.querySelector('[data-initials="AL"]')).not.toBeNull()
    expect(ana).toHaveTextContent('Ana Lima')
    expect(within(ben!).getByText('Ben Ott')).toHaveClass('sr-only')
    expect(ben!.firstElementChild).toHaveAttribute('title', 'Ben Ott')
  })

  it('shows a person round, the shape of a person', () => {
    renderWithUi(<MetaRow items={[{kind: 'person', person: {id: 'u-1', label: 'Ana Lima'}}]} />)
    expect(entries()[0]!.querySelector('.rounded-full')).not.toBeNull()
    expect(entries()[0]!.querySelector('.rounded-md')).toBeNull()
  })

  it('names an origin by the glyph of its kind, its name and its number in monospace, at the height of the chips', () => {
    renderWithUi(<MetaRow items={[{kind: 'origin', label: 'Tickets', icon: Mail, reference: 'T-1042'}, {kind: 'origin', label: 'Mail', icon: Mail}]} />)
    const [ticket, mail] = entries()
    expect(ticket).toHaveAttribute('data-kind', 'origin')
    expect(ticket).toHaveTextContent('Tickets·T-1042')
    expect(within(ticket!).getByText('T-1042')).toHaveClass('font-mono')
    expect(ticket!.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(ticket!.firstElementChild).toHaveClass('h-7', 'rounded-md')
    expect(mail).toHaveTextContent(/^Mail$/)
  })

  it('gives `width` its columns only in a row of a list', () => {
    const items: MetaItem[] = [{kind: 'text', text: 'Today', width: 'sm', align: 'end'}]
    const {rerender} = renderWithUi(<MetaItems items={items} />)
    expect(entries()[0]).not.toHaveClass('@md/entry:w-24')
    rerender(<MetaItems items={items} columns />)
    expect(entries()[0]).toHaveClass('@md/entry:w-24', '@md/entry:justify-end')
  })

  it('puts an entry without `width` before the columns of a wide row of a list, and only there', () => {
    const items: MetaItem[] = [
      {kind: 'text', text: 'Inbox', width: 'md'},
      {kind: 'tags', tags: [{label: 'Alpha'}]},
    ]
    const {rerender} = renderWithUi(<MetaItems items={items} columns />)
    expect(entries()[0]).not.toHaveClass('@md/entry:-order-1')
    expect(entries()[1]).toHaveClass('@md/entry:-order-1')
    rerender(<MetaItems items={items} />)
    expect(entries()[1]).not.toHaveClass('@md/entry:-order-1')
  })

  describe('tags', () => {
    const labelled = defineFields<{id: string; labels: string[]; kind: string}>([
      {
        id: 'labels',
        label: 'Labels',
        type: 'multiSelect',
        input: 'tags',
        options: [
          {value: 'a', label: 'Alpha', tint: 'teal'},
          {value: 'b', label: 'Beta', tint: 'plum'},
          {value: 'c', label: 'Gamma'},
          {value: 'd', label: 'Delta', tint: 'sand'},
        ],
      },
      {id: 'kind', label: 'Kind', type: 'select', options: [{value: 'x', label: 'Quick', tint: 'olive'}, {value: 'y', label: 'Slow', tone: 'warning'}]},
    ])
    const [labelsField, kindField] = labelled
    const record = {id: 'r-1', labels: ['a', 'b', 'c', 'd'], kind: 'x'}

    it('shows the values of a tags field as Tags in the tint of their options and counts the rest', () => {
      renderWithUi(<MetaRow items={[{kind: 'value', field: labelsField!, row: record}]} />)
      const tags = Array.from(document.querySelectorAll('[data-slot="tag"]'))
      expect(tags.map(tag => [tag.textContent, tag.getAttribute('data-tint')])).toEqual([
        ['Alpha', 'teal'],
        ['Beta', 'plum'],
        ['Gamma', null],
      ])
      const rest = document.querySelector('[data-slot="tag-list"] [data-slot="count"]')
      expect(rest).toHaveTextContent('+1')
      expect(rest).toHaveAttribute('title', 'Delta')
    })

    it('shows explicit tags for data without a field, as many as `max` allows', () => {
      renderWithUi(<MetaRow items={[{kind: 'tags', tags: [{label: 'One', tint: 'sky'}, {label: 'Two'}, {label: 'Three'}], max: 2}]} />)
      expect(Array.from(document.querySelectorAll('[data-slot="tag"]')).map(tag => tag.textContent)).toEqual(['One', 'Two'])
      expect(document.querySelector('[data-slot="count"]')).toHaveTextContent('+1')
      expect(entries()[0]).toHaveClass('h-7')
    })

    it('shows nothing for a record without tags and the `empty` text when asked', () => {
      renderWithUi(<MetaRow items={[{kind: 'value', field: labelsField!, row: {...record, labels: []}, empty: 'No labels'}, {kind: 'tags', tags: []}]} />)
      expect(screen.getByText('No labels')).toBeInTheDocument()
      expect(document.querySelectorAll('[data-slot="tag"]')).toHaveLength(0)
    })

    it('leads the text of a select value with a dot in the tint of its option', () => {
      renderWithUi(<MetaRow items={[{kind: 'value', field: kindField!, row: record}]} />)
      expect(entries()[0]!.querySelector('.bg-context-olive')).not.toBeNull()
    })
  })

  describe('a field of the surrounding form', () => {
    function Head({items}: {items: MetaItem[]}) {
      const form = useRecordForm<Task, Task>({fields, record: task, save: {mode: 'explicit', submit: () => undefined}})
      return (
        <Form form={form} aria-label="Task">
          <MetaRow items={items} />
        </Form>
      )
    }

    it('stands as a chip of the chip family, read only on request', () => {
      renderWithUi(<Head items={[{kind: 'field', name: 'priority'}, {kind: 'field', name: 'priority', readOnly: true, id: 'read'}]} />)
      const [editable, read] = entries()
      expect(editable!.querySelector('[data-slot="field-chip"]')).toHaveClass('h-7')
      expect(read!.querySelector('[data-slot="field-chip"]')).toBeNull()
      expect(read!.querySelector('[data-slot="field-chip-value"]')).toHaveTextContent('High')
    })

    it('stands open without its visible label, as wide as `width` says', () => {
      renderWithUi(<Head items={[{kind: 'field', name: 'progress', presentation: 'control', width: 'md'}]} />)
      expect(entries()[0]).toHaveClass('w-32', 'h-7')
      expect(screen.getByRole('slider', {name: 'Progress'})).toBeInTheDocument()
    })
  })
})
