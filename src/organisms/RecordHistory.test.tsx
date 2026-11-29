import {useState, type ComponentProps, type SVGProps} from 'react'
import {describe, expect, it, vi} from 'vitest'
import {act, fireEvent, screen, waitFor, within} from '@testing-library/react'
import {renderWithUi} from '../testing'
import {useRecordForm} from '../hooks/use-record-form'
import {de} from '../i18n/de'
import {defineFields} from '../lib/fields'
import type {FormSaveResult} from '../lib/form'
import type {RecordHistoryEntry} from '../lib/record'
import {Form} from './Form'
import {RecordHistory} from './RecordHistory'

interface Ticket {
  status: string
  amount: number | null
  description: string
  attachments: {id: string; name: string}[]
  owner: {id: string; label: string} | null
}

const fields = defineFields<Ticket>([
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    options: [
      {value: 'open', label: 'Open'},
      {value: 'done', label: 'Done'},
    ],
  },
  {id: 'amount', label: 'Amount', type: 'currency', currency: 'EUR'},
  {id: 'description', label: 'Description', type: 'richText'},
  {id: 'attachments', label: 'Attachments', type: 'files'},
  {id: 'owner', label: 'Owner', type: 'person'},
])

const anna = {id: 'u-1', label: 'Anna Berg'}
const ben = {id: 'u-2', label: 'Ben Kurz'}

/** 29 November 2026, 11:00 in Berlin. */
const NOW = new Date('2026-11-29T10:00:00Z')
const now = () => NOW

const entries: RecordHistoryEntry[] = [
  {id: 'm-1', kind: 'message', at: '2026-11-29T08:00:00Z', author: anna, text: 'Checked the **invoice**.'},
  {id: 'c-1', kind: 'change', at: '2026-11-28T15:00:00Z', author: ben, changes: [{field: 'status', from: 'open', to: 'done'}]},
  {id: 'e-1', kind: 'event', at: '2026-11-24T09:00:00Z', text: 'Ticket created'},
]

function renderHistory(props: Partial<ComponentProps<typeof RecordHistory<Ticket>>> = {}, options: Parameters<typeof renderWithUi>[1] = {}) {
  return renderWithUi(<RecordHistory<Ticket> entries={entries} fields={fields} timeZone="Europe/Berlin" now={now} {...props} />, options)
}

const article = (name: RegExp | string) => screen.getByRole('article', {name})

describe('RecordHistory', () => {
  describe('days', () => {
    it('heads the days with today, yesterday and the date, newest first', () => {
      renderHistory()
      const headings = screen.getAllByRole('heading', {level: 3}).map(heading => heading.textContent)
      expect(headings).toEqual(['Today', 'Yesterday', 'Tuesday, November 24'])
      const today = screen.getByRole('list', {name: 'Today'})
      expect(within(today).getByRole('article')).toHaveAccessibleName(/^Anna Berg, /)
    })

    it('forms the days in the given time zone', () => {
      const late = [{id: 'm-1', kind: 'message' as const, at: '2026-11-28T23:30:00Z', author: anna, text: 'Late'}]
      const {unmount} = renderHistory({entries: late, timeZone: 'Europe/Berlin'})
      expect(screen.getByRole('heading', {level: 3})).toHaveTextContent('Today')
      unmount()
      renderHistory({entries: late, timeZone: 'America/New_York'})
      expect(screen.getByRole('heading', {level: 3})).toHaveTextContent('Yesterday')
    })

    it('names the year of a day in another year and turns the order with oldest', () => {
      const old = [...entries, {id: 'e-0', kind: 'event' as const, at: '2025-12-30T12:00:00Z', text: 'Imported'}]
      renderHistory({entries: old, order: 'oldest'})
      const headings = screen.getAllByRole('heading', {level: 3}).map(heading => heading.textContent)
      expect(headings).toEqual(['Tuesday, December 30, 2025', 'Tuesday, November 24', 'Yesterday', 'Today'])
    })
  })

  describe('messages', () => {
    it('shows author, avatar, relative and absolute time and the formatted body', () => {
      const {container} = renderHistory()
      const message = article(/^Anna Berg/)
      expect(message).toHaveAccessibleName('Anna Berg, Nov 29, 2026, 9:00 AM')
      const time = within(message).getByText('2 hours ago')
      expect(time.tagName).toBe('TIME')
      expect(time).toHaveAttribute('dateTime', '2026-11-29T08:00:00Z')
      expect(time).toHaveAttribute('title', 'Nov 29, 2026, 9:00 AM')
      expect(within(message).getByText('invoice').tagName).toBe('STRONG')
      expect(within(message).getByText('invoice').closest('[data-slot="history-note"]')).not.toBeNull()
      const marker = message.querySelector('[data-slot="event-marker"]')
      expect(marker).toHaveAttribute('data-kind', 'person')
      expect(marker).toHaveAttribute('aria-hidden', 'true')
      expect(container.querySelector('[data-kind="message"]')).toBe(message)
    })

    it('names an entry without author by the system and marks it with a glyph, never a letter', () => {
      renderHistory()
      const event = article(/^System, /)
      expect(event).toHaveTextContent('Ticket created')
      const marker = event.querySelector('[data-slot="event-marker"]')!
      expect(marker).toHaveAttribute('data-kind', 'system')
      expect(marker.querySelector('svg')).not.toBeNull()
      expect(marker.textContent).toBe('')
    })

    it('marks an entry without author with the glyph of its origin', () => {
      function MailGlyph(props: SVGProps<SVGSVGElement>) {
        return <svg data-testid="mail-glyph" {...props} />
      }
      renderHistory({entries: [{id: 'e-2', kind: 'event', at: '2026-11-29T09:00:00Z', text: 'Created from an e-mail', icon: MailGlyph}]})
      expect(within(article(/^System, /)).getByTestId('mail-glyph')).toBeInTheDocument()
    })

    it('marks every entry with one marker of one size', () => {
      const {container} = renderHistory()
      const markers = [...container.querySelectorAll('article [data-slot="event-marker"]')]
      expect(markers).toHaveLength(3)
      for (const marker of markers) expect(marker).toHaveClass('size-6')
    })
  })

  describe('changes', () => {
    it('formats old and new values by the field definition', () => {
      const changes: RecordHistoryEntry[] = [
        {
          id: 'c-2',
          kind: 'change',
          at: '2026-11-29T09:00:00Z',
          author: ben,
          changes: [
            {field: 'status', from: 'open', to: 'done'},
            {field: 'amount', from: 1200, to: 1500.5},
            {field: 'description', from: '# Plan\n\n- **first** step', to: 'A [link](https://example.com) only'},
            {field: 'attachments', from: [], to: [{id: 'f-1', name: 'offer.pdf'}, {id: 'f-2', name: 'plan.png'}]},
            {field: 'owner', from: anna, to: null},
          ],
        },
      ]
      renderHistory({entries: changes})
      const change = article(/^Ben Kurz/)
      expect(within(change).queryAllByRole('listitem')).toHaveLength(0)
      expect(change).toHaveTextContent(
        'Ben Kurz Status Open → Done, Amount €1,200.00 → €1,500.50, Description Plan first step → A link only, Attachments offer.pdf, plan.png, Owner cleared · 1 hour ago',
      )
      expect(within(change).getByText('1 hour ago')).toBeInTheDocument()
    })

    it('reads one change as one line after the author', () => {
      renderHistory()
      expect(article(/^Ben Kurz/)).toHaveTextContent(/^Ben Kurz Status Open → Done · 19 hours ago$/)
    })

    it('reads the values of a priority, a due date and a context as their role does', () => {
      const roleFields = defineFields<{priority: string | null; due: string | null; area: string | null}>([
        {
          id: 'priority',
          label: 'Priority',
          type: 'select',
          role: 'priority',
          options: [
            {value: 'normal', label: 'Normal', pressure: 3},
            {value: 'urgent', label: 'Urgent', pressure: 1},
          ],
        },
        {id: 'due', label: 'Due', type: 'date', role: 'due'},
        {id: 'area', label: 'Area', type: 'select', role: 'context', options: [{value: 'office', label: 'Office', tint: 'teal'}]},
      ])
      renderWithUi(
        <RecordHistory
          entries={[
            {
              id: 'c-5',
              kind: 'change',
              at: '2026-11-29T09:00:00Z',
              author: ben,
              changes: [
                {field: 'priority', from: 'normal', to: 'urgent'},
                {field: 'due', from: null, to: '2026-11-27'},
                {field: 'area', from: null, to: 'office'},
              ],
            },
          ]}
          fields={roleFields}
          timeZone="Europe/Berlin"
          now={now}
        />,
      )
      const change = article(/^Ben Kurz/)
      expect(change.querySelectorAll('[data-slot="pressure-dot"]')).toHaveLength(2)
      expect(within(change).getByText('Urgent').closest('[data-slot="priority-value"]')).toHaveAttribute('data-pressure', '1')
      expect(change.querySelector('[data-slot="due-label"]')).toHaveAttribute('dateTime', '2026-11-27')
      expect(change.querySelector('[data-slot="context-value"] [data-slot="context-tile"]')).toHaveAttribute('data-tint', 'teal')
    })

    it('shows a field it does not know by its id and its value as text', () => {
      renderHistory({fields: [], entries: [{id: 'c-3', kind: 'change', at: '2026-11-29T09:30:00Z', author: ben, changes: [{field: 'priority', from: 'low', to: 'high'}]}]})
      expect(article(/^Ben Kurz/)).toHaveTextContent('Ben Kurz priority low → high')
    })

    it('shortens a long value and keeps the whole text in its tooltip', () => {
      const long = 'word '.repeat(60).trim()
      renderHistory({entries: [{id: 'c-4', kind: 'change', at: '2026-11-29T09:30:00Z', author: ben, changes: [{field: 'description', from: null, to: long}]}]})
      const value = within(article(/^Ben Kurz/)).getByTitle(long)
      expect(value.textContent!.length).toBeLessThanOrEqual(120)
      expect(value.textContent!.endsWith('…')).toBe(true)
    })

    it('takes the fields of the surrounding form by default', () => {
      function WithForm() {
        const form = useRecordForm<Ticket, Ticket>({fields, save: {mode: 'explicit', submit: () => undefined}})
        return (
          <Form form={form}>
            <RecordHistory entries={[entries[1]!]} timeZone="Europe/Berlin" now={now} />
          </Form>
        )
      }
      renderWithUi(<WithForm />)
      expect(article(/^Ben Kurz/)).toHaveTextContent('Status Open → Done')
    })
  })

  describe('filter', () => {
    it('shows all, only messages or changes and events', async () => {
      const {user} = renderHistory()
      const filter = screen.getByRole('radiogroup', {name: 'Show'})
      expect(screen.getAllByRole('article')).toHaveLength(3)
      await user.click(within(filter).getByRole('radio', {name: 'Notes'}))
      expect(screen.getAllByRole('article').map(entry => entry.dataset.kind)).toEqual(['message'])
      await user.click(within(filter).getByRole('radio', {name: 'Changes'}))
      expect(screen.getAllByRole('article').map(entry => entry.dataset.kind)).toEqual(['change', 'event'])
      await user.click(within(filter).getByRole('radio', {name: 'All'}))
      expect(screen.getAllByRole('article')).toHaveLength(3)
    })

    it('says when the filter leaves no entry', async () => {
      const {user} = renderHistory({entries: [entries[0]!]})
      await user.click(screen.getByRole('radio', {name: 'Changes'}))
      expect(screen.getByText('No entries in this selection')).toBeInTheDocument()
    })
  })

  describe('composer', () => {
    function deferred() {
      let resolve!: (result: FormSaveResult) => void
      const promise = new Promise<FormSaveResult>(done => {
        resolve = done
      })
      return {promise, resolve}
    }

    it('sends with the button, shows the sending state and clears the draft', async () => {
      const pending = deferred()
      const submit = vi.fn(() => pending.promise)
      const {user} = renderHistory({compose: {submit}})
      const input = screen.getByRole('textbox', {name: 'Note'})
      const send = screen.getByRole('button', {name: 'Send'})
      expect(send).toBeDisabled()
      await user.type(input, 'Called the customer')
      await user.click(send)
      expect(submit).toHaveBeenCalledWith('Called the customer')
      const busy = screen.getByRole('button', {name: 'Sending…'})
      expect(busy).toHaveAttribute('aria-busy', 'true')
      expect(input).toHaveAttribute('readonly')
      await act(async () => pending.resolve({ok: true}))
      expect(input).toHaveValue('')
      expect(screen.getByRole('button', {name: 'Send'})).toHaveAttribute('aria-keyshortcuts', 'Meta+Enter Control+Enter')
    })

    it('sends with Cmd+Enter and Ctrl+Enter, not with Enter alone', async () => {
      const submit = vi.fn(() => undefined)
      const {user} = renderHistory({compose: {submit}})
      const input = screen.getByRole('textbox', {name: 'Note'})
      await user.type(input, 'First{Enter}line')
      expect(submit).not.toHaveBeenCalled()
      await user.keyboard('{Meta>}{Enter}{/Meta}')
      expect(submit).toHaveBeenLastCalledWith('First\nline')
      await waitFor(() => expect(input).toHaveValue(''))
      await user.type(input, 'Second')
      await user.keyboard('{Control>}{Enter}{/Control}')
      expect(submit).toHaveBeenLastCalledWith('Second')
    })

    it('keeps the draft and shows the message of a failed send', async () => {
      const submit = vi.fn(() => ({ok: false as const, message: 'The ticket is closed.'}))
      const {user} = renderHistory({compose: {submit}})
      const input = screen.getByRole('textbox', {name: 'Note'})
      await user.type(input, 'Please reopen')
      await user.click(screen.getByRole('button', {name: 'Send'}))
      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent('The ticket is closed.')
      expect(input).toHaveValue('Please reopen')
      expect(input).toHaveAttribute('aria-invalid', 'true')
      expect(input).toHaveAccessibleDescription('The ticket is closed.')
    })

    it('reports a send that threw without a message in its own words', async () => {
      const submit = vi.fn(() => Promise.reject(new Error('')))
      const {user} = renderHistory({compose: {submit}})
      await user.type(screen.getByRole('textbox', {name: 'Note'}), 'Hello')
      await user.click(screen.getByRole('button', {name: 'Send'}))
      expect(await screen.findByRole('alert')).toHaveTextContent('The note could not be sent.')
    })

    it('writes formatted text in the rich text editor on request and keeps Cmd+Enter from it', async () => {
      renderHistory({compose: {submit: () => undefined, richText: true}})
      const editor = await screen.findByRole('textbox', {name: 'Note'})
      expect(editor).toHaveAttribute('aria-multiline', 'true')
      expect(screen.getByRole('button', {name: 'Bold (⌘B)'})).toBeInTheDocument()
      expect(fireEvent.keyDown(editor, {key: 'Enter', metaKey: true})).toBe(false)
    })

    it('is one framed input: the writer\'s marker, the text, the hint and the send button inside its frame', () => {
      const {container} = renderHistory({compose: {submit: () => undefined, author: anna}})
      const composer = container.querySelector('[data-slot="record-history-compose"]')!
      expect(composer).toHaveClass('rounded-lg', 'border', 'focus-within:ring-3')
      expect(within(composer as HTMLElement).getByRole('textbox', {name: 'Note'})).toHaveAttribute('placeholder', 'Write a note …')
      expect(composer.querySelector('[data-slot="event-marker"]')).toHaveAttribute('data-kind', 'person')
      expect(composer.querySelector('[data-slot="record-history-send-hint"]')).toHaveTextContent(/to send$/)
      expect(within(composer as HTMLElement).getByRole('button', {name: 'Send'})).toBeInTheDocument()
    })

    it('uses the placeholder of the composer', () => {
      renderHistory({compose: {submit: () => undefined, placeholder: 'Note for the team'}})
      expect(screen.getByRole('textbox', {name: 'Note'})).toHaveAttribute('placeholder', 'Note for the team')
    })

    it('stands above the entries when newest come first and below with oldest', () => {
      const {unmount} = renderHistory({compose: {submit: () => undefined}})
      const input = () => screen.getByRole('textbox', {name: 'Note'})
      const first = () => screen.getAllByRole('article')[0]!
      expect(input().compareDocumentPosition(first()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      unmount()
      renderHistory({compose: {submit: () => undefined}, order: 'oldest'})
      expect(input().compareDocumentPosition(first()) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy()
    })
  })

  describe('loading more', () => {
    /** Loads after 10 ms, or, with `finishRef`, only once the test calls the function it receives. */
    function Paged({onLoadMore, finishRef}: {onLoadMore?: () => void; finishRef?: {current: (() => void) | null}}) {
      const [shown, setShown] = useState(entries.slice(0, 2))
      const [loading, setLoading] = useState(false)
      return (
        <RecordHistory<Ticket>
          entries={shown}
          fields={fields}
          timeZone="Europe/Berlin"
          now={now}
          hasMore={shown.length < entries.length}
          loading={loading}
          onLoadMore={() => {
            onLoadMore?.()
            setLoading(true)
            const finish = () => {
              setShown(entries)
              setLoading(false)
            }
            if (finishRef) finishRef.current = finish
            else setTimeout(finish, 10)
          }}
        />
      )
    }

    it('loads older entries with the button, shows the loading state and the end', async () => {
      const onLoadMore = vi.fn()
      const finishRef: {current: (() => void) | null} = {current: null}
      const {user} = renderWithUi(<Paged onLoadMore={onLoadMore} finishRef={finishRef} />)
      expect(screen.getAllByRole('article')).toHaveLength(2)
      await user.click(screen.getByRole('button', {name: 'Load older'}))
      expect(onLoadMore).toHaveBeenCalledTimes(1)
      const busy = screen.getByRole('button', {name: 'Loading older entries…'})
      expect(busy).toHaveAttribute('aria-busy', 'true')
      for (const list of screen.getAllByRole('list')) expect(list).toHaveAttribute('aria-busy', 'true')
      await user.click(busy)
      expect(onLoadMore).toHaveBeenCalledTimes(1)
      act(() => finishRef.current?.())
      await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(3))
      expect(screen.queryByRole('button', {name: 'Load older'})).not.toBeInTheDocument()
      expect(screen.getByText('Beginning of the history')).toBeInTheDocument()
    })

    it('loads with the keyboard and moves the focus to the first entry loaded', async () => {
      const {user} = renderWithUi(<Paged />)
      const button = screen.getByRole('button', {name: 'Load older'})
      act(() => button.focus())
      await user.keyboard('{Enter}')
      await waitFor(() => expect(article(/^System, /)).toHaveFocus())
    })

    it('shows an error in place of loading more, with retry', async () => {
      const onRetry = vi.fn()
      const {user} = renderHistory({hasMore: true, onLoadMore: () => undefined, error: {title: 'Network error', onRetry}})
      expect(screen.queryByRole('button', {name: 'Load older'})).not.toBeInTheDocument()
      const alert = screen.getByRole('alert')
      expect(alert).toHaveTextContent('Network error')
      await user.click(within(alert).getByRole('button', {name: 'Try again'}))
      expect(onRetry).toHaveBeenCalledTimes(1)
      expect(screen.getAllByRole('article')).toHaveLength(3)
    })
  })

  describe('states', () => {
    it('says that there is no history yet', () => {
      renderHistory({entries: []})
      expect(screen.getByText('No history yet')).toBeInTheDocument()
      expect(screen.queryByRole('button', {name: 'Load older'})).not.toBeInTheDocument()
    })

    it('shows placeholders while the first entries load', () => {
      const {container} = renderHistory({entries: [], loading: true})
      expect(container.querySelector('[data-slot="record-history-loading"]')).toHaveAttribute('aria-busy', 'true')
      expect(screen.queryByText('No history yet')).not.toBeInTheDocument()
    })

    it('shows the error state with its description and retry', async () => {
      const onRetry = vi.fn()
      const {user} = renderHistory({entries: [], error: {description: 'The server did not answer.', onRetry}})
      const alert = screen.getByRole('alert')
      expect(alert).toHaveTextContent('The history could not be loaded.')
      expect(alert).toHaveTextContent('The server did not answer.')
      await user.click(within(alert).getByRole('button', {name: 'Try again'}))
      expect(onRetry).toHaveBeenCalledTimes(1)
    })

    it('is a region named by its title', () => {
      renderHistory({title: 'Activity'})
      expect(screen.getByRole('region', {name: 'Activity'})).toBeInTheDocument()
      expect(screen.getByRole('heading', {level: 2, name: 'Activity'})).toBeInTheDocument()
    })

    it('stands in one card with its title and filter in the head', () => {
      renderHistory()
      const region = screen.getByRole('region', {name: 'History'})
      expect(region).toHaveClass('rounded-lg', 'border', 'bg-card', 'shadow-card')
      const title = screen.getByRole('heading', {level: 2, name: 'History'})
      expect(title).toHaveClass('body', 'font-semibold')
      expect(title.parentElement).toContainElement(screen.getByRole('radiogroup', {name: 'Show'}))
    })

    it('names its days no smaller than its times: a label in the caption size, bold, with a hairline', () => {
      renderHistory()
      const day = screen.getByRole('heading', {level: 3, name: 'Today'})
      expect(day).toHaveClass('caption', 'font-semibold', 'after:h-px')
    })
  })

  it('speaks German with the German package', async () => {
    const {user} = renderHistory({compose: {submit: () => undefined}, hasMore: true, onLoadMore: () => undefined}, {providers: de})
    expect(screen.getByRole('region', {name: 'Verlauf'})).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', {name: 'Anzeigen'})).toBeInTheDocument()
    expect(screen.getAllByRole('heading', {level: 3}).map(heading => heading.textContent)).toEqual(['Heute', 'Gestern', 'Dienstag, 24. November'])
    expect(article(/^Ben Kurz/)).toHaveTextContent('Ben Kurz Status Open → Done')
    expect(within(article(/^Anna Berg/)).getByText('vor 2 Stunden')).toBeInTheDocument()
    expect(screen.getByRole('radio', {name: 'Notizen'})).toBeInTheDocument()
    expect(screen.getByRole('textbox', {name: 'Notiz'})).toHaveAttribute('placeholder', 'Notiz schreiben …')
    expect(document.querySelector('[data-slot="record-history-send-hint"]')).toHaveTextContent(/zum Senden$/)
    expect(screen.getByRole('button', {name: 'Senden'})).toBeInTheDocument()
    await user.click(screen.getByRole('button', {name: 'Ältere laden'}))
  })

  describe('limit and the compact form (gap 87)', () => {
    const more: RecordHistoryEntry[] = [
      ...entries,
      {id: 'm-0', kind: 'message', at: '2026-11-20T08:00:00Z', author: ben, text: 'First note.'},
      {id: 'm-2', kind: 'message', at: '2026-11-29T09:30:00Z', author: ben, text: 'Latest note.'},
    ]

    it('shows the newest entries up to the limit', () => {
      renderHistory({entries: more, limit: 2})
      expect(screen.getAllByRole('article').map(entry => entry.getAttribute('data-kind'))).toEqual(['message', 'message'])
      expect(screen.getByText('Latest note.')).toBeInTheDocument()
      expect(screen.getByText(/Checked the/)).toBeInTheDocument()
      expect(screen.queryByText('First note.')).toBeNull()
    })

    it('starts the full form with the given filter and lets the reader switch', () => {
      renderHistory({filter: 'changes'})
      expect(screen.getAllByRole('article').map(entry => entry.getAttribute('data-kind'))).toEqual(['change', 'event'])
      fireEvent.click(screen.getByRole('radio', {name: 'All'}))
      expect(screen.getAllByRole('article')).toHaveLength(3)
    })

    it('shows the last message alone inside a section: no heading, filter, days, composer or loading', () => {
      const {container} = renderHistory({
        entries: more,
        variant: 'compact',
        filter: 'messages',
        limit: 1,
        compose: {submit: () => undefined},
        hasMore: true,
        onLoadMore: () => {},
      })
      const root = container.querySelector('[data-slot="record-history"]')!
      expect(root).toHaveAttribute('data-variant', 'compact')
      expect(root.tagName).toBe('DIV')
      expect(screen.queryByRole('heading')).toBeNull()
      expect(screen.queryByRole('radiogroup')).toBeNull()
      expect(screen.queryByRole('textbox')).toBeNull()
      expect(screen.queryByRole('button')).toBeNull()
      const list = screen.getByRole('list', {name: 'History'})
      expect(within(list).getAllByRole('article')).toHaveLength(1)
      expect(within(list).getByText('Latest note.')).toBeInTheDocument()
    })

    it('stands under a small heading of its own with a title', () => {
      renderHistory({entries: more, variant: 'compact', filter: 'messages', limit: 1, title: 'Last message'})
      const region = screen.getByRole('region', {name: 'Last message'})
      expect(within(region).getByRole('heading', {level: 3, name: 'Last message'})).toBeInTheDocument()
      expect(within(region).getByRole('list', {name: 'Last message'})).toBeInTheDocument()
      expect(within(region).queryByRole('radiogroup')).toBeNull()
    })

    it('says so when the compact form has nothing to show', () => {
      renderHistory({entries: entries.filter(entry => entry.kind !== 'message'), variant: 'compact', filter: 'messages', limit: 1})
      expect(screen.getByText('No entries in this selection')).toBeInTheDocument()
    })
  })
})
