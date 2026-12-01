import {describe, expect, it} from 'vitest'
import {act, screen, within} from '@testing-library/react'
import {serviceRequestFields} from '../../organisms/collection-story-data'
import {GroupingControl, groupingSegmentFields} from './GroupingControl'
import {renderZone} from './test-harness'

const GROUPABLE = ['status', 'priority', 'team']
/** The service request fields where only these three may be grouped by. */
const fields = serviceRequestFields.map(field => (GROUPABLE.includes(field.id) ? field : {...field, groupable: false}))

describe('GroupingControl', () => {
  it('offers "Flat" and one segment per groupable field, each with an icon, as a segment group', () => {
    renderZone(<GroupingControl />, {fields})
    const group = screen.getByRole('radiogroup', {name: 'Grouping'})
    expect(group).toHaveClass('h-7', 'bg-surface-2')
    const radios = within(group).getAllByRole('radio')
    expect(radios.map(radio => radio.getAttribute('aria-label'))).toEqual(['Flat', 'By Status', 'By Priority', 'By Team'])
    for (const radio of radios) expect(radio.querySelector('svg')).not.toBeNull()
    expect(radios[0]).toHaveAttribute('aria-checked', 'true')
  })

  it('shows the label only from `md` on; below it the icon is named by it', () => {
    renderZone(<GroupingControl />, {fields})
    const label = within(screen.getByRole('radio', {name: 'By Status'})).getByText('By Status')
    expect(label).toHaveClass('hidden', 'md:inline')
  })

  it('writes the grouping of the collection and back to none', async () => {
    const {user, collection} = renderZone(<GroupingControl />, {fields})
    await user.click(screen.getByRole('radio', {name: 'By Priority'}))
    expect(collection().state.grouping).toBe('priority')
    expect(screen.getByRole('radio', {name: 'By Priority'})).toHaveAttribute('aria-checked', 'true')
    await user.click(screen.getByRole('radio', {name: 'Flat'}))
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
    expect(screen.getAllByRole('radio').map(radio => radio.getAttribute('aria-label'))).toEqual(['Flach', 'Pro Status', 'Pro Priority', 'Pro Team'])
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
