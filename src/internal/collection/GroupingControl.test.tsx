import {describe, expect, it} from 'vitest'
import {act, screen, within} from '@testing-library/react'
import {Folder} from '../../particles/icons'
import {serviceRequestFields} from '../../organisms/collection-story-data'
import {GroupingControl, groupingSegmentFields} from './GroupingControl'
import {renderZone} from './test-harness'

const GROUPABLE = ['status', 'priority', 'team']
/** The service request fields where only these three may be grouped by. */
const fields = serviceRequestFields.map(field => (GROUPABLE.includes(field.id) ? field : {...field, groupable: false}))

describe('GroupingControl', () => {
  it('offers "None" and one segment per groupable field as a segment group, each an icon named by its label, which is its tooltip', () => {
    const {container} = renderZone(<GroupingControl />, {fields})
    const group = screen.getByRole('radiogroup', {name: 'Grouping'})
    expect(group).toHaveClass('h-8')
    const radios = within(group).getAllByRole('radio')
    expect(radios.map(radio => radio.getAttribute('aria-label'))).toEqual(['None', 'By Status', 'By Priority', 'By Team'])
    expect(radios[0]).toHaveAttribute('aria-checked', 'true')
    for (const radio of radios) {
      expect(radio).toHaveTextContent('')
      expect(radio.querySelector('svg')).not.toBeNull()
      expect(radio).toHaveAttribute('title', radio.getAttribute('aria-label'))
    }
    expect(container.querySelector('[data-slot="grouping-caption"]')).toBeNull()
  })

  it('shows the icon a field brings instead of the one of its kind', () => {
    const withIcon = fields.map(field => (field.id === 'team' ? {...field, icon: Folder} : field))
    renderZone(<GroupingControl />, {fields: withIcon})
    expect(screen.getByRole('radio', {name: 'By Team'}).querySelector('svg')).toHaveClass('lucide-folder')
    expect(screen.getByRole('radio', {name: 'By Status'}).querySelector('svg')).not.toHaveClass('lucide-folder')
  })

  it('moves the grouping with the arrow keys', async () => {
    const {user, collection} = renderZone(<GroupingControl />, {fields})
    screen.getByRole('radio', {name: 'None'}).focus()
    await user.keyboard('{ArrowRight}')
    expect(collection().state.grouping).toBe('status')
    expect(screen.getByRole('radio', {name: 'By Status'})).toHaveFocus()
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
