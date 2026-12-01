import {describe, expect, it} from 'vitest'
import {act, screen, within} from '@testing-library/react'
import {serviceRequestFields} from '../../organisms/collection-story-data'
import {GroupingControl, groupingSegmentFields} from './GroupingControl'
import {renderZone} from './test-harness'

const GROUPABLE = ['status', 'priority', 'team']
/** The service request fields where only these three may be grouped by. */
const fields = serviceRequestFields.map(field => (GROUPABLE.includes(field.id) ? field : {...field, groupable: false}))

describe('GroupingControl', () => {
  it('offers "None" and one segment per groupable field as a segment group after the caption "Group by"', () => {
    const {container} = renderZone(<GroupingControl />, {fields})
    const group = screen.getByRole('radiogroup', {name: 'Grouping'})
    expect(group).toHaveClass('h-9', 'rounded-full', 'bg-surface-2')
    const radios = within(group).getAllByRole('radio')
    expect(radios.map(radio => radio.getAttribute('aria-label'))).toEqual(['None', 'By Status', 'By Priority', 'By Team'])
    expect(radios[0]).toHaveAttribute('aria-checked', 'true')
    const caption = container.querySelector('[data-slot="grouping-caption"]')!
    expect(caption).toHaveTextContent('Group by')
    expect(caption).toHaveAttribute('aria-hidden')
    expect(caption.nextElementSibling).toContainElement(group)
  })

  it('shows the labels without icons, and compact only icons named by their label and no caption', () => {
    const {unmount} = renderZone(<GroupingControl />, {fields})
    const segment = screen.getByRole('radio', {name: 'By Status'})
    expect(segment).toHaveTextContent('Status')
    expect(segment.querySelector('svg')).toBeNull()
    unmount()
    renderZone(<GroupingControl compact />, {fields})
    const compact = screen.getByRole('radio', {name: 'By Status'})
    expect(compact).toHaveTextContent('')
    expect(compact.querySelector('svg')).not.toBeNull()
    expect(screen.queryByText('Group by')).not.toBeInTheDocument()
  })

  it('writes the grouping of the collection and back to none', async () => {
    const {user, collection} = renderZone(<GroupingControl />, {fields})
    await user.click(screen.getByRole('radio', {name: 'By Priority'}))
    expect(collection().state.grouping).toBe('priority')
    expect(screen.getByRole('radio', {name: 'By Priority'})).toHaveAttribute('aria-checked', 'true')
    await user.click(screen.getByRole('radio', {name: 'None'}))
    expect(collection().state.grouping).toBeNull()
  })

  it('follows a grouping that something else set', () => {
    const {collection} = renderZone(<GroupingControl />, {fields})
    act(() => collection().setGrouping('team'))
    expect(screen.getByRole('radio', {name: 'By Team'})).toHaveAttribute('aria-checked', 'true')
  })

  it('takes the German labels from the language package', () => {
    renderZone(<GroupingControl />, {fields, german: true})
    expect(screen.getByRole('radiogroup', {name: 'Gruppierung'})).toBeInTheDocument()
    expect(screen.getAllByRole('radio').map(radio => radio.getAttribute('aria-label'))).toEqual(['Keine', 'Pro Status', 'Pro Priority', 'Pro Team'])
    expect(screen.getByText('Gruppieren')).toBeInTheDocument()
  })

  it('renders nothing without a groupable field, or with more than a segment group holds', () => {
    const none = serviceRequestFields.map(field => ({...field, groupable: false}))
    const {container, unmount} = renderZone(<GroupingControl />, {fields: none})
    expect(container).toBeEmptyDOMElement()
    expect(groupingSegmentFields(none)).toBeNull()
    unmount()
    const many = serviceRequestFields.map(field => ({...field, groupable: true}))
    expect(groupingSegmentFields(many)).toBeNull()
    expect(groupingSegmentFields(fields)).toHaveLength(3)
  })
})
