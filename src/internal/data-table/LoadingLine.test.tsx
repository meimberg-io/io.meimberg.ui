import {describe, expect, it, vi} from 'vitest'
import {render} from '@testing-library/react'
import {RowList} from '../../organisms/RowList'
import {DataTable} from '../../organisms/DataTable'
import {LoadingLine} from './LoadingLine'
import {getWorkOrderId, workOrderFields, workOrders, type WorkOrder} from './story-data'

const isMobile = vi.hoisted(() => ({value: false}))
vi.mock('../../hooks/use-mobile', () => ({useIsMobile: () => isMobile.value}))

const line = () => document.querySelector<HTMLElement>('[data-slot="loading-line"]')
const rows = workOrders.slice(0, 3)

describe('LoadingLine', () => {
  it('renders only while it is active', () => {
    const {rerender} = render(<LoadingLine active={false} className="top-0" />)
    expect(line()).toBeNull()
    rerender(<LoadingLine active className="top-0" />)
    expect(line()).not.toBeNull()
    rerender(<LoadingLine active={false} className="top-0" />)
    expect(line()).toBeNull()
  })

  it('is decoration: hidden from assistive technology, out of the flow and not in the way of the pointer', () => {
    render(<LoadingLine active className="top-row-head" />)
    expect(line()).toHaveAttribute('aria-hidden', 'true')
    expect(line()).toHaveClass('absolute', 'inset-x-0', 'top-row-head', 'pointer-events-none')
  })

  it('takes its timing from the motion tokens and stands still with reduced motion', () => {
    render(<LoadingLine active />)
    const segment = line()!.firstElementChild as HTMLElement
    expect(segment.style.animation).toContain('var(--motion-duration-slow)')
    expect(segment.style.animation).toContain('var(--motion-ease-in-out)')
    expect(segment.style.animation).not.toMatch(/\d+m?s\b/)
    expect(segment.style.backgroundImage).toContain('var(--primary)')
    // With reduced motion the travelling segment is gone and the line itself is filled.
    expect(segment).toHaveClass('motion-reduce:hidden')
    expect(line()).toHaveClass('motion-reduce:bg-primary')
  })
})

describe('the loading line of the content components', () => {
  function Table(props: {loading?: boolean; rows?: WorkOrder[]; error?: object | null}) {
    return <DataTable<WorkOrder> fields={workOrderFields} rows={rows} getRowId={getWorkOrderId} {...props} />
  }

  it('appears in the table while it reloads with rows and disappears when the rows have arrived', () => {
    isMobile.value = false
    const {rerender, container} = render(<Table />)
    expect(line()).toBeNull()
    rerender(<Table loading />)
    expect(line()).not.toBeNull()
    // Directly under the header row, inside the frame and outside the scroll area, which stays busy for assistive technology.
    expect(line()).toHaveClass('top-row-head')
    const frame = container.querySelector<HTMLElement>('[data-slot="data-table"]')!
    expect(line()!.parentElement).toBe(frame)
    expect(frame).toHaveClass('relative')
    expect(frame.querySelector(':scope > [role="group"]')).toHaveAttribute('aria-busy', 'true')
    expect(frame.querySelector('[role="status"]')).toHaveTextContent('Loading')
    rerender(<Table />)
    expect(line()).toBeNull()
  })

  it('leaves the first load of the table to the skeleton, and an error to its message', () => {
    isMobile.value = false
    const {rerender} = render(<Table rows={[]} loading />)
    expect(line()).toBeNull()
    rerender(<Table loading error={{}} />)
    expect(line()).toBeNull()
  })

  it('appears at the top of the card list of a narrow screen', () => {
    isMobile.value = true
    const {rerender, container} = render(<Table loading />)
    expect(line()).toHaveClass('top-0')
    expect(line()!.parentElement).toBe(container.querySelector('[data-slot="data-table"]'))
    expect(line()!.parentElement).toHaveClass('relative')
    rerender(<Table rows={[]} loading />)
    expect(line()).toBeNull()
    rerender(<Table />)
    expect(line()).toBeNull()
    isMobile.value = false
  })

  it('appears at the top edge of the row list while it reloads with rows', () => {
    const list = (props: {loading?: boolean; rows?: WorkOrder[]}) => (
      <RowList<WorkOrder> rows={rows} getRowId={getWorkOrderId} renderRow={row => ({title: row.title})} {...props} />
    )
    const {rerender, container} = render(list({}))
    expect(line()).toBeNull()
    rerender(list({loading: true}))
    expect(line()).toHaveClass('top-0')
    expect(line()!.parentElement).toBe(container.querySelector('[data-slot="row-list"]'))
    expect(line()!.parentElement).toHaveClass('relative')
    rerender(list({loading: true, rows: []}))
    expect(line()).toBeNull()
    rerender(list({}))
    expect(line()).toBeNull()
  })
})
