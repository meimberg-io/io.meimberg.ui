import type {ReactNode} from 'react'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {act, render, screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useCollection, type Collection, type UseCollectionOptions} from '../hooks/use-collection'
import {useRecordForm} from '../hooks/use-record-form'
import {getTicketId, ticketFields, tickets, type Ticket} from '../internal/record-list/test-harness'
import type {Action} from '../lib/actions'
import type {FieldDefinition} from '../lib/fields'
import {CollectionList} from '../organisms/CollectionList'
import {CollectionTable} from '../organisms/CollectionTable'
import {DetailPanel} from '../organisms/DetailPanel'
import {shortcutsFor} from '../internal/keyboard/registry'
import {ListDetailPage, type ListDetailPageProps} from './ListDetailPage'

const isMobile = vi.hoisted(() => ({value: false}))
vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => isMobile.value}))

/** Whether the screen counts as `lg` and wider: the detail beside the list, else a sheet. */
let wide = true

beforeEach(() => {
  wide = true
  vi.spyOn(window, 'matchMedia').mockImplementation(
    query =>
      ({
        matches: wide,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  )
})

afterEach(() => {
  isMobile.value = false
  vi.restoreAllMocks()
})

const editableFields: FieldDefinition<Ticket>[] = ticketFields.map(field => (field.id === 'title' ? {...field, editable: true} : field))

const content = {
  table: <CollectionTable<Ticket> aria-label="Tickets as table" />,
  list: <CollectionList<Ticket> aria-label="Tickets as list" renderRow={ticket => ({title: ticket.title})} />,
}

function ReadDetail({ticket, actions}: {ticket: Ticket; actions?: Action[]}) {
  return <DetailPanel<Ticket, Record<string, unknown>, Record<string, unknown>> title={ticket.title} identifier={ticket.id} fields={ticketFields} record={ticket} actions={actions} />
}

function ExplicitDetail({ticket, submit}: {ticket: Ticket; submit: () => void}) {
  const form = useRecordForm<Ticket, Record<string, unknown>>({
    fields: editableFields,
    record: ticket,
    recordKey: ticket.id,
    save: {
      mode: 'explicit',
      submit: () => {
        submit()
        return {ok: true}
      },
    },
  })
  return <DetailPanel title={ticket.title} identifier={ticket.id} form={form} entries={['title', 'status']} />
}

interface TicketsPageProps extends Partial<Omit<ListDetailPageProps<Ticket>, 'collection'>> {
  rows?: Ticket[]
  options?: Partial<UseCollectionOptions<Ticket>>
  onCollection?: (collection: Collection<Ticket>) => void
}

function TicketsPage({rows = tickets, options, onCollection, ...props}: TicketsPageProps) {
  const collection = useCollection<Ticket>({id: 'tickets', fields: ticketFields, rows, getRowId: getTicketId, viewTypes: ['table', 'list'], ...options})
  onCollection?.(collection)
  return <ListDetailPage<Ticket> title="Tickets" collection={collection} content={content} detail={ticket => <ReadDetail ticket={ticket} />} {...props} />
}

function setup(props: TicketsPageProps = {}, wrap?: (page: ReactNode) => ReactNode) {
  const latest: {collection: Collection<Ticket> | null} = {collection: null}
  const page = <TicketsPage {...props} onCollection={collection => (latest.collection = collection)} />
  const view = render(wrap ? wrap(page) : page)
  return {...view, user: userEvent.setup(), collection: () => latest.collection!}
}

const row = (id: string) => document.querySelector<HTMLElement>(`[data-key="row:${id}"]`)!
const area = () => document.querySelector<HTMLElement>('[data-slot="detail-area"]')!
const detailHeading = (name: string) => screen.findByRole('heading', {level: 2, name})

describe('ListDetailPage keyboard', () => {
  it('opens the next and previous entry with J and K while one is open, wherever the focus is', async () => {
    const onOpenIdChange = vi.fn()
    const {user} = setup({defaultOpenId: 'A', onOpenIdChange})
    expect(await detailHeading('Renew licence')).toBeInTheDocument()
    await user.keyboard('j')
    expect(await detailHeading('Unlock account')).toBeInTheDocument()
    await user.keyboard('j')
    expect(await detailHeading('Check backup')).toBeInTheDocument()
    await user.keyboard('k')
    expect(await detailHeading('Unlock account')).toBeInTheDocument()
    expect(onOpenIdChange.mock.calls.map(call => call[0])).toEqual(['B', 'C', 'B'])
  })

  it('keeps the focus on the list while J opens the next entry from there', async () => {
    const {user} = setup({defaultOpenId: 'A'})
    row('A').focus()
    await user.keyboard('j')
    expect(await detailHeading('Unlock account')).toBeInTheDocument()
    await waitFor(() => expect(row('B')).toHaveFocus())
  })

  it('stays on the last entry with J', async () => {
    const {user} = setup({defaultOpenId: 'D'})
    await user.keyboard('j')
    expect(await detailHeading('Move phone')).toBeInTheDocument()
  })

  it('closes the open entry with Escape, also with the focus outside list and panel', async () => {
    const {user} = setup({defaultOpenId: 'B'})
    expect(await detailHeading('Unlock account')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(area()).toBeNull())
  })

  it('selects the open entry with X when nothing in the list has the focus', async () => {
    const {user, collection} = setup({defaultOpenId: 'C', bulkActions: () => [{id: 'close', label: 'Close'}]})
    await user.keyboard('x')
    expect(collection().selection).toEqual(['C'])
  })

  it('asks the leave guards before J leaves an entry with changes', async () => {
    const submit = vi.fn()
    const {user} = setup({defaultOpenId: 'A', detail: ticket => <ExplicitDetail ticket={ticket} submit={submit} />})
    await user.click(await screen.findByRole('button', {name: /^Edit Title/}))
    const title = await screen.findByRole('textbox', {name: 'Title'})
    await user.clear(title)
    await user.type(title, 'Changed')
    act(() => (document.activeElement as HTMLElement).blur())
    await user.keyboard('j')
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
  })

  it('lists open fully and close for the shortcut overview', () => {
    setup({defaultOpenId: 'A', fullHref: ticket => `/tickets/${ticket.id}`})
    const listed = shortcutsFor(null).map(entry => entry.shortcut)
    expect(listed).toEqual(expect.arrayContaining(['j', 'k', 'enter', 'mod+enter', 'escape']))
  })
})
