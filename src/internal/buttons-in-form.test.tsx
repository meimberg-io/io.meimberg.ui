// Every button the library renders declares its type. A button without one is a
// submit button, so inside a record's form it would save the record on a click
// and on Enter in any open input of the form (implicit submission).

import {afterEach, describe, expect, it, vi} from 'vitest'
import {render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {z} from 'zod'
import {Chip} from '../atoms/Chip'
import {InfoBanner} from '../molecules/InfoBanner'
import {useCollection} from '../hooks/use-collection'
import {useRecordForm} from '../hooks/use-record-form'
import {defineFields} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import type {CollectionView} from '../lib/collection'
import {EmptyState} from '../molecules/EmptyState'
import {PageHeader} from '../organisms/PageHeader'
import {BulkActionBar} from '../organisms/BulkActionBar'
import {CollectionSection} from '../organisms/CollectionSection'
import {CollectionTable} from '../organisms/CollectionTable'
import {RecordHistory} from '../organisms/RecordHistory'
import {ViewTabs} from '../molecules/ViewTabs'
import {RecordPage} from '../templates/RecordPage'
import {getTicketId, ticketFields, tickets, TicketCollection, type Ticket} from './record-list/test-harness'

const isMobile = vi.hoisted(() => ({value: false}))
vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => isMobile.value}))

afterEach(() => {
  isMobile.value = false
})

const views: CollectionView[] = [
  {id: 'all', label: 'All tickets', state: {}},
  {id: 'done', label: 'Done', state: {filters: [{field: 'status', operator: 'in', values: ['done']}]}},
]

const filtered = {
  views,
  defaultSnapshot: {state: {search: 'licence', filters: [{field: 'status', operator: 'in' as const, values: ['done']}]}},
}

function TicketsSection() {
  const collection = useCollection<Ticket>({id: 'tickets', fields: ticketFields, rows: tickets, getRowId: getTicketId, ...filtered, defaultSelection: ['A']})
  return (
    <CollectionSection title="Tickets" collection={collection} toolbar>
      <ViewTabs />
      <CollectionTable aria-label="Tickets" />
      <BulkActionBar actions={() => [{id: 'close', label: 'Close', run: () => {}}]} />
    </CollectionSection>
  )
}

function defaultButtonOf(form: HTMLFormElement): Element | null {
  return form.querySelector('button:not([type]), button[type="submit"], input[type="submit"], input[type="image"]')
}

function untypedButtons(root: ParentNode = document): HTMLButtonElement[] {
  return [...root.querySelectorAll<HTMLButtonElement>('button:not([type])')]
}

describe('buttons inside a form', () => {
  it('declare their type in the main organisms of a page', async () => {
    const user = userEvent.setup()
    render(
      <form aria-label="Record">
        <PageHeader title="Tickets" actions={[{id: 'new', label: 'New ticket', run: () => {}}]} />
        <InfoBanner tone="warning" title="Read only" onDismiss={() => {}} />
        <TicketsSection />
        <TicketCollection options={{error: {onRetry: () => {}}}}>
          <CollectionTable aria-label="Failed tickets" />
        </TicketCollection>
        <RecordHistory
          entries={[{id: 'h1', kind: 'message', at: '2026-11-29T09:30:00+01:00', text: 'Ordered.'}]}
          compose={{submit: () => ({ok: true})}}
          hasMore
          onLoadMore={() => {}}
        />
        <RecordHistory entries={[]} error={{onRetry: () => {}}} />
        <EmptyState title="Nothing here" description="Add the first ticket." action={{id: 'add', label: 'Add ticket', create: true, run: () => {}}} />
        <Chip active={false} onClick={() => {}}>
          Mine
        </Chip>
        <Chip onRemove={() => {}}>Status: Done</Chip>
      </form>,
    )
    const form = screen.getByRole('form', {name: 'Record'})
    expect(within(form).getAllByRole('button').length).toBeGreaterThan(10)
    expect(untypedButtons(form)).toEqual([])

    for (const menu of ['filter-menu', 'display-menu']) {
      await user.click(form.querySelector(`button[data-slot="${menu}"]`) as HTMLElement)
      expect(await screen.findByRole('dialog')).toBeInTheDocument()
      expect(untypedButtons()).toEqual([])
      await user.keyboard('{Escape}')
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    }
  })

  it('leave Enter in an open input of an explicit form to the form, not to a toolbar button', async () => {
    const user = userEvent.setup()
    const submit = vi.fn((): FormSaveResult => ({ok: true}))
    const snapshots: string[] = []

    function Page() {
      const form = useRecordForm<{id: string; note: string}, {note: string}>({
        fields: defineFields<{id: string; note: string}>([{id: 'note', label: 'Comment', type: 'text', editable: true}]),
        record: {id: 'R-1', note: 'Draft'},
        schema: z.object({note: z.string()}),
        save: {mode: 'explicit', submit},
      })
      const collection = useCollection<Ticket>({id: 'tickets', fields: ticketFields, rows: tickets, getRowId: getTicketId, ...filtered})
      snapshots.push(`${collection.state.search}|${collection.state.filters.length}`)
      return (
        <RecordPage
          form={form}
          title="R-1"
          sections={[
            {id: 'note', title: 'Note', fields: ['note']},
            {
              id: 'tickets',
              title: 'Tickets',
              framed: false,
              content: (
                <CollectionSection title="Tickets" collection={collection} toolbar>
                  <CollectionTable aria-label="Tickets" />
                </CollectionSection>
              ),
            },
          ]}
        />
      )
    }

    const {container} = render(<Page />)
    // Enter in an input clicks the form's default button, its first submit button (HTML implicit submission);
    // user-event clicks only a button that says `type="submit"`, so the default button is asserted directly.
    const form = container.querySelector('form') as HTMLFormElement
    expect(defaultButtonOf(form)).toBeNull()
    await user.type(screen.getByLabelText('Comment'), ' and more{Enter}')
    await waitFor(() => expect(screen.getByLabelText('Comment')).toHaveValue('Draft and more'))
    expect(snapshots.at(-1)).toBe('licence|1')
    expect(screen.getByRole('button', {name: 'Clear all'})).toBeInTheDocument()
  })
})
