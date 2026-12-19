import {describe, expect, it} from 'vitest'
import {screen, within} from '@testing-library/react'
import {LayoutGrid, List} from '../../particles/icons'
import {ViewTypeControl} from './ViewTypeControl'
import {renderZone} from './test-harness'

const VIEW_TYPES = [
  {key: 'tiles', label: 'Tiles', icon: LayoutGrid},
  {key: 'list', label: 'List', icon: List},
]

describe('ViewTypeControl', () => {
  it('offers one segment per view type of the collection, each an icon named by its label, which is its tooltip', () => {
    renderZone(<ViewTypeControl viewTypes={VIEW_TYPES} />, {viewTypes: ['tiles', 'list']})
    const group = screen.getByRole('radiogroup', {name: 'View'})
    expect(group).toHaveClass('h-7.5')
    const radios = within(group).getAllByRole('radio')
    expect(radios.map(radio => radio.getAttribute('aria-label'))).toEqual(['Tiles', 'List'])
    expect(radios[0]).toHaveAttribute('aria-checked', 'true')
    for (const radio of radios) {
      expect(radio.querySelector('svg')).not.toBeNull()
      expect(radio).toHaveAttribute('title', radio.getAttribute('aria-label'))
    }
  })

  it('writes the view type of the collection, also with the arrow keys', async () => {
    const {user, collection} = renderZone(<ViewTypeControl viewTypes={VIEW_TYPES} />, {viewTypes: ['tiles', 'list']})
    await user.click(screen.getByRole('radio', {name: 'List'}))
    expect(collection().state.viewType).toBe('list')
    await user.keyboard('{ArrowRight}')
    expect(collection().state.viewType).toBe('tiles')
    expect(screen.getByRole('radio', {name: 'Tiles'})).toHaveFocus()
  })

  it('renders nothing with a single view type', () => {
    const {container} = renderZone(<ViewTypeControl viewTypes={VIEW_TYPES} />, {viewTypes: ['list']})
    expect(container).toBeEmptyDOMElement()
  })

  it('takes the German name from the language package', () => {
    renderZone(<ViewTypeControl viewTypes={VIEW_TYPES} />, {viewTypes: ['tiles', 'list'], german: true})
    expect(screen.getByRole('radiogroup', {name: 'Ansicht'})).toBeInTheDocument()
  })
})
