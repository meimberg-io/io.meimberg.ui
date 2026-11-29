import {describe, expect, it, vi} from 'vitest'
import {render, screen, within} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {UiI18nProvider} from '../i18n/context'
import {de} from '../i18n/de'
import {defineFields} from '../lib/fields'
import {reportWorkOrderFields, workOrderFields, type WorkOrder} from '../internal/data-table/story-data'
import {DataTable} from '../organisms/DataTable'
import {FieldValue} from './FieldValue'

vi.mock('../hooks/use-mobile', () => ({useIsMobile: () => false}))

const order: WorkOrder = {
  id: 'WO-1',
  title: 'Inspect valve unit',
  status: 'blocked',
  owner: {id: 'p-1', label: 'Avery Fenwick'},
  due: '2026-02-10',
  hoursPlanned: 90,
  hoursBooked: 120,
  budget: 1234.5,
  utilisation: 1.2,
}

const field = (id: string, fields = workOrderFields) => fields.find(entry => entry.id === id)!
const slot = () => document.querySelector<HTMLElement>('[data-slot="field-value"]')!

describe('FieldValue', () => {
  it('renders every field type the way the table cell does', () => {
    const {container} = render(<DataTable fields={workOrderFields} rows={[order]} getRowId={row => row.id} />)
    const cells = Array.from(container.querySelectorAll<HTMLElement>('tbody tr td')).slice(0, workOrderFields.length)
    const expected = cells.map(cell => cell.innerHTML)
    for (const [index, entry] of workOrderFields.entries()) {
      const view = render(<FieldValue field={entry} row={order} align />)
      expect(view.container.querySelector('[data-slot="field-value"]')!.innerHTML, entry.id).toBe(expected[index])
      view.unmount()
    }
  })

  it('formats by field type with the locale of the app', () => {
    const {rerender} = render(<FieldValue field={field('budget')} row={order} />)
    expect(slot()).toHaveTextContent('€1,234.50')
    rerender(
      <UiI18nProvider {...de}>
        <FieldValue field={field('budget')} row={order} />
      </UiI18nProvider>,
    )
    expect(slot()).toHaveTextContent('1.234,50 €')
  })

  it('shows the option as a badge and the person with an avatar', () => {
    const {rerender} = render(<FieldValue field={field('status')} row={order} />)
    expect(screen.getByText('Blocked')).toBeInTheDocument()
    rerender(<FieldValue field={field('owner')} row={order} />)
    expect(slot()).toHaveTextContent('Avery Fenwick')
    expect(slot().querySelector('[aria-hidden]')).not.toBeNull()
    // A person is round; a square tile marks a place.
    expect(slot().querySelector('.rounded-full')).not.toBeNull()
  })

  it('tones by thresholds and by the tone function of the field, with the row', () => {
    const {rerender} = render(<FieldValue field={field('utilisation')} row={order} />)
    expect(slot().firstElementChild).toHaveClass('tabular-nums', 'text-destructive-text')
    rerender(<FieldValue field={field('hoursBooked', reportWorkOrderFields)} row={order} />)
    expect(slot().firstElementChild).toHaveClass('text-destructive-text')
    rerender(<FieldValue field={field('due', reportWorkOrderFields)} row={order} />)
    expect(slot().firstElementChild).toHaveClass('text-destructive-text')
    rerender(<FieldValue field={field('due', reportWorkOrderFields)} row={{...order, status: 'done'}} />)
    expect(slot().firstElementChild).not.toHaveClass('text-destructive-text')
  })

  it('shows a value of its own instead of the one of the row, and a placeholder without one', () => {
    const {rerender} = render(<FieldValue field={field('hoursPlanned')} row={order} value={45} />)
    expect(slot()).toHaveTextContent('0:45')
    rerender(<FieldValue field={field('hoursPlanned')} value={150} durationDisplay="decimal" />)
    expect(slot()).toHaveTextContent('2.50')
    rerender(<FieldValue field={field('hoursPlanned')} row={order} value={null} />)
    expect(slot()).toHaveTextContent('–')
    rerender(<FieldValue field={field('hoursPlanned')} />)
    expect(slot()).toHaveTextContent('–')
  })

  it('aligns a number like a column only when asked to', () => {
    const {rerender} = render(<FieldValue field={field('budget')} row={order} />)
    expect(slot()).not.toHaveClass('block')
    expect(slot().firstElementChild).not.toHaveClass('text-right')
    rerender(<FieldValue field={field('budget')} row={order} align />)
    // The element aligns and cuts off; the number inside stays inline, so it ends in an ellipsis, not a cut digit.
    expect(slot()).toHaveClass('block', 'truncate', 'text-right')
    expect(slot().firstElementChild).not.toHaveClass('block')
    rerender(<FieldValue field={field('title')} row={order} align />)
    expect(slot()).not.toHaveClass('text-right')
  })

  it('renders the primary text as a button with onOpen', async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()
    const {rerender} = render(<FieldValue field={field('title')} row={order} />)
    expect(screen.queryByRole('button')).toBeNull()
    rerender(<FieldValue field={field('title')} row={order} onOpen={onOpen} />)
    await user.click(screen.getByRole('button', {name: 'Inspect valve unit'}))
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  it('names a boolean by the labels of the app or of the prop', () => {
    const flag = {id: 'urgent', label: 'Urgent', type: 'boolean' as const}
    const {rerender} = render(<FieldValue field={flag} value />)
    expect(within(slot()).getByText('Yes')).toHaveClass('sr-only')
    rerender(<FieldValue field={flag} value labels={{yes: 'Set'}} />)
    expect(within(slot()).getByText('Set')).toBeInTheDocument()
  })

  it('shows rich text as its plain text and wraps it only when asked to', () => {
    const notes = {id: 'notes', label: 'Notes', type: 'richText', wrap: 2} as const
    const {rerender} = render(<FieldValue field={notes} value={'# Leak\n\nThe **pump** leaks'} />)
    expect(slot()).toHaveTextContent(/^Leak The pump leaks$/)
    expect(slot().querySelector('[data-lines]')).toBeNull()
    rerender(<FieldValue field={notes} value={'# Leak\n\nThe **pump** leaks'} wrap />)
    expect(slot().querySelector('[data-lines]')).toHaveAttribute('data-lines', '2')
    rerender(<FieldValue field={notes} value="---" />)
    expect(slot()).toHaveTextContent(/^–$/)
  })

  it('shows files as the first name and the number of the others, with the full list for assistive technology', () => {
    const files = {id: 'files', label: 'Files', type: 'files'} as const
    render(<FieldValue field={files} value={[{id: 'a', name: 'Offer.pdf'}, {id: 'b', name: 'Photo.jpg'}]} />)
    expect(slot().querySelector('[aria-hidden]')).toHaveTextContent(/^Offer\.pdf\+1$/)
    expect(within(slot()).getAllByRole('listitem').map(item => item.textContent)).toEqual(['Offer.pdf', 'Photo.jpg'])
  })

  it('passes className and data attributes to its element', () => {
    render(<FieldValue field={field('title')} row={order} className="truncate" data-testid="title" aria-label="Title of the order" />)
    expect(screen.getByTestId('title')).toHaveClass('truncate')
    expect(screen.getByTestId('title')).toHaveAttribute('aria-label', 'Title of the order')
  })
})

describe('FieldValue of the new displays', () => {
  const extra = defineFields<{share: number | null; weight: number | null; notes: string}>([
    {id: 'share', label: 'Share', type: 'percent', display: 'bar', thresholds: [{from: 1, tone: 'destructive'}]},
    {id: 'weight', label: 'Weight', type: 'number', input: 'rating', max: 4},
    {id: 'notes', label: 'Notes', type: 'text', multiline: true, wrap: 3},
  ])
  const of = (id: string) => extra.find(entry => entry.id === id)!

  it('shows a percent with display bar as a bar beside its value, in its tone', () => {
    render(<FieldValue field={of('share')} value={1.2} />)
    expect(slot().querySelector('[data-slot="percent-bar"]')).toHaveTextContent('120%')
    expect(slot().querySelector('[data-slot="percent-bar-fill"]')).toHaveClass('bg-destructive')
    expect((slot().querySelector('[data-slot="percent-bar-fill"]') as HTMLElement).style.width).toBe('100%')
  })

  it('shows a rating as its dots, named by its value', () => {
    render(<FieldValue field={of('weight')} value={3} />)
    expect(screen.getByRole('img', {name: '3 of 4'})).toBeInTheDocument()
    expect(screen.queryByRole('radio')).toBeNull()
  })

  it('keeps the breaks of a multiline text where it wraps, and shows the dash without a value', () => {
    const {rerender} = render(<FieldValue field={of('notes')} value={'a\nb'} wrap />)
    expect(slot().querySelector('[data-lines]')).toHaveClass('whitespace-pre-line')
    rerender(<FieldValue field={of('weight')} value={null} />)
    expect(slot()).toHaveTextContent('–')
  })
})
