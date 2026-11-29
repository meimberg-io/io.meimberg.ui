import {afterEach, describe, expect, it, vi} from 'vitest'
import {act, fireEvent, render, screen, waitFor, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {z} from 'zod'
import {useCollection} from '../hooks/use-collection'
import {useRecordForm} from '../hooks/use-record-form'
import {de} from '../i18n/de'
import {UiI18nProvider} from '../i18n/context'
import type {Action} from '../lib/actions'
import {defineFields} from '../lib/fields'
import {actionInput, formValuesOf, type FormSaveResult} from '../lib/form'
import type {RecordHistoryEntry, RecordPaging, RecordSection} from '../lib/record'
import type {RecordForm, RecordPageBaseProps, RecordSave} from '../lib/record-components'
import {FormField} from '../molecules/FormField'
import {CollectionSection} from '../organisms/CollectionSection'
import {CollectionTable} from '../organisms/CollectionTable'
import {RecordRows} from '../organisms/RecordRows'
import {mockLayout} from '../internal/collection/test-harness'
import {RecordPage} from './RecordPage'

const isMobile = vi.hoisted(() => ({value: false}))
vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => isMobile.value}))

afterEach(() => {
  isMobile.value = false
})

const follows = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

interface Booking {
  hours: number
  description: string
}

interface Request {
  id: string
  number: string
  title: string
  description: string
  status: string | null
  owner: string | null
  reference: string
  bookings: Booking[]
}

type RequestValues = Omit<Request, 'id' | 'number'>

const fields = defineFields<Request>([
  {id: 'title', label: 'Title', type: 'text', editable: true},
  {id: 'description', label: 'Description', type: 'text', editable: true},
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    editable: true,
    options: [
      {value: 'open', label: 'Open'},
      {value: 'done', label: 'Done'},
    ],
  },
  {id: 'owner', label: 'Owner', type: 'text', editable: true},
  {id: 'reference', label: 'Reference', type: 'text', editable: true},
])

const bookingFields = defineFields<Booking>([
  {id: 'description', label: 'Activity', type: 'text', editable: true},
  {id: 'hours', label: 'Hours', type: 'number', editable: true, aggregate: 'sum'},
])

const request: Request = {
  id: 'R-7',
  number: 'R-7',
  title: 'Replace the printer',
  description: 'The printer on floor 2 jams.',
  status: 'open',
  owner: 'Mia',
  reference: 'PO-1',
  bookings: [{description: 'Diagnosis', hours: 1}],
}

const schema = z.object({
  title: z.string().min(3, 'Name the request'),
  description: z.string(),
  status: z.string().nullable(),
  owner: z.string().nullable(),
  reference: z.string(),
  bookings: z.array(z.object({description: z.string(), hours: z.number()})),
})

const NOW = new Date('2026-11-29T12:00:00+01:00')

const historyEntries: RecordHistoryEntry[] = [
  {id: 'h1', kind: 'message', at: '2026-11-29T09:30:00+01:00', author: {id: 'u1', label: 'Mia'}, text: 'Ordered a new drum.'},
  {id: 'h2', kind: 'change', at: '2026-11-28T16:00:00+01:00', changes: [{field: 'status', from: null, to: 'open'}]},
]

const detailsSection: RecordSection = {id: 'details', title: 'Details', fields: ['description', 'reference']}

/** Nine sections: the first eight have tabs of their own but `notes` and `extra` share one. */
const nineSections: RecordSection[] = [
  {id: 'details', title: 'Details', fields: ['description']},
  {id: 's2', title: 'Second', content: <p>Second content</p>},
  {id: 's3', title: 'Third', content: <p>Third content</p>},
  {id: 's4', title: 'Fourth', content: <p>Fourth content</p>},
  {id: 's5', title: 'Fifth', content: <p>Fifth content</p>},
  {id: 's6', title: 'Sixth', content: <p>Sixth content</p>},
  {id: 'notes', title: 'Notes', tab: 'Extras', fields: ['reference']},
  {id: 'extra', title: 'Extra', tab: 'Extras', content: <p>Extra content</p>},
  {id: 's9', title: 'Ninth', content: <p>Ninth content</p>},
]

type PageProps = Partial<RecordPageBaseProps<Request>>

interface HarnessProps extends PageProps {
  save: RecordSave<RequestValues, RequestValues>
}

function Harness({save, ...props}: HarnessProps) {
  const form = useRecordForm<Request, RequestValues>({
    fields,
    record: request,
    recordKey: request.id,
    defaultValues: {...formValuesOf(fields, request), bookings: request.bookings},
    schema,
    save,
  })
  return (
    <RecordPage
      form={form}
      identifier={request.number}
      title={request.title}
      sections={[detailsSection]}
      properties={{fields: ['status', 'owner']}}
      {...props}
    />
  )
}

const fieldSave = (saveField = vi.fn((): FormSaveResult => ({ok: true}))): RecordSave<RequestValues, RequestValues> => ({mode: 'field', saveField})
const explicitSave = (submit = vi.fn((): FormSaveResult => ({ok: true}))): RecordSave<RequestValues, RequestValues> => ({mode: 'explicit', submit})

const paging = (onNavigate = vi.fn()): RecordPaging => ({
  position: 6,
  total: 49,
  previous: {id: 'R-6'},
  next: {id: 'R-8'},
  onNavigate,
})

describe('RecordPage', () => {
  describe('zones', () => {
    it('shows header, KPI tiles, sections, property column and history', () => {
      const actions: Action[] = [
        {id: 'close', label: 'Close request', run: vi.fn()},
        {id: 'copy', label: 'Copy', run: vi.fn()},
      ]
      render(
        <Harness
          save={fieldSave()}
          status={[{kind: 'text', text: 'Open'}]}
          actions={actions}
          kpis={<div>Hours booked: 4</div>}
          back={{href: '/requests'}}
          history={{entries: historyEntries, timeZone: 'Europe/Berlin', now: () => NOW}}
        />,
      )
      expect(screen.getByRole('heading', {level: 1, name: 'R-7 Replace the printer'})).toBeInTheDocument()
      expect(within(document.querySelector('[data-slot="meta"]') as HTMLElement).getByText('Open')).toBeInTheDocument()
      expect(screen.getByRole('button', {name: 'Close request'})).toBeInTheDocument()
      expect(screen.getByText('Hours booked: 4')).toBeInTheDocument()
      expect(screen.getByRole('link', {name: 'Back'})).toHaveAttribute('href', '/requests')
      const details = screen.getByRole('region', {name: 'Details'})
      expect(within(details).getByText('The printer on floor 2 jams.')).toBeInTheDocument()
      const properties = screen.getByRole('complementary', {name: 'Properties'})
      expect(within(properties).getByText('Owner')).toBeInTheDocument()
      expect(screen.getByRole('region', {name: 'History'})).toBeInTheDocument()
    })

    it('passes now and the time zone to the history', () => {
      render(<Harness save={fieldSave()} history={{entries: historyEntries, timeZone: 'Europe/Berlin', now: () => NOW}} />)
      const history = screen.getByRole('region', {name: 'History'})
      expect(within(history).getByRole('heading', {name: 'Today'})).toBeInTheDocument()
      expect(within(history).getByRole('heading', {name: 'Yesterday'})).toBeInTheDocument()
    })

    it('renders no navigation row, KPI zone, property column or history it was not given', () => {
      const {container} = render(<Harness save={fieldSave()} properties={undefined} />)
      expect(container.querySelector('[data-slot="record-navigation"]')).toBeNull()
      expect(container.querySelector('[data-slot="kpis"]')).toBeNull()
      expect(screen.queryByRole('complementary')).toBeNull()
      expect(screen.queryByRole('region', {name: 'History'})).toBeNull()
    })

    it('stacks the property column under the main area and above the history on narrow screens', () => {
      const {container} = render(<Harness save={fieldSave()} history={{entries: historyEntries, now: () => NOW}} />)
      const body = container.querySelector('[data-slot="record-body"]') as HTMLElement
      const zones = [...body.children].map(child => child.getAttribute('data-slot'))
      expect(zones).toEqual(['record-main', 'record-properties', 'record-history-zone'])
      expect(body).toHaveClass('grid-cols-1', 'lg:grid-cols-[minmax(0,1fr)_22rem]')
      expect(body.querySelector('[data-slot="record-properties"]')).toHaveClass('lg:col-start-2', 'lg:row-span-2')
      expect(body.querySelector('[data-slot="record-history-zone"]')).toHaveClass('lg:col-start-1', 'lg:row-start-2')
    })

    it('gives a section its share of the width from lg on', () => {
      const {container} = render(
        <Harness
          save={fieldSave()}
          sections={[
            {id: 'a', title: 'A', width: 'half', content: 'A'},
            {id: 'b', title: 'B', width: 'quarter', content: 'B'},
            {id: 'c', title: 'C', content: 'C'},
          ]}
        />,
      )
      const width = (id: string) => container.querySelector(`[data-section="${id}"]`)
      expect(width('a')).toHaveClass('lg:col-span-6')
      expect(width('b')).toHaveClass('lg:col-span-3')
      expect(width('c')).toHaveClass('lg:col-span-12')
    })

    it('sets two thirds beside a third and three quarters beside a quarter on twelve columns (gaps 64 and 73)', () => {
      const {container} = render(
        <Harness
          save={fieldSave()}
          sections={[
            {id: 'a', title: 'A', width: 'twoThirds', content: 'A'},
            {id: 'b', title: 'B', width: 'third', content: 'B'},
            {id: 'c', title: 'C', width: 'threeQuarters', content: 'C'},
            {id: 'd', title: 'D', width: 'quarter', content: 'D'},
          ]}
        />,
      )
      const width = (id: string) => container.querySelector(`[data-section="${id}"]`)
      expect(width('a')).toHaveClass('lg:col-span-8')
      expect(width('b')).toHaveClass('lg:col-span-4')
      expect(width('c')).toHaveClass('lg:col-span-9')
      expect(width('d')).toHaveClass('lg:col-span-3')
      expect(width('a')?.parentElement).toHaveClass('lg:grid-cols-12')
    })

    it('places a section below the main area and the property column, across the width of the page', () => {
      const {container} = render(
        <Harness
          save={fieldSave()}
          sections={[detailsSection, {id: 'positions', title: 'Positions', placement: 'below', content: <p>Wide table</p>}]}
          history={{entries: historyEntries, now: () => NOW}}
        />,
      )
      const body = container.querySelector('[data-slot="record-body"]') as HTMLElement
      expect([...body.children].map(child => child.getAttribute('data-slot'))).toEqual(['record-main', 'record-properties', 'record-below', 'record-history-zone'])
      const below = body.querySelector('[data-slot="record-below"]') as HTMLElement
      expect(within(below).getByRole('region', {name: 'Positions'})).toHaveTextContent('Wide table')
      expect(within(body.querySelector('[data-slot="record-main"]') as HTMLElement).queryByRole('region', {name: 'Positions'})).toBeNull()
      expect(below).toHaveClass('lg:col-span-full', 'lg:row-start-2')
      expect(body).toHaveClass('lg:grid-rows-[auto_auto_1fr]')
      const properties = body.querySelector('[data-slot="record-properties"]')
      expect(properties).toHaveClass('lg:col-start-2', 'lg:row-start-1')
      expect(properties).not.toHaveClass('lg:row-span-2')
      expect(body.querySelector('[data-slot="record-history-zone"]')).toHaveClass('lg:col-start-1', 'lg:row-start-3')
    })

    it('shows a section placed below with its tab', async () => {
      const user = userEvent.setup()
      const sections = nineSections.map((section): RecordSection => (section.id === 'extra' ? {...section, placement: 'below'} : section))
      const {container} = render(<Harness save={fieldSave()} sections={sections} />)
      const below = container.querySelector('[data-slot="record-below"]') as HTMLElement
      expect(within(below).getByText('Extra content')).not.toBeVisible()
      await user.click(within(screen.getByRole('tablist')).getByRole('tab', {name: /^Extras/}))
      expect(within(below).getByText('Extra content')).toBeVisible()
      expect(within(screen.getByRole('tabpanel', {name: 'Extras'})).getByRole('region', {name: 'Notes'})).toBeVisible()
      expect(within(screen.getByRole('tabpanel', {name: 'Extras'})).queryByText('Extra content')).toBeNull()
    })

    it('shows the German labels from the provider', () => {
      render(
        <UiI18nProvider {...de}>
          <Harness save={fieldSave()} paging={paging()} back={{onClick: vi.fn()}} />
        </UiI18nProvider>,
      )
      expect(screen.getByRole('button', {name: 'Zurück'})).toBeInTheDocument()
      expect(screen.getByRole('button', {name: 'Nächster'})).toBeInTheDocument()
      expect(screen.getByRole('complementary', {name: 'Eigenschaften'})).toBeInTheDocument()
    })
  })

  describe('paging in the list context', () => {
    it('shows the position and leads to the neighbours by link', () => {
      render(
        <Harness
          save={fieldSave()}
          paging={{position: 1, total: 3, previous: null, next: {id: 'R-8', href: '/requests/R-8'}}}
        />,
      )
      expect(screen.getByText('1 / 3')).toBeInTheDocument()
      expect(screen.getByRole('button', {name: 'Previous'})).toBeDisabled()
      expect(screen.getByRole('link', {name: 'Next'})).toHaveAttribute('href', '/requests/R-8')
    })

    it('pages with J and K and goes back with Escape', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      const onBack = vi.fn()
      render(<Harness save={fieldSave()} paging={paging(onNavigate)} back={{onClick: onBack}} />)
      await user.keyboard('j')
      await waitFor(() => expect(onNavigate).toHaveBeenLastCalledWith('R-8'))
      await user.keyboard('k')
      await waitFor(() => expect(onNavigate).toHaveBeenLastCalledWith('R-6'))
      await user.keyboard('{Escape}')
      await waitFor(() => expect(onBack).toHaveBeenCalledTimes(1))
    })

    it('leaves the keys to an input that holds the focus', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      render(<Harness save={explicitSave()} paging={paging(onNavigate)} />)
      await user.type(screen.getByLabelText('Description'), 'jk')
      await new Promise(resolve => setTimeout(resolve, 0))
      expect(onNavigate).not.toHaveBeenCalled()
      expect(screen.getByLabelText('Description')).toHaveValue('The printer on floor 2 jams.jk')
    })

    it('asks before paging away from unsaved changes', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      render(<Harness save={explicitSave()} paging={paging(onNavigate)} />)
      await user.type(screen.getByLabelText('Description'), '!')
      await user.click(screen.getByRole('button', {name: 'Next'}))
      const question = await screen.findByRole('alertdialog')
      await user.click(within(question).getByRole('button', {name: 'Keep editing'}))
      expect(onNavigate).not.toHaveBeenCalled()
      await user.click(screen.getByRole('button', {name: 'Next'}))
      await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', {name: 'Discard and leave'}))
      await waitFor(() => expect(onNavigate).toHaveBeenCalledWith('R-8'))
    })
  })

  describe('sections and tabs', () => {
    it('stacks up to seven sections without tabs', () => {
      render(<Harness save={fieldSave()} sections={nineSections.slice(0, 7)} />)
      expect(screen.queryByRole('tablist')).toBeNull()
      expect(screen.getAllByRole('region').map(region => region.getAttribute('data-section'))).toEqual(nineSections.slice(0, 7).map(section => section.id))
    })

    it('groups eight sections and more into tabs; sections with the same tab share it', async () => {
      const user = userEvent.setup()
      const onTabChange = vi.fn()
      render(<Harness save={fieldSave()} sections={nineSections} onTabChange={onTabChange} />)
      const tablist = screen.getByRole('tablist', {name: 'Sections'})
      const tabs = within(tablist).getAllByRole('tab')
      expect(tabs.map(tab => tab.textContent)).toEqual(['Details', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Extras', 'Ninth'])
      expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
      expect(screen.getByText('Second content')).not.toBeVisible()

      await user.click(within(tablist).getByRole('tab', {name: /^Extras/}))
      expect(onTabChange).toHaveBeenCalledWith('notes')
      const panel = screen.getByRole('tabpanel', {name: 'Extras'})
      expect(within(panel).getByRole('region', {name: 'Notes'})).toBeInTheDocument()
      expect(within(panel).getByText('Extra content')).toBeVisible()
      expect(screen.getByText('The printer on floor 2 jams.')).not.toBeVisible()
    })

    it('moves the focus between tabs with the arrow keys', async () => {
      const user = userEvent.setup()
      render(<Harness save={fieldSave()} sections={nineSections} />)
      const tabs = screen.getAllByRole('tab')
      tabs[0]!.focus()
      await user.keyboard('{ArrowLeft}')
      expect(tabs.at(-1)).toHaveFocus()
      await user.keyboard('{Home}{ArrowRight}')
      expect(tabs[1]).toHaveFocus()
      await user.keyboard('{Enter}')
      expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
    })

    it('moves the tabs that do not fit into the more menu and keeps the open tab in the line', async () => {
      // 60 for "more" and 100 per tab in 320: two tabs fit.
      const restore = mockLayout({containerWidth: 320, itemWidth: 100})
      try {
        const user = userEvent.setup()
        render(<Harness save={fieldSave()} sections={nineSections} />)
        expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual(['Details', 'Second'])
        await user.click(screen.getByRole('button', {name: 'More'}))
        const menu = await screen.findByRole('menu')
        expect(within(menu).getAllByRole('menuitemradio').map(item => item.textContent)).toEqual(['Third', 'Fourth', 'Fifth', 'Sixth', 'Extras', 'Ninth'])
        await user.click(within(menu).getByRole('menuitemradio', {name: 'Ninth'}))
        expect(screen.getByText('Ninth content')).toBeVisible()
        expect(screen.getAllByRole('tab').map(tab => tab.textContent)).toEqual(['Details', 'Ninth'])
      } finally {
        restore()
      }
    })

    it('marks a tab, also one in the more menu, whose sections hold a field with an error', async () => {
      const restore = mockLayout({containerWidth: 320, itemWidth: 100})
      try {
        const user = userEvent.setup()
        const submit = vi.fn((): FormSaveResult => ({ok: false, fieldErrors: {reference: ['Unknown order'], description: ['Too vague']}}))
        render(<Harness save={explicitSave(submit)} sections={nineSections} />)
        await user.type(screen.getByLabelText('Description'), '!')
        await user.click(screen.getByRole('button', {name: 'Save'}))
        expect(await screen.findByRole('tab', {name: 'Details, has errors'})).toBeInTheDocument()
        const more = screen.getByRole('button', {name: 'More, has errors'})
        await user.click(more)
        const menu = await screen.findByRole('menu')
        expect(within(menu).getByRole('menuitemradio', {name: 'Extras, has errors'})).toBeInTheDocument()
        expect(within(menu).getByRole('menuitemradio', {name: 'Third'})).toBeInTheDocument()
      } finally {
        restore()
      }
    })

    it('follows a controlled tab', () => {
      render(<Harness save={fieldSave()} sections={nineSections} tab="s9" />)
      expect(screen.getByRole('tab', {name: 'Ninth'})).toHaveAttribute('aria-selected', 'true')
      expect(screen.getByText('Ninth content')).toBeVisible()
    })

    it('frames a section with its actions, and leaves a CollectionSection to frame itself', async () => {
      const user = userEvent.setup()
      const add = vi.fn()
      function WithCollection() {
        const collection = useCollection<Booking & {id: string}>({
          id: 'bookings',
          fields: defineFields<Booking & {id: string}>([
            {id: 'description', label: 'Activity', type: 'text', primary: true},
            {id: 'hours', label: 'Hours', type: 'number'},
          ]),
          rows: [{id: 'b1', description: 'Diagnosis', hours: 1}],
          getRowId: row => row.id,
        })
        return (
          <Harness
            save={fieldSave()}
            sections={[
              {id: 'details', title: 'Details', fields: ['description'], actions: [{id: 'add', label: 'Add note', run: add}]},
              {
                id: 'bookings',
                title: 'Bookings',
                framed: false,
                content: (
                  <CollectionSection title="Bookings" collection={collection}>
                    <CollectionTable aria-label="Bookings" />
                  </CollectionSection>
                ),
              },
            ]}
          />
        )
      }
      const {container} = render(<WithCollection />)
      const details = screen.getByRole('region', {name: 'Details'})
      await user.click(within(details).getByRole('button', {name: 'Add note'}))
      expect(add).toHaveBeenCalledTimes(1)
      const bookings = container.querySelector('[data-section="bookings"]') as HTMLElement
      expect(bookings.tagName).toBe('DIV')
      expect(within(bookings).getAllByRole('heading', {name: 'Bookings'})).toHaveLength(1)
      expect(within(bookings).getByText('Diagnosis')).toBeInTheDocument()
    })
  })

  describe('saving per field', () => {
    it('shows no save bar and no error overview, and saves a field when the user is done with it', async () => {
      const user = userEvent.setup()
      const saveField = vi.fn((): FormSaveResult => ({ok: false, fieldErrors: {description: ['Too short']}}))
      const {container} = render(<Harness save={fieldSave(saveField)} />)
      await user.click(screen.getByRole('button', {name: /^Edit Description/}))
      await user.clear(screen.getByLabelText('Description'))
      await user.type(screen.getByLabelText('Description'), 'Jams{Enter}')
      await waitFor(() => expect(saveField).toHaveBeenCalledWith(expect.objectContaining({name: 'description', value: 'Jams'})))
      expect(await screen.findByText('Too short')).toBeInTheDocument()
      expect(container.querySelector('[data-slot="save-bar"]')).toBeNull()
      expect(container.querySelector('[data-slot="form-error-summary"]')).toBeNull()
    })

    it('stands the fields of a section open with its presentation; a placement keeps its own', () => {
      const section: RecordSection = {
        id: 'details',
        title: 'Details',
        presentation: 'control',
        fields: ['description', {field: 'reference', presentation: 'quiet'}],
      }
      render(<Harness save={fieldSave()} sections={[section]} />)
      expect(screen.getByRole('textbox', {name: 'Description'})).toBeInTheDocument()
      expect(screen.queryByRole('button', {name: /^Edit Description/})).toBeNull()
      expect(screen.getByRole('button', {name: /^Edit Reference/})).toBeInTheDocument()
    })

    it('edits the title in place as its field', async () => {
      const user = userEvent.setup()
      const saveField = vi.fn((): FormSaveResult => ({ok: true}))
      render(<Harness save={fieldSave(saveField)} titleField="title" />)
      await user.click(screen.getByRole('button', {name: 'Replace the printer'}))
      const input = screen.getByRole('textbox', {name: 'Title'})
      await user.clear(input)
      await user.type(input, 'Replace the printer drum{Enter}')
      await waitFor(() => expect(saveField).toHaveBeenCalledWith(expect.objectContaining({name: 'title', value: 'Replace the printer drum'})))
      expect(screen.getByRole('heading', {level: 1})).toHaveTextContent('Replace the printer drum')
      expect(screen.getByRole('button', {name: 'Replace the printer drum'})).toHaveFocus()
    })

    it('restores the title on Escape and shows its error under the heading', async () => {
      const user = userEvent.setup()
      const onBack = vi.fn()
      render(<Harness save={fieldSave()} titleField="title" back={{onClick: onBack}} />)
      await user.click(screen.getByRole('button', {name: 'Replace the printer'}))
      await user.type(screen.getByRole('textbox', {name: 'Title'}), ' soon{Escape}')
      expect(screen.getByRole('heading', {level: 1})).toHaveTextContent('Replace the printer')
      expect(screen.getByRole('heading', {level: 1})).not.toHaveTextContent('soon')
      expect(onBack).not.toHaveBeenCalled()

      await user.click(screen.getByRole('button', {name: 'Replace the printer'}))
      await user.clear(screen.getByRole('textbox', {name: 'Title'}))
      await user.type(screen.getByRole('textbox', {name: 'Title'}), 'No{Enter}')
      expect(await screen.findByText('Name the request')).toHaveAttribute('data-slot', 'title-error')
      expect(screen.getByRole('button', {name: 'No'})).toHaveAccessibleDescription('Name the request')
    })

    it('saves a change to child rows at once through saveRow', async () => {
      const user = userEvent.setup()
      const saveRow = vi.fn((): FormSaveResult => ({ok: true}))
      render(
        <Harness
          save={{mode: 'field', saveField: vi.fn(() => ({ok: true as const})), saveRow}}
          sections={[
            {id: 'bookings', title: 'Bookings', content: <RecordRows<Booking> name="bookings" fields={bookingFields} createRow={() => ({description: '', hours: 0})} aria-label="Booking rows" />},
          ]}
        />,
      )
      const section = screen.getByRole('region', {name: 'Bookings'})
      await user.click(within(section).getByRole('button', {name: 'Add row'}))
      await waitFor(() => expect(saveRow).toHaveBeenCalledWith(expect.objectContaining({action: 'create', name: 'bookings', index: 1})))
    })
  })

  describe('saving explicitly', () => {
    it('shows the save bar once something changed and saves through it', async () => {
      const user = userEvent.setup()
      const submit = vi.fn((): FormSaveResult => ({ok: true}))
      const {container} = render(<Harness save={explicitSave(submit)} />)
      expect(container.querySelector('[data-slot="save-bar"]')).toBeNull()
      await user.type(screen.getByLabelText('Description'), '!')
      const bar = screen.getByRole('region', {name: 'Unsaved changes'})
      expect(bar).toHaveClass('sticky')
      await user.click(within(bar).getByRole('button', {name: 'Save'}))
      await waitFor(() => expect(submit).toHaveBeenCalledWith(expect.objectContaining({description: 'The printer on floor 2 jams.!'}), expect.anything()))
    })

    it('shows the errors of the server in the overview above the sections', async () => {
      const user = userEvent.setup()
      const submit = vi.fn((): FormSaveResult => ({ok: false, message: 'The request is locked.', fieldErrors: {owner: ['Unknown person']}}))
      const {container} = render(<Harness save={explicitSave(submit)} />)
      await user.type(screen.getByLabelText('Description'), '!')
      await user.click(screen.getByRole('button', {name: 'Save'}))
      const summary = await screen.findByRole('alert')
      expect(summary).toHaveTextContent('The request is locked.')
      expect(within(summary).getByRole('button', {name: 'Owner: Unknown person'})).toBeInTheDocument()
      const form = container.querySelector('form') as HTMLFormElement
      expect(form.firstElementChild).toBe(summary)
      await user.click(within(summary).getByRole('button', {name: 'Owner: Unknown person'}))
      // The property column reads quietly in every form: the jump lands on the row that opens the field.
      await waitFor(() => expect(screen.getByRole('button', {name: /^Edit Owner/})).toHaveFocus())
    })

    it('jumps from the overview into a field of a closed tab and opens the tab', async () => {
      const user = userEvent.setup()
      const submit = vi.fn((): FormSaveResult => ({ok: false, fieldErrors: {reference: ['Unknown order']}}))
      render(<Harness save={explicitSave(submit)} sections={nineSections} />)
      await user.type(screen.getByLabelText('Description'), '!')
      await user.click(screen.getByRole('button', {name: 'Save'}))
      const summary = await screen.findByRole('alert')
      await user.click(within(summary).getByRole('button', {name: 'Reference: Unknown order'}))
      await waitFor(() => expect(screen.getByLabelText('Reference')).toHaveFocus())
      expect(screen.getByRole('tab', {name: 'Extras, has errors'})).toHaveAttribute('aria-selected', 'true')
    })

    it('opens the tab of content that binds a field itself, such as child rows', async () => {
      const user = userEvent.setup()
      const submit = vi.fn((): FormSaveResult => ({ok: false, fieldErrors: {owner: ['Unknown person']}}))
      const sections = nineSections.map((section): RecordSection =>
        section.id === 's5'
          ? {
              id: section.id,
              title: section.title,
              content: (
                <FormField name="owner" label="Owner of record">
                  {binding => <input ref={binding.ref} value={String(binding.value ?? '')} onChange={event => binding.onChange(event.target.value)} />}
                </FormField>
              ),
            }
          : section,
      )
      render(<Harness save={explicitSave(submit)} sections={sections} properties={undefined} />)
      await user.type(screen.getByLabelText('Description'), '!')
      await user.click(screen.getByRole('button', {name: 'Save'}))
      const summary = await screen.findByRole('alert')
      await user.click(within(summary).getByRole('button', {name: 'Owner: Unknown person'}))
      await waitFor(() => expect(screen.getByLabelText('Owner of record')).toHaveFocus())
      expect(screen.getByRole('tab', {name: 'Fifth, has errors'})).toHaveAttribute('aria-selected', 'true')
    })

    it('saves on Cmd+S and asks before a link leaves unsaved changes', async () => {
      const user = userEvent.setup()
      const submit = vi.fn((): FormSaveResult => ({ok: true}))
      render(<Harness save={explicitSave(submit)} back={{href: '/requests'}} />)
      await user.type(screen.getByLabelText('Description'), '!')
      await user.click(screen.getByRole('link', {name: 'Back'}))
      const question = await screen.findByRole('alertdialog')
      await user.click(within(question).getByRole('button', {name: 'Keep editing'}))
      await user.keyboard('{Meta>}s{/Meta}')
      await waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
    })

    it('does not save when a control in a child collection is clicked', async () => {
      const user = userEvent.setup()
      const submit = vi.fn((): FormSaveResult => ({ok: true}))
      render(
        <Harness
          save={explicitSave(submit)}
          sections={[
            {id: 'details', title: 'Details', fields: ['description']},
            {id: 'more', title: 'More', content: <button>Toggle filter</button>},
          ]}
        />,
      )
      await user.type(screen.getByLabelText('Description'), '!')
      await user.click(screen.getByRole('button', {name: 'Toggle filter'}))
      await new Promise(resolve => setTimeout(resolve, 0))
      expect(submit).not.toHaveBeenCalled()
    })
  })

  describe('a framed collection section (gap 57)', () => {
    function WithBookings({framed}: {framed: boolean}) {
      const bookings = useCollection<Booking & {id: string}>({
        id: 'bookings',
        fields: bookingFields,
        rows: [{id: 'b1', description: 'Diagnosis', hours: 1}],
        getRowId: row => row.id,
      })
      return (
        <Harness
          save={fieldSave()}
          sections={[
            detailsSection,
            {
              id: 'bookings',
              title: 'Bookings',
              width: 'twoThirds',
              content: (
                <CollectionSection title="Bookings" collection={bookings} framed={framed}>
                  <CollectionTable aria-label="Bookings" />
                </CollectionSection>
              ),
            },
          ]}
        />
      )
    }

    it('takes the section as its frame instead of framing it again', () => {
      const {container} = render(<WithBookings framed />)
      const place = container.querySelector<HTMLElement>('[data-section="bookings"]')!
      expect(place.tagName).toBe('DIV')
      expect(place).toHaveClass('lg:col-span-8')
      expect(within(place).getAllByRole('heading', {name: 'Bookings'})).toHaveLength(1)
      expect(place.querySelector('[data-slot="collection-section"]')).toHaveAttribute('data-framed')
    })

    it('frames an unframed collection section as any content', () => {
      const {container} = render(<WithBookings framed={false} />)
      const place = container.querySelector<HTMLElement>('[data-section="bookings"]')!
      expect(place.tagName).toBe('SECTION')
      expect(within(place).getAllByRole('heading', {name: 'Bookings'})).toHaveLength(2)
    })
  })

  describe('the zones of the page header (gaps 58 and 80)', () => {
    it('shows the zone above the header and frames the header, below the back link', () => {
      const {container} = render(
        <RecordPage fields={fields} record={request} title={request.title} sections={[detailsSection]} back={{href: '/requests'}} aboveHeader={<span>Switch area</span>} framedHeader />,
      )
      const zone = container.querySelector<HTMLElement>('[data-slot="above-header"]')!
      expect(zone).toHaveTextContent('Switch area')
      const header = screen.getByRole('heading', {level: 1}).closest('[data-framed]')
      expect(header).not.toBeNull()
      expect(follows(container.querySelector('[data-slot="record-navigation"]')!, zone)).toBe(true)
      expect(follows(zone, header!)).toBe(true)
      expect(container.querySelector('[data-slot="record-page"]')).not.toHaveAttribute('aboveheader')
    })
  })

  describe('without a form (gap 67)', () => {
    const readSections: RecordSection[] = [detailsSection, {id: 'notes', title: 'Notes', content: <p>Only reads</p>}]

    it('reads every field, also those the definitions mark editable, and shows no save bar or error overview', () => {
      const {container} = render(
        <RecordPage fields={fields} record={request} identifier={request.number} title={request.title} titleField="title" sections={readSections} properties={{fields: ['status', 'owner']}} />,
      )
      expect(container.querySelector('form')).toBeNull()
      expect(container.querySelector('[data-slot="save-bar"]')).toBeNull()
      expect(container.querySelector('[data-slot="form-error-summary"]')).toBeNull()
      expect(screen.queryByRole('button', {name: /^Edit /})).toBeNull()
      expect(screen.queryByRole('textbox')).toBeNull()
      const details = screen.getByRole('region', {name: 'Details'})
      expect(within(details).getByText('The printer on floor 2 jams.')).toBeInTheDocument()
      expect(within(details).getByText('PO-1')).toBeInTheDocument()
      const properties = screen.getByRole('complementary', {name: 'Properties'})
      expect(within(properties).getByText('Open')).toBeInTheDocument()
      expect(within(properties).getByText('Mia')).toBeInTheDocument()
      expect(screen.queryByRole('button', {name: 'Replace the printer'})).toBeNull()
      expect(screen.getByRole('heading', {level: 1})).toHaveTextContent('Replace the printer')
    })

    it('runs the actions of the header and of a section', async () => {
      const user = userEvent.setup()
      const close = vi.fn()
      const add = vi.fn()
      render(
        <RecordPage
          fields={fields}
          record={request}
          title={request.title}
          actions={[{id: 'close', label: 'Close request', run: close}]}
          sections={[{...detailsSection, actions: [{id: 'add', label: 'Add note', run: add}]}]}
        />,
      )
      await user.click(screen.getByRole('button', {name: 'Close request'}))
      await user.click(screen.getByRole('button', {name: 'Add note'}))
      expect(close).toHaveBeenCalledTimes(1)
      expect(add).toHaveBeenCalledTimes(1)
    })

    it('follows a new record and needs no fields for content sections', () => {
      const {rerender} = render(<RecordPage fields={fields} record={request} title="Request" sections={[detailsSection]} />)
      rerender(<RecordPage fields={fields} record={{...request, reference: 'PO-2'}} title="Request" sections={[detailsSection]} />)
      expect(screen.getByText('PO-2')).toBeInTheDocument()
      rerender(<RecordPage title="Notes only" sections={[{id: 'notes', title: 'Notes', content: <p>Only reads</p>}]} />)
      expect(screen.getByText('Only reads')).toBeInTheDocument()
    })

    it('accepts a form or fields with a record, not both', () => {
      // @ts-expect-error a record page takes a form or fields with a record, not both
      void (<RecordPage fields={fields} record={request} form={{} as RecordForm<Request, RequestValues, RequestValues>} title="x" sections={[]} />)
      expect(true).toBe(true)
    })
  })

  describe('action with input pinned as a section', () => {
    it('stands open in its section and runs on its own', async () => {
      const user = userEvent.setup()
      const book = vi.fn((): FormSaveResult => ({ok: true}))
      const action: Action = {
        id: 'book',
        label: 'Book time',
        input: actionInput<{hours: number | null}>({
          submitLabel: 'Book',
          fields: defineFields<{hours: number | null}>([{id: 'hours', label: 'Hours', type: 'number'}]),
          schema: z.object({hours: z.number({message: 'Enter the hours'})}),
          submit: book,
        }),
      }
      const submit = vi.fn((): FormSaveResult => ({ok: true}))
      render(<Harness save={explicitSave(submit)} sections={[detailsSection, {id: 'booking', title: 'Booking', action}]} />)
      const section = screen.getByRole('region', {name: 'Booking'})
      await user.type(within(section).getByLabelText('Hours'), '2')
      await user.click(within(section).getByRole('button', {name: 'Book'}))
      await waitFor(() => expect(book).toHaveBeenCalledWith({hours: 2}))
      expect(submit).not.toHaveBeenCalled()
    })
  })

  describe('states', () => {
    it('shows placeholders while the record loads and keeps navigation and identifier', () => {
      const {container} = render(
        <Harness save={fieldSave()} loading title="" actions={[{id: 'close', label: 'Close request', run: vi.fn()}]} paging={paging()} status={[{kind: 'text', text: 'Open'}]} />,
      )
      expect(screen.getByRole('status')).toHaveTextContent('Loading')
      expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true')
      expect(container.querySelector('[data-slot="title-placeholder"]')).not.toBeNull()
      expect(screen.getByRole('heading', {level: 1})).toHaveTextContent('R-7')
      expect(screen.getByText('6 / 49')).toBeInTheDocument()
      expect(screen.queryByRole('button', {name: 'Close request'})).toBeNull()
      expect(document.querySelector('[data-slot="meta"]')).toBeNull()
      expect(screen.queryByRole('region', {name: 'Details'})).toBeNull()
    })

    it('says when the record does not exist', () => {
      render(<Harness save={fieldSave()} notFound back={{href: '/requests'}} />)
      expect(screen.getByRole('heading', {name: 'This entry was not found'})).toBeInTheDocument()
      expect(screen.getByRole('link', {name: 'Back'})).toBeInTheDocument()
      expect(screen.queryByRole('region', {name: 'Details'})).toBeNull()
    })

    it('shows an error with retry, before not found and loading', async () => {
      const user = userEvent.setup()
      const onRetry = vi.fn()
      render(<Harness save={fieldSave()} loading notFound error={{onRetry}} />)
      const alert = screen.getByRole('alert')
      expect(alert).toHaveTextContent('The entry could not be loaded')
      await user.click(within(alert).getByRole('button', {name: 'Try again'}))
      expect(onRetry).toHaveBeenCalledTimes(1)
      expect(screen.queryByRole('status')).toBeNull()
    })

    it('takes the title of the app error', () => {
      render(<Harness save={fieldSave()} error={{title: 'No access to this request'}} />)
      expect(screen.getByRole('alert')).toHaveTextContent('No access to this request')
      expect(screen.queryByRole('button', {name: 'Try again'})).toBeNull()
    })
  })

  it('leaves Escape to a field that restores its value', async () => {
    const user = userEvent.setup()
    const onBack = vi.fn()
    render(<Harness save={fieldSave()} back={{onClick: onBack}} />)
    await user.click(screen.getByRole('button', {name: /^Edit Description/}))
    fireEvent.keyDown(screen.getByLabelText('Description'), {key: 'Escape'})
    await act(async () => {})
    expect(onBack).not.toHaveBeenCalled()
  })
})
