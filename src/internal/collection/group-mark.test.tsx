// The mark before the label of a group header (E-08): table, row list and tiles show the icon or the dot of the
// option, or the picture of a person, by themselves; a group of any other value has none.

import type {ReactNode} from 'react'
import {describe, expect, it} from 'vitest'
import {render, screen} from '@testing-library/react'
import {defineFields, type FieldReference} from '../../lib/fields'
import {CollectionList} from '../../organisms/CollectionList'
import {CollectionTable} from '../../organisms/CollectionTable'
import {CollectionTiles} from '../../organisms/CollectionTiles'
import {Flame, Snowflake} from '../../particles/icons'
import {TicketCollection, ticketFields, tickets, type Ticket} from '../record-list/test-harness'
import {groupMarkOf, groupPressureOf} from './group-mark'

type Owned = Ticket & {owner: FieldReference | null; contact: FieldReference | null; heat: 'hot' | 'cold'}

const people: FieldReference[] = [
  {id: 'u-1', label: 'Ana Lima'},
  {id: 'u-2', label: 'Ben Ott', imageUrl: 'https://example.com/ben.png'},
]

const fields = defineFields<Owned>([
  ...(ticketFields as never[]),
  {
    id: 'heat',
    label: 'Heat',
    type: 'select',
    options: [
      {value: 'hot', label: 'Hot', icon: Flame, tone: 'destructive'},
      {value: 'cold', label: 'Cold', icon: Snowflake},
    ],
  },
  {id: 'owner', label: 'Owner', type: 'person', options: people},
  {id: 'contact', label: 'Contact', type: 'reference', options: people},
])
const field = (id: string) => fields.find(entry => entry.id === id)!

const rows: Owned[] = tickets.map((ticket, index) => ({...ticket, heat: index % 2 === 0 ? 'hot' : 'cold', owner: people[index % 2]!, contact: people[index % 2]!}))

const marks = () => Array.from(document.querySelectorAll<HTMLElement>('[data-slot="group-mark"]'))

describe('groupMarkOf', () => {
  it('takes icon and tone of an option, the dot of a tone alone, nothing for a plain option', () => {
    expect(groupMarkOf(field('heat'), 'hot')).toEqual({icon: Flame, tone: 'destructive'})
    expect(groupMarkOf(field('heat'), 'cold')).toEqual({icon: Snowflake, tone: undefined})
    const [status] = defineFields<Owned>([{id: 'status', label: 'Status', type: 'select', options: [{value: 'new', label: 'New', tone: 'info'}, {value: 'done', label: 'Done'}]}])
    expect(groupMarkOf(status!, 'new')).toEqual({icon: undefined, tone: 'info'})
    expect(groupMarkOf(status!, 'done')).toBeUndefined()
  })

  it('takes the picture of a person always, that of a reference only when it has one', () => {
    expect(groupMarkOf(field('owner'), 'u-1')).toEqual({person: people[0]})
    expect(groupMarkOf(field('contact'), 'u-1')).toBeUndefined()
    expect(groupMarkOf(field('contact'), 'u-2')).toEqual({person: people[1]})
  })

  it('has no mark for the group without a value, an unknown key or another field type', () => {
    expect(groupMarkOf(field('heat'), '')).toBeUndefined()
    expect(groupMarkOf(field('heat'), 'warm')).toBeUndefined()
    expect(groupMarkOf(field('title'), 'Renew licence')).toBeUndefined()
  })
})

describe('the group header', () => {
  const grouped = (grouping: string, content: ReactNode) =>
    render(
      <TicketCollection options={{fields: fields as never, rows: rows as never, defaults: {grouping}}}>
        {content}
      </TicketCollection>,
    )

  it('shows the icon of the option before the label in the row list, the tiles and the table', () => {
    for (const content of [
      <CollectionList<Ticket> key="list" aria-label="Tickets" renderRow={ticket => ({title: ticket.title})} />,
      <CollectionTiles<Ticket> key="tiles" aria-label="Tickets" renderTile={ticket => ({title: ticket.title})} />,
      <CollectionTable<Ticket> key="table" aria-label="Tickets" />,
    ]) {
      const {unmount} = grouped('heat', content)
      expect(marks().length).toBeGreaterThanOrEqual(2)
      for (const mark of marks()) expect(mark.querySelector('[data-slot="option-icon"]')).toHaveClass('size-4')
      expect(marks()[0]!.querySelector('svg')).toHaveClass('text-destructive-text')
      unmount()
    }
  })

  it('shows the picture of a person before its name', () => {
    grouped('owner', <CollectionList<Ticket> aria-label="Tickets" renderRow={ticket => ({title: ticket.title})} />)
    expect(marks()).toHaveLength(2)
    expect(marks()[0]!.querySelector('[data-initials="AL"]')).not.toBeNull()
    expect(screen.getByText('Ana Lima')).toBeInTheDocument()
  })

  it('keeps the mark beside a label of the app', () => {
    grouped('heat', <CollectionList<Ticket> aria-label="Tickets" renderRow={ticket => ({title: ticket.title})} groupLabel={({label}) => `${label} leads`} />)
    expect(screen.getByText('Hot leads').previousElementSibling).toHaveAttribute('data-slot', 'group-mark')
  })

  it('shows no mark for a value without icon and tone', () => {
    grouped('status', <CollectionList<Ticket> aria-label="Tickets" renderRow={ticket => ({title: ticket.title})} />)
    expect(marks()).toHaveLength(0)
  })
})

describe('groupMarkOf by the role of the field', () => {
  const byRole = defineFields<{id: string; due: string | null; priority: string; plainDue: string | null; context: string}>([
    {id: 'due', label: 'Due', type: 'date', role: 'due', groupBy: 'due'},
    {id: 'plainDue', label: 'Planned', type: 'date', groupBy: 'due'},
    {
      id: 'priority',
      label: 'Priority',
      type: 'select',
      role: 'priority',
      options: [
        {value: 'p1', label: 'Urgent', pressure: 1, icon: Flame},
        {value: 'none', label: 'None'},
      ],
    },
    {id: 'context', label: 'Context', type: 'select', role: 'context', options: [{value: 'office', label: 'Office', tint: 'teal', initials: 'OF'}]},
  ])
  const of = (id: string) => byRole.find(entry => entry.id === id)!

  it('marks the groups of a due date by the time they stand for, and puts late and today on the pressure scale', () => {
    expect(groupMarkOf(of('due'), 'overdue')).toEqual({icon: expect.any(Object)})
    expect(groupMarkOf(of('due'), '')).toBeUndefined()
    expect(groupPressureOf(of('due'), 'overdue')).toBe(1)
    expect(groupPressureOf(of('due'), 'today')).toBe(2)
    expect(groupPressureOf(of('due'), 'thisWeek')).toBeUndefined()
    // A date without the role keeps quiet heads without marks.
    expect(groupMarkOf(of('plainDue'), 'overdue')).toBeUndefined()
    expect(groupPressureOf(of('plainDue'), 'overdue')).toBeUndefined()
  })

  it('marks a priority by the dot of its pressure and a context by its tile', () => {
    expect(groupMarkOf(of('priority'), 'p1')).toEqual({pressure: 1})
    expect(groupMarkOf(of('priority'), 'none')).toBeUndefined()
    expect(groupMarkOf(of('context'), 'office')).toEqual({context: {tint: 'teal', label: 'Office', initials: 'OF'}})
  })
})
