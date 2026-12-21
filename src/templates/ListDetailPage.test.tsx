import {useState, type ReactNode} from 'react'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {act, render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useCollection, type Collection, type UseCollectionOptions} from '../hooks/use-collection'
import {useRecordForm} from '../hooks/use-record-form'
import {de} from '../i18n/de'
import {UiI18nProvider} from '../i18n/context'
import {getTicketId, ticketFields, tickets, type Ticket} from '../internal/record-list/test-harness'
import type {Action} from '../lib/actions'
import type {FieldDefinition} from '../lib/fields'
import {CollectionList} from '../organisms/CollectionList'
import {CollectionTable} from '../organisms/CollectionTable'
import {DetailPanel} from '../organisms/DetailPanel'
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
const cellOf = (id: string, text: string) => within(row(id)).getByText(text)

describe('ListDetailPage', () => {
  describe('zones', () => {
    it('keeps every zone of the list and puts the detail area beside them, below the header', () => {
      setup({intro: <p>Key figures</p>, bulkActions: () => [{id: 'close', label: 'Close all'}], defaultOpenId: 'A'})
      const heading = screen.getByRole('heading', {level: 1, name: 'Tickets'})
      const listDetail = document.querySelector<HTMLElement>('[data-slot="list-detail"]')!
      expect(listDetail).toContainElement(document.querySelector('[data-slot="list-page"]'))
      expect(listDetail).toContainElement(area())
      expect(listDetail).not.toContainElement(heading)
      expect(screen.getByText('Key figures')).toBeInTheDocument()
      expect(screen.getByRole('table', {name: 'Tickets as table'})).toBeInTheDocument()
      expect(area()!.style.width).toBe('clamp(360px, 38.2%, 560px)')
    })

    it('gives the list the whole width while no entry is open, without an area or a hint (gap 91)', async () => {
      const {user} = setup()
      expect(area()).toBeNull()
      expect(screen.queryByText('Choose an entry to see it here.')).not.toBeInTheDocument()
      expect(document.querySelector('[data-slot="list-page"]')).toHaveClass('lg:flex-1')
      await user.click(cellOf('B', 'New'))
      expect(await detailHeading('Unlock account')).toBeInTheDocument()
      expect(area()).toBeInTheDocument()
    })

    it('puts the area under views and toolbar, beside the content only, with detailBeside="content"', () => {
      setup({detailBeside: 'content', defaultOpenId: 'A'})
      const body = document.querySelector<HTMLElement>('[data-slot="body"]')!
      expect(body).toContainElement(area())
      expect(area()!.previousElementSibling).toHaveAttribute('data-slot', 'main')
      expect(document.querySelector('[data-slot="toolbar-zone"]')!.compareDocumentPosition(area()!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(document.querySelector('[data-slot="list-detail"]')!.lastElementChild).toHaveAttribute('data-slot', 'list-page')
    })

    it('takes the width of the panel from panelWidth', () => {
      setup({panelWidth: 360, defaultOpenId: 'A'})
      expect(area()).toHaveStyle({width: '360px'})
    })

    it('uses the German labels of the language pack', () => {
      setup({defaultOpenId: 'Z'}, page => <UiI18nProvider {...de}>{page}</UiI18nProvider>)
      expect(within(area()).getByText('Dieser Eintrag wurde nicht gefunden.')).toBeInTheDocument()
    })
  })

  describe('opening', () => {
    it('opens an entry on a click into its table row and marks the row', async () => {
      const onOpenIdChange = vi.fn()
      const {user} = setup({onOpenIdChange})
      await user.click(cellOf('B', 'New'))
      expect(await detailHeading('Unlock account')).toBeInTheDocument()
      expect(onOpenIdChange).toHaveBeenCalledWith('B')
      expect(row('B')).toHaveAttribute('aria-current', 'true')
      expect(row('A')).not.toHaveAttribute('aria-current')
      expect(area()).toBeInTheDocument()
    })

    it('opens through the primary cell, which the content opens through onRowOpen', async () => {
      const {user} = setup()
      await user.click(within(row('C')).getByRole('button', {name: 'Check backup'}))
      expect(await detailHeading('Check backup')).toBeInTheDocument()
    })

    it('opens the focused row with Enter', async () => {
      const {user} = setup()
      act(() => row('D').focus())
      await user.keyboard('{Enter}')
      expect(await detailHeading('Move phone')).toBeInTheDocument()
    })

    it('opens an entry of the row list on its click and marks it', async () => {
      const {user} = setup({options: {defaults: {viewType: 'list'}}})
      await user.click(screen.getByText('Renew licence'))
      expect(await detailHeading('Renew licence')).toBeInTheDocument()
      expect(row('A')).toHaveAttribute('aria-current', 'true')
    })

    it('does not open on a click on the checkbox of a row', async () => {
      const {user} = setup({bulkActions: () => [{id: 'close', label: 'Close all'}]})
      await user.click(within(row('B')).getByRole('checkbox'))
      expect(screen.queryByRole('heading', {level: 2})).not.toBeInTheDocument()
    })

    it('opens with defaultOpenId', async () => {
      setup({defaultOpenId: 'C'})
      expect(await detailHeading('Check backup')).toBeInTheDocument()
    })

    it('follows a controlled openId and only reports a change', async () => {
      const onOpenIdChange = vi.fn()
      const {user, rerender} = setup({openId: 'A', onOpenIdChange})
      expect(await detailHeading('Renew licence')).toBeInTheDocument()
      await user.click(cellOf('B', 'New'))
      await waitFor(() => expect(onOpenIdChange).toHaveBeenCalledWith('B'))
      expect(screen.getByRole('heading', {level: 2, name: 'Renew licence'})).toBeInTheDocument()
      rerender(<TicketsPage openId="B" onOpenIdChange={onOpenIdChange} />)
      expect(await detailHeading('Unlock account')).toBeInTheDocument()
    })
  })

  describe('closing', () => {
    it('closes with the close button and hands the focus back to the row', async () => {
      const {user} = setup({defaultOpenId: 'B'})
      await user.click(await screen.findByRole('button', {name: 'Close'}))
      await waitFor(() => expect(area()).toBeNull())
      expect(row('B')).toHaveFocus()
      expect(row('B')).not.toHaveAttribute('aria-current')
    })

    it('closes with Escape inside the detail and hands the focus back to the row', async () => {
      const {user} = setup({defaultOpenId: 'C'})
      await user.click(await detailHeading('Check backup'))
      await user.keyboard('{Escape}')
      await waitFor(() => expect(area()).toBeNull())
      expect(row('C')).toHaveFocus()
    })

    it('closes with Escape on the focused row', async () => {
      const {user} = setup()
      await user.click(cellOf('B', 'New'))
      await detailHeading('Unlock account')
      expect(row('B')).toHaveFocus()
      await user.keyboard('{Escape}')
      await waitFor(() => expect(area()).toBeNull())
    })
  })

  describe('unsaved changes', () => {
    function ExplicitPage(props: TicketsPageProps) {
      return <TicketsPage detail={ticket => <ExplicitDetail ticket={ticket} submit={() => {}} />} {...props} />
    }

    // The panel shows its fields as property rows: a row opens its input on click, in every form.
    const titleRow = () => screen.findByRole('button', {name: /^Edit Title/})

    async function editTitle(user: ReturnType<typeof userEvent.setup>) {
      await user.click(await titleRow())
      const input = await screen.findByRole('textbox', {name: 'Title'})
      await user.type(input, ' now')
      expect(await screen.findByRole('region', {name: 'Unsaved changes'})).toBeInTheDocument()
    }

    it('asks before switching to another entry and stays on cancel', async () => {
      render(<ExplicitPage defaultOpenId="B" />)
      const user = userEvent.setup()
      await editTitle(user)
      await user.click(cellOf('C', 'Done'))
      const question = await screen.findByRole('alertdialog', {name: 'Discard unsaved changes?'})
      await user.click(within(question).getByRole('button', {name: 'Keep editing'}))
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
      expect(await titleRow()).toHaveTextContent('Unlock account now')
      expect(row('B')).toHaveAttribute('aria-current', 'true')
    })

    it('switches once the user discards the changes', async () => {
      render(<ExplicitPage defaultOpenId="B" />)
      const user = userEvent.setup()
      await editTitle(user)
      await user.click(cellOf('C', 'Done'))
      const question = await screen.findByRole('alertdialog')
      await user.click(within(question).getByRole('button', {name: 'Discard and leave'}))
      await waitFor(() => expect(screen.getByRole('button', {name: /^Edit Title/})).toHaveTextContent('Check backup'))
      expect(row('C')).toHaveAttribute('aria-current', 'true')
    })

    it('asks before closing', async () => {
      render(<ExplicitPage defaultOpenId="B" />)
      const user = userEvent.setup()
      await editTitle(user)
      await user.click(screen.getByRole('button', {name: 'Close'}))
      expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
      await user.click(screen.getByRole('button', {name: 'Keep editing'}))
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
      expect(area()).toBeInTheDocument()
    })

    it('switches without asking while nothing changed', async () => {
      render(<ExplicitPage defaultOpenId="B" />)
      const user = userEvent.setup()
      await titleRow()
      await user.click(cellOf('C', 'Done'))
      await waitFor(() => expect(screen.getByRole('button', {name: /^Edit Title/})).toHaveTextContent('Check backup'))
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
  })

  describe('several selected', () => {
    it('shows a hint and no fields while several entries are selected', async () => {
      const {collection} = setup({defaultOpenId: 'A', bulkActions: () => [{id: 'close', label: 'Close all'}]})
      expect(await detailHeading('Renew licence')).toBeInTheDocument()
      act(() => collection().setSelection(['A', 'B']))
      expect(within(area()).getByText('2 selected')).toBeInTheDocument()
      expect(within(area()).getByText('Choose a single entry to see its details.')).toBeInTheDocument()
      expect(screen.queryByRole('heading', {level: 2})).not.toBeInTheDocument()
      act(() => collection().setSelection(['A']))
      expect(await detailHeading('Renew licence')).toBeInTheDocument()
    })
  })

  describe('open fully', () => {
    it('links to the record page of the open entry', async () => {
      setup({defaultOpenId: 'B', fullHref: ticket => `/tickets/${ticket.id}`})
      expect(await screen.findByRole('link', {name: 'Open fully'})).toHaveAttribute('href', '/tickets/B')
    })

    it('calls onOpenFull from the panel and from Cmd+Enter in the list', async () => {
      const onOpenFull = vi.fn()
      const {user} = setup({defaultOpenId: 'B', fullHref: ticket => `/tickets/${ticket.id}`, onOpenFull})
      await user.click(await screen.findByRole('button', {name: 'Open fully'}))
      expect(onOpenFull).toHaveBeenLastCalledWith(tickets[1])
      act(() => row('D').focus())
      await user.keyboard('{Meta>}{Enter}{/Meta}')
      expect(onOpenFull).toHaveBeenLastCalledWith(tickets[3])
      expect(screen.getByRole('heading', {level: 2, name: 'Unlock account'})).toBeInTheDocument()
    })

    it('offers nothing without fullHref and onOpenFull', async () => {
      setup({defaultOpenId: 'B'})
      await detailHeading('Unlock account')
      expect(screen.queryByRole('link', {name: 'Open fully'})).not.toBeInTheDocument()
      expect(screen.queryByRole('button', {name: 'Open fully'})).not.toBeInTheDocument()
    })
  })

  describe('work through', () => {
    /** An inbox: accepting takes an entry out of the list, deferring keeps it. */
    function Inbox({onAccept}: {onAccept?: (id: string) => void}) {
      const [rows, setRows] = useState(tickets)
      const actions = (ticket: Ticket): Action[] => [
        {
          id: 'accept',
          label: 'Accept',
          shortcut: 'a',
          run: async () => {
            onAccept?.(ticket.id)
            setRows(current => current.filter(entry => entry.id !== ticket.id))
          },
        },
        {id: 'defer', label: 'Defer', shortcut: 'd', run: () => {}},
      ]
      return <TicketsPage rows={rows} workThrough defaultOpenId="B" detail={ticket => <ReadDetail ticket={ticket} actions={actions(ticket)} />} />
    }

    it('opens the next entry after an action that took the entry out of the list', async () => {
      render(<Inbox />)
      const user = userEvent.setup()
      await user.click(await screen.findByRole('button', {name: 'Accept'}))
      expect(await detailHeading('Check backup')).toBeInTheDocument()
      expect(row('B')).toBeNull()
      expect(row('C')).toHaveAttribute('aria-current', 'true')
    })

    it('opens the next entry after an action that kept it, and the previous one after the last', async () => {
      render(<Inbox />)
      const user = userEvent.setup()
      await user.click(await screen.findByRole('button', {name: 'Defer'}))
      expect(await detailHeading('Check backup')).toBeInTheDocument()
      await user.click(screen.getByRole('button', {name: 'Defer'}))
      expect(await detailHeading('Move phone')).toBeInTheDocument()
      await user.click(screen.getByRole('button', {name: 'Accept'}))
      expect(await detailHeading('Check backup')).toBeInTheDocument()
    })

    it('runs an action on its shortcut and keeps the focus in the detail', async () => {
      const onAccept = vi.fn()
      render(<Inbox onAccept={onAccept} />)
      const user = userEvent.setup()
      await user.click(await detailHeading('Unlock account'))
      await user.keyboard('a')
      expect(onAccept).toHaveBeenCalledWith('B')
      expect(await detailHeading('Check backup')).toBeInTheDocument()
      expect(area()).toContainElement(document.activeElement as HTMLElement)
      await user.keyboard('d')
      expect(await detailHeading('Move phone')).toBeInTheDocument()
    })

    it('does not run a shortcut typed into an input', async () => {
      const onAccept = vi.fn()
      render(<Inbox onAccept={onAccept} />)
      const user = userEvent.setup()
      await detailHeading('Unlock account')
      await user.click(screen.getByRole('button', {name: 'Search'}))
      await user.type(screen.getByRole('textbox', {name: 'Search…'}), 'a')
      expect(onAccept).not.toHaveBeenCalled()
    })

    it('keeps the order the list had before the action, under a sort of the state', async () => {
      function SortedInbox() {
        const [rows, setRows] = useState(tickets)
        const accept = (ticket: Ticket): Action[] => [{id: 'accept', label: 'Accept', run: () => setRows(current => current.filter(entry => entry.id !== ticket.id))}]
        return (
          <TicketsPage
            rows={rows}
            workThrough
            defaultOpenId="D"
            options={{defaults: {sort: [{field: 'cost', direction: 'desc'}]}}}
            detail={ticket => <ReadDetail ticket={ticket} actions={accept(ticket)} />}
          />
        )
      }
      render(<SortedInbox />)
      const user = userEvent.setup()
      // Sorted by cost, descending: D 400, A 300, C 200, B 100.
      await user.click(await screen.findByRole('button', {name: 'Accept'}))
      expect(await detailHeading('Renew licence')).toBeInTheDocument()
    })
  })

  describe('states', () => {
    it('says so when the open entry is not among the rows, and closes from there', async () => {
      const {user} = setup({defaultOpenId: 'Z'})
      expect(within(area()).getByText('This entry could not be found.')).toBeInTheDocument()
      await user.click(within(area()).getByRole('button', {name: 'Close'}))
      // The area leaves on the next frame, after its closing animation.
      await waitFor(() => expect(area()).toBeNull())
    })

    it('shows the open entry the app hands in when it lies on another page in server mode', async () => {
      const page = tickets.slice(0, 2)
      const {rerender} = setup({rows: page, options: {mode: 'server', total: 4}, openId: 'D', openRow: tickets[3]})
      expect(await detailHeading('Move phone')).toBeInTheDocument()
      rerender(<TicketsPage rows={page} options={{mode: 'server', total: 4}} openId="C" openRow={tickets[3]} />)
      expect(within(area()).getByText('This entry could not be found.')).toBeInTheDocument()
      rerender(<TicketsPage rows={page} options={{mode: 'server', total: 4}} openId="B" openRow={tickets[3]} />)
      expect(await detailHeading('Unlock account')).toBeInTheDocument()
    })

    it('shows a placeholder while the rows load', () => {
      setup({rows: [], options: {loading: true}, defaultOpenId: 'A'})
      expect(area().querySelector('[data-slot="detail-loading"]')).toHaveAttribute('aria-busy', 'true')
    })
  })

  describe('columns beside the detail (gap 86)', () => {
    const fields: FieldDefinition<Ticket>[] = ticketFields.map(field => (field.id === 'estimate' ? field : {...field, hideBesideDetail: true}))
    // A modal sheet hides the list from the accessibility tree; the headers are read from the DOM.
    const headers = () => Array.from(document.querySelectorAll('th[data-column]'), header => header.getAttribute('data-column'))

    it('leaves out the columns with hideBesideDetail while an entry is open beside the list; the primary column stays', async () => {
      const {user} = setup({options: {fields}})
      expect(headers()).toEqual(['title', 'status', 'estimate', 'cost'])
      await user.click(cellOf('B', 'New'))
      expect(await detailHeading('Unlock account')).toBeInTheDocument()
      expect(headers()).toEqual(['title', 'estimate'])
      await user.click(screen.getByRole('button', {name: 'Close'}))
      await waitFor(() => expect(headers()).toEqual(['title', 'status', 'estimate', 'cost']))
    })

    it('keeps every column while the entry is open in a sheet', async () => {
      wide = false
      const {user} = setup({options: {fields}})
      await user.click(cellOf('B', 'New'))
      expect(await screen.findByRole('dialog', {name: 'Detail'})).toBeInTheDocument()
      expect(headers()).toEqual(['title', 'status', 'estimate', 'cost'])
    })

    it('keeps the columns of the view in their order, without the ones that step back', async () => {
      const {user} = setup({options: {fields, defaults: {columns: ['cost', 'estimate', 'title']}}})
      await user.click(cellOf('B', '€100.00'))
      expect(await detailHeading('Unlock account')).toBeInTheDocument()
      expect(headers()).toEqual(['estimate', 'title'])
    })
  })

  describe('least width of the list (gap 77)', () => {
    /** The row of list and area is `width` px wide; the callbacks of its observer are kept to resize it. */
    function mockRowWidth(initial: number) {
      let width = initial
      const observers: (() => void)[] = []
      vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (this: Element) {
        return this.getAttribute('data-slot') === 'list-detail' ? width : 0
      })
      vi.spyOn(window, 'ResizeObserver').mockImplementation(function (callback: ResizeObserverCallback) {
        return {
          observe: () => observers.push(() => callback([], {} as ResizeObserver)),
          unobserve: () => {},
          disconnect: () => {},
        } as unknown as ResizeObserver
      })
      return (next: number) => {
        width = next
        act(() => observers.forEach(notify => notify()))
      }
    }

    it('opens the entry as a sheet from lg on when the page cannot give the list 480 px beside the panel', async () => {
      mockRowWidth(839)
      const {user} = setup()
      expect(area()).toBeNull()
      await user.click(cellOf('B', 'New'))
      const sheet = await screen.findByRole('dialog', {name: 'Detail'})
      expect(within(sheet).getByRole('heading', {level: 2, name: 'Unlock account'})).toBeInTheDocument()
    })

    it('keeps the panel beside the list once list and panel fit', () => {
      mockRowWidth(840)
      setup({defaultOpenId: 'A'})
      expect(area()).toBeInTheDocument()
    })

    it('follows the width of the page and takes minListWidth and panelWidth into the sum', async () => {
      const resize = mockRowWidth(919)
      const {user} = setup({minListWidth: 560})
      await user.click(cellOf('B', 'New'))
      expect(await screen.findByRole('dialog', {name: 'Detail'})).toBeInTheDocument()
      resize(920)
      expect(await detailHeading('Unlock account')).toBeInTheDocument()
      expect(area()).toBeInTheDocument()
      resize(900)
      expect(await screen.findByRole('dialog', {name: 'Detail'})).toBeInTheDocument()
    })

    it('keeps the panel beside the list with panelWidth small enough', () => {
      mockRowWidth(860)
      setup({panelWidth: 360, defaultOpenId: 'A'})
      expect(area()).toHaveStyle({width: '360px'})
    })
  })

  describe('narrow screens', () => {
    beforeEach(() => {
      wide = false
    })

    it('opens the entry in a sheet from the side and has no area beside the list', async () => {
      const {user} = setup()
      expect(area()).toBeNull()
      await user.click(cellOf('B', 'New'))
      const sheet = await screen.findByRole('dialog', {name: 'Detail'})
      expect(within(sheet).getByRole('heading', {level: 2, name: 'Unlock account'})).toBeInTheDocument()
    })

    it('closes the sheet with Escape and hands the focus back to the row', async () => {
      const {user} = setup()
      await user.click(cellOf('B', 'New'))
      await screen.findByRole('dialog')
      await user.keyboard('{Escape}')
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      expect(row('B')).toHaveFocus()
    })

    it('hands the focus back to the button of the card when the table shows cards', async () => {
      isMobile.value = true
      const {user} = setup()
      await user.click(within(row('B')).getByRole('button', {name: 'Unlock account'}))
      await screen.findByRole('dialog')
      await user.keyboard('{Escape}')
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      expect(within(row('B')).getByRole('button', {name: 'Unlock account'})).toHaveFocus()
    })

    it('opens no sheet for a selection of several', async () => {
      const {collection} = setup({defaultOpenId: 'A', bulkActions: () => [{id: 'close', label: 'Close all'}]})
      expect(await screen.findByRole('dialog')).toBeInTheDocument()
      act(() => collection().setSelection(['A', 'B']))
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    })
  })
})
